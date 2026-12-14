// signals-page.js — Drawing the Signals page: the toolbar, the Thread list on the left, the digest panel and the badge.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { lifecycleOverview, digestKinds } from "./signals-lifecycle-text.js";
import { current, rejectionCounts } from "./threads.js";
import { SIGNALS_CONFIG } from "./config.js";
import { alertVolume, buildDigest } from "./notify.js";
import { confidenceText, byPriority } from "./recurrence.js";
import {
  contextLine, titleLine, updatedNote, statusPill, confidenceMeter, occasionMarks,
} from "./signals-parts.js";
import { headerActions } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { $, text, plural } from "./signals-helpers.js";
import { renderViewSwitch, keepSearchFocus, renderSideNav } from "./signals-nav.js";
import { renderDetail, markOutline, openThread } from "./signals-thread.js";
import { hideTip } from "./signals-tips.js";
import { placeTour } from "./signals-tour.js";
import { tracedTag } from "./signals-trace.js";
import { renderActivity } from "./signals-view-activity.js";
import { renderHelp } from "./signals-view-help.js";
import { renderOverview } from "./signals-view-overview.js";

// ---------- Drawing ----------
export function renderSignals() {
  hideTip(); // the "i" it belonged to is about to be redrawn
  if (sigState.tourAt >= 0) queueMicrotask(placeTour); // keep the tour's outline on the redrawn part
  $("signals-check").disabled = sigState.busy;
  $("signals-check").textContent = sigState.busy ? "Checking…" : "Check now";
  const volume = alertVolume(sigState.alertState);
  $("signals-volume").textContent = `This week: ${plural(volume.flags, "flag")} · ${plural(volume.digest, "digest item")}`;
  $("signals-volume").title = "Alert volume: flags raised and digest items in the last 7 days";
  $("signals-digest").classList.toggle("is-active", sigState.showingDigest);
  $("signals-digest").setAttribute("aria-pressed", String(sigState.showingDigest));
  renderViewSwitch();
  renderSideNav();
  // Overview, Activity and Help fill the page; Threads is the list beside the Thread page.
  const fullPage = ["overview", "activity", "help"].includes(sigState.view) && !sigState.showingDigest;
  $("signals-overview").hidden = !fullPage;
  document.querySelector(".signals-body").hidden = fullPage;
  if (fullPage) {
    ({ overview: renderOverview, activity: renderActivity, help: renderHelp })[sigState.view]();
    settleIn($("signals-overview"));
    return;
  }
  // On a phone-sized window the list and the Thread page take turns (styles.css): this says which.
  document.querySelector(".signals-body").classList.toggle("has-selection", sigState.showingDigest || sigState.threads.some((t) => t.id === sigState.selectedId));
  renderList();
  renderTuning();
  renderDetail();
  markOutline();
  settleIn($("signals-detail"));
}

// A light fade, and the content rising in one part after another, when what you're looking at
// changes (another view or another Thread), not on every redraw. styles.css turns it off under
// reduced motion.
let shownKey = null;
function settleIn(box) {
  keepSearchFocus();
  const key = sigState.showingDigest ? "digest" : sigState.view === "threads" ? `threads:${sigState.selectedId ?? ""}` : sigState.view;
  if (key === shownKey) return;
  shownKey = key;
  box.classList.remove("tl-view-in");
  void box.offsetWidth; // restart the fade
  box.classList.add("tl-view-in");
  [...box.children].filter((c) => !c.classList.contains("tp-outline")).slice(0, 8).forEach((c, i) => {
    c.style.setProperty("--tl-i", i);
    c.classList.add("tl-rise");
    c.addEventListener("animationend", () => c.classList.remove("tl-rise"), { once: true });
  });
}

function renderList() {
  const list = $("signals-threads");
  list.innerHTML = "";
  if (sigState.threads.length === 0) {
    list.append(text("p", "signals-empty",
      "No Threads yet. Add record files to the incoming folder and press Check now, or run the benchmark packs."));
    return;
  }
  // Threads seen on more occasions (10+, 50+, 70+) come first; otherwise newest first.
  for (const t of byPriority(sigState.threads, SIGNALS_CONFIG.recurrenceEvery)) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "signals-row" + (t.id === sigState.selectedId ? " is-selected" : "");
    const facts = document.createElement("span");
    facts.className = "signals-row-facts";
    facts.append(statusPill(t.status), confidenceMeter(current(t).steps.pattern.confidence), occasionMarks(t.windows.length));
    const yours = yourMove(t);
    if (yours) facts.append(yours);
    const traced = tracedTag(t);
    if (traced) facts.append(traced);
    row.append(contextLine(t.domain, t.location), titleLine(t.pattern_type, "span"), facts, updatedNote(t.updated_at));
    row.onclick = () => openThread(t.id);
    list.append(row);
  }
}

// "Not confirmed" reasons per pattern type, for tuning trigger thresholds later.
function renderTuning() {
  const box = $("signals-tuning");
  box.innerHTML = "";
  const counts = rejectionCounts(sigState.threads);
  const types = Object.keys(counts);
  if (types.length === 0) return;
  box.append(text("div", "signals-tuning-title", "Not confirmed, by pattern type"));
  for (const type of types) {
    const c = counts[type];
    const row = text("div", "signals-tuning-row", `${type}: ${c["Doesn't match what I see"]} doesn't match · ${c["Not a real pattern"]} not a real pattern`);
    row.title = c.reasons.join("\n");
    box.append(row);
  }
}

// "Needs your review": a small blue tag on a Thread this role can act on now (signalsData.js decides).
export function yourMove(thread) {
  // Only the main move counts (send, confirm, choose…); adding context is always open, so it doesn't.
  if (!thread || !headerActions(thread, sigState.role).actions.some((a) => a.primary)) return null;
  const tag = text("span", "tag your-move-tag", "Needs your review");
  tag.title = `Someone with the ${sigState.role} role can act on this Thread now.`;
  return tag;
}

// ---------- Digest (the default way Threads are shared) ----------
export function renderDigest() {
  const box = document.createElement("section");
  box.className = "digest";
  box.append(text("div", "card-kicker", "Digest"));
  const groups = buildDigest(sigState.threads, sigState.alertState);
  const late = lifecycleOverview(sigState.threads, new Date(), SIGNALS_CONFIG.waitingTooLongDays ?? 7).waiting;
  if (groups.length === 0 && late.length === 0) {
    box.append(text("p", "brief-small", "Nothing new since the last digest."));
    return box;
  }
  if (groups.length === 0) box.append(text("p", "brief-small", "Nothing new since the last digest."));
  for (const { domain, items } of groups) {
    box.append(text("h4", "", domain));
    for (const { thread, kinds, over_cap, safety, flagged } of items) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "digest-row";
      row.append(
        text("span", "", `${thread.pattern_type} · ${thread.location}`),
        text("span", "brief-small", ` ${digestKinds(kinds)} · ${confidenceText(thread, SIGNALS_CONFIG.recurrenceEvery)} · ${thread.status}${safety ? ` · safety-relevant condition in the new records${flagged ? " (flagged)" : ""}` : ""}${over_cap ? " · over today's flag limit" : ""}`),
      );
      row.onclick = () => {
        sigState.selectedId = thread.id;
        sigState.showingDigest = false;
        renderSignals();
      };
      box.append(row);
    }
  }
  // Open Threads waiting too long for the next step (signals-lifecycle-text.js). Counted by code.
  if (late.length) {
    box.append(text("h4", "", `Waiting ${SIGNALS_CONFIG.waitingTooLongDays ?? 7} days or more`));
    for (const w of late) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "digest-row";
      row.append(text("span", "", `${w.title} · ${w.location}`), text("span", "brief-small", ` ${w.days} days in ${w.status}, waiting for ${w.who}`));
      row.onclick = () => {
        sigState.selectedId = w.id;
        sigState.showingDigest = false;
        renderSignals();
      };
      box.append(row);
    }
  }
  return box;
}

// ---------- Badge on the Signals mode button ----------
// app.js calls this each time it redraws the mode switch.
export function updateBadge() {
  const waiting = sigState.threads.filter((t) => t.status === "Flagged").length;
  for (const badge of document.querySelectorAll('.mode-option[data-mode="signals"] .mode-badge')) {
    badge.hidden = waiting === 0;
    badge.textContent = String(waiting);
    badge.title = `${plural(waiting, "flagged Thread")} waiting for review`;
  }
}
