// sidebar.js — The sidebar: past conversations (search, groups by date), the rail, and the drawer on narrow windows.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import { icons } from "../icons.js";
import { chatState, selectedThreads } from "./state.js";
import { $, el } from "./elements.js";
import { textSpan, plural } from "./format.js";
import { startRenaming, renameBox, confirmDelete } from "./rename-delete.js";
import { toggleIn, checkMark } from "./select.js";
import { makeNewThread, showConversation } from "./start.js";

let searchText = "";      // what's typed in "Search conversations"

// ---------- Sidebar (past threads) ----------
export async function renderSidebar() {
  const all = await storage.listConversations();
  el.selectThreads.hidden = chatState.selectingThreads || all.length === 0;
  el.threadSelectBar.hidden = !chatState.selectingThreads;
  el.threadSelectCount.textContent = `${selectedThreads.size} selected`;

  let saved = all;
  if (searchText) {
    const q = searchText.toLowerCase();
    saved = all.filter((c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.text?.toLowerCase().includes(q)));
  }

  el.history.innerHTML = "";
  for (const group of groupByDate(saved)) {
    const section = document.createElement("div");
    section.className = "history-group";
    section.append(textSpan(group.label, "history-label"));
    const items = document.createElement("div");
    items.className = "history-items";
    for (const conv of group.items) items.append(historyItem(conv));
    section.append(items);
    el.history.append(section);
  }
  if (saved.length === 0 && searchText) el.history.append(textSpan("No conversations match.", "history-empty"));
}

function historyItem(conv) {
  const item = document.createElement("div");
  item.className = "history-item" + (conv.id === chatState.conversation.id ? " is-active" : "");
  item.append(textSpan("", "history-node"));
  if (chatState.selectingThreads) item.classList.toggle("is-selected", selectedThreads.has(conv.id));

  if (conv.id === chatState.renamingId) {
    item.append(renameBox(conv));
    return item;
  }

  const open = document.createElement("button");
  open.type = "button";
  open.className = "history-open";
  const talk = conv.messages.filter((m) => m.role === "user" || m.role === "assistant").length;
  const sourceCount = documentsIn(conv).length;
  const meta = plural(talk, "message") + (sourceCount ? ` · ${plural(sourceCount, "source")}` : "");
  open.append(textSpan(conv.title, "history-title"), textSpan(meta, "history-meta"));
  open.onclick = () => {
    if (chatState.selectingThreads) return toggleIn(selectedThreads, conv.id, renderSidebar);
    if (!chatState.isWaiting && conv.id !== chatState.conversation.id) showConversation(conv);
  };
  if (chatState.selectingThreads) {
    item.append(open, checkMark(selectedThreads.has(conv.id)));
    return item;
  }

  const actions = document.createElement("div");
  actions.className = "history-actions";
  actions.append(
    actionButton(icons.pencil(13), "Rename conversation", () => startRenaming(conv)),
    actionButton(icons.x(14), "Delete conversation", () => confirmDelete(conv))
  );
  item.append(open, actions);
  return item;
}

export function actionButton(svg, title, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "history-action";
  button.title = title;
  button.innerHTML = svg;
  button.onclick = onClick;
  return button;
}

// Today / This week / Earlier, by when each thread last changed.
function groupByDate(list) {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const weekAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;
  const groups = [
    { label: "Today", items: [] },
    { label: "This week", items: [] },
    { label: "Earlier", items: [] },
  ];
  for (const conv of list) {
    const t = new Date(conv.updatedAt).getTime();
    groups[t >= startOfToday ? 0 : t >= weekAgo ? 1 : 2].items.push(conv);
  }
  return groups.filter((g) => g.items.length > 0);
}

el.search.addEventListener("input", () => {
  searchText = el.search.value.trim();
  renderSidebar();
});

function newThread() {
  if (chatState.isWaiting) return;
  showConversation(makeNewThread());
  el.input.focus();
}
el.newThread.addEventListener("click", newThread);
$("rail-new").addEventListener("click", newThread);

// With the list folded, the rail's buttons slide the full list out over the page.
function openDrawer(focusSearch) {
  document.body.classList.add("drawer-open");
  if (focusSearch) el.search.focus();
}
export function closeDrawer() {
  document.body.classList.remove("drawer-open");
}
$("rail-history").addEventListener("click", () => openDrawer(false));
$("rail-search").addEventListener("click", () => openDrawer(true));
$("drawer-backdrop").addEventListener("click", closeDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeDrawer();
});
