// The pattern check (src/pipeline/patternCheck.js, SIGNALS_CONFIG.patternChecker, off by default):
// a second reading of the records the pattern's first answer cites. Its concerns are checked
// in code, join the pattern step's one retry, and a record still cited afterwards is noted.
// Design: docs/specs/2026-11-29-agentic-design.md, candidate 2.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runPipeline } from "../src/pipeline.js";
import { StepError } from "../src/llm.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { parseRecordFile, findTriggeredWindows } from "../src/records.js";
import { SECOND_READING, concernMessage } from "../src/pipeline/patternCheck.js";
import { labelsIn } from "../web/retry-labels.js";
import { parseArgs } from "../scripts/evaluate.js";
import { renderScorecard } from "../scripts/eval/report.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { fixtureSteps, askByStep } from "./helpers.js";

const rules = loadRules();
const schemas = loadSchemas();
const CHECK = "SYSTEM PROMPT: PATTERN CHECK";
const on = { ...SIGNALS_CONFIG, patternChecker: true };

function inputs() {
  const records = loadEvalPack("healthcare", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));
  return { records, windows: findTriggeredWindows(records, rules), rules, schemas, evidenceLibrary: loadEvidenceLibrary() };
}

/** A stand-in model: the fixture answers for the four steps, and `checks` in turn for the pattern check. */
function standIn(checks = []) {
  const steps = fixtureSteps("rooming");
  const replay = askByStep(steps);
  const requests = [];
  let n = 0;
  const ask = async (messages, options) => {
    requests.push(structuredClone({ messages, options }));
    if (messages[0].content.includes(CHECK)) {
      const next = checks[n++] ?? { concerns: [] };
      return typeof next === "string" ? next : JSON.stringify(next);
    }
    return replay(messages);
  };
  return { ask, requests, steps };
}

async function run(config, checks) {
  const model = standIn(checks);
  const input = inputs();
  try {
    return { ...model, input, result: await runPipeline({ ...input, config, ask: model.ask }) };
  } catch (err) {
    if (!(err instanceof StepError)) throw err;
    return { ...model, input, error: err };
  }
}

const isCheck = (r) => r.messages[0].content.includes(CHECK);
const isPattern = (r) => r.messages[0].content.includes("SYSTEM PROMPT: PATTERN AND VIGNETTE");
/** A cited qualitative record, a finding citing it, and words copied from it. */
function citedRecord(steps, input) {
  const ids = steps.pattern.supporting_evidence.map((e) => e.source_id);
  const record = input.records.find((r) => ids.includes(r.source_id) && typeof r.text === "string");
  const finding = steps.pattern.supporting_evidence.find((e) => e.source_id === record.source_id).finding;
  return { id: record.source_id, finding, words: record.text.split(/\s+/).slice(0, 5).join(" ") };
}

test("off (default, false or left out): no second reading, nothing else changes", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-04T12:00:00Z") });
  const omitted = { ...SIGNALS_CONFIG };
  delete omitted.patternChecker;
  const runs = await Promise.all([SIGNALS_CONFIG, { ...SIGNALS_CONFIG, patternChecker: false }, omitted].map((c) => run(c)));
  for (const r of runs) {
    assert.ok(r.result, r.error?.message);
    assert.equal(r.requests.filter(isCheck).length, 0);
    assert.equal(r.result.meta.verification.pattern_check, undefined);
    assert.deepEqual(r.requests, runs[0].requests);
    assert.deepEqual(r.result, runs[0].result);
  }
  assert.equal(SIGNALS_CONFIG.patternChecker, false);
});

test("on, no concerns: one extra call after the first pattern answer, no retry, same result", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-04T12:00:00Z") });
  const off = await run(SIGNALS_CONFIG);
  const withCheck = await run(on, [{ concerns: [] }]);
  assert.ok(withCheck.result, withCheck.error?.message);
  assert.deepEqual(withCheck.requests.map((r) => (isCheck(r) ? "check" : isPattern(r) ? "pattern" : "other")).slice(0, 3), ["pattern", "check", "other"]);
  assert.equal(withCheck.requests.length, off.requests.length + 1);
  assert.deepEqual(withCheck.requests.filter((r) => !isCheck(r)), off.requests);
  assert.deepEqual(withCheck.result.steps, off.result.steps);
  assert.deepEqual(withCheck.result.meta.verification.pattern_check, { ran: true, concerns: [], still_cited: 0 });
  const { pattern_check, ...rest } = withCheck.result.meta.verification;
  assert.deepEqual(rest, off.result.meta.verification);
});

test("the second reading sees only the findings and the records they cite, at a low temperature", async () => {
  const r = await run(on, [{ concerns: [] }]);
  const check = r.requests.find(isCheck);
  const cited = new Set(r.steps.pattern.supporting_evidence.map((e) => e.source_id));
  const uncited = r.input.records.find((x) => !cited.has(x.source_id));
  for (const id of cited) assert.ok(check.messages[0].content.includes(id), id);
  assert.ok(!check.messages[0].content.includes(`"source_id": "${uncited.source_id}"`), uncited.source_id);
  assert.ok(!check.messages[0].content.includes("THREADLINE SHARED RULES"));
  assert.equal(check.options.temperature, 0.1);
  assert.equal(check.options.model, SIGNALS_CONFIG.model);
});

test("a concern with the record's own words joins the pattern retry; still cited afterwards is noted, not removed", async () => {
  const { id, finding, words } = citedRecord(fixtureSteps("rooming"), inputs());
  const r = await run(on, [{ concerns: [{ source_id: id, finding, kind: "shows the opposite", record_words: words }] }]);
  assert.ok(r.result, r.error?.message);
  const patternCalls = r.requests.filter(isPattern);
  assert.equal(patternCalls.length, 2, "one retry");
  assert.equal(r.requests.filter(isCheck).length, 1, "never on the retry");
  const retryMessage = patternCalls[1].messages.at(-1).content;
  assert.match(retryMessage, new RegExp(`${SECOND_READING} with ${id}: the finding ".*" cites it, but the record shows the opposite`));
  assert.ok(retryMessage.includes(`list ${id} under evidence_that_does_not_fit`));
  // The stand-in sends the same answer back, so the record is still cited: noted, kept.
  assert.ok(r.result.steps.pattern.supporting_evidence.some((e) => e.source_id === id));
  assert.deepEqual(r.result.meta.verification.pattern_check,
    { ran: true, concerns: [{ source_id: id, finding, kind: "shows the opposite", record_words: words, still_cited: true }], still_cited: 1 });
  assert.ok(r.result.log.some((l) => l.step === "pattern" && l.type === "adjusted" && l.detail.includes(`second reading: ${id}`) && /people decide/.test(l.detail)));
  assert.ok(r.result.log.some((l) => l.step === "pattern" && l.type === "problems" && l.detail.includes(SECOND_READING)));
});

test("a concern resolved by the retry is recorded as no longer cited", async () => {
  const steps = fixtureSteps("rooming");
  const { id, finding, words } = citedRecord(steps, inputs());
  const model = standIn([{ concerns: [{ source_id: id, finding, kind: "does not show it", record_words: words }] }]);
  let patternCalls = 0;
  const ask = async (messages, options) => {
    if (messages[0].content.includes("SYSTEM PROMPT: PATTERN AND VIGNETTE") && ++patternCalls === 2) {
      const fixed = structuredClone(steps.pattern);
      fixed.supporting_evidence = fixed.supporting_evidence.filter((e) => e.source_id !== id);
      fixed.evidence_that_does_not_fit.push(`${id}: does not show the pattern.`);
      return JSON.stringify(fixed);
    }
    return model.ask(messages, options);
  };
  const result = await runPipeline({ ...inputs(), config: on, ask });
  assert.equal(result.meta.verification.pattern_check.still_cited, 0);
  assert.equal(result.meta.verification.pattern_check.concerns[0].still_cited, false);
  assert.ok(!result.log.some((l) => l.type === "adjusted" && l.detail.includes("second reading")));
});

test("words that aren't in the record: the check's own retry, then the concern is removed and the pattern isn't retried", async () => {
  const { id, finding } = citedRecord(fixtureSteps("rooming"), inputs());
  const bad = { concerns: [{ source_id: id, finding, kind: "does not show it", record_words: "words this record never says" }] };
  const r = await run(on, [bad, bad]);
  assert.ok(r.result, r.error?.message);
  assert.equal(r.requests.filter(isCheck).length, 2);
  assert.match(r.requests.filter(isCheck)[1].messages.at(-1).content, /aren't in that record/);
  assert.equal(r.requests.filter(isPattern).length, 1);
  assert.ok(r.result.log.some((l) => l.step === "patternCheck" && l.type === "unverified_removed"));
  assert.deepEqual(r.result.meta.verification.pattern_check, { ran: true, concerns: [], still_cited: 0 });
});

test("too few words count as not copied from the record", async () => {
  const { id, finding, words } = citedRecord(fixtureSteps("rooming"), inputs());
  const short = { concerns: [{ source_id: id, finding, kind: "does not show it", record_words: words.split(" ").slice(0, 2).join(" ") }] };
  const r = await run(on, [short, short]);
  assert.equal(r.requests.filter(isPattern).length, 1);
  assert.deepEqual(r.result.meta.verification.pattern_check.concerns, []);
});

test("a concern about a record the findings don't cite is dropped by the source guard", async () => {
  const input = inputs();
  const cited = new Set(fixtureSteps("rooming").pattern.supporting_evidence.map((e) => e.source_id));
  const other = input.records.find((x) => !cited.has(x.source_id) && typeof x.text === "string");
  const r = await run(on, [{ concerns: [{ source_id: other.source_id, finding: "x", kind: "does not show it", record_words: other.text.split(/\s+/).slice(0, 5).join(" ") }] }]);
  assert.equal(r.requests.filter(isPattern).length, 1);
  assert.ok(r.result.log.some((l) => l.step === "patternCheck" && l.type === "removed_source"));
  assert.deepEqual(r.result.meta.verification.pattern_check.concerns, []);
});

test("an answer that doesn't fit the check's format twice stops the run with a clear step error", async () => {
  const r = await run(on, ['{"concerns": "none"}', "not JSON"]);
  assert.equal(r.error?.step, "patternCheck");
  assert.equal(r.error.attempts.length, 2);
  assert.match(r.error.message, /patternCheck/);
});

test("the web build labels each of its messages, once", () => {
  assert.deepEqual(labelsIn(`${SECOND_READING} with HC-CMP-4475: the finding "x" cites it`), ["Second reading: a cited record didn't show its finding"]);
  assert.deepEqual(labelsIn(concernMessage({ source_id: "EN-INC-20260920-06", finding: "f", kind: "goes against the pattern", record_words: "did not begin work" })),
    ["Second reading: a cited record went against the pattern"]);
  assert.deepEqual(labelsIn('concerns, HC-CMP-4475: the record_words "x y z" aren\'t in that record.'), ["Second reading quoted words not in the record"]);
  assert.deepEqual(labelsIn('concerns, HC-CMP-4475: the finding "x" isn\'t one of the findings citing that record.'), ["Second reading named a finding that doesn't cite the record"]);
});

test("the scorecard switch, its settings line and its rows", () => {
  assert.equal(parseArgs(["--pattern-checker"]).patternChecker, true);
  assert.equal(parseArgs([]).patternChecker, undefined);
  const scored = [{ verification: { findings_verified: 1, findings_checked: 1, findings_removed: [], fixed_on_retry: 0,
    pattern_check: { ran: true, concerns: [{ source_id: "HC-CMP-4475", finding: "f", kind: "shows the opposite", record_words: "x y z", still_cited: true }], still_cited: 1 } },
    hard: [], soft: [], retries: 1, adjustments: 0, seconds: 1, citedIds: [] }];
  const summary = (patternChecker) => ({ date: "2026-12-04", model: "m", temperatures: { pattern: 0.2 }, runs: 1, gitCommit: "x",
    numbersByReference: false, codeReviewCard: false, patternChecker, answerKeyStatus: "approved",
    stages: { healthcare: { scored, consistency: { confidence: { agreement: 1, n: 1 }, citations: 1, leadingOption: 1 } } } });
  const md = renderScorecard(summary(true));
  assert.match(md, /Pattern check \(second reading of the cited records\): on/);
  assert.match(md, /Pattern check: concerns sent in the retry \| 1 in 1 runs \(HC-CMP-4475\)/);
  assert.match(md, /record still cited after the retry \(noted, kept\) \| 1 \(HC-CMP-4475\)/);
  assert.doesNotMatch(renderScorecard(summary(false)), /Pattern check \(second reading/);
});

test("the second reading is given the pattern statement, and asks whether a record goes against it", async () => {
  const r = await run(on, [{ concerns: [] }]);
  const prompt = r.requests.find(isCheck).messages[0].content;
  assert.ok(prompt.includes(`THE PATTERN:\n${r.steps.pattern.pattern_statement.trim()}`));
  assert.match(prompt, /"goes against the pattern"/);
});

test("a record that goes against the pattern: the retry asks to list it as not fitting", async () => {
  const { id, finding, words } = citedRecord(fixtureSteps("rooming"), inputs());
  const r = await run(on, [{ concerns: [{ source_id: id, finding, kind: "goes against the pattern", record_words: words }] }]);
  const retryMessage = r.requests.filter(isPattern)[1].messages.at(-1).content;
  assert.ok(retryMessage.includes(`${SECOND_READING} with ${id}: it is cited as support, but the record goes against the pattern ("${words}"). List ${id} under evidence_that_does_not_fit, not under supporting_evidence.`));
  assert.ok(r.result.log.some((l) => l.type === "adjusted" && l.detail.includes(`second reading: ${id} goes against the pattern`)));
});

test("a concern naming a finding that doesn't cite the record: the check's own retry, then removed", async () => {
  const { id, words } = citedRecord(fixtureSteps("rooming"), inputs());
  const bad = { concerns: [{ source_id: id, finding: "a finding nobody wrote", kind: "does not show it", record_words: words }] };
  const r = await run(on, [bad, bad]);
  assert.ok(r.result, r.error?.message);
  assert.match(r.requests.filter(isCheck)[1].messages.at(-1).content, /isn't one of the findings citing that record/);
  assert.equal(r.requests.filter(isPattern).length, 1);
  assert.deepEqual(r.result.meta.verification.pattern_check.concerns, []);
});

test("the finding is matched ignoring capitals and spacing, and kept as the pattern wrote it", async () => {
  const { id, finding, words } = citedRecord(fixtureSteps("rooming"), inputs());
  const r = await run(on, [{ concerns: [{ source_id: id, finding: `  ${finding.toUpperCase()} `, kind: "does not show it", record_words: words }] }]);
  assert.equal(r.result.meta.verification.pattern_check.concerns[0].finding, finding);
});
