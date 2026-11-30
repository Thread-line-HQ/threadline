// layout.js — The page layout: which pane shows on the right, and folding the sidebar.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { chatState } from "./state.js";
import { $ } from "./elements.js";
import { scheduleLines } from "./hover-lines.js";
import { oldMode, readSetting, saveSetting } from "./settings.js";
import { closeDrawer } from "./sidebar.js";
import { toggleSources } from "./sources.js";

let sidebarFolded = readSetting("sidebarFolded", oldMode === "focus");      // the list folded into the rail
// What the right side of the chat shows: the cited document, Sources, or nothing (then each
// answer's quotes sit beside it, as Focus mode did).
const pane = () => (chatState.docOpen ? "document" : chatState.sourcesOpen ? "sources" : "none");

// The body's data attributes say what shows (styles.css): the place, the folded list, the pane.
export function applyLayout() {
  document.body.dataset.place = chatState.place;
  document.body.dataset.sidebar = sidebarFolded ? "folded" : "open";
  document.body.dataset.pane = pane();
  // One fold button for both places: Trace's list of conversations, or the Signals sidebar.
  const fold = $("toggle-sidebar");
  fold.setAttribute("aria-pressed", String(!sidebarFolded));
  const what = chatState.place === "signals" ? "the sidebar" : "the list of conversations";
  fold.title = `${sidebarFolded ? "Show" : "Hide"} ${what}`;
  fold.setAttribute("aria-label", fold.title);
}
function toggleSidebar() {
  sidebarFolded = !sidebarFolded;
  saveSetting("sidebarFolded", sidebarFolded);
  closeDrawer();
  applyLayout();
  scheduleLines();
}
$("toggle-sidebar").addEventListener("click", toggleSidebar);
$("review-close").addEventListener("click", () => {
  chatState.sourcesOpen = false; // toggleSources() below turns it back on
  toggleSources();
});
