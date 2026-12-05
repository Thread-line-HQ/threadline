// signals-nav.js — Moving around the Signals screen: the view switch, the side navigation and quick search (⌘K).
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { statusLabel } from "./signalsFormat.js";
import { recordDetails } from "./signalsMap.js";
import { icons } from "./icons.js";
import { sigState } from "./signals-state.js";
import { $, text, plural, saveSetting } from "./signals-helpers.js";
import { renderSignals, yourMove } from "./signals-page.js";
import { showStep, openThread } from "./signals-thread.js";
import { showView } from "./signals-tour.js";

// ---------- Overview (spec section 2; every number is counted in signalsOverview.js) ----------
export const WORDS_UI = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const SIGNALS_VIEWS = [["overview", "Overview"], ["threads", "Threads"], ["activity", "Activity"], ["help", "Help"]];

// Which view is current. The digest is drawn in the Threads pane, so while it shows, Threads is.
const currentView = () => (sigState.showingDigest ? "threads" : sigState.view);

// The Overview | Threads switch in the toolbar. They navigate, so they are flat.
export function renderViewSwitch() {
  const box = $("signals-views");
  box.innerHTML = "";
  const here = currentView();
  for (const [id, label] of SIGNALS_VIEWS) {
    const b = text("button", "mode-option", label);
    b.type = "button";
    b.dataset.focus = `signals-view-${id}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(here === id));
    b.onclick = () => {
      const changed = sigState.view !== id || sigState.showingDigest;
      sigState.showingDigest = false; // a tab always leaves the digest
      sigState.view = id;
      saveSetting("signalsView", id);
      renderSignals();
      // A different view starts at its top, not where the last one was scrolled to.
      if (changed) for (const el of [$("signals-overview"), $("signals-detail"), $("signals")]) el.scrollTop = 0;
      box.querySelector(`[data-focus="signals-view-${id}"]`)?.focus();
    };
    box.append(b);
  }
}

// ---------- Quick search (quickSearch.js): what Signals offers it ----------
// The four views, every Thread, and the records the Threads cite. Each result opens in place and
// puts focus on the heading of what it opened. Nothing here changes a Thread.
export function signalsSearchItems() {
  const out = SIGNALS_VIEWS.map(([id, label]) => ({
    key: `view:${id}`, kind: "View", label, sub: "Signals",
    run: () => openFromSearch(() => showView(id), id === "threads" ? "#signals-detail .meta-title, .signals-row" : "#signals-overview :is(h1, h2, h3)"),
  }));
  for (const t of sigState.threads) {
    out.push({
      key: `thread:${t.id}`, kind: "Thread", label: t.pattern_type, sub: [t.domain, t.location, statusLabel(t.status)].filter(Boolean).join(" · "),
      run: () => openFromSearch(() => openThreadFor(t.id), "#signals-detail .meta-title"),
    });
  }
  for (const t of sigState.threads) {
    for (const r of recordDetails(citedRecords(t), t, sigState.records, sigState.rules)) {
      if (!r.found) continue;
      out.push({
        key: `record:${r.source_id}`, kind: "Record", label: `${r.source_id} · ${r.kind}`,
        sub: [r.when, r.title || r.text.slice(0, 90), `in ${t.pattern_type}`].filter(Boolean).join(" · "),
        // A record opens its Thread at "Is it real?", where the records behind the pattern are.
        run: () => openFromSearch(() => { openThreadFor(t.id); showStep("real", false); }, "#tp-step-real-title"),
      });
    }
  }
  return out;
}
// Every record id a Thread cites: its time windows, and its findings at every step.
function citedRecords(thread) {
  const ids = new Set();
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== "object") return;
    for (const [k, v] of Object.entries(x)) {
      if (k === "source_id" && typeof v === "string") ids.add(v);
      else if (k === "source_ids" && Array.isArray(v)) v.forEach((s) => typeof s === "string" && ids.add(s));
      else walk(v);
    }
  };
  walk(thread.windows);
  walk(current(thread)?.steps);
  return [...ids];
}
export function searchHint() {
  // A record people would look up by number (a complaint or an incident, say), not an hourly flow row.
  const found = sigState.threads.flatMap((t) => recordDetails(citedRecords(t), t, sigState.records, sigState.rules)).filter((r) => r.found);
  const example = (found.find((r) => r.kind !== "Flow record") ?? found[0])?.source_id;
  return `No matches. Try a view name such as Activity, part of a Thread's title${example ? `, or a record number such as ${example}` : ""}.`;
}
function openThreadFor(id) {
  sigState.view = "threads";
  saveSetting("signalsView", sigState.view);
  openThread(id);
}
// From Trace, the bar's own Signals button switches places (app.js), then the result opens.
// Signals may redraw once more just after (app.js refreshes it on arrival), so the heading's
// focus is put back for a moment after the result opens.
let searchFocus = null; // { selector, until }
function openFromSearch(open, selector) {
  if (document.body.dataset.place === "chat") document.querySelector('.place-switch [data-mode="signals"]')?.click();
  open();
  searchFocus = { selector, until: performance.now() + 1500 };
  keepSearchFocus();
}
export function keepSearchFocus() {
  if (!searchFocus) return;
  if (performance.now() > searchFocus.until) {
    searchFocus = null;
    return;
  }
  const heading = [...document.querySelectorAll(searchFocus.selector)].find((el) => el.getClientRects().length);
  if (heading && document.activeElement !== heading) {
    if (!heading.matches("button, a, input, select, textarea")) heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
}

// ---------- The Signals sidebar (1100px and wider; styles.css hides the view switch there) ----------
// The same four views as the switch, plus Roles setup pinned to the bottom. Folding follows
// Trace's list (app.js: data-sidebar), so the sidebar folds into a rail of icons.
const SIDE_ICONS = { overview: "layoutDashboard", threads: "fileText", activity: "activity", help: "circleHelp" };
// Threads this role can act on now: the ones that show "Needs your review" (yourMove).
const actionableThreads = () => sigState.threads.filter((t) => yourMove(t)).length;
export function renderSideNav() {
  const nav = $("signals-nav");
  if (!nav) return;
  nav.innerHTML = "";
  const item = (id, label, iconName, onClick, extra) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tl-side-item";
    b.dataset.focus = `signals-nav-${id}`;
    b.title = label;
    const glyph = document.createElement("span");
    glyph.className = "tl-side-icon";
    glyph.innerHTML = icons[iconName](17); // our own SVG
    b.append(glyph, text("span", "tl-side-label", label));
    if (extra) b.append(extra);
    b.onclick = onClick;
    return b;
  };
  const here = currentView();
  for (const [id, label] of SIGNALS_VIEWS) {
    let badge = null;
    if (id === "threads") {
      const n = actionableThreads();
      if (n) {
        badge = text("span", "tl-side-badge", String(n));
        badge.setAttribute("aria-label", `${plural(n, "Thread")} you can act on now`);
        badge.title = `${plural(n, "Thread")} you can act on now, as ${sigState.role}`;
      }
    }
    const b = item(id, label, SIDE_ICONS[id], () => {
      const changed = sigState.view !== id || sigState.showingDigest;
      sigState.showingDigest = false;
      sigState.view = id;
      saveSetting("signalsView", id);
      renderSignals();
      if (changed) for (const el of [$("signals-overview"), $("signals-detail"), $("signals")]) el.scrollTop = 0;
      nav.querySelector(`[data-focus="signals-nav-${id}"]`)?.focus();
    }, badge);
    if (here === id) b.setAttribute("aria-current", "page");
    nav.append(b);
  }
  nav.append(text("div", "tl-side-fill", ""));
  // Roles setup: the same button as "Set up roles…" (it asks for the setup passcode).
  const setup = item("roles", "Roles setup", "users", () => $("signals-roles-setup").click());
  setup.classList.add("tl-side-roles");
  nav.append(setup);
}
