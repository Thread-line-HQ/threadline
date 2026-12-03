// elements.js — The page elements the chat screen works with, looked up once: $(id), and el.<name> for the ones used most.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

// ---------- Page elements we'll work with ----------
export const $ = (id) => document.getElementById(id);
export const el = {
  history: $("history"), newThread: $("new-thread"), search: $("search"),
  main: $("main"), title: $("thread-title"), sourcesPill: $("sources-pill"), toggleSources: $("toggle-sources"), toggleUsage: $("toggle-usage"), usage: $("usage"),
  scroller: $("scroller"), thread: $("thread"), messages: $("messages"),
  composer: $("composer"), composerRefs: $("composer-refs"), pending: $("pending"), input: $("message-input"),
  fileInput: $("file-input"), hint: $("composer-hint"), send: $("send"), modelSelect: $("model-select"),
  domainSelect: $("domain-select"), findGaps: $("find-gaps"), rulesDialog: $("rules-dialog"),
  sources: $("sources"), sourcesSummary: $("sources-summary"), sourceCards: $("source-cards"),
  review: $("review"), reviewTabs: $("review-tabs"), reviewScroll: $("review-scroll"), reviewPage: $("review-page"),
  reviewIndicator: $("review-page-indicator"),
  lines: $("lines"), viewer: $("file-viewer"), toast: $("toast"),
  selectThreads: $("select-threads"), threadSelectBar: $("thread-select-bar"), threadSelectCount: $("thread-select-count"),
  selectSources: $("select-sources"), sourceSelectBar: $("source-select-bar"), sourceSelectCount: $("source-select-count"),
  helpBox: $("help-box"),
};
