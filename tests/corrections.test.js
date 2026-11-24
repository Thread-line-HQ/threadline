// Tests for corrections and reopening (stage 5): docs/specs/2026-11-23-corrections-storage.md.
// A correction is staff input saved beside the Thread. It never changes a record, a pipeline
// run or Threadline's draft, and never moves the Thread's status. Reopening is a person's
// decision, by a role with manager permission, with a reason, and nothing is wiped.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addCause, markRelevance, undoCorrection, activeCorrections, relevanceMarks, reopenThread, permissionOf,
  updateThread, current, sendForValidation, confirmPattern, recordDecision, startOutcomeReview, closeWithOutcome, notARealPattern,
} from "../src/threads.js";
import { readJson, clone } from "./helpers.js";

const NOW = new Date("2026-11-23T12:00:00Z");
const LATER = new Date("2026-11-23T13:00:00Z");
function freshThread(more = {}) {
  const t = clone(readJson("docs/test-results/2026-09-28/rooming-thread.json"));
  Object.assign(t, { status: "Flagged", decision: null, outcome: null, history: [] }, more);
  delete t.corrections; // Threads saved before stage 5 have no corrections list
  return t;
}
const cause = (more = {}) => ({ text: "One physician short", reason: "Sick call not backfilled; the records don't show staffing.", ...more });
const mark = (more = {}) => ({ sourceId: "HC-CMP-4480", relevance: "unrelated", reason: "Machine was repaired before 5 pm.", ...more });
const untouched = (t) => clone({ runs: t.runs, windows: t.windows, files: t.files, status: t.status });

// ---------- Saving a correction ----------

test("add a cause: saved with role, time, reason, Experiential and the run on screen; history gets a line", () => {
  const t = freshThread();
  const c = addCause(t, "Front-line lead", cause({ timeRange: { start: "2026-09-20T15:00", end: "2026-09-20T18:00" } }), NOW);
  assert.deepEqual(t.corrections, [{
    id: "COR-1", kind: "add_cause", role: "Front-line lead", time: NOW.toISOString(),
    reason: "Sick call not backfilled; the records don't show staffing.", trust_label: "Experiential", run: t.runs.length,
    cause: { text: "One physician short", time_range: { start: "2026-09-20T15:00", end: "2026-09-20T18:00" }, driver: "primary" },
    undone: null,
  }]);
  assert.equal(c, t.corrections[0]);
  assert.deepEqual(t.history.at(-1), { time: NOW.toISOString(), status: "Flagged", by: "Front-line lead", type: "correction", note: "Correction COR-1: added a cause: One physician short" });
  assert.equal(t.updated_at, NOW.toISOString());
});

test("add a cause: the time range is optional and the driver can be secondary", () => {
  const t = freshThread();
  addCause(t, "Manager", cause({ driver: "secondary" }), NOW);
  assert.deepEqual(t.corrections[0].cause, { text: "One physician short", time_range: null, driver: "secondary" });
});

test("mark a record's relevance: saved with the record and the mark", () => {
  const t = freshThread();
  markRelevance(t, "Manager", mark(), NOW);
  assert.deepEqual(t.corrections[0].record, { source_id: "HC-CMP-4480", relevance: "unrelated" });
  assert.equal(t.corrections[0].kind, "mark_relevance");
  assert.equal(t.history.at(-1).note, "Correction COR-1: marked HC-CMP-4480 unrelated");
  for (const relevance of ["supports", "points_other_way", "possibly_related"]) markRelevance(t, "Manager", mark({ relevance }), NOW);
  assert.equal(t.corrections.length, 4);
});

test("a correction never changes the records, the runs, the windows, the files or the status", () => {
  const t = freshThread();
  const before = untouched(t);
  addCause(t, "Front-line lead", cause(), NOW);
  markRelevance(t, "Manager", mark(), NOW);
  undoCorrection(t, "Manager", "COR-1", LATER);
  assert.deepEqual(untouched(t), before);
});

test("rejected: no role, an unknown role, no reason, no cause text, an unknown mark, a backwards time range", () => {
  const t = freshThread();
  assert.throws(() => addCause(t, "", cause(), NOW), /Choose your role/);
  assert.throws(() => addCause(t, "Charge nurse", cause(), NOW), /Choose your role/);
  assert.throws(() => addCause(t, "Manager", cause({ reason: "  " }), NOW), /reason/);
  assert.throws(() => addCause(t, "Manager", cause({ text: "" }), NOW), /what the cause is/);
  assert.throws(() => addCause(t, "Manager", cause({ driver: "tertiary" }), NOW), /primary or secondary/);
  assert.throws(() => addCause(t, "Manager", cause({ timeRange: { start: "2026-09-20T18:00", end: "2026-09-20T15:00" } }), NOW), /starts after it ends/);
  assert.throws(() => addCause(t, "Manager", cause({ timeRange: { start: "3 pm", end: "6 pm" } }), NOW), /date and time/);
  assert.throws(() => markRelevance(t, "Manager", mark({ relevance: "maybe" }), NOW), /supports, points the other way/);
  assert.throws(() => markRelevance(t, "Manager", mark({ sourceId: "" }), NOW), /which record/);
  assert.equal(t.corrections?.length ?? 0, 0, "nothing is saved when a correction is refused");
});

test("long text is cut to the usual lengths", () => {
  const t = freshThread();
  addCause(t, "Manager", cause({ text: "x".repeat(500), reason: "y".repeat(2000) }), NOW);
  assert.equal(t.corrections[0].cause.text.length, 200);
  assert.equal(t.corrections[0].reason.length, 1000);
});

test("Closed and Not confirmed Threads are read-only for corrections", () => {
  for (const status of ["Closed", "Not confirmed"]) {
    const t = freshThread({ status });
    assert.throws(() => addCause(t, "Manager", cause(), NOW), /Reopen it first/);
    assert.throws(() => markRelevance(t, "Front-line lead", mark(), NOW), /Reopen it first/);
  }
});

// ---------- Undo ----------

test("undo: either role can undo any correction; it is kept, stamped, and recorded in the history", () => {
  const t = freshThread();
  addCause(t, "Front-line lead", cause(), NOW);
  undoCorrection(t, "Manager", "COR-1", LATER);
  assert.equal(t.corrections.length, 1);
  assert.deepEqual(t.corrections[0].undone, { role: "Manager", time: LATER.toISOString() });
  assert.equal(t.history.at(-1).note, "Undid correction COR-1");
  assert.equal(t.history.at(-1).by, "Manager");
  assert.deepEqual(activeCorrections(t), []);
});

test("undo: can't undo twice, can't undo what doesn't exist, needs a role", () => {
  const t = freshThread();
  addCause(t, "Manager", cause(), NOW);
  undoCorrection(t, "Manager", "COR-1", LATER);
  assert.throws(() => undoCorrection(t, "Manager", "COR-1", LATER), /already undone/);
  assert.throws(() => undoCorrection(t, "Manager", "COR-9", LATER), /no correction COR-9/);
  addCause(t, "Manager", cause(), NOW);
  assert.throws(() => undoCorrection(t, "", "COR-2", LATER), /Choose your role/);
});

test("ids keep counting after an undo and are never reused", () => {
  const t = freshThread();
  addCause(t, "Manager", cause(), NOW);
  undoCorrection(t, "Manager", "COR-1", LATER);
  addCause(t, "Manager", cause(), LATER);
  assert.deepEqual(t.corrections.map((c) => c.id), ["COR-1", "COR-2"]);
});

// ---------- Which mark shows ----------

test("relevance marks: the latest one not undone wins; earlier ones are replaced, not lost", () => {
  const t = freshThread();
  markRelevance(t, "Manager", mark({ relevance: "possibly_related" }), NOW);
  markRelevance(t, "Front-line lead", mark({ relevance: "unrelated" }), LATER);
  markRelevance(t, "Manager", mark({ sourceId: "HC-CMP-4475", relevance: "points_other_way" }), LATER);
  const marks = relevanceMarks(t);
  assert.equal(marks.get("HC-CMP-4480").id, "COR-2");
  assert.equal(marks.get("HC-CMP-4475").record.relevance, "points_other_way");
  undoCorrection(t, "Manager", "COR-2", LATER);
  assert.equal(relevanceMarks(t).get("HC-CMP-4480").id, "COR-1", "undoing the latest brings back the one before");
  assert.equal(t.corrections.length, 3);
});

test("a Thread saved before stage 5 (no corrections list) reads as having none, and can be corrected", () => {
  const t = freshThread();
  assert.deepEqual(activeCorrections(t), []);
  assert.equal(relevanceMarks(t).size, 0);
  addCause(t, "Manager", cause(), NOW);
  assert.equal(t.corrections.length, 1);
});

// ---------- Updates keep corrections; the AI never sees them ----------

test("corrections survive an update with new records, and the new run doesn't contain them", () => {
  const t = freshThread();
  addCause(t, "Front-line lead", cause(), NOW);
  markRelevance(t, "Manager", mark(), NOW);
  const saved = clone(t.corrections);
  const result = clone(current(t));
  delete result.time;
  updateThread(t, result, { windows: t.windows.map((w) => ({ ...w, flowRecords: w.source_ids.map((source_id) => ({ source_id })) })), files: ["EHR_Flow_2026-09-22.csv"], flagReason: null, now: LATER });
  assert.deepEqual(t.corrections, saved);
  assert.ok(!JSON.stringify(current(t)).includes("COR-"), "the pipeline's run holds no corrections");
  assert.equal(relevanceMarks(t).get("HC-CMP-4480").record.relevance, "unrelated");
});

// ---------- Reopening a Thread ----------

function closedThread() {
  const t = freshThread({ status: "Inferred" });
  sendForValidation(t, "Manager", NOW);
  confirmPattern(t, "Front-line lead", NOW);
  recordDecision(t, "Manager", "O1", NOW);
  startOutcomeReview(t, "Manager", NOW);
  closeWithOutcome(t, "Manager", { whatHappened: "Tracked for two weeks.", helped: "Partly" }, NOW);
  return t;
}

test("reopen: a Closed Thread goes back to Under review; the earlier decision and outcome are kept", () => {
  const t = closedThread();
  const decision = clone(t.decision);
  const outcome = clone(t.outcome);
  const due = t.outcome_review_due;
  reopenThread(t, "Manager", "Waits are back since the new rota.", LATER);
  assert.equal(t.status, "Under review");
  assert.deepEqual(t.earlier_decisions, [{ decision, outcome, outcome_review_due: due, reopened: { role: "Manager", time: LATER.toISOString(), reason: "Waits are back since the new rota." } }]);
  assert.equal(t.decision, null);
  assert.equal(t.outcome, null);
  assert.equal(t.outcome_review_due, null);
  assert.deepEqual(t.history.at(-1), { time: LATER.toISOString(), status: "Under review", by: "Manager", note: "Reopened: Waits are back since the new rota." });
});

test("reopen: a Not confirmed Thread goes back to Under review and keeps its rejection reasons", () => {
  const t = freshThread();
  t.rejections = [];
  notARealPattern(t, "Manager", "Weekend data glitch", NOW);
  assert.equal(t.status, "Not confirmed");
  reopenThread(t, "Manager", "The glitch was fixed; the waits are real.", LATER);
  assert.equal(t.status, "Under review");
  assert.equal(t.rejections.length, 1);
  assert.deepEqual(t.earlier_decisions ?? [], [], "nothing to move when there was no decision");
});

test("reopen: only from Closed or Not confirmed, only with manager permission, and a reason is required", () => {
  assert.throws(() => reopenThread(freshThread(), "Manager", "why", LATER), /Only Closed or Not confirmed Threads can be reopened/);
  assert.throws(() => reopenThread(closedThread(), "Front-line lead", "why", LATER), /manager permission/);
  assert.throws(() => reopenThread(closedThread(), "", "why", LATER), /Choose your role/);
  assert.throws(() => reopenThread(closedThread(), "Manager", " ", LATER), /reason/);
});

test("reopen: the full path can run again, and a second decision doesn't overwrite the first", () => {
  const t = closedThread();
  reopenThread(t, "Manager", "Back again", LATER);
  confirmPattern(t, "Front-line lead", LATER);
  recordDecision(t, "Manager", "O1", LATER);
  assert.equal(t.status, "Decision recorded");
  assert.equal(t.earlier_decisions.length, 1);
  assert.equal(t.earlier_decisions[0].outcome.helped, "Partly");
  addCause(t, "Front-line lead", cause(), LATER);
  assert.equal(t.corrections.length, 1, "corrections can be made again once reopened");
});

test("permissions: each role has one permission kind; unknown roles have none", () => {
  assert.equal(permissionOf("Manager"), "manager");
  assert.equal(permissionOf("Front-line lead"), "front-line");
  assert.equal(permissionOf("Charge nurse"), null);
  assert.equal(permissionOf(""), null);
  assert.equal(permissionOf("Manager", "Healthcare"), "manager"); // today's two roles hold for every domain
});
