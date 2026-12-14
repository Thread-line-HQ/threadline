// ask.js — Sending a question: what the AI is sent (the conversation and the best-matching passages) and the answer coming back.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { getModelResponse, resolveModel } from "../model.js";
import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import {
  splitIntoPassages, buildSourcesPrompt, findCitations, stripCitations, CITE_REMINDER, madeUpCitations,
  guessTrustLabel, formatRulePack, words,
} from "../passages.js";
import { chatState, docs } from "./state.js";
import { citedKeys, docById } from "./citations.js";
import { el } from "./elements.js";
import { render } from "./render.js";
import { isUntitled } from "./start.js";
import { updateLiveReply, showError } from "./thread.js";

// How much document text to send the AI with each question (about 4,500 words).
// Bigger documents are searched, and only the best-matching passages are sent.
// More text can mean better answers, but the AI takes longer to read it
// (Command R needs roughly 40 seconds for this much).
const PASSAGE_BUDGET_CHARS = 16000;

// ---------- Sending ----------
export async function send() {
  const text = el.input.value.trim();
  const stillReading = chatState.pending.some((p) => !p.extracted);
  if (chatState.isWaiting || stillReading || (!text && chatState.pending.length === 0)) return;
  const time = new Date().toISOString();

  // 1. Attached files become a "documents added" event on the thread.
  const added = [];
  if (chatState.pending.length > 0) {
    for (const item of chatState.pending) {
      const ref = await storage.saveDocument(item.file, item.extracted);
      // A first guess at what kind of source this is; you can change it on its card.
      ref.trustLabel = guessTrustLabel(ref.name, item.extracted.text);
      docs[ref.id] = { text: item.extracted.text, passages: splitIntoPassages(item.extracted.text) };
      added.push(ref);
    }
    chatState.conversation.messages.push({ role: "event", time, attachments: added });
    chatState.pending = [];
  }
  if (isUntitled(chatState.conversation)) chatState.conversation.title = (text || added[0].name).slice(0, 60);
  el.input.value = "";
  await storage.saveConversation(chatState.conversation);

  // 2. New files get a quick summary and an overview of how they connect to everything else.
  if (added.length > 0) await reviewNewDocuments(added);

  // 3. Then the question (if any), with any sources you dropped on the message box.
  if (text) {
    const message = { role: "user", text, time: new Date().toISOString() };
    if (chatState.conversation.composerRefs.length > 0) {
      message.refs = [...chatState.conversation.composerRefs];
      message.docIds = message.refs; // the AI only sees these documents for this question
    }
    chatState.conversation.messages.push(message);
    chatState.conversation.composerRefs = [];
    await storage.saveConversation(chatState.conversation);
    await askModel();
  }
}

// When files are added: summarize each one, then say how they connect to the thread's
// other documents (with citations) and to your other threads that share their topics.
async function reviewNewDocuments(added) {
  const names = added.map((d) => `"${d.name}"`).join(", ");
  const others = documentsIn(chatState.conversation).filter((d) => !added.includes(d));
  const related = await relatedThreads(added);

  let prompt = `I just added ${names}.\n\nFirst, summarize each new document in one or two sentences, citing it.`;
  if (others.length > 0) {
    prompt +=
      "\n\nThen give a short, high-level overview of how the new documents connect to the other documents " +
      "in this thread: where they agree, add detail, or conflict. Cite passages from both.";
  }
  if (related.length > 0) {
    prompt +=
      "\n\nFinally, say briefly which of my other threads below the new documents relate to, and why. " +
      "Refer to them by their title in quotes (their documents aren't included here, so don't cite them).\n\n" +
      "My other threads:\n" +
      related.map((r) => `- "${r.title}"${r.docs ? ` (documents: ${r.docs})` : ""}${r.question ? `; I asked: "${r.question}"` : ""}`).join("\n");
  }
  prompt += "\n\nKeep the whole overview brief.";

  chatState.conversation.messages.push({
    role: "user", kind: "intake", time: new Date().toISOString(),
    text: `Summary of ${names}${others.length || related.length ? " and how it connects" : ""}`,
    prompt,
    query: added.map((d) => (docs[d.id]?.text ?? "").slice(0, 800)).join(" "),
    // Each new document's opening passages always come along.
    mustInclude: added.flatMap((d) => (docs[d.id]?.passages ?? []).slice(0, 3).map((p) => `${d.id}#${p.index}`)),
  });
  await storage.saveConversation(chatState.conversation);
  await askModel();
}

// Your other threads that share topics with the new documents (by shared words in their
// titles, document names and questions), best first. Only the top few are mentioned.
async function relatedThreads(added) {
  const newWords = new Set(added.flatMap((d) => words((docs[d.id]?.text ?? "").slice(0, 5000))).filter((w) => w.length > 3));
  const all = await storage.listConversations();
  return all
    .filter((c) => c.id !== chatState.conversation.id && c.messages.length > 0)
    .map((c) => {
      const docNames = documentsIn(c).map((d) => d.name);
      const questions = c.messages.filter((m) => m.role === "user" && m.text && !m.kind).map((m) => m.text);
      const theirs = new Set(words(`${c.title} ${docNames.join(" ")} ${questions.join(" ")}`));
      return {
        title: c.title,
        docs: docNames.join(", "),
        question: (questions[0] ?? "").slice(0, 120),
        score: [...theirs].filter((w) => newWords.has(w)).length,
      };
    })
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

// `modelOverride` is for tasks that use a set model, like link reviews.
export async function askModel(modelOverride) {
  const { messages, numbers, coverage } = buildModelMessages();
  // Threads from before model switching don't have a model saved yet; this fills it in.
  chatState.conversation.model = resolveModel(chatState.conversation.model);
  const model = modelOverride ?? chatState.conversation.model;
  chatState.isWaiting = true;
  chatState.live = { text: "", shown: "", numbers, row: null };
  render();

  let problem = null;
  try {
    const reply = await getModelResponse(messages, {
      model,
      onProgress: (textSoFar) => {
        chatState.live.text = textSoFar;
        updateLiveReply();
      },
    });
    const answer = { role: "assistant", text: reply, time: new Date().toISOString(), model, citations: citationsUsed(reply, numbers) };
    // Source numbers the reply cites that weren't sent with the question: made up by the model.
    // Saved with the reply, so the warning shows again later and in exports.
    const madeUp = madeUpCitations(reply, numbers);
    if (madeUp.length) answer.madeUpCitations = madeUp;
    // How much of the sources the answer saw, when it wasn't all of them (shown under it).
    if (coverage && coverage.shown < coverage.total) answer.coverage = coverage;
    // Gap analyses get checked (evidence, unsupported claims, house rules) whenever they're shown.
    if (chatState.conversation.messages.findLast((m) => m.role === "user")?.task === "gaps") answer.gap = true;
    chatState.conversation.messages.push(answer);
    await storage.saveConversation(chatState.conversation);
  } catch (err) {
    problem = err.message;
  }
  chatState.isWaiting = false;
  chatState.live = null;
  render();
  if (problem) showError(problem);
}

// What we send the AI: the numbered passages from this thread's documents
// (see passages.js), then the conversation so far.
function buildModelMessages() {
  const documents = documentsIn(chatState.conversation).map((d) => ({
    id: d.id, name: d.name, pageUnit: d.pageUnit, text: docs[d.id]?.text ?? "", passages: docs[d.id]?.passages,
    trustLabel: d.trustLabel,
  }));
  const talk = chatState.conversation.messages.filter((m) => m.role === "user" || m.role === "assistant");
  const last = talk[talk.length - 1];
  // Some questions are about particular documents only (a linked source, or sources
  // dropped on the message box). Then the AI only sees those.
  const only = last?.docIds?.length ? new Set(last.docIds) : null;

  const messages = [];
  let numbers = {};
  let coverage = null;
  if (documents.length > 0) {
    // Passages the last two answers cited always come along, so follow-ups work.
    const recent = chatState.conversation.messages.filter((m) => m.role === "assistant").slice(-2);
    const mustInclude = new Set([...recent.flatMap((m) => citedKeys(m.text, m.citations)), ...(last?.mustInclude ?? [])]);
    const built = buildSourcesPrompt(documents, {
      query: last?.query ?? last?.text ?? "", budgetChars: PASSAGE_BUDGET_CHARS, onlyDocIds: only, mustInclude,
      task: last?.task ?? "answer",
      rulePack: formatRulePack(chatState.conversation.domain, chatState.domainRules), // this thread's domain terms and house rules
    });
    messages.push({ role: "system", content: built.prompt });
    numbers = built.numbers;
    coverage = { shown: built.shown, total: built.total };
  }

  // Tell the AI which files arrived when, so "the new documents" means the right ones.
  let justAttached = [];
  for (const m of chatState.conversation.messages) {
    if (m.role === "event") justAttached.push(...m.attachments.map((a) => a.name));
    if (m.attachment) justAttached.push(m.attachment.name);
    if (m.role !== "user" && m.role !== "assistant") continue;

    // Link requests show a short line on screen but send the full instructions.
    let content = m.prompt ?? (m.text || (m.attachment ? `Please summarize "${m.attachment.name}".` : ""));
    // Earlier answers go back without their [n] markers: those numbers may point at
    // passages that aren't included this time.
    if (m.role === "assistant") content = stripCitations(content);
    if (m.role === "user" && justAttached.length > 0) {
      content = `(I just attached: ${justAttached.map((n) => `"${n}"`).join(", ")}.)\n\n` + content;
      justAttached = [];
    }
    if (m.refs?.length) {
      const names = m.refs.map((id) => `"${docById(id)?.name ?? "a removed document"}"`).join(", ");
      content += `\n\n(Focus on these documents: ${names}.)`;
    }
    if (m === last && documents.length > 0) content += CITE_REMINDER;
    messages.push({ role: m.role, content });
  }
  return { messages, numbers, coverage };
}

// Keep only the passage numbers the reply actually cited (and that exist).
function citationsUsed(reply, numbers) {
  const used = {};
  for (const c of findCitations(reply)) for (const n of c.numbers) if (numbers[n]) used[n] = numbers[n];
  return used;
}
