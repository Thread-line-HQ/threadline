// citations.js — Citations across the thread: their numbers, which passages are cited, and each document's colour.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { documentsIn } from "../storage.js";
import { findCitations, madeUpCitations } from "../passages.js";
import { styleFor, colorOf } from "../lines.js";
import { chatState, docs } from "./state.js";

// ---------- Citations across the thread ----------
// The AI cites passages by their number in the prompt (which can be large, like [47]).
// On screen we renumber them 1, 2, 3… in the order they're first cited in the thread.
// A passage is identified by "documentId#passageIndex".
export function citationIndex() {
  const numberOf = new Map();
  let uses = 0;
  const replies = chatState.conversation.messages.filter((m) => m.role === "assistant" && m.citations);
  if (chatState.live) replies.push({ text: chatState.live.shown, citations: chatState.live.numbers });
  for (const msg of replies) {
    for (const key of citedKeys(msg.text, msg.citations, true)) {
      if (!numberOf.has(key)) numberOf.set(key, numberOf.size + 1);
      uses += 1;
    }
  }
  return { numberOf, uses };
}

// The passage keys a reply cites, in order (every use, or each passage once).
export function citedKeys(text, citations, everyUse = false) {
  const keys = [];
  for (const c of findCitations(text)) {
    for (const n of c.numbers) {
      const ref = citations?.[n];
      if (ref && docById(ref.docId)) keys.push(`${ref.docId}#${ref.index}`);
    }
  }
  return everyUse ? keys : [...new Set(keys)];
}

export const docIdOf = (key) => key.split("#")[0];
export const passageOf = (key) => docs[docIdOf(key)]?.passages[Number(key.split("#")[1])];
export const docById = (id) => documentsIn(chatState.conversation).find((d) => d.id === id);
// Each source's line style (color + dash pattern) comes from its position in the thread.
export const docStyle = (docId) => styleFor(Math.max(0, documentsIn(chatState.conversation).findIndex((d) => d.id === docId)));
export const srcColor = (docId) => colorOf(docStyle(docId));
// Source numbers a saved reply cites that weren't sent with the question (made up by the model).
// Replies from before this was saved: every cited number that was sent is in its citations, so
// the rest were made up. Replies from before citations were saved: none known.
export const madeUpOf = (msg) => msg.madeUpCitations ?? (msg.citations ? madeUpCitations(msg.text ?? "", msg.citations) : []);

// A reply's citations, minus any pointing at documents that have since been deleted.
export const existingCitations = (citations) =>
  citations && Object.fromEntries(Object.entries(citations).filter(([, ref]) => docById(ref.docId)));
