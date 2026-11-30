// signals-step-detail.js — Thread page, "Full detail": all findings, the system analysis and the history, folded.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { plainTimes } from "./signalsFormat.js";
import { evidenceLines } from "./evidenceView.js";
import { historySummary, rulesVersionText, negatedMentionsText } from "./signalsData.js";
import { text, list, trustChip, sourceIds, plural, shortWhen } from "./signals-helpers.js";
import { kindHere } from "./signals-setup.js";
import { renderCard } from "./signals-step-happened.js";
import { originLabel, section } from "./signals-thread.js";

// Detail: the full findings, analysis, checks and history, each in a row that opens.
export function detailSection(thread) {
  const run = current(thread);
  const { pattern, analysis, options } = run.steps;
  const row = (title, summary, ...children) => {
    const d = document.createElement("details");
    d.className = "tp-row";
    const s = text("summary", "", title);
    if (summary) s.append(text("span", "tp-row-summary", summary));
    d.append(s, ...children.filter(Boolean));
    return d;
  };

  const lines = evidenceLines(pattern);
  const findings = document.createElement("ul");
  findings.className = "brief-evidence";
  for (const e of lines) {
    const li = text("li", "", `${e.finding} `);
    li.append(trustChip(e.trust_label), sourceIds([e.source_id]));
    if (e.proof) li.append(text("div", "brief-proof", e.proof));
    findings.append(li);
  }

  const vignette = document.createElement("dl");
  vignette.className = "brief-vignette";
  for (const [label, value] of [
    ["Situation", pattern.possible_vignette.situation],
    ["What appears to happen", pattern.possible_vignette.what_appears_to_happen],
    ["Observed effects", pattern.possible_vignette.observed_effects],
  ]) vignette.append(text("dt", "", label), text("dd", "", plainTimes(value)));
  const factors = document.createElement("ul");
  for (const c of analysis.contributing_conditions) {
    const li = text("li", "", `${c.condition} `);
    li.append(trustChip(c.trust_label), sourceIds(c.source_ids));
    factors.append(li);
  }
  const pressure = document.createElement("ul");
  for (const p of analysis.pressure_map) {
    const li = text("li", "", `${p.role}: ${p.pressure_carried}${p.shifting_to ? ` (appears to shift to ${p.shifting_to})` : ""} `);
    li.append(trustChip(p.trust_label));
    pressure.append(li);
  }
  const analysisParts = [
    text("div", "card-label", "The draft, in more detail"), vignette,
    text("div", "card-label", "Possible contributing factors"), factors,
    analysis.compounding_factors.length ? text("div", "card-label", "Where small variations combine") : null,
    analysis.compounding_factors.length ? list(analysis.compounding_factors) : null,
    analysis.pressure_map.length ? text("div", "card-label", "Pressure map") : null,
    analysis.pressure_map.length ? pressure : null,
    text("div", "card-label", "Other explanations to rule out"), list(analysis.alternative_explanations),
    text("div", "card-label", "Questions a reviewer would need answered"), list(analysis.open_questions),
    text("p", "brief-small", `Pattern confidence: ${pattern.confidence} (${pattern.confidence_reason}) · Front-line validation: ${validationStatus(thread)}`),
    options.suggested_reviewers.length ? text("div", "card-label", "Suggested reviewers (roles)") : null,
    options.suggested_reviewers.length ? list(options.suggested_reviewers.map((r) => `${r.role}: ${r.why}`)) : null,
  ];

  const history = [...thread.history].reverse().map((h) => {
    const item = text("div", "history-row", h.note);
    item.prepend(text("span", "history-when", `${shortWhen(h.time)} · ${h.by} · ${h.status}`));
    return item;
  });

  // Each row says where it comes from (History mixes Threadline's steps and people's, so it has no label).
  // What was checked isn't repeated here (it is in "Is it real?"); the code's step-by-step log is.
  const rowFrom = (kind, d) => { d.querySelector("summary").append(originLabel(kind)); return d; };
  const rows = [
    rowFrom("draft", row("All findings", `${lines.length} verified, each with its record`, findings)),
    rowFrom("draft", row("System analysis", "contributing factors, other explanations, reviewer questions", ...analysisParts)),
    row("History", historySummary(thread), ...history),
  ];
  if (run.log.length) rows.splice(2, 0, rowFrom("checks", row("Code checks on the latest run", plural(run.log.length, "check"),
    ...run.log.map((l) => text("div", "history-row history-log", `${l.step}: ${l.detail}`)))));
  if (kindHere(thread) !== "front-line") rows.push(rowFrom("draft", row("Front-line review card", "what a front-line lead is asked", renderCard(thread))));
  if (thread.information_requests.length) {
    rows.push(rowFrom("people", row("Information requested", String(thread.information_requests.length), list(thread.information_requests.map((r) => `${r.text} (${r.role}, ${shortWhen(r.time)})`)))));
  }
  // Which house rules (thresholds, safety conditions) judged the latest run.
  const version = text("p", "brief-small tp-rules-version", rulesVersionText(run));
  // Safety conditions a record mentions only negated: listed, never counted toward the label or a flag.
  const negated = negatedMentionsText(run);
  const negatedLine = negated ? text("p", "brief-small tp-negated-mentions", negated) : null;
  return section("tp-full-detail", "", "", ...rows, negatedLine, version);
}

function validationStatus(thread) {
  if (thread.status === "Validated pattern" || thread.decision) return "confirmed by a front-line lead";
  if (thread.status === "Under review") return "waiting for a front-line lead";
  if (thread.status === "Not confirmed") return "not confirmed";
  return "not yet sent";
}
