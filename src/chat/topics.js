// topics.js — Usage topics: the common themes in clients' questions and the sources each surfaces.
// Computed on demand from every saved conversation (no separate log): each question's words and
// each answer's citations are already stored on the messages; the cited passages' text is passed
// in (usage.js reads it). Part of the chat screen.

import { words } from "../passages.js";
import { documentsIn } from "../storage.js";
import { peoplesNamesIn } from "../names.js";

// Real client questions only: link and intake messages are Threadline's own prompts, not a question.
const isQuestion = (m) => m.role === "user" && m.text && !m.kind;

// Words that are how a question is asked, not what it is about. words() already drops the
// search's stop words; these are dropped from topics only, so search ranking is unchanged.
// (Written as words() leaves them: a plural's last "s" is already gone, "ones" → "one".)
const FILLER = new Set((
  "list one thing anything something everything nothing other another each every many much only " +
  "here now really actually ask want look see go going mean okay ok yes way lot still even again " +
  "well able sure kind sort"
).split(" "));

// A word written with a capital letter in the middle of a sentence ("ask Bob about it") is
// most likely a name. All-capitals terms ("EHR", "CTAS") and a sentence's first word still count.
// The cost: a capitalised place or product name mid-sentence is skipped too.
function capitalisedMidSentence(text) {
  const found = [];
  for (const m of text.matchAll(/\b[A-Z][a-z]+\b/g)) {
    const before = text.slice(0, m.index).trimEnd();
    if (before !== "" && !/[.!?:]["')\]]?$/.test(before)) found.push(m[0]);
  }
  return found;
}

// Courtesy titles are never topics: "mrs smith" must not put "mrs" on screen.
const TITLES = new Set("mr mrs ms miss mx dr prof sir madam dame".split(" "));

// Threadline works with roles, never names. A word counts as a topic only if the passages its
// answer cited use it too: policies and procedures say "falls" and "checks", not a patient's
// name, so a name typed into a question (in any case, anywhere in the sentence) stays off the
// panel. On top of that, words that look like part of a name ("Dr. Patel", "ask Bob"), courtesy
// titles, bare numbers and filler are never topics.
function topicWords(text, citedWords) {
  const nameWords = new Set([...peoplesNamesIn(text), ...capitalisedMidSentence(text)].flatMap((name) => words(name)));
  return [...new Set(words(text))].filter((w) =>
    citedWords.has(w) && !nameWords.has(w) && !TITLES.has(w) && !FILLER.has(w) && !/^\d+$/.test(w));
}

/**
 * Aggregate usage across every conversation.
 * @param {Array} conversations  Saved conversations (storage.listConversations()).
 * @param {{ topN?: number, passageTextOf?: (docId: string, index: number) => string }} [options]
 *   passageTextOf gives a cited passage's text. A question's words count as topics only where
 *   its answer's cited passages use them; without passageTextOf there are no topics.
 * @returns {{ topTopics: Array, topSources: Array }}
 *   topTopics:  { word, count, topSourceKey, topSourceName } — a topic's count is how many
 *               questions mention it; topSource is the passage most often cited in their answers.
 *   topSources: { name, count } — the most-cited documents overall (citations of all their passages).
 */
export function usageFrom(conversations, { topN = 8, passageTextOf = () => "" } = {}) {
  const topics = new Map();   // word -> { count, sources: Map(key -> count) }
  const sources = new Map();  // "docId#index" -> { count, name }

  for (const convo of conversations) {
    const docs = documentsIn(convo);
    const nameOf = (id) => docs.find((d) => d.id === id)?.name ?? "a removed document";
    const messages = convo.messages ?? [];
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (!isQuestion(m)) continue;
      const answer = messages[i + 1]?.role === "assistant" ? messages[i + 1] : null;
      const cited = answer?.citations ? Object.values(answer.citations) : [];
      const citedKeys = cited.map((c) => `${c.docId}#${c.index}`);
      for (const c of cited) {
        const key = `${c.docId}#${c.index}`;
        const entry = sources.get(key) ?? { count: 0, name: nameOf(c.docId) };
        entry.count += 1;
        sources.set(key, entry);
      }
      // Each topic word counts once per question that mentions it.
      const citedWords = new Set(cited.flatMap((c) => words(passageTextOf(c.docId, c.index) ?? "")));
      for (const w of topicWords(m.text, citedWords)) {
        const t = topics.get(w) ?? { count: 0, sources: new Map() };
        t.count += 1;
        for (const key of citedKeys) t.sources.set(key, (t.sources.get(key) ?? 0) + 1);
        topics.set(w, t);
      }
    }
  }

  const topTopics = [...topics.entries()]
    .map(([word, t]) => {
      const [bestKey] = [...t.sources.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null];
      return {
        word,
        count: t.count,
        topSourceKey: bestKey,
        topSourceName: bestKey ? (sources.get(bestKey)?.name ?? "a removed document") : null,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, topN);

  // Sources are documents on this screen: add up the citations of each document's passages,
  // so one document isn't listed once per passage under the same name.
  const byDocument = new Map(); // docId -> { name, count }
  for (const [key, { name, count }] of sources) {
    const docId = key.slice(0, key.lastIndexOf("#"));
    const entry = byDocument.get(docId) ?? { name, count: 0 };
    entry.count += count;
    byDocument.set(docId, entry);
  }
  const topSources = [...byDocument.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, topN);

  return { topTopics, topSources };
}
