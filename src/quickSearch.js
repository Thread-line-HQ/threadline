// quickSearch.js — the quick search panel (⌘K on a Mac, Ctrl+K elsewhere, or the Search button).
//
// It only finds and opens things; it never creates or changes anything. What it can find comes
// from the screens that own it: signals-ui.js gives the Signals views, the Threads and the
// records the Threads cite; app.js gives the titles of the Trace conversations (in the Mac app).
// A screen file: no engine imports (AGENTS.md), and no people's names.

import { icons } from "./icons.js";

const MAX_RESULTS = 12;   // shown for a query
const FIRST_RESULTS = 9;  // shown before anything is typed
const KIND_ICON = { View: "layoutDashboard", Thread: "fileText", Record: "archive", Conversation: "messageSquare" };

/**
 * The results for a query, best first: the label starts with it, then the label contains it,
 * then the secondary text (or the kind) contains it. At most 12, never the same item twice.
 * @param {Array<{key: string, kind: string, label: string, sub?: string}>} items  In the order to show ties.
 * @param {string} query
 */
export function rankResults(items, query) {
  const seen = new Set();
  const unique = items.filter((it) => !seen.has(it.key) && seen.add(it.key));
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return unique.slice(0, FIRST_RESULTS);
  return unique
    .map((it, i) => {
      const label = it.label.toLowerCase();
      const rest = `${it.sub ?? ""} ${it.kind}`.toLowerCase();
      const score = label.startsWith(q) ? 0 : label.includes(q) ? 1 : rest.includes(q) ? 2 : null;
      return { it, i, score };
    })
    .filter((x) => x.score !== null)
    .sort((a, b) => a.score - b.score || a.i - b.i)
    .slice(0, MAX_RESULTS)
    .map((x) => x.it);
}

/** ⌘K on a Mac, Ctrl+K elsewhere. Key events with no `key` (some autofill events) don't count. */
export function isSearchShortcut(event, mac) {
  if (!event?.key) return false;
  return event.key.toLowerCase() === "k" && Boolean(mac ? event.metaKey : event.ctrlKey) && !event.altKey && !event.shiftKey;
}

// ---------- The panel ----------
const sources = [];     // functions that return items (each may be async)
let items = [];         // the results showing
let active = 0;         // the highlighted result
let opener = null;      // what had focus before the panel opened, to go back to
let panel = null;       // { root, input, list, cancel, button }
let emptyHint = "";
const MAC = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || globalThis.navigator?.userAgent || "");

/**
 * Add a list of things the panel can find. `source` returns items: { key, kind, label, sub, run }.
 * `nouns` name them for the box's placeholder ("views", "Threads"…), so it only offers what is there.
 */
export function addSearchSource(source, nouns = []) {
  sources.push(source);
  words.push(...nouns);
  if (panel) describe();
}
const words = [];
function describe() {
  const list = words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0] ?? "the app";
  panel.input.placeholder = `Search ${list}`;
  panel.button.title = `Search ${list} (${MAC ? "⌘K" : "Ctrl+K"})`;
}

/**
 * Set up the panel and the Search button once. The button goes in the app bar (the Mac app) or,
 * without one (the web build), at the start of the Signals toolbar's last group.
 * @param {{hint?: () => string}} options  hint: the line shown when nothing matches.
 */
export function initQuickSearch({ hint } = {}) {
  if (panel) return;
  emptyHint = hint ?? (() => "No matches. Try a view name such as Activity, or part of a Thread's title.");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tl-search-button";
  button.setAttribute("aria-label", `Search (${MAC ? "Command K" : "Control K"})`);
  button.innerHTML = `${icons.search(15)}<span class="tl-search-button-label">Search</span><kbd class="tl-search-kbd">${MAC ? "⌘K" : "Ctrl K"}</kbd>`;
  const bar = document.querySelector(".app-bar");
  if (bar) bar.insertBefore(button, bar.querySelector(".app-theme"));
  else document.querySelector(".signals-group-system")?.prepend(button);

  const root = document.createElement("div");
  root.className = "tl-search";
  root.hidden = true;
  root.innerHTML = `
    <div class="tl-search-panel" role="dialog" aria-modal="true" aria-label="Quick search">
      <div class="tl-search-in">
        <span class="tl-search-icon">${icons.search(18)}</span>
        <input class="tl-search-input" type="text" role="combobox" aria-expanded="true" aria-controls="tl-search-list"
          aria-autocomplete="list" aria-label="Search" autocomplete="off" spellcheck="false"
          placeholder="Search" />
        <kbd class="tl-search-esc">Esc</kbd>
        <button class="tl-search-cancel" type="button">Cancel</button>
      </div>
      <div id="tl-search-list" class="tl-search-list" role="listbox" aria-label="Results"></div>
      <div class="tl-search-foot" aria-hidden="true">
        <span>${icons.arrowUpDown(14)}Move</span><span>${icons.cornerDownLeft(14)}Open</span><span>Esc Close</span>
      </div>
    </div>`;
  document.body.append(root);
  panel = { root, button, input: root.querySelector(".tl-search-input"), list: root.querySelector(".tl-search-list"), cancel: root.querySelector(".tl-search-cancel") };

  button.addEventListener("click", () => openSearch());
  panel.cancel.addEventListener("click", () => closeSearch());
  // A click on the dimmed backdrop closes; a click inside the panel never takes focus from the box.
  root.addEventListener("click", (e) => { if (e.target === root) closeSearch(); });
  root.addEventListener("mousedown", (e) => {
    if (e.target.closest(".tl-search-panel") && !e.target.closest(".tl-search-input, .tl-search-cancel")) e.preventDefault();
  });
  panel.list.addEventListener("click", (e) => {
    const option = e.target.closest("[data-index]");
    if (option) runResult(Number(option.dataset.index));
  });
  panel.list.addEventListener("mousemove", (e) => {
    const option = e.target.closest("[data-index]");
    if (option && Number(option.dataset.index) !== active) setActive(Number(option.dataset.index), false);
  });
  panel.input.addEventListener("input", () => refresh());
  describe();
  document.addEventListener("keydown", onKey, true);
}

function onKey(e) {
  if (!panel || !e.key) return;
  if (isSearchShortcut(e, MAC)) {
    e.preventDefault();
    e.stopPropagation();
    return panel.root.hidden ? openSearch() : closeSearch();
  }
  if (panel.root.hidden) return;
  // While the panel is open, its keys stay in it.
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation(); // Escape closes the panel, not whatever is under it
    closeSearch();
  } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (items.length) setActive((active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
  } else if (e.key === "Enter" && document.activeElement === panel.input) {
    e.preventDefault();
    runResult(active);
  } else if (e.key === "Tab") {
    // Focus stays in the box (and its Cancel button, when it shows on a narrow window).
    e.preventDefault();
    const cancelShows = panel.cancel.getClientRects().length > 0;
    (cancelShows && document.activeElement === panel.input ? panel.cancel : panel.input).focus();
  }
}

/** Open the panel, empty, with the first few things to go to. */
export async function openSearch() {
  if (!panel || !panel.root.hidden) return;
  opener = document.activeElement;
  panel.root.hidden = false;
  document.documentElement.classList.add("tl-search-lock");
  panel.input.value = "";
  panel.input.focus();
  await refresh();
}

/** Close the panel; focus goes back to what had it (or the Search button), unless `restore` is false. */
export function closeSearch(restore = true) {
  if (!panel || panel.root.hidden) return;
  panel.root.hidden = true;
  document.documentElement.classList.remove("tl-search-lock");
  if (restore) {
    const back = opener && document.contains(opener) && opener !== document.body ? opener : panel.button;
    back?.focus();
  }
}

let refreshing = 0;
async function refresh() {
  const ticket = ++refreshing;
  const lists = await Promise.all(sources.map(async (source) => {
    try {
      return (await source()) ?? [];
    } catch {
      return []; // one list failing never empties the others
    }
  }));
  if (ticket !== refreshing || panel.root.hidden) return; // a newer keystroke won
  items = rankResults(lists.flat(), panel.input.value);
  active = 0;
  draw();
}

function draw() {
  const { list, input } = panel;
  list.innerHTML = "";
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "tl-search-empty";
    empty.textContent = emptyHint();
    list.append(empty);
    input.removeAttribute("aria-activedescendant");
    return;
  }
  items.forEach((it, i) => {
    const option = document.createElement("div");
    option.className = "tl-search-option";
    option.id = `tl-search-opt-${i}`;
    option.dataset.index = String(i);
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(i === active));
    const glyph = document.createElement("span");
    glyph.className = "tl-search-option-icon";
    glyph.innerHTML = icons[KIND_ICON[it.kind] ?? "search"](17); // our own SVG
    const words = document.createElement("span");
    words.className = "tl-search-option-words";
    const label = document.createElement("span");
    label.className = "tl-search-option-label";
    label.textContent = it.label; // titles and records are text, never HTML
    words.append(label);
    if (it.sub) {
      const sub = document.createElement("span");
      sub.className = "tl-search-option-sub";
      sub.textContent = it.sub;
      words.append(sub);
    }
    const kind = document.createElement("span");
    kind.className = "tl-search-option-kind";
    kind.textContent = it.kind;
    option.append(glyph, words, kind);
    list.append(option);
  });
  setActive(active);
}

function setActive(i, scroll = true) {
  active = i;
  for (const option of panel.list.querySelectorAll("[data-index]")) option.setAttribute("aria-selected", String(Number(option.dataset.index) === i));
  const current = panel.list.querySelector(`#tl-search-opt-${i}`);
  if (current) {
    panel.input.setAttribute("aria-activedescendant", current.id);
    if (scroll) current.scrollIntoView({ block: "nearest" });
  }
}

async function runResult(i) {
  const it = items[i];
  if (!it) return;
  closeSearch(false);
  try {
    await it.run(); // each result moves focus to the heading of what it opened
  } catch {
    panel.button.focus();
  }
}
