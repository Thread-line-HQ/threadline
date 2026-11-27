// Showing the checking on a Thread's first opening (evidenceView.js checkSequence): the steps and
// the one-line summary use only the saved run's own check results, through checkRows, so the
// screen never shows a number the run doesn't have, and never says "nothing removed" when
// something was removed or replaced.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSequence } from "../src/evidenceView.js";
import { readJson } from "./helpers.js";

const latest = (path) => readJson(path).threads[0].runs.at(-1).meta.verification;

test("checking: the healthcare sample run, step by step, with its real counts", () => {
  const seq = checkSequence(latest("docs/eval/2026-11-10/runs/healthcare-1.json"));
  assert.deepEqual(seq.steps.map((s) => s.done), [
    "14 of 14 findings verified",
    "4 of 4 analysis claims, 5 of 6 map nodes verified",
    "10 of 10 other passages verified; policy wording verified; review card wording verified",
  ]);
  assert.equal(seq.summary, "14 of 14 findings, 4 of 4 analysis claims, 5 of 6 map nodes, 10 of 10 other passages verified; 1 removed or replaced as unverified");
  assert.equal(seq.removed, 1);
});

test("checking: the energy sample run had nothing removed, and says so", () => {
  const seq = checkSequence(latest("docs/eval/2026-11-09-2/runs/energy-1.json"));
  assert.equal(seq.summary, "12 of 12 findings, 4 of 4 analysis claims, 9 of 9 map nodes, 10 of 10 other passages verified; nothing removed");
  assert.equal(seq.removed, 0);
});

test("checking: a removed policy quote and a replaced card count as removed or replaced", () => {
  const v = {
    findings_checked: 1, findings_verified: 1, findings_removed: [], fixed_on_retry: 0,
    policy_quote: "removed", card: "replaced",
  };
  const seq = checkSequence(v);
  // Only the findings were counted, so there are two steps, and the singular reads naturally.
  assert.deepEqual(seq.steps.map((s) => s.done), [
    "1 of 1 finding verified",
    "Policy wording couldn't be verified and was removed; review card wording replaced (it mentioned figures not in the records)",
  ]);
  assert.equal(seq.summary, "1 of 1 finding verified; 2 removed or replaced as unverified");
});

test("checking: a run recorded before the checks has no sequence", () => {
  assert.equal(checkSequence(undefined), null);
  assert.equal(checkSequence(null), null);
});
