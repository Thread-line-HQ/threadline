// signals-state.js — What the Signals screen remembers while it is open, in one place.
// A variable that only one file uses stays in that file. A variable that two or more files read or
// write can't be shared by import (imports are read-only), so it lives on sigState: sigState.role, sigState.threads, …
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { readSetting } from "./signals-helpers.js";

export const sigState = {
  threads: [],          // all Signals Threads, newest first
  selectedId: null,     // the Thread shown on the right
  role: readSetting("signalsRole", ""),
  busy: false,          // a check is running
  form: null,           // an inline form that's open: { threadId, kind }
  showingDigest: false, // the digest panel is open
  alertState: {},       // flags and digest items (signals/state.json)
  mapSelected: null,    // the box on the map whose records are shown beside it ("view:key")
  editMode: false,      // the Map tab's Edit mode (stage 5); off whenever the page opens
  causeFormOpen: false, // the "+ Add a cause" form is open
  showOriginal: readSetting("signalsShowOriginal", "false") === "true", // hide corrections, for this person only
  records: [],          // processed records: the tiles, chart, quotes and side panel are worked out from these
  view: readSetting("signalsView", "overview"), // "overview" or "threads" (remembered)
  rules: undefined,
  toast: undefined,
  discussInThread: undefined,
  // app.js hands over a short summary of each Trace conversation: { id, title, createdAt,
  // updatedAt, questions, fromThread, files }. A conversation is about a Thread when it was opened
  // from it ("Discuss in a conversation"), and related to one when it uses the same record files
  // (matched by name, so only ever a suggestion).
  traces: [],
  openTraceIn: null,
  checking: null, // { key, threadId, step, steps, timers } while it plays
  tourAt: -1, // the step showing, or -1 when the tour is closed
};
