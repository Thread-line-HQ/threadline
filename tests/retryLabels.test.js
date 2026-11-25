// The web build's labels for retry messages (web/retry-labels.js): every message in every saved
// scorecard run gets a specific label, and none of the engine's wording survives labelling.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { labelsIn, labelThread, labelVerifySource } from "../web/retry-labels.js";

const EVAL = new URL("../docs/eval/", import.meta.url);
const runs = readdirSync(EVAL, { recursive: true })
  .filter((f) => /runs[\\/].*\.json$/.test(f))
  .map((f) => ({ file: f, run: JSON.parse(readFileSync(new URL(f, EVAL), "utf8")) }));

/** The engine's messages in a saved Thread: run-log problems and removed-item reasons. */
function messagesIn(thread) {
  const out = [];
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) (k === "problem" && typeof x === "string" ? out.push(x) : walk(x));
  };
  for (const run of thread.runs ?? []) {
    for (const l of run.log ?? []) {
      if (l.type === "problems") out.push(l.detail);
      if (l.type === "unverified_removed") out.push(l.detail.match(/\((.*)\)$/s)?.[1] ?? "");
    }
    walk(run.meta);
  }
  return out;
}

test("saved runs exist to check against", () => assert.ok(runs.length > 0));

test("every retry message in the saved runs gets a specific label", () => {
  const generic = runs.flatMap(({ file, run }) =>
    (run.threads ?? []).flatMap(messagesIn).filter((m) => labelsIn(m).includes("A code check found a problem")).map((m) => `${file}: ${m}`));
  assert.deepEqual(generic, []);
});

test("labelled Threads keep none of the engine's wording", () => {
  for (const { file, run } of runs) {
    for (const thread of run.threads ?? []) {
      const labelled = JSON.stringify(labelThread(thread));
      for (const message of messagesIn(thread)) {
        // Sentences of the engine's own wording. The model's quoted text ("…") and record
        // references ({ID.field}) may stay: they're the model's and the records' words.
        const pieces = message.replace(/"[^"]*"|\{[^}]*\}/g, "|").split(/[|.;()]/).map((s) => s.trim());
        for (const piece of pieces.filter((s) => s.length >= 20 && s.split(" ").length >= 4)) {
          assert.ok(!labelled.includes(piece), `${file}: still contains "${piece}"`);
        }
      }
    }
  }
});

test("the 'Learn more' retry gets its own label, both wordings (issue 15)", async () => {
  const { learnMoreProblem } = await import("../src/pipeline.js");
  const opts = (n) => ({ options: Array.from({ length: n }, (_, i) => ({ option_id: `O${i + 1}` })), recommendation: { leading_option_id: "O1" } });
  for (const message of [learnMoreProblem(opts(2)), learnMoreProblem(opts(3))]) {
    const thread = { runs: [{ log: [{ step: "options", type: "problems", detail: message, attempt: 1 }] }] };
    assert.equal(labelThread(thread).runs[0].log[0].detail, 'No "Learn more" option; retried once');
  }
});

test("problems on the retry are labelled as stopping the step", () => {
  const thread = { runs: [{ log: [{ step: "options", type: "problems", detail: "recommendation.rationale has 3 sentences; rule 4 allows two or fewer. Shorten it.", attempt: 2 }] }] };
  assert.equal(labelThread(thread).runs[0].log[0].detail, "Rationale too long; step stopped after the retry");
});

test("the quote check's messages become labels in the web build's copy of verify.js", () => {
  const source = readFileSync(new URL("../src/verify.js", import.meta.url), "utf8");
  const labelled = labelVerifySource(source);
  assert.ok(!labelled.includes("Copy the words exactly"));
  assert.ok(labelled.includes("export function quoteProblem"));
});
