// signals-link.js — Trace and Signals, linked: what Signals is told about conversations, and opening a conversation from a Thread or the other way round.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import { splitIntoPassages } from "../passages.js";
import {
  showSignalThread, setTraces, relatedThreads as relatedSignalThreads, signalsRole, addTraceFinding, threadsWatching,
} from "../signals-ui.js";
import { recordFileAsText } from "../records.js";
import { chatState, docs } from "./state.js";
import { $ } from "./elements.js";
import { textSpan } from "./format.js";
import { setPlace } from "./header.js";
import { makeNewThread, showConversation } from "./start.js";
import { showError } from "./thread.js";
import { showToast } from "./toast.js";

// ---------- Trace and Signals, linked ----------
// Signals shows the Trace conversations about each Thread (and ones using the same records),
// so it gets a short summary of every conversation, never their text.
export async function pushTraces() {
  try {
    const all = await storage.listConversations();
    setTraces(all.map((c) => ({
      id: c.id, title: c.title, createdAt: c.createdAt, updatedAt: c.updatedAt,
      questions: c.messages.filter((m) => m.role === "user").length,
      fromThread: c.from_signal?.id ?? null,
      files: documentsIn(c).map((d) => d.name),
    })));
  } catch {
    setTraces([]);
  }
}
// From Signals ("Open this conversation in Trace"): switch to Trace, on that conversation.
export async function openTraceFromSignals(id) {
  if (chatState.isWaiting) return showToast("Wait for the current answer to finish first.");
  const conv = (await storage.listConversations()).find((c) => c.id === id);
  if (!conv) return showToast("That conversation is no longer in Trace.");
  setPlace("chat");
  await showConversation(conv);
}

// Above a conversation: where it links into Signals. Opened from a Thread, it says so, links
// back, and lets you bring a finding back to the Thread in your own words. Otherwise, if it
// uses the same record files as a Thread, it suggests that Thread.
export function renderFromSignal() {
  const box = $("from-signal");
  box.innerHTML = "";
  const from = chatState.conversation.from_signal;
  const related = from ? [] : relatedSignalThreads(documentsIn(chatState.conversation).map((d) => d.name));
  // Triggers added from this conversation ("Watch in Signals"), and the Threads each has produced.
  const watching = (chatState.conversation.watching ?? []).map((w) => threadsWatching(w.domain, w.trigger_id)).filter((w) => w.trigger && !w.trigger.removed);
  box.hidden = !from && related.length === 0 && watching.length === 0;
  const link = (id, words) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "text-button";
    b.textContent = words;
    b.onclick = () => {
      setPlace("signals");
      showSignalThread(id);
    };
    return b;
  };
  for (const { trigger, threads } of watching) {
    box.append(textSpan(`Watching in Signals: ${trigger.pattern_type} · ${threads.length ? `${threads.length} ${threads.length === 1 ? "Thread" : "Threads"}` : "no Threads yet"}`, ""));
    for (const t of threads.slice(0, 3)) box.append(link(t.id, `${t.title} ›`));
    if (!threads.length) {
      const open = document.createElement("button");
      open.type = "button";
      open.className = "text-button";
      open.textContent = "Open Signals ›";
      open.onclick = () => setPlace("signals");
      box.append(open);
    }
    box.append(textSpan("", "from-signal-break"));
  }
  if (!from) {
    if (related.length) {
      box.append(textSpan(`These records are also behind ${related.length === 1 ? "a Signals Thread" : `${related.length} Signals Threads`} (matched by file name):`, ""));
      for (const t of related.slice(0, 3)) box.append(link(t.id, `${t.title} ›`));
    }
    return;
  }
  const add = document.createElement("button");
  add.type = "button";
  add.className = "text-button";
  add.textContent = "Add a finding to the Thread…";
  add.onclick = () => {
    chatState.findingOpen = !chatState.findingOpen;
    renderFromSignal();
    box.querySelector("textarea")?.focus();
  };
  box.append(textSpan(`From Signals: ${from.title}. Its records are attached as sources.`, ""), link(from.id, "Open the Thread in Signals ›"), add);
  if (!chatState.findingOpen) return;

  // The finding, in the person's own words: saved on the Thread as context from staff.
  const form = document.createElement("div");
  form.className = "from-signal-form";
  const role = signalsRole();
  const label = textSpan(role
    ? `What did you find? In your own words; it's saved on the Thread as context from staff, with your role (${role}) and this conversation's name. Answers here aren't copied in.`
    : "Choose a role in Signals (Acting as) first: a finding is saved with your role.", "");
  const input = document.createElement("textarea");
  input.className = "rules-input";
  input.disabled = !role;
  const save = document.createElement("button");
  save.type = "button";
  save.className = "gaps-button";
  save.textContent = "Add to the Thread";
  save.disabled = true;
  input.oninput = () => (save.disabled = !input.value.trim());
  save.onclick = async () => {
    try {
      await addTraceFinding(from.id, input.value, { id: chatState.conversation.id, title: chatState.conversation.title });
    } catch (err) {
      return showError(err.message);
    }
    chatState.findingOpen = false;
    renderFromSignal();
    showToast(`Added to the Thread as context, with your role (${role})`);
  };
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "text-button";
  cancel.textContent = "Cancel";
  cancel.onclick = () => {
    chatState.findingOpen = false;
    renderFromSignal();
  };
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(save, cancel);
  form.append(label, input, row);
  box.append(form);
}

// ---------- "Discuss in a conversation" (from Signals) ----------
// Opens a conversation holding a Signal's records, labelled Observed (logs, flow data) or
// Authoritative (policies), in the Signal's domain, so you can ask cited questions and use
// Find gaps. It doesn't run the automatic overview; ask whatever you like.
export async function discussSignal({ title, domain, files, threadId, threadTitle }) {
  if (chatState.isWaiting) return showToast("Wait for the current answer to finish first.");
  const conv = makeNewThread();
  conv.title = title.slice(0, 60);
  if (threadId) conv.from_signal = { id: threadId, title: threadTitle ?? title };
  conv.domain = chatState.domainRules[domain] ? domain : null;
  const attachments = [];
  for (const { name, raw } of files) {
    const { text, trustLabel } = recordFileAsText(name, raw);
    const extracted = { text, type: name.split(".").pop().toUpperCase(), pages: null };
    const ref = await storage.saveDocument(new File([text], name.replace(/\.(csv|json)$/i, ".txt")), extracted);
    ref.trustLabel = trustLabel;
    docs[ref.id] = { text, passages: splitIntoPassages(text) };
    attachments.push(ref);
  }
  conv.messages.push({ role: "event", time: new Date().toISOString(), attachments });
  await storage.saveConversation(conv);
  setPlace("chat");
  await showConversation(conv);
}
