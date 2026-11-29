// The scorecard history report (scripts/eval/history.js): rows, "not recorded", the six things we
// are watching, the CSV, and a run over the real docs/eval/ folders. No model is used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runEvaluation } from "../scripts/evaluate.js";
import { buildReport, rowsCsv, writeHistory, CSV_COLUMNS } from "../scripts/eval/history.js";
import { buildRows, crossCheck, rowsForCard, rowCells } from "../scripts/eval/historyRows.js";
import { watchSections } from "../scripts/eval/historyWatch.js";
import { listScorecardFolders, readScorecardFolder } from "../scripts/eval/scorecardFiles.js";
import { ROOT, fixtureSteps, replayAsk } from "./helpers.js";

const EVAL_DIR = join(ROOT, "docs", "eval");
const tmp = () => mkdtempSync(join(tmpdir(), "threadline-history-"));

// A scorecard folder made by the real scorecard runner with a stand-in model.
async function syntheticFolder() {
  const s = fixtureSteps("rooming", 0);
  const u = fixtureSteps("rooming", 1);
  const answers = [s.pattern, s.analysis, s.options, s.card, u.pattern, u.pattern, u.analysis, u.options, u.options, u.card];
  const baseDir = tmp();
  const { scorecardPath } = await runEvaluation({
    packs: ["healthcare"], runs: 1, ask: replayAsk(answers).ask, baseDir, checkOllama: async () => {},
    now: new Date("2026-11-04T12:00:00"), gitCommit: "abc1234",
  });
  return readScorecardFolder(join(scorecardPath, ".."));
}

// A hand-made scorecard folder (as readScorecardFolder returns it) with the stages given.
const card = (folder, stages, extra = {}) => ({
  folder, dir: folder, settings: { date: folder.slice(0, 10), git_commit: "abc1234" }, scorecard: null, note: null,
  runs: stages.map((stage, i) => ({ file: `x-${i + 1}.json`, pack: stage.packKey === "energy" ? "energy" : "healthcare", run: i + 1, stages: [stage], threads: [{ runs: stage.error ? [] : [stage.threadRun ?? { log: [] }] }] })),
  ...extra,
});
const stage = (packKey, extra = {}) => ({ packKey, hard: [], soft: [], citedIds: [], retries: 0, adjustments: 0, seconds: 10, passed: true, confidence: "Medium", leadingOptionType: "Learn more", ...extra });
const flows = (...ids) => ["HC-CMP-4471", ...ids.map((d) => `HC-FLOW-${d}`), "HC-INC-99102"];

test("a row per scorecard and pack stage, from a folder made by the scorecard runner", async () => {
  const folder = await syntheticFolder();
  const rows = rowsForCard(folder);
  assert.deepEqual(rows.map((r) => r.stage), ["healthcare", "healthcare_update"]);
  const first = rowCells(rows[0]);
  assert.equal(first.date, "2026-11-04");
  assert.equal(first.code_version, "abc1234");
  assert.equal(first.runs, 1);
  assert.equal(first.confidence_agreement, "n/a (fewer than 2 finished runs)");
  assert.match(first.confidence_first_answer, /^(Low|Medium|High) 1$/);
  assert.deepEqual(crossCheck(folder, rows).differences, [], "every value scorecard.md prints matches");
  assert.ok(crossCheck(folder, rows).compared > 0);
});

test("a value that was not saved says \"not recorded\" instead of being filled in", async () => {
  const folder = await syntheticFolder();
  for (const run of folder.runs) for (const s of run.stages) { delete s.verification; delete s.meaning; }
  delete folder.settings.git_commit;
  const cells = rowCells(rowsForCard(folder)[0]);
  assert.equal(cells.confidence_first_answer, "not recorded");
  assert.equal(cells.confidence_model_final, "not recorded");
  assert.equal(cells.confidence_records_support, "not recorded");
  assert.equal(cells.code_version, "not recorded");
  const report = buildReport([folder]);
  assert.match(report, /Not recorded: 1 folders have no saved wording-check result/);
});

test("the CSV has the same rows, one header, and quotes cells that need it", async () => {
  const folder = await syntheticFolder();
  const rows = buildRows([folder]);
  rows[0].codeVersion = 'ab,c "d"';
  const lines = rowsCsv(rows).trimEnd().split("\n");
  assert.equal(lines[0], CSV_COLUMNS.join(","));
  assert.equal(lines.length, 1 + rows.length);
  assert.ok(lines[1].includes('"ab,c ""d"""'));
});

test("confidence Low on the first answer: counts what was saved, and says what was not", () => {
  const withConf = (first, kept) => stage("energy", { confidence: kept, verification: { confidence: { first, model: first, supported: "Medium" } } });
  const cards = [
    card("2026-11-01", [stage("energy", { confidence: "Low" }), stage("energy")]), // older: first answer not saved
    card("2026-11-02", [withConf("Low", "Low"), withConf("Medium", "Medium"), withConf("Medium", "Medium")]),
  ];
  const text = watchSections(cards, { hand: { low: 2, stages: 99 } });
  assert.match(text, /\| The first answer was Low \| 1 of 3 stages that saved the first answer \(33%\) \| 2026-11-02 \(energy run 1\) \|/);
  assert.match(text, /\| The answer kept at the end was Low \| 2 of 5 stages with a finished answer \(40%\) \|/);
  assert.match(text, /Whether they began Low is not recorded/);
  assert.match(text, /I can't reproduce the 99/);
});

test("the compliment: cited in a final answer, or caught by the check against the record", () => {
  const caught = [
    { type: "problems", step: "pattern", attempt: 1, detail: "HC-CMP-4475: the finding says \"over 60 minutes\", but its quote gives 15 minutes" },
    { type: "unverified_removed", step: "pattern", detail: "HC-CMP-4475 finding removed" },
  ];
  const cards = [
    card("2026-11-01", [stage("healthcare_update", { citedIds: ["HC-CMP-4475"] })]),
    card("2026-11-02", [stage("healthcare_update", { threadRun: { log: caught } })]),
  ];
  const text = watchSections(cards);
  assert.match(text, /\| The saved final answer cites it as supporting evidence \| 1 of 2 finished healthcare stages \| 2026-11-01 \(update run 1\) \|/);
  assert.match(text, /\| Cited by the model, then caught by the check against the record \(asked again\) \| 1 stages \| 2026-11-02 \(update run 1\) \|/);
  assert.match(text, /\.\.\.removed after the retry \| 1 \| 2026-11-02/);
});

test("options step stopped with no Learn more option, and the length-cap stop", () => {
  const cards = [
    card("2026-11-01", [stage("healthcare_update", { error: "The options step did not include a Learn more option", confidence: undefined })]),
    card("2026-11-02", [stage("healthcare", { threadRun: { log: [
      { type: "problems", step: "options", attempt: 1, detail: "Include at least one option whose type is exactly Learn more." },
      { type: "problems", step: "analysis", attempt: 1, detail: "The answer ran on past 8,192 tokens without finishing, so it was stopped." },
    ] } })]),
    card("2026-11-03", [stage("energy", { error: "Ollama error: unexpected EOF", seconds: 5000, confidence: undefined })]),
  ];
  const text = watchSections(cards);
  assert.match(text, /\| The stage stopped: the options step ended with no "Learn more" option \| 1 of 3 stages \| 2026-11-01 \(update run 1\) \|/);
  assert.match(text, /\| The first options answer lacked it, the retry fixed it, the stage went on \| 1 stages \| 2026-11-02 \(healthcare run 1\) \|/);
  assert.match(text, /\| 2026-11-02 \| healthcare run 1 \| Stopped by the length cap \(ran on past 8,192 tokens\), analysis step \| retry finished; the stage went on \|/);
  assert.match(text, /\| 2026-11-03 \| energy run 1 \| Ollama stopped mid-answer: "unexpected EOF"/);
});

test("causes stated as fact: counted only where the wording check was saved", () => {
  const withCauses = (n) => stage("energy", { meaning: { asked: true, contradictions: [], causes: Array.from({ length: n }, () => ({ field: "f", sentence: "Delays, leading to a backlog.", words: ["leading to"] })), one_as_many: [], roles_inferred: [] } });
  const cards = [card("2026-11-01", [stage("energy")]), card("2026-11-02", [withCauses(2), withCauses(0)])];
  const text = watchSections(cards);
  assert.match(text, /\| 2026-11-02 \| 2 \| 2 \| 1 \|/);
  assert.match(text, /"leading to" 2/);
  assert.match(text, /Not recorded: 1 folders have no saved wording-check result \(2026-11-01\)/);
});

test("update runs citing one flow record per time window are told apart from runs missing a window", () => {
  const several = flows("20260920-0900", "20260920-1500", "20260922-1400", "20260922-1500");
  const one = flows("20260920-1500", "20260922-1400");
  const firstOnly = flows("20260920-0900", "20260920-1500");
  const cards = [
    card("2026-11-01", [stage("healthcare_update", { citedIds: several }), stage("healthcare_update", { citedIds: one }), stage("healthcare_update", { citedIds: several })]),
    card("2026-11-02", [stage("healthcare_update", { citedIds: firstOnly }), stage("healthcare_update", { citedIds: several })]),
  ];
  const text = watchSections(cards);
  assert.match(text, /\| Cited only one flow record per window \| 1 of 5 \| 2026-11-01 \(update run 2\) \|/);
  assert.match(text, /\| Cited no flow record from some window \(only the first window, or none\) \| 1 of 5 \| 2026-11-02 \(update run 1\) \|/);
  assert.match(text, /Leave out the one-per-window run in 2026-11-01 and the other 2 update runs agree 100%/);
});

test("the report and CSV for every saved scorecard in docs/eval/", () => {
  const out = tmp();
  const done = writeHistory({ evalDir: EVAL_DIR, outDir: out });
  const names = listScorecardFolders(EVAL_DIR);
  assert.equal(done.folders, names.length);
  assert.ok(names.length >= 27);
  const cards = names.map((n) => readScorecardFolder(join(EVAL_DIR, n)));
  const rows = buildRows(cards);
  assert.equal(readFileSync(done.csv, "utf8").trimEnd().split("\n").length, rows.length + 1);
  for (const c of cards) assert.deepEqual(crossCheck(c, rowsForCard(c)).differences, [], `${c.folder} agrees with its scorecard.md`);
  const report = readFileSync(done.report, "utf8");
  for (const heading of ["## 1. Confidence Low on the first answer", "## 2. The compliment HC-CMP-4475", "## 3. Options step stopped", "## 4. An answer that ran on", "## 5. Sentences that state a cause as fact", "## 6. Update runs citing only one flow record"]) {
    assert.ok(report.includes(heading), heading);
  }
  assert.match(report, /0 differences/);
  // The oldest scorecards did not save the first answer or the wording check.
  const oldest = rowCells(rows[0]);
  assert.equal(oldest.folder, names[0]);
  assert.equal(oldest.confidence_first_answer, "not recorded");
  // Same input, same output: running it again changes nothing.
  assert.equal(buildReport(cards), report);
});
