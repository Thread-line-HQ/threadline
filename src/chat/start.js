// start.js — Starting up and opening a conversation: filling in the icons, loading the saved conversations and their documents.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { DEFAULT_MODEL } from "../model.js";
import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import { splitIntoPassages } from "../passages.js";
import { icons, logo } from "../icons.js";
import { initTheme } from "../theme.js";
import { initSignals } from "../signals-ui.js";
import { addSearchSource } from "../quickSearch.js";
import { chatState, pinned, docs, selectedSources } from "./state.js";
import { $, el } from "./elements.js";
import { exportThread } from "./export-thread.js";
import { renderDomainOptions } from "./gaps.js";
import { applyLayout } from "./layout.js";
import { render } from "./render.js";
import { closeDrawer } from "./sidebar.js";
import { pushTraces, openTraceFromSignals, discussSignal } from "./signals-link.js";
import { showToast } from "./toast.js";

// ---------- Starting up ----------
export async function start() {
  // Fill in the icons that index.html left empty.
  document.querySelectorAll(".logo-slot").forEach((slot) => (slot.innerHTML = logo()));
  el.newThread.innerHTML = icons.plus(15) + "New conversation";
  $("search-icon").innerHTML = icons.search(15);
  $("attach-icon").innerHTML = icons.paperclip(16);
  $("rail-new").innerHTML = icons.plus(18);
  $("rail-history").innerHTML = icons.clock(18);
  $("rail-search").innerHTML = icons.search(18);
  el.send.innerHTML = icons.arrowUp(16);
  el.toggleSources.innerHTML = icons.panelRight(17);
  $("toggle-sidebar").innerHTML = icons.panelLeft(17);
  $("file-viewer-close").innerHTML = icons.x(18);
  $("rules-close").innerHTML = icons.x(18);
  document.querySelectorAll(".export-button").forEach((b) => {
    b.innerHTML = icons.download(16);
    b.addEventListener("click", exportThread);
  });
  initTheme();
  applyLayout();

  await storage.initStorage();
  chatState.domainRules = await storage.loadDomainRules();
  await initSignals({ domainRules: chatState.domainRules, showToast, discuss: discussSignal, openTrace: openTraceFromSignals });
  await pushTraces();
  // Quick search (quickSearch.js) also finds Trace conversations by title, and opens them here.
  addSearchSource(async () => (await storage.listConversations()).map((c) => ({
    key: `trace:${c.id}`, kind: "Conversation", label: c.title, sub: "Trace",
    run: async () => {
      await openTraceFromSignals(c.id);
      el.title.setAttribute("tabindex", "-1");
      el.title.focus({ preventScroll: true });
    },
  })), ["conversations"]);
  renderDomainOptions();
  const saved = await storage.listConversations();
  await showConversation(saved[0] ?? makeNewThread());
}

export function makeNewThread() {
  const now = new Date().toISOString();
  return { id: storage.newId(), title: "New conversation", createdAt: now, updatedAt: now, model: DEFAULT_MODEL, messages: [] };
}

// "New thread" and "New chat" are what conversations were called before.
export const isUntitled = (conv) => ["New conversation", "New thread", "New chat"].includes(conv.title);

export async function showConversation(conv) {
  chatState.conversation = conv;
  chatState.conversation.links ??= [];         // your drag-made links (saved with the thread)
  chatState.conversation.composerRefs ??= [];  // sources dropped on the message box
  pinned.clear();
  chatState.hover = null;
  chatState.review = { docId: null, key: null, anchor: null };
  chatState.docOpen = false;
  chatState.findingOpen = false;
  chatState.selectingSources = false;
  selectedSources.clear();
  closeDrawer();
  await loadDocuments();
  render();
}

// Read each document's text from disk (once) and split it into passages.
async function loadDocuments() {
  for (const doc of documentsIn(chatState.conversation)) {
    if (docs[doc.id]) continue;
    let text = "";
    try {
      text = await storage.loadDocumentText(doc.id);
    } catch {
      // The file is missing; the thread still works, it just can't show that document.
    }
    // Documents attached before passage-cutting version 2 keep version 1 (see passages.js).
    docs[doc.id] = { text, passages: splitIntoPassages(text, doc.splitVersion ?? 1) };
  }
}

// Saves small changes (links, references, model) without moving the thread to the top of the list.
export async function saveQuietly() {
  if (chatState.conversation.messages.length > 0) await storage.saveConversation(chatState.conversation, { keepTimestamp: true });
}
