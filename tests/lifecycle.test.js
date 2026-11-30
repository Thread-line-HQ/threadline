// Thread lifecycle (src/lifecycle.js): seen since the decision, seen again after closing,
// waiting too long, and joining two Threads about the same pattern.
// Spec: docs/specs/2026-11-29-thread-lifecycle.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sendForValidation, confirmPattern, recordDecision, startOutcomeReview, closeWithOutcome, reopenThread, isOpen,
  beforeAndAfter, analysedSinceDecision, waiting, waitingTooLong, inStatusSince, joinInto, undoJoin, joinCandidates,
} from "../src/threads.js";
import { recordOccasions, recordLaterRecords, earlierThread, linkToEarlier, patternKey, threadForPattern } from "../src/lifecycle.js";
import { readJson, clone } from "./helpers.js";

const NOW = new Date("2026-11-04T12:00:00Z");
const later = (days) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);

function freshThread(id = "THR-A") {
  const t = clone(readJson("docs/test-results/2026-09-28/rooming-thread.json"));
  Object.assign(t, { id, status: "Inferred", decision: null, outcome: null, created_at: NOW.toISOString(), history: [{ time: NOW.toISOString(), status: "Inferred", by: "Threadline", note: "Noticed" }] });
  return t;
}
function decidedThread(id = "THR-A") {
  const t = freshThread(id);
  sendForValidation(t, "Manager", NOW);
  confirmPattern(t, "Front-line lead", NOW);
  recordDecision(t, "Manager", "O1", NOW);
  return t;
}
const window = (day, hour = 15) => ({
  start: `2026-10-${day}T${hour}:00`, end: `2026-10-${day}T${hour + 3}:00`, pattern_type: "Rooming during slow physician pace",
  flowRecords: [{ source_id: `HC-FLOW-202610${day}-${hour}00` }],
});

// ---------- Seen since the decision ----------

test("occasions after a decision are listed in code, with no status change (the analysis runs afterwards, in monitor.js)", () => {
  const t = decidedThread();
  const runs = t.runs.length;
  const status = t.status;
  assert.equal(recordOccasions(t, [window("01"), window("03")], { files: ["Flow_Oct.csv"], why: "since_decision", now: later(30) }), 2);
  assert.equal(t.status, status, "status unchanged");
  assert.equal(t.runs.length, runs, "listing them adds no pipeline run");
  assert.equal(t.history.at(-1).by, "Threadline");
  assert.match(t.history.at(-1).note, /^Seen again since the decision \(2026-10-01, 2026-10-03\)\.$/);
  const ba = beforeAndAfter(t);
  assert.equal(ba.before, t.windows.length);
  assert.equal(ba.after, 2);
  assert.deepEqual(ba.afterDays, ["2026-10-01", "2026-10-03"]);
});

test("analysed again since the decision: which run the decision saw, and confidence then and now", () => {
  const t = decidedThread();
  assert.equal(t.decision.based_on_run, t.runs.at(-1).time, "the decision records the run it was made on");
  assert.equal(analysedSinceDecision(t), null, "not analysed again yet");
  const decidedOn = t.runs.at(-1);
  t.runs.push({ ...clone(decidedOn), time: later(30).toISOString() });
  t.runs.at(-1).steps.pattern.confidence = "High";
  assert.deepEqual(analysedSinceDecision(t), {
    runs: 1, decidedOnRun: decidedOn.time, latestRun: later(30).toISOString(), confidenceThen: "Medium", confidenceNow: "High",
  });
  // A decision saved before based_on_run existed: the last run dated on or before the decision.
  delete t.decision.based_on_run;
  assert.equal(analysedSinceDecision(t).decidedOnRun, decidedOn.time);
  // Analysed again with the later occasion in its windows: "before" still counts only the earlier ones.
  const before = t.windows.length;
  recordOccasions(t, [window("01")], { why: "since_decision", now: later(30) });
  t.windows.push({ start: window("01").start, end: window("01").end, source_ids: [] });
  assert.equal(beforeAndAfter(t).before, before);
  assert.equal(beforeAndAfter(t).after, 1);
});

test("the same occasion is never recorded twice, and nothing is added when nothing is new", () => {
  const t = decidedThread();
  recordOccasions(t, [window("01")], { why: "since_decision", now: later(30) });
  const history = t.history.length;
  assert.equal(recordOccasions(t, [window("01")], { why: "since_decision", now: later(31) }), 0);
  assert.equal(t.history.length, history);
  // One of the Thread's own windows isn't "since the decision" either.
  const own = { ...t.windows[0], pattern_type: t.pattern_type };
  assert.equal(recordOccasions(t, [own], { why: "since_decision", now: later(31) }), 0);
});

test("nearby records after a decision are listed once, by id", () => {
  const t = decidedThread();
  assert.equal(recordLaterRecords(t, [{ source_id: "HC-INC-1" }, { source_id: "HC-CMP-2" }], { now: later(5) }), 2);
  assert.equal(recordLaterRecords(t, [{ source_id: "HC-INC-1" }], { now: later(6) }), 0);
  assert.deepEqual(beforeAndAfter(t).laterRecords, ["HC-INC-1", "HC-CMP-2"]);
  assert.equal(beforeAndAfter(freshThread()), null, "no decision: no before and after");
});

// ---------- Seen again after closing ----------

test("a new Thread about a closed pattern links to it; the closed Thread stays closed", () => {
  const closed = decidedThread("THR-OLD");
  startOutcomeReview(closed, "Manager", later(14));
  closeWithOutcome(closed, "Manager", { whatHappened: "Huddle at 3 pm.", helped: "Yes" }, later(15));
  const other = freshThread("THR-ELSE");
  other.location = "Synthetic UCC B";
  const found = earlierThread([closed, other, freshThread("THR-OPEN")], patternKey(closed));
  assert.equal(found.id, "THR-OLD", "only a Closed or Not confirmed Thread with the same domain, pattern and location");
  const fresh = freshThread("THR-NEW");
  linkToEarlier(fresh, closed, later(40));
  assert.deepEqual(fresh.follows, { thread_id: "THR-OLD", status: "Closed", closed_on: later(15).toISOString().slice(0, 10), helped: "Yes" });
  assert.match(fresh.history.at(-1).note, /^Seen again after THR-OLD was closed/);
  assert.equal(closed.status, "Closed");
  assert.deepEqual(closed.seen_again_after.map((s) => s.thread_id), ["THR-NEW"]);
});

// ---------- Waiting too long ----------

test("waiting: who acts next and for how long, counted from when the Thread entered its status", () => {
  const t = freshThread();
  sendForValidation(t, "Manager", later(1));
  assert.equal(inStatusSince(t), later(1).toISOString());
  const w = waiting(t, later(9), 7);
  assert.equal(w.kind, "front-line");
  assert.equal(w.days, 8);
  assert.equal(w.tooLong, true);
  assert.equal(waiting(t, later(7), 7).tooLong, false, "6 days: not yet");
});

test("waiting: notes and context don't restart the clock; a status change does", () => {
  const t = freshThread();
  t.history.push({ time: later(5).toISOString(), status: "Inferred", by: "Manager", note: "Requested more information: x" });
  assert.equal(waiting(t, later(8), 7).days, 8);
  sendForValidation(t, "Manager", later(8));
  assert.equal(waiting(t, later(8), 7).days, 0);
});

test("waiting: after a decision the wait starts on the outcome review date", () => {
  const t = decidedThread();
  const due = Date.parse(`${t.outcome_review_due}T00:00:00Z`);
  assert.equal(waiting(t, new Date(due - 1000), 7), null, "not due yet: nobody is late");
  assert.equal(waiting(t, new Date(due + 8 * 864e5), 7).days, 8);
});

test("waiting: closed, not confirmed and joined Threads wait for nobody; the list is longest first", () => {
  const a = freshThread("A");
  const b = freshThread("B");
  b.created_at = b.history[0].time = later(-10).toISOString();
  const c = decidedThread("C");
  startOutcomeReview(c, "Manager", NOW);
  closeWithOutcome(c, "Manager", { whatHappened: "x", helped: "No" }, NOW);
  assert.equal(waiting(c, later(30)), null);
  assert.deepEqual(waitingTooLong([a, b, c], later(8), 7).map((x) => x.thread.id), ["B", "A"]);
});

// ---------- Same pattern as another Thread ----------

test("join: a manager joins one open Thread into another; it closes by this rule and can be undone", () => {
  const a = freshThread("A");
  const b = freshThread("B");
  sendForValidation(b, "Manager", NOW);
  assert.throws(() => joinInto(b, a, "Front-line lead", "same", NOW), /needs manager permission/);
  assert.throws(() => joinInto(b, a, "Manager", " ", NOW), /Please give a reason/);
  assert.throws(() => joinInto(a, a, "Manager", "same", NOW), /itself/);
  joinInto(b, a, "Manager", "Same afternoons, same unit.", NOW);
  assert.equal(b.status, "Closed");
  assert.equal(isOpen(b), false);
  assert.equal(b.joined_into.thread_id, "A");
  assert.equal(b.joined_into.status_before, "Under review");
  assert.equal(a.status, "Inferred", "the Thread joined into keeps its status");
  assert.equal(a.joined_from[0].thread_id, "B");
  assert.throws(() => reopenThread(b, "Manager", "x", NOW), /Undo the join instead/);
  assert.throws(() => joinInto(freshThread("C"), b, "Manager", "x", NOW), /choose an open Thread/);
  undoJoin(b, a, "Manager", "Different units after all.", later(1));
  assert.equal(b.status, "Under review", "back to the status it had");
  assert.equal(b.joined_into, null);
  assert.equal(b.earlier_joins.length, 1);
  assert.ok(a.joined_from[0].undone, "kept, marked undone");
});

test("join: only open Threads in the same domain, and not into a Thread others were joined into it", () => {
  const a = freshThread("A");
  const b = freshThread("B");
  const energy = freshThread("E");
  energy.domain = "Energy";
  assert.throws(() => joinInto(b, energy, "Manager", "x", NOW), /same domain|isn't set up/);
  assert.deepEqual(joinCandidates(b, [a, b, energy]).map((t) => t.id), ["A"]);
  joinInto(b, a, "Manager", "same", NOW);
  assert.throws(() => joinInto(a, freshThread("C"), "Manager", "x", NOW), /Other Threads were joined into A/);
});

test("new occasions of a joined pattern go to the open Thread it was joined into", () => {
  const a = freshThread("A");
  const b = freshThread("B");
  b.location = "Synthetic UCC B";
  joinInto(b, a, "Manager", "same", NOW);
  const found = threadForPattern([a, b], patternKey(b));
  assert.equal(found.thread.id, "A");
  assert.equal(found.joined.id, "B");
  assert.equal(threadForPattern([a, b], patternKey(a)).joined, null, "its own pattern: no join involved");
});
