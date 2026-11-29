// history.js — node scripts/eval/history.js [evalDir] [outDir]
// Reads every scorecard folder in docs/eval/ (scorecard.md, settings.json, NOTE.md if any,
// runs/*.json) and writes docs/eval-history/report.md and docs/eval-history/rows.csv.
// Read only on docs/eval/. It never calls the model.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listScorecardFolders, readScorecardFolder } from "./scorecardFiles.js";
import { buildRows, crossCheck, rowCells, rowsForCard } from "./historyRows.js";
import { mdTable, watchSections } from "./historyWatch.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export const CSV_COLUMNS = [
  "folder", "date", "stage", "code_version", "runs", "runs_passing_all_hard_checks", "hard_checks_passed", "step_errors",
  "confidence_first_answer", "confidence_model_final", "confidence_records_support", "confidence_kept",
  "confidence_agreement", "citation_agreement", "leading_option_agreement",
  "retries_per_run", "seconds_per_run_average", "seconds_per_run_slowest", "note",
];

const csvCell = (v) => (/[",\n\r]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

/** The same rows as the report table, as CSV text (for a spreadsheet). */
export function rowsCsv(rows) {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    const cells = rowCells(r);
    lines.push(CSV_COLUMNS.map((c) => csvCell(cells[c])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

const TABLE_HEADERS = [
  "Folder", "Date", "Stage", "Code version", "Runs", "Runs passing all hard checks", "Hard checks passed", "Step errors",
  "Confidence: first answer", "Confidence: model's final", "Confidence: records support",
  "Citation agreement", "Leading option agreement", "Retries per run", "Seconds per run (average / slowest)",
];

function rowTable(rows) {
  return mdTable(TABLE_HEADERS, rows.map((r) => {
    const c = rowCells(r);
    return [c.folder + (c.note ? " *" : ""), c.date, c.stage, c.code_version, c.runs, c.runs_passing_all_hard_checks, c.hard_checks_passed, c.step_errors,
      c.confidence_first_answer, c.confidence_model_final, c.confidence_records_support,
      c.citation_agreement, c.leading_option_agreement, c.retries_per_run,
      c.seconds_per_run_average === "not recorded" ? "not recorded" : `${c.seconds_per_run_average} / ${c.seconds_per_run_slowest}`];
  }));
}

/** report.md as a string. `cards` come from readScorecardFolder. */
export function buildReport(cards) {
  const rows = buildRows(cards);
  const checks = cards.map((card) => ({ card, result: crossCheck(card, rowsForCard(card)) }));
  const compared = checks.reduce((n, c) => n + c.result.compared, 0);
  const differences = checks.flatMap((c) => c.result.differences);
  const noScorecard = checks.filter((c) => c.result.note).map((c) => c.card.folder);
  const notes = cards.filter((c) => c.note);

  const lines = [
    "# Scorecard history",
    "",
    "Worked out by `node scripts/eval/history.js` from the saved scorecards in `docs/eval/`. Do not edit by hand: run it again. It never calls the model.",
    "",
    `${cards.length} scorecard folders, ${cards.reduce((n, c) => n + c.runs.length, 0)} run files, ${rows.length} rows (a row is one scorecard and one pack stage). The same rows are in \`rows.csv\`.`,
    "",
    "Where a value was not saved in older scorecards the table says \"not recorded\". Nothing is guessed or filled in. \"n/a (fewer than 2 finished runs)\" means agreement cannot be measured with one finished run (the scorecards print 100% there, which says nothing). A \"*\" after a folder name means that folder has a NOTE.md (see Notes).",
    "",
    "How to read the confidence columns: \"first answer\" is what the model said first, \"model's final\" is after any retry and before the code checks, \"records support\" is what the code works out from the cited records, and the scorecard's own confidence figure is the answer kept at the end. First answer, model's final and records support were saved only from 2026-11-24-4 on. Counts such as \"Medium 3\" are runs.",
    "",
    "## All scorecards, one row per scorecard and pack stage",
    "",
    rowTable(rows),
    "",
    "# Things we are watching",
    "",
    watchSections(cards),
    "",
    "## Notes",
    "",
    ...(notes.length ? notes.flatMap((c) => [`**${c.folder}/NOTE.md** (copied as it is):`, "", ...c.note.trim().split("\n").map((l) => `> ${l}`), ""]) : ["No scorecard folder has a NOTE.md.", ""]),
    "**Check against the scorecards.** Every value in the table above that scorecard.md also prints (hard pass rate, step errors, retries, seconds, and the three agreements) was compared with what scorecard.md says. " +
      `${compared} values compared, ${differences.length} differences.` +
      (noScorecard.length ? ` No scorecard.md in: ${noScorecard.join(", ")}.` : ""),
  ];
  if (differences.length) {
    lines.push("", mdTable(["Folder", "Stage", "Measure", "scorecard.md says", "This report says"], differences.map((d) => [d.folder, d.stage, d.measure, d.scorecard, d.rows])));
  }
  return `${lines.join("\n")}\n`;
}

/** Read evalDir, write report.md and rows.csv into outDir. Returns what it wrote. */
export function writeHistory({ evalDir = join(ROOT, "docs", "eval"), outDir = join(ROOT, "docs", "eval-history") } = {}) {
  const cards = listScorecardFolders(evalDir).map((name) => readScorecardFolder(join(evalDir, name)));
  mkdirSync(outDir, { recursive: true });
  const rows = buildRows(cards);
  writeFileSync(join(outDir, "report.md"), buildReport(cards));
  writeFileSync(join(outDir, "rows.csv"), rowsCsv(rows));
  return { folders: cards.length, rows: rows.length, report: join(outDir, "report.md"), csv: join(outDir, "rows.csv") };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [evalDir, outDir] = process.argv.slice(2);
  const done = writeHistory({ ...(evalDir ? { evalDir: resolve(evalDir) } : {}), ...(outDir ? { outDir: resolve(outDir) } : {}) });
  console.log(`Read ${done.folders} scorecard folders, built ${done.rows} rows.\nWrote ${done.report}\nWrote ${done.csv}`);
}
