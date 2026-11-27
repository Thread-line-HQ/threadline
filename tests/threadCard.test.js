// The Thread page's cards: the actions card heading (signalsFormat.js actionsHeading) and the
// short check line under "What Threadline noticed" (evidenceView.js checkShort).
import { test } from "node:test";
import assert from "node:assert/strict";
import { actionsHeading } from "../src/signalsFormat.js";
import { checkShort, verificationSummary } from "../src/evidenceView.js";
import { headerActions } from "../src/signalsData.js";
import { readJson } from "./helpers.js";

test("actions card: with no role chosen there is no heading, only the pointer to the role menu", () => {
  for (const open of [true, false]) {
    for (const hasActions of [true, false]) {
      assert.equal(actionsHeading({ role: "", mine: false, hasActions, open, status: open ? "Flagged" : "Closed" }), null);
    }
  }
  // The card then shows headerActions' note on its own: never "Not your turn yet, as".
  const thread = readJson("docs/eval/2026-11-10/runs/healthcare-1.json").threads[0];
  assert.deepEqual(headerActions(thread, ""), { actions: [], note: "Choose a role (top right) to act on this Thread." });
});

test("actions card: with a role, it says whose turn it is", () => {
  assert.equal(actionsHeading({ role: "Manager", mine: true, hasActions: true, open: true, status: "Flagged" }), "Needs your review, as Manager");
  assert.equal(actionsHeading({ role: "Front-line lead", mine: false, hasActions: false, open: true, status: "Flagged" }), "Not your turn yet, as Front-line lead");
  assert.equal(actionsHeading({ role: "Front-line lead", mine: false, hasActions: true, open: true, status: "Flagged" }), "Not your turn yet. As Front-line lead, you can still:");
  // A closed Thread with nothing left to do says just its status (main, 668c58c).
  assert.equal(actionsHeading({ role: "Manager", mine: false, hasActions: false, open: false, status: "Closed" }), "Closed");
  assert.equal(actionsHeading({ role: "Manager", mine: false, hasActions: true, open: false, status: "Closed" }), "Closed. As Manager, you can still:");
});

test("check line: short, and always says how many were removed or replaced", () => {
  const latest = (path) => readJson(path).threads[0].runs.at(-1).meta.verification;
  assert.equal(checkShort(latest("docs/eval/2026-11-10/runs/healthcare-1.json")), "Checked against the records; 1 removed as unverified.");
  assert.equal(checkShort(latest("docs/eval/2026-11-09-2/runs/energy-1.json")), "Checked against the records; nothing removed.");
  const v = {
    findings_checked: 3, findings_verified: 2, findings_removed: ["x"], fixed_on_retry: 0, policy_quote: "removed", card: "replaced",
    wording: { checked: 4, replaced: ["a"], removed: [] },
  };
  assert.equal(checkShort(v), "Checked against the records; 2 removed and 2 replaced as unverified.");
  // A run from before the checks says so, as the full summary does.
  assert.equal(checkShort(undefined), verificationSummary(undefined));
});
