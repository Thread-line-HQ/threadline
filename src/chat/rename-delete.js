// rename-delete.js — Renaming a conversation and deleting one.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "../storage.js";
import { chatState } from "./state.js";
import { renderHeader } from "./header.js";
import { renderSidebar } from "./sidebar.js";
import { makeNewThread, showConversation } from "./start.js";
import { showError } from "./thread.js";

// ---------- Renaming a thread ----------
export function startRenaming(conv) {
  chatState.renamingId = conv.id;
  renderSidebar();
}

// A text box in place of the title: Enter (or clicking away) saves, Escape cancels.
export function renameBox(conv) {
  const box = document.createElement("input");
  box.className = "rename-box";
  box.value = conv.title;
  let finished = false;

  const finish = async (save) => {
    if (finished) return; // Enter and "clicking away" can both fire; only act once
    finished = true;
    chatState.renamingId = null;
    const newTitle = box.value.trim();
    if (save && newTitle && newTitle !== conv.title) {
      // If it's the thread on screen, rename that copy (it has the latest messages).
      const target = conv.id === chatState.conversation.id ? chatState.conversation : conv;
      target.title = newTitle.slice(0, 80);
      await storage.saveConversation(target, { keepTimestamp: true });
    }
    renderSidebar();
    renderHeader();
  };

  box.onkeydown = (event) => {
    event.stopPropagation(); // Escape here cancels the rename, not the drawer
    if (event.key === "Enter") finish(true);
    if (event.key === "Escape") finish(false);
  };
  box.onblur = () => finish(true);
  setTimeout(() => {
    box.focus();
    box.select();
  });
  return box;
}

// ---------- Deleting a conversation ----------
// A native "Are you sure?" pop-up first, so one stray click can't lose a conversation.
export async function confirmDelete(conv) {
  if (chatState.isWaiting) return;
  const confirmed = await window.__TAURI__.dialog.ask(
    `Are you sure you want to delete "${conv.title}"?\n\nThis also deletes any files attached in it, and can't be undone.`,
    { title: "Delete conversation", kind: "warning", okLabel: "Delete", cancelLabel: "Cancel" }
  );
  if (!confirmed) return;
  try {
    await storage.deleteConversation(conv);
  } catch (err) {
    showError(`Couldn't delete that conversation: ${err.message}`);
    return;
  }
  // If we just deleted the thread on screen, show the next most recent one (or a new one).
  if (conv.id === chatState.conversation.id) {
    const saved = await storage.listConversations();
    await showConversation(saved[0] ?? makeNewThread());
  } else {
    renderSidebar();
  }
}
