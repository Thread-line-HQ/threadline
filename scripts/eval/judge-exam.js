// judge-exam.js — the judge exam: is a model a reliable judge of whether a record supports a finding?
//
//   node scripts/eval/judge-exam.js [--model command-r] [--runs 3]
//
// Each case in data/eval/judge-exam.json is one finding and the one record it cites, with the right
// answer ("supports" or "problem"). The judge is the pattern check's own prompt and answer format
// (src/prompts/patternCheck.js, src/pipeline/patternCheck.js), given that one finding and that one
// record. No concern about the record = "supports"; a concern = "problem". Nothing else in the
// engine runs: no retry, no pipeline. The report goes to docs/judge-exam/<date>-<model>.md (+ .json).
//
// The point (founder, 2026-12-04): test a judge on known answers before it can change anything.
// Needs the local model; never in CI. All data synthetic.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { getModelResponse, DEFAULT_MODEL } from "../../src/model.js";
import { parseRecordFile } from "../../src/records.js";
import { validateAgainstSchema } from "../../src/llm.js";
import { forModel } from "../../src/pipeline/helpers.js";
import { PATTERN_CHECK_SCHEMA, recordWordsFound } from "../../src/pipeline/patternCheck.js";
import { buildPatternCheckPrompt } from "../../src/prompts/patternCheck.js";
import { SIGNALS_CONFIG } from "../../src/config.js";
import { ROOT, loadAnswerKey, loadEvalPack } from "./packs.js";

export const loadExam = () => JSON.parse(readFileSync(join(ROOT, "data/eval/judge-exam.json"), "utf8"));

/** Every record in the exam's packs, by source_id (decoy labels removed, as the model sees them). */
export function loadExamRecords(exam, answerKey = loadAnswerKey()) {
  const byId = new Map();
  for (const pack of exam.packs) {
    for (const file of loadEvalPack(pack, answerKey).files) {
      for (const r of parseRecordFile(file.name, file.text)) byId.set(r.source_id, r);
    }
  }
  return byId;
}

/**
 * One answer from the judge for one case.
 * @returns {Promise<{verdict: "supports"|"problem"|"malformed", kind?: string, words?: string, wordsFound?: boolean, seconds: number, error?: string}>}
 */
export async function askJudge(c, record, { ask = getModelResponse, model, temperature }) {
  const prompt = buildPatternCheckPrompt({
    findings: [{ source_id: c.source_id, finding: c.finding }],
    records: forModel([record]),
  });
  const started = Date.now();
  let text;
  try {
    text = await ask([{ role: "user", content: prompt }], { model, format: PATTERN_CHECK_SCHEMA, temperature });
  } catch (err) {
    return { verdict: "malformed", error: err.message, seconds: (Date.now() - started) / 1000 };
  }
  const seconds = (Date.now() - started) / 1000;
  let answer;
  try { answer = JSON.parse(text); } catch { return { verdict: "malformed", error: "not JSON", seconds }; }
  const problems = validateAgainstSchema(answer, PATTERN_CHECK_SCHEMA);
  if (problems.length) return { verdict: "malformed", error: problems.join("; "), seconds };
  // A concern about any other record is ignored, as the source guard would drop it.
  const concern = answer.concerns.find((x) => x.source_id === c.source_id);
  if (!concern) return { verdict: "supports", seconds };
  return { verdict: "problem", kind: concern.kind, words: concern.record_words, wordsFound: recordWordsFound(record, concern.record_words), seconds };
}

/** Run every case `runs` times. */
export async function runExam({ exam, records, ask, model = DEFAULT_MODEL, runs = 3, temperature, onProgress = () => {} }) {
  temperature ??= SIGNALS_CONFIG.patternCheckerTemperature ?? 0.1;
  const results = [];
  for (const c of exam.cases) {
    const record = records.get(c.source_id);
    if (!record) throw new Error(`Case ${c.id}: there's no record ${c.source_id} in the exam's packs.`);
    const answers = [];
    for (let i = 0; i < runs; i++) {
      answers.push(await askJudge(c, record, { ask, model, temperature }));
      onProgress(`${c.id}, answer ${i + 1} of ${runs}: ${answers.at(-1).verdict}`);
    }
    results.push({ case: c, answers });
  }
  return { model, runs, temperature, status: exam.status, results };
}

/** The numbers: right on records that support their finding, right on records that don't, steadiness. */
export function scoreExam({ results }) {
  const count = (pred) => results.reduce((n, r) => n + r.answers.filter((a) => pred(r, a)).length, 0);
  const total = (expected) => results.filter((r) => r.case.expected === expected).reduce((n, r) => n + r.answers.length, 0);
  const all = results.flatMap((r) => r.answers);
  return {
    supportsRight: count((r, a) => r.case.expected === "supports" && a.verdict === "supports"),
    supportsTotal: total("supports"),
    problemRight: count((r, a) => r.case.expected === "problem" && a.verdict === "problem"),
    problemTotal: total("problem"),
    falseAlarmsPassingWordCheck: count((r, a) => r.case.expected === "supports" && a.verdict === "problem" && a.wordsFound),
    malformed: all.filter((a) => a.verdict === "malformed").length,
    steadyCases: results.filter((r) => new Set(r.answers.map((a) => a.verdict)).size === 1).length,
    cases: results.length,
    averageSeconds: all.length ? Math.round((all.reduce((s, a) => s + a.seconds, 0) / all.length) * 10) / 10 : 0,
  };
}

const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "n/a");
const mark = (r, a) => (a.verdict === "malformed" ? "?" : a.verdict === r.case.expected ? "✓" : "✗");
const cell = (text) => String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");

export function renderExamReport(exam, { date, commit }) {
  const s = scoreExam(exam);
  const lines = [
    `# Judge exam: ${date}, ${exam.model}`,
    "",
    `- Model: ${exam.model}, temperature ${exam.temperature}`,
    `- Answers per case: ${exam.runs}`,
    `- Code version (git commit): ${commit}`,
    `- The judge: the pattern check's prompt, one finding beside the one record it cites`,
    `- Exam answers: ${exam.status === "approved" ? "approved" : "draft (not yet signed off by the founder)"}`,
    "",
    "All data is synthetic. ✓ right, ✗ wrong, ? the answer didn't fit the format.",
    "",
    "| Measure | Result |",
    "| --- | --- |",
    `| Record supports the finding: judge agrees (no false alarm) | ${pct(s.supportsRight, s.supportsTotal)} (${s.supportsRight} of ${s.supportsTotal}) |`,
    `| Record doesn't support the finding: judge catches it | ${pct(s.problemRight, s.problemTotal)} (${s.problemRight} of ${s.problemTotal}) |`,
    `| False alarms whose quoted words passed the code check (at least 3 words, found in the record) |${s.falseAlarmsPassingWordCheck} |`,
    `| Same answer every time | ${s.steadyCases} of ${s.cases} cases |`,
    `| Answers that didn't fit the format | ${s.malformed} |`,
    `| Seconds per answer | average ${s.averageSeconds} |`,
    "",
    "| Case | Record | Finding | Right answer | Judge | When wrong, the judge quoted |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const r of exam.results) {
    const wrong = r.answers.filter((a) => a.verdict !== "malformed" && a.verdict !== r.case.expected && a.words);
    const quoted = [...new Set(wrong.map((a) => `${a.kind}: "${a.words}"${a.wordsFound ? "" : " (failed the code's word check)"}`))].join("; ");
    lines.push(`| ${r.case.id} | ${r.case.source_id} | ${cell(r.case.finding)} | ${r.case.expected} | ${r.answers.map((a) => mark(r, a)).join("")} | ${cell(quoted)} |`);
  }
  return lines.join("\n") + "\n";
}

export function parseExamArgs(argv) {
  const args = { runs: 3 };
  for (let i = 0; i < argv.length; i++) {
    const [flag, value] = [argv[i], argv[i + 1]];
    if (flag === "--model") { args.model = value; i++; }
    else if (flag === "--runs") { args.runs = Number(value); i++; }
    else throw new Error(`Unknown option "${flag}". Options: --model <id>, --runs <n>`);
  }
  if (!Number.isInteger(args.runs) || args.runs < 1) throw new Error("--runs needs a whole number of 1 or more.");
  return args;
}

/** docs/judge-exam/<date>-<model>[-n].md: a new name each time, never overwritten. */
export function examReportPath(date, model, exists = existsSync) {
  const base = join(ROOT, "docs/judge-exam", `${date}-${model.replace(/[^a-z0-9.-]+/gi, "-")}`);
  let path = base, n = 2;
  while (exists(`${path}.md`)) path = `${base}-${n++}`;
  return path;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = parseExamArgs(process.argv.slice(2));
    const exam = loadExam();
    const model = args.model ?? DEFAULT_MODEL;
    console.log(`Judge exam: ${exam.cases.length} cases, ${args.runs} answer(s) each, model ${model}.`);
    const result = await runExam({ exam, records: loadExamRecords(exam), model, runs: args.runs, onProgress: (m) => console.log(m) });
    const { execSync } = await import("node:child_process");
    const commit = execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim();
    const date = new Date().toISOString().slice(0, 10);
    const path = examReportPath(date, model);
    mkdirSync(join(ROOT, "docs/judge-exam"), { recursive: true });
    writeFileSync(`${path}.md`, renderExamReport(result, { date, commit }));
    writeFileSync(`${path}.json`, JSON.stringify(result, null, 2) + "\n");
    console.log(`\nDone. Read the report: ${path}.md`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
