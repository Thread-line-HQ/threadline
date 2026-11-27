// signalsOverview.js — the Overview dashboard in Signals mode: what needs attention, at a glance.
//
// Spec: docs/specs/2026-11-12-signals-redesign.md, section 2. Every number here is counted by
// code from the Threads (status, windows, decision, outcome, the safety conditions code found)
// and the records. Nothing is taken from the model's wording.
//
// Plain code, no AI, no drawing: signals-ui.js draws what this returns.

import { isOpen, current } from "./threads.js";
import { byPriority } from "./recurrence.js";
import { flagsToday } from "./notify.js";
import { whenText } from "./signalsFormat.js";
import { chartData, metricsOf } from "./signalsData.js";

const DAY = 24 * 60 * 60 * 1000;
const STRIP_DAYS = 7;   // the strip shows a week...
const STRIP_MAX = 31;   // ...or the Threads' own range, up to a month
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// A calendar day as written in the records ("2026-09-20"), and moving by whole days.
const dayOf = (stamp) => stamp.slice(0, 10);
const addDays = (day, n) => new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) + n * DAY).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00Z`) - Date.parse(`${a}T00:00Z`)) / DAY);

// "Sep 16 to 22", or "Sep 26 to Oct 2" across months (the year only if it isn't this one).
function dayRange(first, last, now) {
  const a = whenText(first, now);
  const b = whenText(last, now);
  if (first === last) return a;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${a} to ${sameMonth ? b.replace(/^\w+ /, "") : b}`;
}

// When a Thread's occasions happened, in a few words: "Sep 20, 7 to 11 am", "Sep 20 and 22",
// "Sep 30 and Oct 2", or "Sep 20 to 24 (3 occasions)".
function occasionsText(windows, now) {
  if (windows.length === 0) return "";
  if (windows.length === 1) return whenText(windows[0], now);
  const days = [...new Set(windows.map((w) => dayOf(w.start)))].sort();
  if (days.length === 1) return whenText(days[0], now);
  if (days.length === 2) {
    const sameMonth = days[0].slice(0, 7) === days[1].slice(0, 7);
    const second = whenText(days[1], now);
    return `${whenText(days[0], now)} and ${sameMonth ? second.replace(/^\w+ /, "") : second}`;
  }
  return `${dayRange(days[0], days.at(-1), now)} (${plural(windows.length, "occasion")})`;
}

const hasSafety = (t) => (current(t)?.meta?.safety_conditions ?? []).length > 0;

// The small trend line for one Thread: its leading trigger metric by hour, per occasion.
function trendOf(thread, records, rules, now) {
  const [lead] = metricsOf(thread, rules);
  const chart = chartData(thread, records, rules, now);
  const label = lead ? `${lead.label}${lead.minutes ? ", minutes" : ""}` : "";
  const occasions = chart.occasions.map((o) => o.hours.map((h) => ({ value: h.value, crossed: h.crossed, inWindow: h.inWindow })));
  const text = occasions.length === 0
    ? "The flow records weren't found in the processed folder."
    : `${label}, by hour: ${chart.occasions.map((o) => `${o.day}: ${o.hours.map((h) => h.value).join(", ")}`).join("; ")}. Trigger ${chart.trigger.value}.`;
  return { label, trigger: chart.trigger?.value ?? null, max: chart.max, occasions, text, chart }; // chart: for trendChart.js
}

// Hours from midnight at the start of day `first` (YYYY-MM-DD) to a record time ("2026-09-20T15:00").
function hoursSince(first, iso) {
  const time = String(iso ?? "");
  return daysBetween(first, dayOf(time)) * 24 + Number(time.slice(11, 13) || 0) + Number(time.slice(14, 16) || 0) / 60;
}

/**
 * Everything the Overview shows.
 * @param {Array} threads      All Signals Threads.
 * @param {Array} records      The processed records.
 * @param {object} rules       domain_rules.json.
 * @param {object} alertState  signals/state.json (flags raised, for "flags today").
 * @param {{dailyFlagCap: number, recurrenceEvery: number}} settings  From SIGNALS_CONFIG.
 */
export function overviewData(threads, records, rules, alertState, settings, now = new Date()) {
  const open = threads.filter(isOpen);
  const flagged = open.filter((t) => t.status === "Flagged");
  const safety = open.filter(hasSafety);
  const recurring = open.filter((t) => t.windows.length >= 2);
  const counts = [
    { id: "review", label: "Needs your review", value: String(flagged.length), under: "Flagged and not yet sent on",
      help: "Threads Threadline flagged that a manager hasn't sent for front-line validation or set aside yet." },
    { id: "flags", label: "Flags today", value: `${flagsToday(alertState ?? {}, now)} of ${settings.dailyFlagCap}`, under: "The daily limit keeps alerts few",
      help: "Flags raised today (badge and notification). Past the daily limit, new ones go to the digest instead." },
    { id: "safety", label: "Safety-relevant", value: String(safety.length), under: "Open Threads with a safety condition",
      help: "Open Threads whose records match a safety condition in the domain rules. Found by code, not by the AI." },
    { id: "recurring", label: "Recurring", value: String(recurring.length), under: "Seen on 2 or more occasions",
      help: "Open Threads whose triggers were crossed at more than one time. Recurrence raises priority; it never changes confidence." },
  ];

  const headline = threads.length === 0 ? "No Threads yet"
    : flagged.length === 0 ? "Nothing needs your review right now"
    : `${WORDS[flagged.length] ?? flagged.length} pattern${flagged.length === 1 ? " needs" : "s need"} your review`;

  const ordered = byPriority(open, settings.recurrenceEvery);
  const attention = [...ordered.filter((t) => t.status === "Flagged"), ...ordered.filter((t) => t.status !== "Flagged")].map((t) => ({
    id: t.id,
    domain: t.domain,
    location: t.location,
    title: t.pattern_type,
    status: t.status,
    confidence: current(t).steps.pattern.confidence,
    occasions: t.windows.length,
    when: occasionsText(t.windows, now),
    safety: hasSafety(t),
    trend: trendOf(t, records, rules, now),
    action: t.status === "Flagged" ? "Review pattern" : "Open Thread",
  }));

  // When patterns occurred: a week ending on the latest occasion, or the Threads' own range (up to a month).
  const allDays = open.flatMap((t) => t.windows.map((w) => dayOf(w.start))).sort();
  let strip = { range: "", days: [], rows: [], note: "" };
  if (allDays.length) {
    const last = allDays.at(-1);
    const span = daysBetween(allDays[0], last) + 1;
    const length = span <= STRIP_DAYS ? STRIP_DAYS : Math.min(span, STRIP_MAX);
    const first = addDays(last, -(length - 1));
    const dayKeys = Array.from({ length }, (_, i) => addDays(first, i));
    const hidden = allDays.filter((d) => d < first).length;
    strip = {
      range: dayRange(first, last, now),
      days: dayKeys.map((d) => whenText(d, now)),
      dayKeys,
      hours: length * 24, // the timeline's length, from the first day's midnight
      rows: open.filter((t) => t.windows.length).map((t) => ({
        id: t.id, title: t.pattern_type, location: t.location, status: t.status,
        dots: dayKeys.map((d) => t.windows.filter((w) => dayOf(w.start) === d).length),
        // Each occasion where it falls on the timeline, as long as it lasted (at least an hour).
        occasions: t.windows.filter((w) => dayOf(w.start) >= first).map((w) => {
          const from = hoursSince(first, w.start);
          return { from, hours: Math.max(1, hoursSince(first, w.end ?? w.start) - from), when: whenText(w, now) };
        }),
      })),
      note: hidden ? `${plural(hidden, "earlier occasion")} ${hidden === 1 ? "isn't" : "aren't"} shown.` : "",
    };
  }

  // Decisions and follow-ups, from each Thread's status, review date and outcome.
  const soon = addDays(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`, 14);
  const followUps = [
    { label: "Waiting for front-line validation", value: threads.filter((t) => t.status === "Under review").length },
    { label: "Decisions recorded", value: threads.filter((t) => t.status === "Decision recorded").length },
    { label: "Outcome reviews due in 14 days", value: threads.filter((t) => ["Decision recorded", "Outcome review due"].includes(t.status) && t.outcome_review_due && t.outcome_review_due <= soon).length },
    { label: "Closed, with outcome recorded", value: threads.filter((t) => t.status === "Closed" && t.outcome).length },
  ];

  return { headline, counts, attention, strip, followUps, footnote: "Every number on this page is counted by code from the records." };
}
