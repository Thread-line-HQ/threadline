// signals-step-real.js — Thread page, step 2 "Is it real?": the chart and quotes, what code checked, the policy, what doesn't fit.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { plainTimes } from "./signalsFormat.js";
import {
  verificationSummary, removedLines, policyWording, gapLabels, checkRows, meaningRows, flaggedLines,
} from "./evidenceView.js";
import { trustTag, reference } from "./signals-parts.js";
import { recordDetails } from "./signalsMap.js";
import { chartData, keyQuotes, recordsThatDontFit } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { text, list } from "./signals-helpers.js";
import { section, originLabel } from "./signals-thread.js";
import { helpDot } from "./signals-tips.js";
import { contextNote } from "./signals-step-happened.js";

const BAR_HEIGHT = 124; // pixels for the tallest bar

// The chart (bars by hour, trigger line, darker where every trigger was crossed) and the key quotes.
export function chartAndQuotes(thread) {
  const chart = chartData(thread, sigState.records, sigState.rules);
  const box = document.createElement("section");
  box.className = "tp-section tp-evidence";

  const left = document.createElement("div");
  left.className = "tp-chart";
  if (chart.occasions.length === 0) {
    left.append(text("h3", "tp-heading", "Flow data by hour"), text("p", "brief-small", "The flow records for this chart weren't found in the processed folder."));
  } else {
    const head = document.createElement("div");
    head.className = "tp-chart-head";
    const h = text("h3", "tp-heading", chart.title);
    h.append(helpDot("Each bar is one hour of flow data. Darker bars crossed every trigger."));
    head.append(h, text("span", "tp-chart-key", chart.trigger.text));
    const groups = document.createElement("div");
    groups.className = "tp-chart-groups";
    for (const o of chart.occasions) {
      const group = document.createElement("div");
      group.className = "tp-chart-group";
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", `${o.day}: ${o.hours.map((x) => `${x.label} ${x.value}${x.crossed ? " (crossed)" : ""}`).join(", ")}`);
      const plot = document.createElement("div");
      plot.className = "tp-chart-plot";
      const line = document.createElement("div");
      line.className = "tp-chart-line";
      line.style.bottom = `${Math.round((chart.trigger.value / chart.max) * BAR_HEIGHT)}px`;
      plot.append(line);
      const axis = document.createElement("div");
      axis.className = "tp-chart-axis";
      for (const x of o.hours) {
        // Each bar opens that hour's record underneath the chart (works by tap as well as mouse).
        const col = document.createElement("button");
        col.type = "button";
        col.className = "tp-chart-col";
        col.setAttribute("aria-label", `${o.day}, ${x.label}: ${x.value}${x.crossed ? ", crossed every trigger" : ""}. Show the record.`);
        col.setAttribute("aria-pressed", "false");
        const bar = document.createElement("div");
        bar.className = `tp-chart-bar${x.crossed ? " is-crossed" : ""}`;
        bar.style.height = `${Math.max(2, Math.round((x.value / chart.max) * BAR_HEIGHT))}px`;
        col.append(text("span", "tp-chart-value", String(x.value)), bar);
        col.onclick = () => showHour(left, col, thread, o.day, x, chart);
        plot.append(col);
        const tick = document.createElement("div");
        tick.className = "tp-chart-tick";
        tick.append(text("span", "tp-chart-hour", x.label), ...x.others.map((v) => text("span", "tp-chart-other", v)));
        axis.append(tick);
      }
      group.append(text("div", "tp-chart-day", o.day), plot, axis);
      groups.append(group);
    }
    const pick = document.createElement("div");
    pick.className = "tp-chart-pick";
    pick.setAttribute("aria-live", "polite");
    pick.append(text("p", "brief-small", "Tap or click a bar to see that hour's record."));
    left.append(head, groups, pick, text("p", "brief-small", chart.note));
  }

  // The quotes from the records are in the Field notes beside the map, at the top of the page
  // (fieldNotes below), so they appear once.
  box.classList.add("is-chart-only");
  box.append(left);
  return box;
}

// One hour of the chart, opened: the record's own values under the chart.
function showHour(left, col, thread, day, x, chart) {
  for (const other of left.querySelectorAll(".tp-chart-col[aria-pressed=\"true\"]")) other.setAttribute("aria-pressed", "false");
  col.setAttribute("aria-pressed", "true");
  const pick = left.querySelector(".tp-chart-pick");
  pick.innerHTML = "";
  const [r] = recordDetails([x.source_id], thread, sigState.records, sigState.rules);
  pick.append(text("div", "tp-chart-pick-title", `${day}, ${x.label}: ${x.crossed ? "crossed every trigger" : "didn't cross every trigger"}`));
  const list = document.createElement("dl");
  list.className = "tp-chart-pick-values";
  for (const v of r?.values ?? []) list.append(text("dt", "", v.label), text("dd", "", v.text));
  pick.append(list, reference(x.source_id));
}

// What the code checked, at a glance: one row per kind of check (evidenceView.js), the full
// summary sentence, and everything removed or replaced, always open (never folded away).
export function checksSection(thread) {
  const meta = current(thread).meta;
  const v = meta?.verification;
  const checked = checkRows(v);
  const rows = checked && [...checked, ...meaningRows(meta?.meaning)];
  const removed = removedLines(v);
  const flagged = flaggedLines(meta?.meaning);
  const box = section("tp-checks", "What was checked", "Code checked what the AI wrote against the records before anyone saw it. Anything that failed was removed or replaced; wording that may claim more than the records show was flagged. Both are listed here.");
  if (rows) {
    const table = document.createElement("dl");
    table.className = "tp-check-rows";
    for (const r of rows) {
      const value = document.createElement("dd");
      if (!r.plain) value.append(text("span", r.complete ? "tp-check-ok" : "tp-check-short", r.complete ? "✓" : "●"));
      value.append(text("span", "tp-check-value", r.value));
      if (!r.complete && r.missing) value.append(text("span", "tp-check-note", `${r.missing} removed or replaced, listed below`));
      else if (!r.complete) value.append(text("span", "tp-check-note", "listed below"));
      table.append(text("dt", "", r.label), value);
    }
    box.append(table);
  }
  box.append(text("p", "brief-small", verificationSummary(v)));
  if (flagged.length) {
    const flags = document.createElement("div");
    flags.className = "tp-removed tp-flagged";
    flags.append(text("div", "card-label", "Flagged, kept as written"), list(flagged));
    box.append(flags);
  }
  const gone = document.createElement("div");
  gone.className = "tp-removed";
  gone.append(text("div", "card-label", "Removed or replaced as unverified"));
  gone.append(removed.length ? list(removed) : text("p", "brief-small", v ? "Nothing was removed or replaced." : "Recorded before findings were checked, so nothing is listed."));
  box.append(gone);
  return box;
}

// Policy and practice, side by side.
export function policySection(thread) {
  const run = current(thread);
  const gap = run.steps.analysis.policy_practice_gap;
  const trust = gapLabels(gap, run.meta?.verification);
  const side = (label, words, ...rest) => {
    const card = document.createElement("div");
    card.className = "tp-card";
    const top = document.createElement("div");
    top.append(trustTag(label));
    card.append(top, text("p", "", words), ...rest.filter(Boolean));
    return card;
  };
  const wording = policyWording(gap);
  const verified = run.meta?.verification?.policy_quote === "verified";
  const row = document.createElement("div");
  row.className = "tp-pair";
  row.append(
    side(trust.expects, gap.what_policy_expects, wording ? text("p", "brief-proof", wording) : null,
      gap.policy_source_id ? reference(`${gap.policy_source_id}${wording && verified ? " · wording verified" : ""}`) : null),
    side(trust.suggests, plainTimes(gap.what_records_suggest)),
  );
  return section("", "Policy and practice", "What the policy expects, beside what the records show happened.", row, trust.note ? text("p", "brief-small", trust.note) : null);
}

// Records the draft listed as not fitting: the record's own title, words and time, never a bare ID.
export function dontFitSection(thread) {
  const rows = recordsThatDontFit(thread, sigState.records);
  const grid = document.createElement("div");
  grid.className = "tp-pair";
  for (const r of rows) {
    const card = document.createElement("div");
    card.className = "tp-card";
    const top = document.createElement("div");
    top.className = "tp-quote-top";
    const tag = text("span", r.mark ? "tag tag-experiential" : "tag", r.tag);
    tag.title = r.mark ? "A person's mark (staff input), not Threadline's." : "Threadline's draft listed this record as not fitting the pattern. Code can't tell which way a record points, so it doesn't say.";
    top.append(tag);
    if (r.source_id) top.append(reference(r.source_id));
    card.append(top);
    if (r.title) card.append(text("div", "tp-card-title", r.title));
    if (r.text) card.append(text("p", "", r.text));
    if (r.kind || r.when) card.append(text("p", "brief-small", [r.kind, r.when].filter(Boolean).join(" · ")));
    if (r.note) card.append(text("p", "brief-small", `Draft note: ${r.note}`));
    if (r.mark) card.append(text("p", "brief-small", `${r.mark.by}. Why: ${r.mark.reason}`));
    grid.append(card);
  }
  return section("", "Records that don't fit, or may not matter", "Records Threadline saw but did not count as support.",
    rows.length ? grid : text("p", "brief-small", "The draft listed no records as not fitting."));
}

// ---------- Field notes (design update 2026-12-08): beside the map at the top of the Thread page ----------
// The records' own words, as notes: each quote was checked word for word by code. Then the context
// people added, by role. Both keep their tags (safety-relevant, how it is known) and open the full record.
export function fieldNotes(thread) {
  const box = document.createElement("aside");
  box.className = "tl-notes";
  box.setAttribute("aria-labelledby", "tl-notes-title");
  const h = text("h3", "tp-heading", "Field notes");
  h.id = "tl-notes-title";
  h.append(helpDot("Exact quotes from incident and complaint records (code checked each one appears word for word), and context added by staff, shown by role."));
  box.append(h);
  const quotes = keyQuotes(thread, sigState.records, sigState.rules);
  const notes = thread.context_notes ?? [];
  if (quotes.length === 0 && notes.length === 0) box.append(text("p", "brief-small", "No verified quotes from incident or complaint records, and no context from staff yet."));
  if (quotes.length) {
    const row = text("div", "tl-notes-kind", "In the records' own words");
    row.append(originLabel("records"));
    box.append(row, ...quotes.map((q, i) => quoteNote(q, thread, i)));
  }
  if (notes.length) {
    const row = text("div", "tl-notes-kind", "Context from staff");
    row.append(originLabel("people"));
    box.append(row, ...notes.map((n) => {
      const card = contextNote(n);
      card.classList.add("tl-note", "tl-note-staff");
      return card;
    }));
  }
  return box;
}

// One quote as a note: what kind of record and when, its tags, the words, and the full record on demand.
function quoteNote(q, thread, i) {
  const card = document.createElement("div");
  card.className = `tp-quote tl-note tl-note-quote${i % 2 ? " is-tilted-right" : ""}`;
  const top = document.createElement("div");
  top.className = "tp-quote-top";
  top.append(text("span", "tp-quote-kind", q.kind), text("span", "tp-quote-when", q.when));
  // Both tags: Safety-relevant says what kind of record it is, the trust label how it is known.
  if (q.safety) {
    const tag = text("span", "tag tag-inferred", "Safety-relevant");
    tag.title = "The kind of record: it matches a safety condition in the domain rules, checked by code. The tag beside it is how the finding is known.";
    top.append(tag);
  }
  top.append(trustTag(q.trust_label));
  // The note opens the whole record the quote came from (the button is the same action, for the keyboard).
  const more = text("button", "text-button tp-quote-more", "Show the full record ›");
  more.type = "button";
  more.setAttribute("aria-expanded", "false");
  const full = document.createElement("div");
  full.className = "tp-quote-full";
  full.hidden = true;
  const toggle = () => {
    if (!full.childElementCount) {
      const [r] = recordDetails([q.source_id], thread, sigState.records, sigState.rules);
      if (r?.title) full.append(text("div", "tp-card-title", r.title));
      full.append(text("p", "", r?.text || "The record has no other words."));
    }
    full.hidden = !full.hidden;
    more.setAttribute("aria-expanded", String(!full.hidden));
    more.textContent = full.hidden ? "Show the full record ›" : "Hide the full record";
  };
  more.onclick = toggle;
  card.classList.add("is-openable");
  card.onclick = (e) => { if (!e.target.closest("button, a") && !getSelection()?.toString()) toggle(); };
  card.append(top, text("p", "tp-quote-words", `“${q.quote}”`), reference(`${q.source_id} · quote verified`), full, more);
  return card;
}
