// signals-view-activity.js — The Activity view: what people and Threadline did, newest first.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { plainTimes } from "./signalsFormat.js";
import { titleLine, statusPill } from "./signals-parts.js";
import { dayOfAction } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { $, text, timeOfDay } from "./signals-helpers.js";
import { renderSignals } from "./signals-page.js";
import { section } from "./signals-thread.js";
import { traceTitle } from "./signals-trace.js";
import { openThreadFromOverview } from "./signals-view-overview.js";

let activityWho = ""; // the Activity view: "" (everyone), "people" or "threadline"

// ---------- Activity: everything that happened to every Thread, newest first ----------
// Straight from each Thread's own history (threads.js writes it): who acted (a role, never a
// name, or Threadline), what the status was, and the note. Nothing is summarised or counted.
const ACTIVITY_WHO = [["", "Everyone"], ["people", "People"], ["threadline", "Threadline"]];
export function renderActivity() {
  const box = $("signals-overview");
  box.innerHTML = "";
  // Each Thread's own history, plus the Trace conversations started from a Thread ("In Trace").
  const started = sigState.traces.filter((c) => c.fromThread).flatMap((c) => {
    const thread = sigState.threads.find((t) => t.id === c.fromThread);
    return thread ? [{ time: c.createdAt, by: "Trace", trace: c, thread, note: `Conversation started in Trace: “${traceTitle(c)}”` }] : [];
  });
  const all = [...sigState.threads.flatMap((t) => (t.history ?? []).map((h) => ({ ...h, thread: t }))), ...started]
    .sort((a, b) => String(b.time).localeCompare(String(a.time)));
  const shown = all.filter((h) => !activityWho || (activityWho === "threadline") === (h.by === "Threadline"));

  const head = document.createElement("div");
  head.className = "ov-head";
  const titles = document.createElement("div");
  titles.append(text("div", "meta-context", "Activity"), titleLine("What happened, and who did it", "h2"));
  head.append(titles);
  box.append(head, text("p", "brief-small", "Every step on every Thread, newest first, from each Thread's own history, with the Trace conversations started from a Thread. People are shown by their role, never by name."));

  const who = document.createElement("div");
  who.className = "mode-switch ov-who";
  who.setAttribute("role", "tablist");
  who.setAttribute("aria-label", "Whose activity");
  for (const [id, label] of ACTIVITY_WHO) {
    const b = text("button", "mode-option", label);
    b.type = "button";
    b.dataset.focus = `activity-who-${id || "all"}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(activityWho === id));
    b.onclick = () => {
      activityWho = id;
      renderSignals();
      $("signals-overview").querySelector(`[data-focus="${b.dataset.focus}"]`)?.focus();
    };
    who.append(b);
  }

  const list = document.createElement("div");
  list.className = "act-list";
  if (shown.length === 0) list.append(text("p", "brief-small", all.length ? "Nothing here for this filter." : "No activity yet."));
  let day = "";
  for (const h of shown) {
    const d = dayOfAction(h.time);
    if (d !== day) {
      day = d;
      list.append(text("h3", "act-day", d || "Date not recorded"));
    }
    const row = document.createElement("div");
    row.className = `act-row${h.by === "Threadline" ? " is-threadline" : ""}`;
    const top = document.createElement("div");
    top.className = "act-top";
    top.append(text("span", "act-who", h.by === "Threadline" ? "Threadline" : h.by));
    if (h.status) top.append(statusPill(h.status));
    if (h.from_trace) top.append(text("span", "tag traced-tag", "From Trace"));
    top.append(text("span", "act-when", timeOfDay(h.time)));
    const open = text("button", "text-button act-thread", `${h.thread.pattern_type} · ${h.thread.location}`);
    open.type = "button";
    open.title = "Open this Thread";
    open.onclick = () => openThreadFromOverview(h.thread.id);
    const note = h.from_trace ? `${h.note ?? "Added context"}, brought back from Trace: “${h.from_trace.title}”` : h.note ?? "";
    row.append(top, open, text("p", "act-note", plainTimes(note)));
    row.classList.add("is-openable");
    row.onclick = (e) => { if (!e.target.closest("button, a") && !getSelection()?.toString()) openThreadFromOverview(h.thread.id); };
    list.append(row);
  }
  box.append(section("act-section", "", "", who, list));
}
