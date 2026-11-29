import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { runPipeline } from "../src/pipeline.js";
import { StepError } from "../src/llm.js";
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
const baseline = {
  healthcare: "03a0bce6d2baf2b0c3d4d6708fe28b8fe475783d3154ee304f252725c78ee8e2",
  energy: "f1f8b4d59072eee3ac73a9939680bdf900ae1edfb7d1b7252bea2a5c9155642c",
  update: "bca07e963e5a38b92a49faeb1082e889e53a5d36889da8bfaa9dc114afb4ca90",
  retry: "ed4c9a490c0f631fad2fba1f2b8c2413ff70c99dd6a6d23373c42a1217c90f02",
  removal: "cb75596f49ebb2567920a4603bf8de9e17373df6a90d4fe0a5db86609ab7dff1",
  error: "e7efa5247f71e7be86623f5d62f3837388eee62ca53c9a5cdbdf86b07861992c",
};

for (const scenario of cases) {
  test(`switch off preserves the pre-change ${scenario} requests and outcome`, async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-11-29T12:00:00Z") });
    const omitted = { ...SIGNALS_CONFIG };
    delete omitted.codeReviewCard;
    for (const config of [SIGNALS_CONFIG, { ...SIGNALS_CONFIG, codeReviewCard: false }, omitted]) {
      const captured = await trace(scenario, config);
      if (scenario === "error") assert.equal(captured.error.step, "options");
      else assert.ok(captured.result, JSON.stringify(captured.error));
      assert.equal(createHash("sha256").update(JSON.stringify(captured)).digest("hex"), baseline[scenario]);
    }
  });
}
