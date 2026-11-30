// select.js — Selecting several conversations or sources at once, and removing sources.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import { icons } from "../icons.js";
import { chatState, pinned, docs, selectedThreads, selectedSources } from "./state.js";
import { $, el } from "./elements.js";
import { plural } from "./format.js";
import { refreshLines } from "./hover-lines.js";
import { render } from "./render.js";
import { renderSidebar } from "./sidebar.js";
import { renderSources } from "./sources.js";
import { makeNewThread, showConversation } from "./start.js";
import { showError } from "./thread.js";
import { showToast } from "./toast.js";

// ---------- Selecting several threads or sources ----------
export function toggleIn(set, id, redraw) {
  set.has(id) ? set.delete(id) : set.add(id);
  redraw();
}

export function checkMark(on) {
  const span = document.createElement("span");
  span.className = "check" + (on ? " is-on" : "");
  if (on) span.innerHTML = icons.check(12);
  return span;
}

el.selectThreads.addEventListener("click", () => {
  chatState.selectingThreads = true;
  selectedThreads.clear();
  renderSidebar();
});
$("thread-select-cancel").addEventListener("click", () => {
  chatState.selectingThreads = false;
  selectedThreads.clear();
  renderSidebar();
});
$("thread-select-all").addEventListener("click", async () => {
  for (const conv of await storage.listConversations()) selectedThreads.add(conv.id);
  renderSidebar();
});
$("thread-select-delete").addEventListener("click", async () => {
  if (selectedThreads.size === 0 || chatState.isWaiting) return;
  const all = await storage.listConversations();
  const chosen = all.filter((c) => selectedThreads.has(c.id));
  const names = chosen.slice(0, 5).map((c) => `• ${c.title}`).join("\n") + (chosen.length > 5 ? `\n…and ${chosen.length - 5} more` : "");
  const confirmed = await window.__TAURI__.dialog.ask(
    `Are you sure you want to delete ${plural(chosen.length, "conversation")}?\n\n${names}\n\nThis also deletes any files attached in them, and can't be undone.`,
    { title: "Delete conversations", kind: "warning", okLabel: "Delete", cancelLabel: "Cancel" }
  );
  if (!confirmed) return;
  for (const conv of chosen) {
    try {
      await storage.deleteConversation(conv);
    } catch (err) {
      showError(`Couldn't delete "${conv.title}": ${err.message}`);
    }
  }
  chatState.selectingThreads = false;
  selectedThreads.clear();
  if (chosen.some((c) => c.id === chatState.conversation.id)) {
    const saved = await storage.listConversations();
    await showConversation(saved[0] ?? makeNewThread());
  } else {
    renderSidebar();
  }
});

el.selectSources.addEventListener("click", () => {
  chatState.selectingSources = true;
  selectedSources.clear();
  renderSources();
  refreshLines();
});
$("source-select-cancel").addEventListener("click", () => {
  chatState.selectingSources = false;
  selectedSources.clear();
  renderSources();
  refreshLines();
});
$("source-select-all").addEventListener("click", () => {
  for (const doc of documentsIn(chatState.conversation)) selectedSources.add(doc.id);
  renderSources();
});
$("source-select-delete").addEventListener("click", () => {
  if (selectedSources.size > 0) removeSources([...selectedSources]);
});

// Delete sources from this thread: the files, their links, and message-box references.
// Answers that cited them keep their words, but those citations stop being clickable.
export async function removeSources(ids) {
  if (chatState.isWaiting) return;
  const docsToGo = documentsIn(chatState.conversation).filter((d) => ids.includes(d.id));
  if (docsToGo.length === 0) return;
  const names = docsToGo.slice(0, 5).map((d) => `• ${d.name}`).join("\n") + (docsToGo.length > 5 ? `\n…and ${docsToGo.length - 5} more` : "");
  const confirmed = await window.__TAURI__.dialog.ask(
    `Are you sure you want to delete ${plural(docsToGo.length, "source")} from this conversation?\n\n${names}\n\n` +
      "Answers that cited them keep their text, but those citations will no longer link. This can't be undone.",
    { title: "Delete sources", kind: "warning", okLabel: "Delete", cancelLabel: "Cancel" }
  );
  if (!confirmed) return;

  const gone = new Set(docsToGo.map((d) => d.id));
  chatState.conversation.messages.forEach((msg, i) => {
    if (msg.role === "event") {
      msg.attachments = msg.attachments.filter((a) => !gone.has(a.id));
      // An event with no documents left disappears, so links to it go too.
      if (msg.attachments.length === 0) chatState.conversation.links = chatState.conversation.links.filter((l) => l.a !== `m${i}` && l.b !== `m${i}`);
    }
    if (msg.attachment && gone.has(msg.attachment.id)) {
      chatState.conversation.links = chatState.conversation.links.filter((l) => l.a !== `m${i}d` && l.b !== `m${i}d`);
      delete msg.attachment;
    }
  });
  chatState.conversation.links = chatState.conversation.links.filter((l) => ![l.a, l.b].some((id) => gone.has(id.slice(2)) && id.startsWith("s:")));
  chatState.conversation.composerRefs = chatState.conversation.composerRefs.filter((id) => !gone.has(id));
  await storage.saveConversation(chatState.conversation, { keepTimestamp: true });

  for (const id of gone) {
    try {
      await storage.deleteDocument(id);
    } catch {
      // Already gone from disk; nothing else to do.
    }
    delete docs[id];
    selectedSources.delete(id);
  }
  if (gone.has(chatState.review.docId)) chatState.review = { docId: null, key: null, anchor: null };
  pinned.clear();
  chatState.selectingSources = false;
  render({ keepScroll: true });
  showToast(`Deleted ${plural(gone.size, "source")}`);
}
