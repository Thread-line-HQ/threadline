// signals-step-happened.js — Thread page, step 1 "What happened": what was noticed, the trend, the key numbers, the review card, context notes.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { SIGNALS_CONFIG } from "./config.js";
import { confidenceText } from "./recurrence.js";
import { plainTimes } from "./signalsFormat.js";
import { checkShort } from "./evidenceView.js";
import { trustTag, measure } from "./signals-parts.js";
import { trendChart, trendFromChart, trendTitle as trendTitleOf } from "./trendChart.js";
import { numberTiles, chartData } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { checkLine } from "./signals-checking.js";
import { $, text, placeholderTag, shortWhen } from "./signals-helpers.js";
import { section } from "./signals-thread.js";
import { helpDot } from "./signals-tips.js";

// The tappable part of a tile: the whole tile responds (styles.css stretches the button over
// it), while its "i" stays a separate button on top. A short line says where it goes.
export function tileButton(content, words, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tile-go";
  b.append(content, text("span", "tile-go-words", `${words} ›`));
  b.onclick = onClick;
  return b;
}
// Brings one part of the Thread page into view (a CSS selector, or the title of one of the
// Full detail rows, which is opened).
function goToPart(target) {
  const detail = $("signals-detail");
  let el = null;
  if (target?.startsWith(".")) el = detail.querySelector(target);
  else if (target) {
    el = [...detail.querySelectorAll("details.tp-row")].find((d) => d.querySelector("summary")?.firstChild?.textContent === target);
    if (el) el.open = true;
  }
  if (!el) return;
  el.scrollIntoView({ block: "start", behavior: "smooth" });
  el.querySelector("summary")?.focus({ preventScroll: true });
}

// "What Threadline noticed": the checked pattern statement, labelled as a draft.
// The pattern hour by hour (trendChart.js), under what Threadline noticed: the leading trigger
// measure, each occasion on its own band, the trigger labelled on its line.
export function trendSection(thread) {
  const series = trendFromChart(chartData(thread, sigState.records, sigState.rules));
  const box = section("tp-trend", "", "", trendChart(series, { size: "full", key: `thread:${thread.id}`, title: false }));
  const h = text("h3", "tp-heading", series ? trendTitleOf(series) : "Flow data by hour");
  h.append(helpDot("Each point is one hour of the flow records. Filled points are past the trigger. Hover, or focus the chart and use the arrow keys, to read each hour."));
  box.prepend(h);
  return box;
}
export function noticedSection(thread) {
  const run = current(thread);
  return section("tp-noticed", "What Threadline noticed", "A draft summary for you to judge. It only uses facts from the cited records.",
    text("p", "tp-statement", plainTimes(run.steps.pattern.pattern_statement)),
    checkLine(`A draft for you to judge. ${checkShort(run.meta?.verification)}`, Boolean(run.meta?.verification)));
}

// Four number tiles, each worked out by code from the records (signalsData.js).
export function tilesSection(thread) {
  const grid = document.createElement("section");
  grid.className = "tp-tiles";
  for (const t of numberTiles(thread, sigState.records, sigState.rules)) {
    const tile = document.createElement("div");
    tile.className = "tp-tile";
    const label = text("div", "meta-context", t.label);
    label.append(helpDot(t.help));
    // Each tile opens where its number comes from: the hourly chart, the map, or the findings.
    const go = t.label === "Occasions" ? { words: "See when on the map", run: () => goToPart(".tm") }
      : t.label === "Evidence" ? { words: "See every finding", run: () => goToPart("All findings") }
      : { words: "See it hour by hour", run: () => goToPart(".tp-chart") };
    tile.append(label, tileButton(measure(t.value, t.unit, t.under), go.words, go.run));
    grid.append(tile);
  }
  return grid;
}

// ---------- Front-line review card (Prompt 4) ----------
export function renderCard(thread) {
  const run = current(thread);
  const card = run.steps.card;
  const box = document.createElement("section");
  box.className = "review-card";
  box.append(text("div", "card-kicker", "Front-line review"), text("h3", "", card.card_title), text("p", "", plainTimes(card.noticed)));
  const why = text("p", "", ` ${plainTimes(card.why_it_may_matter)}`);
  why.prepend(text("strong", "", "Why it may matter:"));
  box.append(why, text("div", "card-label", "Possible options:"));
  const ul = document.createElement("ul");
  for (const o of card.possible_options) ul.append(text("li", "", plainTimes(o)));
  box.append(ul);
  box.append(text("div", "card-badge", card.evidence_badge), text("div", "card-confidence", `Confidence: ${confidenceText(thread, SIGNALS_CONFIG.recurrenceEvery)}`));
  if (run.meta.placeholder_evidence) box.append(placeholderTag());
  box.append(text("p", "card-question", card.question));

  return box;
}

// Context added by people (staff input, Experiential): shown to every role, in amber.
export function contextNotes(thread) {
  if (!thread.context_notes.length) return null;
  const notes = document.createElement("section");
  notes.className = "tp-section context-notes";
  notes.append(text("h3", "tp-heading", "Context from staff"));
  for (const n of thread.context_notes) notes.append(contextNote(n));
  return notes;
}

// One note of context from staff: the words, the role and when, and the Trace conversation it came from.
export function contextNote(n) {
  const note = text("div", "context-note", n.text);
  const meta = text("span", "context-meta", `${n.role} · ${shortWhen(n.time)} `);
  meta.append(trustTag("Experiential"));
  // Brought back from a Trace conversation: say which, and open it.
  if (n.from_trace) {
    const back = text("button", "text-button context-trace", `From Trace: “${n.from_trace.title}” ›`);
    back.type = "button";
    back.title = "Open this conversation in Trace";
    back.onclick = () => sigState.openTraceIn?.(n.from_trace.id);
    meta.append(back);
  }
  note.append(meta);
  return note;
}
