// The pipeline is a list of steps run by one loop (src/pipeline/steps.js and run.js). The rules
// each step enforces are tested in pipeline.test.js; this file tests the list and the loop: the
// order the steps run in, what the progress callback is told, what each step hands to the model,
// and that every step describes itself in full.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecordFile, findTriggeredWindows } from "../src/records.js";
import { runPipeline } from "../src/pipeline.js";
import { makeContext } from "../src/pipeline/context.js";
import { runSteps } from "../src/pipeline/run.js";
import { STEPS } from "../src/pipeline/steps.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { fixtureSteps, replayAsk } from "./helpers.js";
// These tests were recorded before the review card was built in code by default (2026-12-05), so they
// keep the model-written card. The code-built card has its own tests: tests/codeReviewCard.test.js.
SIGNALS_CONFIG.codeReviewCard = false;

const rules = loadRules();
const records = loadEvalPack("healthcare", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));
const windows = findTriggeredWindows(records, rules);
const recorded = () => { const s = fixtureSteps("rooming"); return [s.pattern, s.analysis, s.options, s.card]; };
const inputs = (extra = {}) => ({ windows, records, rules, evidenceLibrary: loadEvidenceLibrary(), schemas: loadSchemas(), config: SIGNALS_CONFIG, ...extra });

test("a run announces its steps in order, and asks the model right after each announcement", async () => {
  const replay = replayAsk(recorded());
  const events = [];
  const ask = (messages, settings) => { events.push("ask"); return replay.ask(messages, settings); };
  await runPipeline(inputs({ ask, onStep: (name) => events.push(name) }));
  // evidence is picked by code, so it is announced but nothing is asked
  assert.deepEqual(events, ["pattern", "ask", "analysis", "ask", "evidence", "options", "ask", "reviewCard", "ask"]);
});

test("each model step is asked with its own temperature and its own answer format", async () => {
  const replay = replayAsk(recorded());
  const settings = [];
  const ask = (messages, given) => { settings.push(given); return replay.ask(messages, given); };
  const config = { ...SIGNALS_CONFIG, temperatures: { pattern: 0.11, analysis: 0.22, options: 0.33, reviewCard: 0.44 } };
  const schemas = loadSchemas();
  await runPipeline(inputs({ ask, config, schemas }));
  assert.deepEqual(settings.map((x) => x.temperature), [0.11, 0.22, 0.33, 0.44]);
  assert.deepEqual(settings.map((x) => x.format), [schemas.pattern, schemas.analysis, schemas.options, schemas.reviewCard]);
  assert.ok(settings.every((x) => x.model === config.model));
});

test("every step in the list describes itself in full", async () => {
  const ctx = makeContext({ ...inputs({ ask: replayAsk(recorded()).ask, onStep: () => {} }) });
  const described = [];
  await runSteps(ctx, STEPS.map((make) => (c) => { const step = make(c); described.push(step); return step; }));
  assert.deepEqual(described.map((s) => s.name), ["pattern", "analysis", "evidence", "options", "reviewCard", "wording", "references"]);
  for (const step of described) {
    assert.equal(typeof step.retry, "string", `${step.name} says what happens on a retry`);
    assert.ok(step.retry.length > 0, step.name);
    if (step.run) continue; // a step done by code has no prompt, answer format or checks
    assert.ok(ctx.schemas[step.schema], `${step.name} has an answer format`);
    assert.equal(typeof step.prompt, "function", step.name);
    assert.equal(typeof step.checks, "function", step.name);
    assert.equal(typeof step.after, "function", step.name);
  }
});

// The loop on its own, with made-up steps.
const fakeContext = () => {
  const events = [];
  return {
    events,
    schemas: { first: { title: "the first answer format" } },
    config: { temperatures: { first: 0.5 } },
    onStep: (name) => events.push(`announce ${name}`),
    step: async (args) => { events.push(`ask ${args.name}`); return `answer to ${args.name}`; },
  };
};

test("the loop builds each step just before it runs, so a step can use what the steps before it handed on", async () => {
  const ctx = fakeContext();
  await runSteps(ctx, [
    () => ({ name: "first", schema: "first", prompt: () => "p", checks: () => [], after: (answer) => ({ heard: answer }) }),
    ({ heard }) => ({ name: "second", announce: false, run: () => `${heard}, then code`, after: (answer) => ({ finished: answer }) }),
  ]);
  assert.equal(ctx.finished, "answer to first, then code");
});

test("the loop does a step's before() first, announces it unless told not to, and gives the model the step's parts", async () => {
  const ctx = fakeContext();
  let given;
  ctx.step = async (args) => { ctx.events.push(`ask ${args.name}`); given = args; return {}; };
  const checks = () => ["a problem"];
  const verify = () => [];
  await runSteps(ctx, [
    () => ({
      name: "first", schema: "first", before: () => ctx.events.push("before first"),
      prompt: () => "the prompt", sourceIds: () => new Set(["R1"]), evidenceIds: () => new Set(["E1"]), checks, verify,
    }),
    () => ({ name: "quiet", announce: false, run: () => ctx.events.push("code only") }),
  ]);
  assert.deepEqual(ctx.events, ["before first", "announce first", "ask first", "code only"]);
  assert.deepEqual(given, {
    name: "first", schema: ctx.schemas.first, temperature: 0.5, prompt: "the prompt",
    sourceIds: new Set(["R1"]), evidenceIds: new Set(["E1"]), checks, verify,
  });
});

test("when a step stops the run, no later step is built or asked", async () => {
  const ctx = fakeContext();
  ctx.step = async () => { throw new Error("the run stopped"); };
  let built = false;
  await assert.rejects(runSteps(ctx, [
    () => ({ name: "first", schema: "first", prompt: () => "p", checks: () => [] }),
    () => { built = true; return { name: "second", run: () => {} }; },
  ]), /the run stopped/);
  assert.equal(built, false);
});
