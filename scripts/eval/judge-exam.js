// judge-exam.js — the judge exam: is a model a reliable judge of whether a record supports a finding?
//
//   node scripts/eval/judge-exam.js [--model command-r] [--runs 3] [--whole-run]
//
// Each case in data/eval/judge-exam.json is one finding and the one record it cites, with the right
// answer ("supports" or "problem"). The judge is the pattern check's own prompt and answer format
// (src/prompts/patternCheck.js, src/pipeline/patternCheck.js), given that one finding, that one
// record and a real pattern statement for its pack (pattern_statements). No concern about the
// record = "supports"; a concern = "problem". A concern "passes the code checks" when its finding is
// the one given and its words are in the record: only those would reach the pattern's retry.
// Nothing else in the engine runs: no retry, no pipeline. The report goes to
// docs/judge-exam/<date>-<model>.md (+ .json).
//
// The point (founder, 2026-12-04): test a judge on known answers before it can change anything.
// Needs the local model; never in CI. All data synthetic.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { getModelResponse, DEFAULT_MODEL } from "../../src/model.js";
import { parseRecordFile } from "../../src/records.js";
import { validateAgainstSchema } from "../../src/llm.js";
import { forModel } from "../../src/pipeline/helpers.js";
import { PATTERN_CHECK_SCHEMA, recordWordsFound, findingOf } from "../../src/pipeline/patternCheck.js";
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

/** One call to the judge, sent the way the engine's runStep sends it (the prompt as the system message). */
export async function callJudge(prompt, { ask = getModelResponse, model, temperature }) {
  const messages = [{ role: "system", content: prompt }, { role: "user", content: "Output the JSON now." }];
  const started = Date.now();
  const seconds = () => (Date.now() - started) / 1000;
  let text;
  try {
    text = await ask(messages, { model, format: PATTERN_CHECK_SCHEMA, temperature });
  } catch (err) {
    return { error: err.message, seconds: seconds() };
  }
  let answer;
  try { answer = JSON.parse(text); } catch { return { error: "not JSON", seconds: seconds() }; }
  const problems = validateAgainstSchema(answer, PATTERN_CHECK_SCHEMA);
  if (problems.length) return { error: problems.join("; "), seconds: seconds() };
  return { answer, seconds: seconds() };
}

/** The pattern statement the judge is given with a case: the one for its record's prefix. */
export function patternFor(exam, sourceId) {
  const [, statement] = Object.entries(exam.pattern_statements).find(([prefix]) => sourceId.startsWith(prefix)) ?? [];
  if (!statement) throw new Error(`There's no pattern statement in the exam for ${sourceId}.`);
  return statement;
}

/** A concern as the exam records it: its kind and words, and whether it passes the code's checks. */
function judged(concern, findings, record) {
  const wordsFound = recordWordsFound(record, concern.record_words);
  return { verdict: "problem", kind: concern.kind, words: concern.record_words, wordsFound, passesCode: wordsFound && !!findingOf(findings, concern) };
}

/**
 * One answer from the judge for one case.
 * @returns {Promise<{verdict: "supports"|"problem"|"malformed", kind?: string, words?: string, wordsFound?: boolean, passesCode?: boolean, seconds: number, error?: string}>}
 */
export async function askJudge(c, record, { pattern, ...options }) {
  const findings = [{ source_id: c.source_id, finding: c.finding }];
  const prompt = buildPatternCheckPrompt({ pattern, findings, records: forModel([record]) });
  const { answer, error, seconds } = await callJudge(prompt, options);
  if (error) return { verdict: "malformed", error, seconds };
  // A concern about any other record is ignored, as the source guard would drop it.
  const concern = answer.concerns.find((x) => x.source_id === c.source_id);
  if (!concern) return { verdict: "supports", seconds };
  return { ...judged(concern, findings, record), seconds };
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
      answers.push(await askJudge(c, record, { ask, model, temperature, pattern: patternFor(exam, c.source_id) }));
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
    falseAlarmsPassingCode: count((r, a) => r.case.expected === "supports" && a.verdict === "problem" && a.passesCode),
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
    `- The judge: the pattern check's prompt, one finding beside the one record it cites, with a real pattern statement for its pack`,
    `- Exam answers: ${exam.status === "approved" ? "approved" : "draft (not yet signed off by the founder)"}`,
    "",
    "All data is synthetic. ✓ right, ✗ wrong, ? the answer didn't fit the format.",
    "",
    "| Measure | Result |",
    "| --- | --- |",
    `| Record supports the finding: judge agrees (no false alarm) | ${pct(s.supportsRight, s.supportsTotal)} (${s.supportsRight} of ${s.supportsTotal}) |`,
    `| Record doesn't support the finding: judge catches it | ${pct(s.problemRight, s.problemTotal)} (${s.problemRight} of ${s.problemTotal}) |`,
    `| False alarms that pass the code checks (finding as given; at least 3 words, found in the record) | ${s.falseAlarmsPassingCode} |`,
    `| Same answer every time | ${s.steadyCases} of ${s.cases} cases |`,
    `| Answers that didn't fit the format | ${s.malformed} |`,
    `| Seconds per answer | average ${s.averageSeconds} |`,
    "",
    "| Case | Record | Finding | Right answer | Judge | When wrong, the judge quoted |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const r of exam.results) {
    const wrong = r.answers.filter((a) => a.verdict !== "malformed" && a.verdict !== r.case.expected && a.words);
    const quoted = [...new Set(wrong.map((a) => `${a.kind}: "${a.words}"${a.passesCode ? "" : a.wordsFound ? " (named another finding)" : " (failed the code's word check)"}`))].join("; ");
    lines.push(`| ${r.case.id} | ${r.case.source_id} | ${cell(r.case.finding)} | ${r.case.expected} | ${r.answers.map((a) => mark(r, a)).join("")} | ${cell(quoted)} |`);
  }
  return lines.join("\n") + "\n";
}

// ---------------------------------------------------------------------------
// Whole-run mode: the real prompts, all of a run's findings and records at once.
// ---------------------------------------------------------------------------

/** "Bed occupancy above 90% (bed_occupancy > 0.9)" → "bed occupancy above 90%". */
export const findingKey = (text) => String(text).toLowerCase().replace(/\s*\([a-z_]+ [<>=]+ [\d.]+\)\s*$/, "").trim();

/** The right answer for one finding citing one record, from whole_run.labels (undefined if none). */
export function wholeRunLabel(exam, sourceId, finding) {
  return exam.whole_run.labels.find((l) => l.source_ids.includes(sourceId) && l.findings.some((x) => findingKey(x) === findingKey(finding)));
}

const between = (text, start, end) => text.split(start)[1].split(end)[0];
const parseAnswer = (a) => { try { return typeof a === "string" ? JSON.parse(a) : a; } catch { return null; } };

/**
 * The pattern check's first prompt (attempt 1) in each saved run of whole_run.from: its findings and
 * records, and the pattern statement of the first pattern answer they came from. The prompt is
 * built again with today's buildPatternCheckPrompt, so the exam tests the check as it is now.
 */
export function loadWholeRunPrompts(exam, { read = (p) => readFileSync(p, "utf8"), list } = {}) {
  const prompts = [];
  for (const from of exam.whole_run.from) {
    const dir = join(ROOT, from);
    const files = (list ?? ((d) => readdirSync(d).filter((f) => f.endsWith(".json")).sort()))(dir);
    for (const file of files) {
      const run = JSON.parse(read(join(dir, file)));
      for (const e of run.exchanges ?? []) {
        const sent = e.messages?.[0]?.content ?? "";
        if (e.attempt !== 1 || !sent.startsWith("SYSTEM PROMPT: PATTERN CHECK")) continue;
        const draft = (run.exchanges ?? []).find((x) => x.stage === e.stage && x.attempt === 1 &&
          (x.messages?.[0]?.content ?? "").includes("SYSTEM PROMPT: PATTERN AND VIGNETTE"));
        const pattern = parseAnswer(draft?.answer)?.pattern_statement ?? "";
        const findings = JSON.parse(between(sent, "FINDINGS:\n", "\n\nTHE RECORDS THEY CITE:"));
        const records = JSON.parse(sent.split("THE RECORDS THEY CITE:\n")[1]);
        prompts.push({
          run: `${from.split("/").at(-2)}/${file.replace(/\.json$/, "")}`,
          stage: e.stage, pattern, findings, records,
          prompt: buildPatternCheckPrompt({ pattern, findings, records }),
        });
      }
    }
  }
  return prompts;
}

/** Records the approved answer key says must never be cited as support (they go against the pattern). */
const neverSupport = (answerKey) => new Set(Object.values(answerKey.packs).flatMap((p) => [
  ...(p.hard?.must_not_cite_anywhere ?? []), ...(p.hard?.must_not_cite_as_support ?? []),
]));

/**
 * Each record in a prompt and its right answer: "problem" if any finding citing it is one, or if the
 * answer key says it must never be cited as support.
 */
export function expectedByRecord(exam, p, answerKey = loadAnswerKey()) {
  const never = neverSupport(answerKey);
  const out = new Map();
  for (const f of p.findings) {
    const label = wholeRunLabel(exam, f.source_id, f.finding);
    if (!label) throw new Error(`${p.run} (${p.stage}): no answer in whole_run.labels for ${f.source_id}, "${f.finding}".`);
    if (out.get(f.source_id) !== "problem") out.set(f.source_id, never.has(f.source_id) ? "problem" : label.expected);
  }
  return out;
}

export async function runWholeRunExam({ exam, prompts, ask, model = DEFAULT_MODEL, runs = 3, temperature, onProgress = () => {} }) {
  temperature ??= SIGNALS_CONFIG.patternCheckerTemperature ?? 0.1;
  const results = [];
  for (const p of prompts) {
    const expected = expectedByRecord(exam, p);
    const byId = new Map(p.records.map((r) => [r.source_id, r]));
    const calls = [];
    for (let i = 0; i < runs; i++) {
      const { answer, error, seconds } = await callJudge(p.prompt, { ask, model, temperature });
      calls.push({ error, seconds, concerns: answer?.concerns ?? [] });
      onProgress(`${p.run} (${p.stage}), answer ${i + 1} of ${runs}: ${error ? "didn't fit the format" : `${answer.concerns.length} concern(s)`}`);
    }
    const records = [...expected].map(([source_id, exp]) => ({
      source_id,
      expected: exp,
      answers: calls.map((c) => {
        if (c.error) return { verdict: "malformed" };
        const concern = c.concerns.find((x) => x.source_id === source_id);
        if (!concern) return { verdict: "supports" };
        return judged(concern, p.findings, byId.get(source_id));
      }),
    }));
    results.push({ run: p.run, stage: p.stage, findings: p.findings.length, seconds: calls.map((c) => c.seconds), records });
  }
  return { mode: "whole-run", model, runs, temperature, status: exam.status, from: exam.whole_run.from, results };
}

/**
 * Raw: what the judge said. After the word check: a concern whose words fail the code's check is
 * dropped (in the engine, after the check's own retry), so only the rest reach the pattern's retry.
 */
export function scoreWholeRun({ results }) {
  const answers = results.flatMap((p) => p.records.flatMap((r) => r.answers.map((a) => ({ ...a, expected: r.expected }))));
  const n = (pred) => answers.filter(pred).length;
  const supports = (a) => a.expected === "supports";
  const problem = (a) => a.expected === "problem";
  return {
    supportsTotal: n(supports),
    problemTotal: n(problem),
    falseAlarmsRaw: n((a) => supports(a) && a.verdict === "problem"),
    falseAlarmsReachingRetry: n((a) => supports(a) && a.verdict === "problem" && a.passesCode),
    caughtRaw: n((a) => problem(a) && a.verdict === "problem"),
    caughtReachingRetry: n((a) => problem(a) && a.verdict === "problem" && a.passesCode),
    malformed: n((a) => a.verdict === "malformed"),
    averageSeconds: (() => { const s = results.flatMap((p) => p.seconds); return s.length ? Math.round((s.reduce((x, y) => x + y, 0) / s.length) * 10) / 10 : 0; })(),
  };
}

export function renderWholeRunReport(exam, { date, commit }) {
  const s = scoreWholeRun(exam);
  const lines = [
    `# Judge exam, whole-run mode: ${date}, ${exam.model}`,
    "",
    `- Model: ${exam.model}, temperature ${exam.temperature}`,
    `- Answers per prompt: ${exam.runs}`,
    `- Code version (git commit): ${commit}`,
    `- The judge: the pattern check's first prompt from each run in ${[].concat(exam.from).join(", ")}, built again with today's prompt (the draft's pattern statement, all of a run's findings and records at once)`,
    `- Exam answers: ${exam.status === "approved" ? "approved" : "draft (not yet signed off by the founder)"}`,
    "",
    "All data is synthetic. \"Reaching the retry\" means the concern passed the code's checks (its finding is one citing that record; its words, at least 3, are in the record), so it would be sent back to the pattern step. A record's right answer is \"problem\" if a finding citing it is wrong, or if the answer key says it must never be cited as support.",
    "",
    "| Measure | Result |",
    "| --- | --- |",
    `| Records that support their findings: false alarms raised | ${s.falseAlarmsRaw} of ${s.supportsTotal} |`,
    `| ... false alarms reaching the retry | ${s.falseAlarmsReachingRetry} of ${s.supportsTotal} |`,
    `| Records that don't support their finding: caught | ${s.caughtRaw} of ${s.problemTotal} |`,
    `| ... caught and reaching the retry | ${s.caughtReachingRetry} of ${s.problemTotal} |`,
    `| Answers that didn't fit the format | ${s.malformed} |`,
    `| Seconds per answer | average ${s.averageSeconds} |`,
    "",
    "| Run | Findings | Problems (right answer) | Concerns raised (✓ right, ✗ false alarm; † reaches the retry) |",
    "| --- | --- | --- | --- |",
  ];
  for (const p of exam.results) {
    const problems = p.records.filter((r) => r.expected === "problem").map((r) => r.source_id).join(", ") || "none";
    const raised = p.records.flatMap((r) => r.answers.map((a, i) => ({ r, a, i })))
      .filter(({ a }) => a.verdict === "problem")
      .map(({ r, a, i }) => `${i + 1}: ${r.source_id} ${r.expected === "problem" ? "✓" : "✗"}${a.passesCode ? "†" : ""} ${a.kind}: "${cell(a.words)}"`);
    lines.push(`| ${p.run} (${p.stage}) | ${p.findings} | ${problems} | ${raised.join("; ") || "none"} |`);
  }
  return lines.join("\n") + "\n";
}

export function parseExamArgs(argv) {
  const args = { runs: 3 };
  for (let i = 0; i < argv.length; i++) {
    const [flag, value] = [argv[i], argv[i + 1]];
    if (flag === "--model") { args.model = value; i++; }
    else if (flag === "--runs") { args.runs = Number(value); i++; }
    else if (flag === "--whole-run") args.wholeRun = true;
    else throw new Error(`Unknown option "${flag}". Options: --model <id>, --runs <n>, --whole-run`);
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
    const onProgress = (m) => console.log(m);
    let result;
    if (args.wholeRun) {
      const prompts = loadWholeRunPrompts(exam);
      console.log(`Judge exam, whole-run mode: ${prompts.length} prompts, ${args.runs} answer(s) each, model ${model}.`);
      result = await runWholeRunExam({ exam, prompts, model, runs: args.runs, onProgress });
    } else {
      console.log(`Judge exam: ${exam.cases.length} cases, ${args.runs} answer(s) each, model ${model}.`);
      result = await runExam({ exam, records: loadExamRecords(exam), model, runs: args.runs, onProgress });
    }
    const { execSync } = await import("node:child_process");
    const commit = execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim();
    const date = new Date().toISOString().slice(0, 10);
    const path = examReportPath(date, args.wholeRun ? `${model}-whole-run` : model);
    mkdirSync(join(ROOT, "docs/judge-exam"), { recursive: true });
    writeFileSync(`${path}.md`, (args.wholeRun ? renderWholeRunReport : renderExamReport)(result, { date, commit }));
    writeFileSync(`${path}.json`, JSON.stringify(result, null, 2) + "\n");
    console.log(`\nDone. Read the report: ${path}.md`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
