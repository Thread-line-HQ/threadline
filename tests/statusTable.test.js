// Every status × every action × every permission kind: what's allowed and what's refused.
// This pins the Thread status rules (src/threads.js) as they are, so any change
// to them shows up here. Spec: docs/specs/2026-11-29-thread-lifecycle.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  STATUSES, sendForValidation, notARealPattern, requestMoreInformation, recordDecision, startOutcomeReview,
  closeWithOutcome, confirmPattern, doesNotMatch, addContext, reopenThread, joinInto, undoJoin,
} from "../src/threads.js";
import { readJson, clone } from "./helpers.js";

const NOW = new Date("2026-11-04T12:00:00Z");
const ROLES = { manager: "Manager", "front-line": "Front-line lead", none: "" };

function threadIn(status, id = "THR-T") {
  const t = clone(readJson("docs/test-results/2026-09-28/rooming-thread.json"));
  Object.assign(t, { id, status, decision: null, outcome: null, history: [{ time: NOW.toISOString(), status, by: "Threadline", note: "set up" }] });
  if (["Decision recorded", "Outcome review due", "Closed"].includes(status)) {
    t.decision = { option_id: "O1", option_title: "x", role: "Manager", date: NOW.toISOString() };
    t.outcome_review_due = "2026-11-18";
  }
  return t;
}

// Each action, and the statuses each permission kind may use it in. Everything else is refused.
// [action name, run, { manager: [...], "front-line": [...] }, status after (null = unchanged)]
const ALL = STATUSES;
const OPEN = ["Inferred", "Flagged", "Under review", "Validated pattern", "Decision recorded", "Outcome review due"];
const TABLE = [
  ["Send for front-line validation", (t, r) => sendForValidation(t, r, NOW), { manager: ["Inferred", "Flagged"] }, "Under review"],
  ["Not a real pattern", (t, r) => notARealPattern(t, r, "reason", NOW), { manager: ["Inferred", "Flagged", "Under review"] }, "Not confirmed"],
  // No status check today: a manager can note a request on any Thread, even a closed one.
  ["Request more information", (t, r) => requestMoreInformation(t, r, "what", NOW), { manager: ALL }, null],
  ["Record a decision", (t, r) => recordDecision(t, r, "O1", NOW), { manager: ["Validated pattern"] }, "Decision recorded"],
  ["Start outcome review", (t, r) => startOutcomeReview(t, r, NOW), { manager: ["Decision recorded"] }, "Outcome review due"],
  ["Close with outcome", (t, r) => closeWithOutcome(t, r, { whatHappened: "x", helped: "Yes" }, NOW), { manager: ["Outcome review due"] }, "Closed"],
  ["Confirm pattern", (t, r) => confirmPattern(t, r, NOW), { "front-line": ["Under review"] }, "Validated pattern"],
  // The status table allows Not confirmed from Inferred and Flagged too; the screen only offers it Under review.
  ["Doesn't match what I see", (t, r) => doesNotMatch(t, r, "reason", NOW), { "front-line": ["Inferred", "Flagged", "Under review"] }, "Not confirmed"],
  // Either kind, any status: context never changes the status.
  ["Add context", (t, r) => addContext(t, r, "note", NOW), { manager: ALL, "front-line": ALL }, null],
  ["Reopen Thread", (t, r) => reopenThread(t, r, "reason", NOW), { manager: ["Closed", "Not confirmed"] }, "Under review"],
  ["Same pattern as another Thread", (t, r) => joinInto(t, threadIn("Inferred", "THR-OTHER"), r, "reason", NOW), { manager: OPEN }, "Closed"],
];

for (const [name, run, allowed, after] of TABLE) {
  test(`${name}: allowed and refused, for every status and permission kind`, () => {
    for (const status of STATUSES) {
      for (const [kind, role] of Object.entries(ROLES)) {
        const t = threadIn(status);
        const ok = (allowed[kind] ?? []).includes(status);
        if (ok) {
          assert.doesNotThrow(() => run(t, role), `${name} should be allowed for ${kind} in ${status}`);
          assert.equal(t.status, after ?? status, `${name} from ${status}`);
          assert.equal(t.history.at(-1).by, role, "every action records the role that pressed it");
        } else {
          assert.throws(() => run(t, role), `${name} should be refused for ${kind} in ${status}`);
          assert.equal(t.status, status, `a refused ${name} leaves ${status} as it was`);
        }
      }
    }
  });
}

test("Undo join: only a manager, only on a joined Thread, and back to the status it had", () => {
  for (const status of OPEN) {
    for (const [kind, role] of Object.entries(ROLES)) {
      const into = threadIn("Inferred", "THR-INTO");
      const t = threadIn(status);
      assert.throws(() => undoJoin(t, into, "Manager", "x", NOW), /isn't joined/);
      joinInto(t, into, "Manager", "same", NOW);
      if (kind === "manager") {
        undoJoin(t, into, role, "different", NOW);
        assert.equal(t.status, status);
      } else {
        assert.throws(() => undoJoin(t, into, role, "different", NOW));
        assert.equal(t.status, "Closed");
      }
    }
  }
});
