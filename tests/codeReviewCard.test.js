import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { runPipeline, cardWordCount } from "../src/pipeline.js";
import { StepError, checkStepOutput, validateAgainstSchema, findGuardrailProblems } from "../src/llm.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { parseRecordFile, findTriggeredWindows } from "../src/records.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { fixtureSteps, askByStep } from "./helpers.js";

const rules = loadRules();
const schemas = loadSchemas();
const cases = ["healthcare", "energy", "update", "retry", "removal", "error"];

function inputs(scenario) {
  const pack = scenario === "energy" ? "energy" : "healthcare";
  const files = loadEvalPack(pack, loadAnswerKey()).files;
  if (scenario === "update") files.push(...loadEvalPack("healthcare_update", loadAnswerKey()).files);
  const records = files.flatMap((f) => parseRecordFile(f.name, f.text));
  return { records, windows: findTriggeredWindows(records, rules), rules, schemas, evidenceLibrary: loadEvidenceLibrary() };
}

for (const scenario of cases.filter((c) => c !== "error")) {
  test(`code card preserves upstream ${scenario} requests, findings and checks`, async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-11-29T12:00:00Z") });
    const off = await trace(scenario, { ...SIGNALS_CONFIG, codeReviewCard: false });
    const on = await trace(scenario, { ...SIGNALS_CONFIG, codeReviewCard: true });
    assert.ok(on.result, JSON.stringify(on.error));
    assert.deepEqual(on.requests, off.requests.filter((r) => !r.messages[0].content.includes("SYSTEM PROMPT: REVIEW CARD")));
    assert.deepEqual(on.progress, off.progress);
    for (const key of ["pattern", "analysis", "evidence", "options"]) {
      assert.deepEqual(on.result.steps[key], off.result.steps[key]);
    }
    assert.deepEqual(on.result.meta, off.result.meta);
    assert.deepEqual(on.result.log, off.result.log.filter((entry) => entry.step !== "reviewCard"));
    const card = on.result.steps.card;
    assert.deepEqual(validateAgainstSchema(card, schemas.reviewCard), []);
    assert.deepEqual(findGuardrailProblems(card), []);
    assert.ok(cardWordCount(card) <= 80, `got ${cardWordCount(card)} words`);
    assert.equal(card.confidence, on.result.steps.pattern.confidence);
    assert.equal(card.evidence_badge, off.result.steps.card.evidence_badge);
    assert.deepEqual(card.possible_options, on.result.steps.options.options.map((o) => o.title));
    assert.match(card.noticed, /^Threadline noticed/);
    assert.ok(card.card_title.includes(on.result.meta.pattern_type));
    assert.ok(card.noticed.includes(on.result.meta.location));
    assert.match(card.why_it_may_matter, /including records that do not fit/);
    if (scenario === "healthcare") assert.equal(on.requests.length, 3);
    if (scenario === "removal") assert.equal(on.result.meta.verification.findings_removed.length, 1);
  });
}

test("upstream failures still stop before building a card", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-11-29T12:00:00Z") });
  assert.deepEqual(await trace("error", { ...SIGNALS_CONFIG, codeReviewCard: true }),
    await trace("error", { ...SIGNALS_CONFIG, codeReviewCard: false }));
});

test("a code card keeps the full titles at 80 words and fails at 81 without another call", async () => {
  const config = { ...SIGNALS_CONFIG, codeReviewCard: true };
  const original = await trace("healthcare", config);
  const count = cardWordCount(original.result.steps.card);
  for (const limit of [80, 81]) {
    const captured = await trace("healthcare", config, (s) => {
      s.options.options[0].title += " detail".repeat(limit - count);
    });
    assert.equal(captured.requests.length, 3);
    if (limit === 80) {
      assert.equal(cardWordCount(captured.result.steps.card), 80);
      assert.ok(captured.result.steps.card.possible_options[0].endsWith(" detail".repeat(80 - count)));
    } else {
      assert.equal(captured.error.step, "reviewCard");
      assert.match(captured.error.message, /81 words; the limit is 80/);
      assert.equal(captured.error.attempts.length, 1);
      assert.equal(cardWordCount(captured.error.attempts[0].answer), 81);
      assert.equal(captured.error.prompt, undefined, "no invented model prompt for a code-built card");
    }
  }
});

test("code-built answers reuse schema and source checks and fail verification without removing content", () => {
  const valid = fixtureSteps("rooming").card;
  assert.throws(() => checkStepOutput({
    name: "reviewCard", schema: schemas.reviewCard, output: { ...valid, question: "Not the review question" },
  }), (err) => err instanceof StepError && /question/.test(err.message));
  assert.throws(() => checkStepOutput({
    name: "reviewCard", schema: schemas.reviewCard, output: { ...valid, card_title: "Doctor Review" },
  }), (err) => err instanceof StepError && /looks like a person's name/.test(err.message));
  const guarded = checkStepOutput({
    name: "example", schema: { type: "object" }, sourceIds: new Set(),
    output: { source_ids: ["UNKNOWN"], trust_label: "Observed" },
  });
  assert.deepEqual(guarded.output, { source_ids: [], trust_label: "Inferred" });
  assert.equal(guarded.log[0].type, "removed_source");
  assert.throws(() => checkStepOutput({
    name: "reviewCard", schema: schemas.reviewCard, output: valid,
    verify: () => [{ problem: "Unverified card wording", remove: () => assert.fail("must not silently remove") }],
  }), (err) => err instanceof StepError && err.attempts.length === 1 && /Unverified/.test(err.message));
});

test("code card checks also run after numbers-by-reference expansion", async () => {
  const config = { ...SIGNALS_CONFIG, codeReviewCard: true, numbersByReference: true };
  const captured = await trace("healthcare", config);
  assert.ok(captured.result, JSON.stringify(captured.error));
  assert.ok(cardWordCount(captured.result.steps.card) <= 80);
  assert.equal(captured.requests.length, 3);
  assert.equal(captured.result.meta.verification.references.unresolved, 0);
  const count = cardWordCount(captured.result.steps.card);
  const expanded = await trace("healthcare", config, (s) => {
    s.options.options[0].title += " detail".repeat(79 - count) + " {HC-FLOW-20260920-1600.date}";
  });
  assert.equal(expanded.requests.length, 3);
  assert.equal(expanded.error.step, "reviewCard");
  assert.match(expanded.error.message, /81 words; the limit is 80/);
  assert.ok(expanded.error.attempts[0].answer.possible_options[0].endsWith("Sep 20"));
});

test("a code card keeps low confidence and no-library-evidence details honest", async () => {
  const replay = standIn("healthcare", (s) => { s.pattern.confidence = "Low"; });
  const result = await runPipeline({
    ...inputs("healthcare"), evidenceLibrary: [], config: { ...SIGNALS_CONFIG, codeReviewCard: true }, ask: replay.ask,
  });
  assert.equal(result.steps.card.confidence, "Low");
  assert.equal(result.steps.options.recommendation.confidence, "Low");
  assert.deepEqual(result.steps.evidence, []);
  for (const option of result.steps.options.options) {
    assert.equal(option.evidence_strength, "None");
    assert.match(option.local_fit, /No library evidence/);
  }
  assert.equal(result.meta.verification.card, "verified");
});

test("code-supplied location text is still checked for unsupported numbers", async () => {
  const input = inputs("healthcare");
  const location = "Synthetic unit 987654";
  input.windows.forEach((w) => { w.location = location; });
  input.records.forEach((r) => { r.location = location; });
  const replay = standIn("healthcare");
  await assert.rejects(runPipeline({
    ...input, config: { ...SIGNALS_CONFIG, codeReviewCard: true }, ask: replay.ask,
  }), (err) => err instanceof StepError && err.step === "reviewCard" &&
    err.attempts.length === 1 && /987654/.test(err.problems.join(" ")));
  assert.ok(replay.requests.every((r) => !r.messages[0].content.includes("SYSTEM PROMPT: REVIEW CARD")));
});

function standIn(scenario, change = () => {}) {
  const steps = fixtureSteps(scenario === "energy" ? "energy" : "rooming", scenario === "update" ? 1 : 0);
  if (scenario === "removal") {
    steps.pattern.supporting_evidence.find((e) => e.source_id === "HC-CMP-4471").quote = "no matching text in this record";
  }
  if (scenario === "error") steps.options.options.forEach((o) => { o.type = "Process adjustment"; });
  change(steps);
  const replay = askByStep(steps);
  const requests = [];
  const ask = async (messages, options) => {
    requests.push(structuredClone({ messages, options }));
    if (scenario === "retry" && requests.length === 1) return JSON.stringify({ ...steps.pattern, pattern_statement: "Needs review." });
    return replay(messages);
  };
  return { ask, requests };
}

async function trace(scenario, config, change) {
  const { ask, requests } = standIn(scenario, change);
  const progress = [];
  try {
    const result = await runPipeline({ ...inputs(scenario), config, ask, onStep: (step) => progress.push(step) });
    return { requests, progress, result };
  } catch (err) {
    if (!(err instanceof StepError)) throw err;
    return { requests, progress, error: { message: err.message, step: err.step, problems: err.problems, attempts: err.attempts, prompt: err.prompt } };
  }
}

// SHA-256 of the complete requests (including schemas/settings), progress, result or
// StepError at ebcf573, captured BEFORE changing the engine. Only the clock is fixed.
// Captured again on 2026-12-05 for the good-catch rule (founder's approval): with
// meta.verification.good_catch taken out, the energy rules version set back to 2026-11-29 and
// EN-INC-20260920-06 taken out of meta.safety_conditions_negated, every scenario gave the earlier
// hash; the requests sent to the model are unchanged.
// Captured again on 2026-12-05 when the default model became qwen3:8b (founder's approval): with
// the model set back to "command-r" every scenario gave the hash above, so the model's name in
// each request is the only change.
// Captured again on 2026-12-05 for the not-fitting rule in the analysis step (founder's
// approval): with meta.verification.not_fit_cited taken out, every scenario gave the hash above,
// so the new (empty) tally is the only change.
const baseline = {
  healthcare: "a7540588917ba3bef2cf58a8c32c2ff99583e1401ada85282d1212ad2da59ffc",
  energy: "8ea20011675bfb30f6da964bbb4f2f3fd0b8a2038217d112d3f1b44106cc220e",
  update: "e104d5c3e1908c9e67ed68c1a970f9f0051003e1443e3c172f33d033d4959aba",
  retry: "92f8eb9b9832a837406878019511d95ae53ac097c8b7198f734c6c0705e60838",
  removal: "777258f496c4bce677b4b718386ff325c4512694feabcee35f8dc55116503387",
  error: "7ad50a2f0ff97bed8889fe3445080cc994821cf1cbba4ecee2bfc89f22cbdba8",
};

test("the review card is built in code by default (src/config.js, since 2026-12-05)", () => {
  assert.equal(SIGNALS_CONFIG.codeReviewCard, true);
});

for (const scenario of cases) {
  test(`switch off preserves the pre-change ${scenario} requests and outcome`, async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-11-29T12:00:00Z") });
    const omitted = { ...SIGNALS_CONFIG };
    delete omitted.codeReviewCard;
    for (const config of [{ ...SIGNALS_CONFIG, codeReviewCard: false }, omitted]) {
      const captured = await trace(scenario, config);
      if (scenario === "error") assert.equal(captured.error.step, "options");
      else assert.ok(captured.result, JSON.stringify(captured.error));
      assert.equal(createHash("sha256").update(JSON.stringify(captured)).digest("hex"), baseline[scenario]);
    }
  });
}
