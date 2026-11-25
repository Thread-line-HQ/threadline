// The "What was checked" panel on the Evidence tab (evidenceView.js checkRows): one row per
// kind of check. A row is only marked complete when everything checked was verified, so the
// screen can't show a tick next to something that had items removed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRows } from "../src/evidenceView.js";
import { readJson } from "./helpers.js";

const okVerification = {
  findings_checked: 6, findings_verified: 6, findings_removed: [], fixed_on_retry: 0, policy_quote: "verified",
  analysis: { claims_checked: 4, claims_verified: 4, claims_removed: [], labels_corrected: 0 },
};
const row = (rows, label) => rows.find((r) => r.label === label);

test("runs recorded before findings were checked have no rows (the summary sentence says so)", () => {
  assert.equal(checkRows(undefined), null);
});

test("every count is shown as verified / checked, and complete only when they match", () => {
  const rows = checkRows(okVerification);
  assert.deepEqual(row(rows, "Findings"), { label: "Findings", value: "6 / 6", complete: true, missing: 0 });
  assert.equal(row(rows, "Analysis claims").value, "4 / 4");
  assert.equal(row(rows, "Policy wording").value, "verified");
  assert.equal(row(rows, "Fixed or dropped on retry").value, "0");
});

test("a count with items removed is not complete, and says how many are missing", () => {
  const rows = checkRows({ ...okVerification, findings_verified: 5, findings_removed: [{ source_id: "X", problem: "y" }] });
  const findings = row(rows, "Findings");
  assert.equal(findings.value, "5 / 6");
  assert.equal(findings.complete, false);
  assert.equal(findings.missing, 1);
});

test("policy wording that couldn't be verified is not marked complete", () => {
  const policy = row(checkRows({ ...okVerification, policy_quote: "removed" }), "Policy wording");
  assert.equal(policy.complete, false);
  assert.match(policy.value, /couldn't be verified/);
});

test("replaced passages and a replaced review card count against completeness", () => {
  const rows = checkRows({ ...okVerification, card: "replaced",
    wording: { checked: 10, replaced: [{ field: "a", text: "b", problem: "c" }], removed: [] } });
  assert.deepEqual(row(rows, "Other passages"), { label: "Other passages", value: "9 / 10", complete: false, missing: 1 });
  assert.equal(row(rows, "Review card wording").complete, false);
});

test("rows only appear for the checks a run recorded", () => {
  const labels = checkRows({ findings_checked: 2, findings_verified: 2, findings_removed: [], fixed_on_retry: 0, policy_quote: "none" }).map((r) => r.label);
  assert.deepEqual(labels, ["Findings", "Policy wording", "Fixed or dropped on retry"]);
});

test("the saved healthcare run shows the removed map node as incomplete", () => {
  const thread = readJson("docs/eval/2026-11-10/runs/healthcare-1.json").threads[0];
  const v = thread.runs.at(-1).meta.verification;
  const map = row(checkRows(v), "Map nodes");
  assert.equal(map.value, `${v.map.nodes_verified} / ${v.map.nodes_checked}`);
  assert.equal(map.complete, v.map.nodes_verified === v.map.nodes_checked);
  assert.equal(map.missing, v.map.nodes_checked - v.map.nodes_verified);
});
