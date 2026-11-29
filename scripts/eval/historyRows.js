// historyRows.js — one row per scorecard and pack stage, worked out from the saved run files
// (docs/eval/<date>/runs/*.json), then checked against the numbers printed in scorecard.md.
// Where a field wasn't saved, the row says "not recorded"; nothing is guessed or filled in.
import { consistency } from "./score.js";
import { stageRecords } from "./scorecardFiles.js";

export const NOT_RECORDED = "not recorded";
export const STAGE_ORDER = ["healthcare", "healthcare_update", "energy"];
export const STAGE_LABEL = { healthcare: "healthcare first run", healthcare_update: "healthcare update", energy: "energy" };
// The scorecard's own headings (scripts/eval/report.js), to find each stage's table in scorecard.md.
const STAGE_HEADING = {
  healthcare: "Healthcare pack (benchmark + decoys)",
  healthcare_update: "Healthcare update (second flow file, same Thread)",
  energy: "Energy pack (benchmark + decoys)",
};

const LEVELS = ["Low", "Medium", "High"];
export const pct = (x) => `${Math.round(x * 100)}%`;
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const isNumber = (x) => typeof x === "number" && Number.isFinite(x);

/** "Medium 2; Low 1" over the runs that have a value; "not recorded" when none do. */
function levelCell(stages, pick) {
  const recorded = stages.map(pick).filter((v) => LEVELS.includes(v));
  if (recorded.length === 0) return NOT_RECORDED;
  const counts = LEVELS.map((l) => [l, recorded.filter((v) => v === l).length]).filter(([, n]) => n > 0);
  const text = counts.map(([l, n]) => `${l} ${n}`).join("; ");
  return recorded.length < stages.length ? `${text} (${recorded.length} of ${stages.length} runs)` : text;
}

/** The rows for one scorecard folder: { row, values } per stage, where values are the raw numbers. */
export function rowsForCard(card) {
  const records = stageRecords(card);
  const out = [];
  for (const pack of STAGE_ORDER) {
    const stages = records.filter((r) => r.stage.packKey === pack).map((r) => r.stage);
    if (stages.length === 0) continue;
    const finished = stages.filter((s) => !s.error);
    const seconds = stages.map((s) => s.seconds).filter(isNumber);
    const retries = finished.map((s) => s.retries).filter(isNumber);
    const agree = consistency(stages);
    const enough = agree.successfulRuns >= 2;
    const hardChecks = stages.flatMap((s) => s.hard ?? []);
    out.push({
      folder: card.folder,
      date: card.settings.date ?? NOT_RECORDED,
      stage: pack,
      stageLabel: STAGE_LABEL[pack] ?? pack,
      codeVersion: card.settings.git_commit ?? NOT_RECORDED,
      hasNote: Boolean(card.note),
      runs: stages.length,
      runsPassed: stages.filter((s) => s.passed).length,
      hardChecksPassed: hardChecks.filter((c) => c.pass).length,
      hardChecksTotal: hardChecks.length,
      stepErrors: stages.filter((s) => s.error).length,
      confidenceFirst: levelCell(stages, (s) => s.verification?.confidence?.first),
      confidenceModel: levelCell(stages, (s) => s.verification?.confidence?.model),
      confidenceSupported: levelCell(stages, (s) => s.verification?.confidence?.supported),
      confidenceKept: levelCell(stages, (s) => s.confidence),
      // Agreement needs two finished runs; the scorecard prints 100% for fewer, which says nothing.
      confidenceAgreement: enough ? agree.confidenceAgreement : null,
      citationAgreement: enough ? agree.citationAgreement : null,
      leadingOptionAgreement: enough ? agree.leadingOptionAgreement : null,
      finishedRuns: agree.successfulRuns,
      retriesPerRun: retries.length ? avg(retries) : null,
      secondsAverage: seconds.length ? avg(seconds) : null,
      secondsSlowest: seconds.length ? Math.max(...seconds) : null,
    });
  }
  return out;
}

export const buildRows = (cards) => cards.flatMap(rowsForCard);

/** Rows as table cells (shared by report.md and rows.csv). Percentages are whole numbers, like the scorecards. */
export function rowCells(r) {
  const agreement = (x) => (x === null ? "n/a (fewer than 2 finished runs)" : pct(x));
  return {
    folder: r.folder,
    date: r.date,
    stage: r.stageLabel,
    code_version: r.codeVersion,
    runs: r.runs,
    runs_passing_all_hard_checks: `${r.runsPassed} of ${r.runs}`,
    hard_checks_passed: `${r.hardChecksPassed} of ${r.hardChecksTotal}`,
    step_errors: r.stepErrors,
    confidence_first_answer: r.confidenceFirst,
    confidence_model_final: r.confidenceModel,
    confidence_records_support: r.confidenceSupported,
    confidence_kept: r.confidenceKept,
    confidence_agreement: agreement(r.confidenceAgreement),
    citation_agreement: agreement(r.citationAgreement),
    leading_option_agreement: agreement(r.leadingOptionAgreement),
    retries_per_run: r.retriesPerRun === null ? "n/a (no finished run)" : r.retriesPerRun.toFixed(1),
    seconds_per_run_average: r.secondsAverage === null ? NOT_RECORDED : Math.round(r.secondsAverage),
    seconds_per_run_slowest: r.secondsSlowest === null ? NOT_RECORDED : Math.round(r.secondsSlowest),
    note: r.hasNote ? "see NOTE.md" : "",
  };
}

/** scorecard.md as { stage: { measure: result } }, read from its "| Measure | Result |" tables. */
export function parseScorecard(text) {
  const byStage = {};
  let stage = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("## ")) {
      stage = STAGE_ORDER.find((p) => STAGE_HEADING[p] === line.slice(3).trim()) ?? null;
      if (stage) byStage[stage] = {};
      continue;
    }
    const cells = line.match(/^\| (.+?) \| (.+) \|$/);
    if (stage && cells && cells[1] !== "Measure" && cells[1] !== "---") byStage[stage][cells[1]] = cells[2];
  }
  return byStage;
}

/**
 * Compare what the rows say with what scorecard.md printed. Only values the scorecard prints in a
 * fixed form are compared. Returns how many were compared and every difference.
 */
export function crossCheck(card, rows) {
  const result = { compared: 0, differences: [], note: null };
  if (!card.scorecard) return { ...result, note: "no scorecard.md in this folder" };
  const printed = parseScorecard(card.scorecard);
  for (const r of rows) {
    const table = printed[r.stage];
    if (!table) {
      result.differences.push({ folder: r.folder, stage: r.stageLabel, measure: "(whole table)", scorecard: "no table for this stage", rows: "rows built from the run files" });
      continue;
    }
    const compare = (measure, mine) => {
      if (mine === null || table[measure] === undefined) return;
      result.compared++;
      if (table[measure] !== mine) result.differences.push({ folder: r.folder, stage: r.stageLabel, measure, scorecard: table[measure], rows: mine });
    };
    compare("Hard pass rate", `${pct(r.runsPassed / r.runs)} (${r.runsPassed} of ${r.runs} runs)`);
    compare("Step errors", String(r.stepErrors));
    compare("Retries per run", r.retriesPerRun === null ? null : r.retriesPerRun.toFixed(1));
    compare("Seconds per run", r.secondsAverage === null ? null : `average ${Math.round(r.secondsAverage)}, slowest ${Math.round(r.secondsSlowest)}`);
    compare("Confidence agreement", r.confidenceAgreement === null ? null : `${pct(r.confidenceAgreement)} (${r.finishedRuns} successful runs)`);
    compare("Citation agreement", r.citationAgreement === null ? null : pct(r.citationAgreement));
    compare("Leading option agreement", r.leadingOptionAgreement === null ? null : pct(r.leadingOptionAgreement));
  }
  return result;
}
