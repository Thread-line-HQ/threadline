// state.js — What the chat screen remembers while it is open, in one place.
// A variable that only one file uses stays in that file. A variable that two or more files read or
// write can't be shared by import (imports are read-only), so it lives on chatState: chatState.conversation, chatState.place, …
// The four shared collections (pinned, docs, selectedThreads, selectedSources) are objects, so they are shared by import as they are.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { oldMode, readSetting } from "./settings.js";

export const chatState = {
  conversation: null,  // the conversation on screen
  pending: [],         // files picked but not sent yet: { key, file, name, progress, extracted }
  isWaiting: false,    // true while the AI is answering
  live: null,          // while a reply streams in: { text, shown, numbers, row }
  hover: null,         // what the pointer is over (see refreshLines for the kinds)
  renamingId: null,    // the thread whose title is being edited, if any
  sourcesOpen: readSetting("sourcesOpen", true),
  place: readSetting("place", oldMode === "signals" ? "signals" : "chat"), // "chat" | "signals"
  docOpen: false, // the cited document is open on the right (what Review mode used to show)
  findingOpen: false, // "Add a finding to the Thread" is open (a conversation opened from Signals)
  review: { docId: null, key: null, anchor: null }, // what the document pane is showing
  domainRules: {},     // house rules per domain, from domain_rules.json
  selectingThreads: false,       // "Select" mode in the sidebar
  selectingSources: false,       // "Select" mode in the Sources panel
};

export const pinned = new Set(); // citations whose lines stay (a click now opens the passage instead)

export const docs = {};          // document id -> { text, passages } (loaded from disk once)

export const selectedThreads = new Set();

export const selectedSources = new Set();
