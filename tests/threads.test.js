// Thread status rules (spec section 10): only people move a Thread past Flagged.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pipelineStatus, sendForValidation, confirmPattern, recordDecision, startOutcomeReview, closeWithOutcome,
  notARealPattern, requestMoreInformation, doesNotMatch, addContext, addCause, undoCorrection, reopenThread,
  setRoleSetup, permissionOf,
} from "../src/threads.js";
import { readRoleSetup, saveRoleList, DEFAULT_ROLES } from "../src/roles.js";
import { readJson, clone } from "./helpers.js";

const NOW = new Date("2026-11-04T12:00:00Z");
function freshThread() {
  const t = clone(readJson("docs/test-results/2026-09-28/rooming-thread.json"));
  Object.assign(t, { status: "Inferred", decision: null, outcome: null, history: [] });
  return t;
}

test("the pipeline can't set any status past Flagged", () => {
  assert.throws(() => pipelineStatus(freshThread(), "Under review", "x", NOW), /may only set Inferred or Flagged/);
});

test("a decision can't be recorded before the pattern is validated", () => {
  assert.throws(() => recordDecision(freshThread(), "Manager", "O1", NOW), /once a front-line lead has validated/);
});

test("roles gate the buttons", () => {
  assert.throws(() => sendForValidation(freshThread(), "Front-line lead", NOW), /"Send for front-line validation" needs manager permission/);
  const t = freshThread();
  sendForValidation(t, "Manager", NOW);
  assert.throws(() => confirmPattern(t, "Manager", NOW), /"Confirm pattern" needs front-line permission/);
});

test("the full path from Inferred to Closed works with the right roles", () => {
  const t = freshThread();
  sendForValidation(t, "Manager", NOW);
  confirmPattern(t, "Front-line lead", NOW);
  recordDecision(t, "Manager", "O1", NOW);
  startOutcomeReview(t, "Manager", NOW);
  closeWithOutcome(t, "Manager", { whatHappened: "Tracked for two weeks.", helped: "Partly" }, NOW);
  assert.equal(t.status, "Closed");
  assert.equal(t.decision.option_id, "O1");
});

test('"Decision recorded" is a status a person can see after recording a decision', () => {
  const t = freshThread();
  sendForValidation(t, "Manager", NOW);
  confirmPattern(t, "Front-line lead", NOW);
  recordDecision(t, "Manager", "O1", NOW);
  assert.equal(t.status, "Decision recorded");
  assert.ok(t.outcome_review_due, "the review date is set when the decision is recorded");
});

test("only a Manager pressing \"Start outcome review\" moves a decision on to its outcome review", () => {
  const t = freshThread();
  sendForValidation(t, "Manager", NOW);
  confirmPattern(t, "Front-line lead", NOW);
  recordDecision(t, "Manager", "O1", NOW);
  assert.throws(() => startOutcomeReview(t, "Front-line lead", NOW), /"Start outcome review" needs manager permission/);
  assert.throws(() => closeWithOutcome(t, "Manager", { whatHappened: "x", helped: "Yes" }, NOW), /can't move/);
  startOutcomeReview(t, "Manager", NOW);
  assert.equal(t.status, "Outcome review due");
  assert.equal(t.history.at(-1).by, "Manager");
});

// ---------- Roles set up per customer (docs/specs/2026-11-23-roles-per-customer.md) ----------
// The checks use permission kinds, never role names, so a customer's own roles work the same.

const customRoles = () => readRoleSetup({
  default: DEFAULT_ROLES,
  domains: { Healthcare: [{ name: "Unit manager", permission: "manager" }, { name: "Charge nurse", permission: "front-line" }] },
}).setup;
/** Run a test with the customer's roles, then put today's two back for the other tests. */
const withRoles = (setup, fn) => {
  setRoleSetup(setup);
  try {
    fn();
  } finally {
    setRoleSetup(null);
  }
};

test("custom roles: the full path works with the customer's own role names", () => withRoles(customRoles(), () => {
  const t = freshThread(); // a Healthcare Thread
  sendForValidation(t, "Unit manager", NOW);
  confirmPattern(t, "Charge nurse", NOW);
  recordDecision(t, "Unit manager", "O1", NOW);
  startOutcomeReview(t, "Unit manager", NOW);
  closeWithOutcome(t, "Unit manager", { whatHappened: "Tracked for two weeks.", helped: "Partly" }, NOW);
  assert.equal(t.status, "Closed");
  assert.deepEqual(t.history.map((h) => h.by), ["Unit manager", "Charge nurse", "Unit manager", "Unit manager", "Unit manager"]);
  assert.equal(t.history[1].note, "Pattern confirmed");
  assert.equal(t.decision.role, "Unit manager");
}));

test("custom roles: every action is allowed or refused by permission kind", () => withRoles(customRoles(), () => {
  const manager = "Unit manager";
  const frontLine = "Charge nurse";
  const managerOnly = [
    ["Send for front-line validation", (t, r) => sendForValidation(t, r, NOW)],
    ["Not a real pattern", (t, r) => notARealPattern(t, r, "Data glitch", NOW)],
    ["Request more information", (t, r) => requestMoreInformation(t, r, "Weekend staffing", NOW)],
  ];
  for (const [action, act] of managerOnly) {
    assert.throws(() => act(freshThread(), frontLine), new RegExp(`"${action}" needs manager permission`), action);
    act(freshThread(), manager);
  }
  const underReview = () => {
    const t = freshThread();
    sendForValidation(t, manager, NOW);
    return t;
  };
  const frontLineOnly = [
    ["Confirm pattern", (t, r) => confirmPattern(t, r, NOW)],
    ["Doesn't match what I see", (t, r) => doesNotMatch(t, r, "Not on our unit", NOW)],
  ];
  for (const [action, act] of frontLineOnly) {
    assert.throws(() => act(underReview(), manager), new RegExp(`"${action}" needs front-line permission`), action);
    act(underReview(), frontLine);
  }
  // Both kinds can add context and corrections, and undo corrections.
  for (const role of [manager, frontLine]) {
    const t = freshThread();
    addContext(t, role, "Two beds closed for cleaning", NOW);
    addCause(t, role, { text: "One physician short", reason: "Sick call" }, NOW);
    undoCorrection(t, role, "COR-1", NOW);
  }
  // Reopen needs manager permission.
  const shut = underReview();
  doesNotMatch(shut, frontLine, "Not on our unit", NOW);
  assert.throws(() => reopenThread(shut, frontLine, "why", NOW), /needs manager permission/);
  reopenThread(shut, manager, "Seen again this week", NOW);
  assert.equal(shut.status, "Under review");
}));

test("custom roles: a role from another domain's list, or not set up at all, can't act", () => withRoles(customRoles(), () => {
  // Healthcare has its own list, so the default "Manager" isn't set up for it.
  assert.throws(() => sendForValidation(freshThread(), "Manager", NOW), /Choose your role.*"Manager" isn't set up for Healthcare/);
  assert.throws(() => addContext(freshThread(), "Charge nurse ", "x", NOW), /Choose your role/);
  assert.throws(() => addContext(freshThread(), "", "x", NOW), /^Error: Choose your role before acting on a Thread\.$/);
  const energy = Object.assign(freshThread(), { domain: "Energy" });
  assert.throws(() => sendForValidation(energy, "Unit manager", NOW), /isn't set up for Energy/);
  sendForValidation(energy, "Manager", NOW); // Energy uses the default list
  assert.equal(permissionOf("Charge nurse", "Healthcare"), "front-line");
  assert.equal(permissionOf("Charge nurse", "Energy"), null);
}));

test("renaming or removing a role never rewrites a saved Thread, and the old word can't act any more", () => {
  const before = customRoles();
  let t;
  withRoles(before, () => {
    t = freshThread();
    sendForValidation(t, "Unit manager", NOW);
    addContext(t, "Charge nurse", "Two beds closed for cleaning", NOW);
    addCause(t, "Charge nurse", { text: "One physician short", reason: "Sick call" }, NOW);
    confirmPattern(t, "Charge nurse", NOW);
  });
  const saved = JSON.stringify(t);
  const after = saveRoleList(before, "Healthcare", [
    { name: "Nurse manager", permission: "manager", was: "Unit manager" }, // renamed
    { name: "Triage lead", permission: "front-line" },                     // "Charge nurse" removed
  ], NOW).setup;
  withRoles(after, () => {
    assert.equal(JSON.stringify(t), saved, "the Thread is exactly as it was signed");
    assert.deepEqual(t.history.map((h) => h.by), ["Unit manager", "Charge nurse", "Charge nurse", "Charge nurse"]);
    assert.equal(t.context_notes.at(-1).role, "Charge nurse");
    assert.equal(t.corrections[0].role, "Charge nurse");
    assert.throws(() => recordDecision(t, "Unit manager", "O1", NOW), /Choose your role/);
    assert.throws(() => addContext(t, "Charge nurse", "x", NOW), /Choose your role/);
    recordDecision(t, "Nurse manager", "O1", NOW);
    assert.equal(t.history.at(-1).by, "Nurse manager");
  });
});

test("with no setup read, the roles are today's two", () => {
  setRoleSetup(null);
  assert.equal(permissionOf("Manager", "Healthcare"), "manager");
  assert.equal(permissionOf("Front-line lead", "Energy"), "front-line");
  assert.equal(permissionOf("Charge nurse", "Healthcare"), null);
});
