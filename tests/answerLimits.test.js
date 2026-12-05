// Issue 16 follow-up (founder, 2026-11-27): every list in the four answer formats has a length
// limit, so no list can run on (Ollama holds the model to these while it writes). The limits are
// sized well above every saved answer. No model needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { validateAgainstSchema } from "../src/llm.js";
import { parseRecordFile, findTriggeredWindows } from "../src/records.js";
import { runPipeline } from "../src/pipeline.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { ROOT, fixtureSteps, replayAsk, clone } from "./helpers.js";
// These tests were recorded before the review card was built in code by default (2026-12-05), so they
// keep the model-written card. The code-built card has its own tests: tests/codeReviewCard.test.js.
SIGNALS_CONFIG.codeReviewCard = false;

const schemas = loadSchemas();

/** Every list in a schema that has no maxItems, by path. */
function unlimitedLists(schema, path = "") {
  if (!schema || typeof schema !== "object") return [];
  const here = schema.type === "array" && schema.maxItems === undefined ? [path] : [];
  return [...here, ...Object.entries(schema).flatMap(([key, value]) => unlimitedLists(value, `${path}/${key}`))];
}

test("every list in every answer format has a length limit", () => {
  for (const [name, schema] of Object.entries(schemas)) assert.deepEqual(unlimitedLists(schema), [], name);
});

test("every saved answer fits the limits, apart from the 4 maps with more than 24 edges", () => {
  const STEP_SCHEMA = { pattern: "pattern", analysis: "analysis", options: "options", card: "reviewCard" };
  const over = [];
  let checked = 0;
  const evalDir = join(ROOT, "docs/eval");
  for (const day of readdirSync(evalDir)) {
    const runsDir = join(evalDir, day, "runs");
    if (!existsSync(runsDir)) continue;
    for (const file of readdirSync(runsDir)) {
      for (const thread of JSON.parse(readFileSync(join(runsDir, file), "utf8")).threads ?? []) {
        for (const run of thread.runs ?? []) {
          for (const [step, schemaName] of Object.entries(STEP_SCHEMA)) {
            if (!run.steps?.[step]) continue;
            checked++;
            over.push(...validateAgainstSchema(run.steps[step], schemas[schemaName]).filter((p) => /allows at most/.test(p)));
          }
        }
      }
    }
  }
  assert.ok(checked > 400, `saved answers checked: ${checked}`);
  // Saved runs only grow; the known over-limit maps (2026-11-04-6, -11-05-3, -11-24-2, -11-24-6) stay 4.
  assert.deepEqual([...new Set(over)], ["answer.graph.edges: allows at most 24 items"]);
  assert.equal(over.length, 4);
});

test("a map with exactly 24 edges goes through the whole pipeline", async () => {
  const rules = loadRules();
  const records = loadEvalPack("healthcare", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));
  const windows = findTriggeredWindows(records, rules);
  const s = fixtureSteps("rooming");
  const analysis = clone(s.analysis);
  const ids = analysis.graph.nodes.map((n) => n.id);
  const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]));
  analysis.graph.edges = pairs.slice(0, 24).map(([source, target]) => ({ source, target, relationship: "contributes to", weight: 1, inferred: true }));
  assert.equal(analysis.graph.edges.length, 24, "the fixture needs enough nodes for 24 different pairs");
  const replay = replayAsk([s.pattern, analysis, s.options, s.card]);
  const result = await runPipeline({ windows, records, rules, evidenceLibrary: loadEvidenceLibrary(), schemas, config: SIGNALS_CONFIG, ask: replay.ask });
  assert.equal(replay.calls.length, 4, "no retry was needed");
  assert.ok(result.steps.analysis.graph.edges.length > 0);
});
