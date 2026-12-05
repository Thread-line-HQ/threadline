import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs, runEvaluation } from "../scripts/evaluate.js";
import { replayRun, loadInputs } from "../scripts/eval/replay.js";
import { fixtureSteps, askByStep } from "./helpers.js";

for (const mode of ["default", "off", "on"]) {
  // The imported pack joined "all" on 2026-12-05 (founder's decision), with its own stand-in answers.
  test(`scorecard ${mode} records the switch and uses it in initial, update, energy and imported runs`, async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "threadline-code-card-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const standIns = {
      healthcare: askByStep(fixtureSteps("rooming")),
      healthcare_update: askByStep(fixtureSteps("rooming", 1)),
      energy: askByStep(fixtureSteps("energy")),
      imported: askByStep(fixtureSteps("imported")),
    };
    let stage;
    let availabilityChecks = 0;
    // On by default since 2026-12-05; --no-code-review-card turns it off.
    const on = mode !== "off";
    const args = parseArgs(["--runs", "1", ...(mode === "on" ? ["--code-review-card"] : mode === "off" ? ["--no-code-review-card"] : [])]);
    const { summary } = await runEvaluation({
      ...args, outDir: dir, gitCommit: "test-only", now: new Date("2026-11-29T12:00:00Z"),
      checkOllama: async () => { availabilityChecks++; },
      ask: (messages, options) => {
        assert.ok(standIns[stage], "a stage must be selected before any model request");
        return standIns[stage](messages, options);
      },
      onProgress: (message) => {
        const next = Object.keys(standIns).find((s) => message.endsWith(`: ${s}`));
        if (next) stage = next;
      },
    });
    assert.equal(availabilityChecks, 1);
    const settings = JSON.parse(readFileSync(join(dir, "settings.json"), "utf8"));
    assert.equal(settings.code_review_card, on);
    assert.equal(summary.codeReviewCard, on);
    assert.match(readFileSync(join(dir, "scorecard.md"), "utf8"),
      new RegExp(`Code-built review card: ${on ? "on" : "off"}`));
    for (const [name, ask] of Object.entries(standIns)) {
      assert.equal(ask.calls.filter((s) => s === "card").length, on ? 0 : 1, name);
      assert.ok(ask.calls.includes("options"), name);
      assert.equal(summary.stages[name].scored[0].error, undefined, name);
    }
    const run = JSON.parse(readFileSync(join(dir, "runs/healthcare-1.json"), "utf8"));
    assert.equal(run.threads.length, 1, "update still updates the same Thread");
    assert.equal(run.threads[0].runs.length, 2);
    assert.ok(["Inferred", "Flagged"].includes(run.threads[0].status));
    if (mode === "default") delete settings.code_review_card; // older settings files
    for (const pack of ["healthcare", "energy", "imported"]) {
      const saved = JSON.parse(readFileSync(join(dir, "runs", `${pack}-1.json`), "utf8"));
      const replayed = await replayRun(saved, settings, loadInputs());
      assert.equal(replayed.mode, "exact");
      for (const stage of replayed.stages) assert.equal(stage.status, "same", JSON.stringify(stage));
    }
  });
}

test("a code-card failure is saved for inspection and never falls back to a model card", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "threadline-code-card-failure-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const steps = fixtureSteps("rooming");
  steps.options.options[0].title = "review ".repeat(81).trim();
  const ask = askByStep(steps);
  await runEvaluation({
    packs: ["healthcare"], runs: 1, codeReviewCard: true, ask,
    outDir: dir, gitCommit: "test-only", checkOllama: async () => {},
  });
  assert.deepEqual(ask.calls, ["pattern", "analysis", "options"]);
  const run = JSON.parse(readFileSync(join(dir, "runs/healthcare-1.json"), "utf8"));
  const failed = run.stages[0].failed_steps[0];
  assert.equal(failed.step, "reviewCard");
  assert.equal(failed.attempts.length, 1);
  assert.match(failed.attempts[0].problems.join(" "), /limit is 80/);
  assert.equal(failed.attempts[0].answer.possible_options[0], steps.options.options[0].title);
  assert.equal(run.stages[0].passed, false);
  assert.match(run.stages[1].error, /Skipped because the earlier stage/);
});
