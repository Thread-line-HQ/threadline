// "Check now" and the Thread lifecycle (src/monitor.js with src/lifecycle.js): after a decision the
// model isn't run again; a closed pattern seen again makes a new, linked Thread; occasions of a
// joined pattern go to the Thread it was joined into. Spec: docs/specs/2026-11-29-thread-lifecycle.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkForSignals } from "../src/monitor.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { sendForValidation, confirmPattern, recordDecision, startOutcomeReview, closeWithOutcome, joinInto, beforeAndAfter } from "../src/threads.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { memoryIo } from "../scripts/eval/memoryIo.js";
import { fixtureSteps, replayAsk, askByStep } from "./helpers.js";

const key = loadAnswerKey();
const base = { rules: loadRules(), schemas: loadSchemas(), config: SIGNALS_CONFIG, evidenceLibrary: loadEvidenceLibrary() };
const fourAnswers = (run) => {
  const s = fixtureSteps("rooming", run);
  return [s.pattern, s.analysis, s.options, s.card];
};
// A stand-in model that fails the test if it is asked anything.
const noModel = async () => { throw new Error("the model was called"); };

async function oneThread() {
  const mem = memoryIo();
  mem.put(loadEvalPack("healthcare", key).files);
  const first = await checkForSignals({ ...base, io: mem.io, ask: replayAsk(fourAnswers(0)).ask });
  assert.equal(first.created.length, 1);
  return mem;
}
async function change(mem, fn) {
  const [thread] = mem.threads();
  fn(thread);
  await mem.io.saveThread(thread);
}
const NOW = new Date();

test("after a decision, new records are recorded on the Thread in code: no model call, drafts unchanged", async () => {
  const mem = await oneThread();
  await change(mem, (t) => {
    sendForValidation(t, "Manager", NOW);
    confirmPattern(t, "Front-line lead", NOW);
    recordDecision(t, "Manager", t.runs[0].steps.options.recommendation.leading_option_id, NOW);
  });
  const [before] = mem.threads();
  mem.put(loadEvalPack("healthcare_update", key).files);
  const summary = await checkForSignals({ ...base, io: mem.io, ask: noModel });
  assert.deepEqual(summary.errors, []);
  assert.deepEqual(summary.updated, [], "not re-analysed");
  assert.deepEqual(summary.seenAgain, [before.id]);
  const [after] = mem.threads();
  assert.equal(after.runs.length, before.runs.length, "no new pipeline run");
  assert.deepEqual(after.runs, before.runs, "the drafts the decision was based on are unchanged");
  assert.equal(after.status, "Decision recorded");
  assert.deepEqual(after.windows, before.windows);
  const ba = beforeAndAfter(after);
  assert.equal(ba.before, before.windows.length);
  assert.ok(ba.after >= 1, "the update's occasion is counted after the decision");
  assert.ok(ba.afterDays.includes("2026-09-22"));
  assert.ok(after.history.some((h) => h.type === "seen_again" && h.by === "Threadline"));
});

test("a Thread that is open but not decided is still re-analysed as before", async () => {
  const mem = await oneThread();
  mem.put(loadEvalPack("healthcare_update", key).files);
  const summary = await checkForSignals({ ...base, io: mem.io, ask: askByStep(fixtureSteps("rooming", 1)) });
  assert.equal(summary.updated.length, 1);
  assert.deepEqual(summary.seenAgain, []);
  const [thread] = mem.threads();
  assert.equal(thread.runs.length, 2);
  assert.equal(thread.later_occasions, undefined, "nothing recorded in code");
});

test("after a Thread is closed, the same pattern makes a new Thread that links to it; the closed one stays closed", async () => {
  const mem = await oneThread();
  await change(mem, (t) => {
    sendForValidation(t, "Manager", NOW);
    confirmPattern(t, "Front-line lead", NOW);
    recordDecision(t, "Manager", "none", NOW);
    startOutcomeReview(t, "Manager", NOW);
    closeWithOutcome(t, "Manager", { whatHappened: "A 3 pm huddle.", helped: "Partly" }, NOW);
  });
  const [closed] = mem.threads();
  mem.put(loadEvalPack("healthcare_update", key).files);
  const summary = await checkForSignals({ ...base, io: mem.io, ask: askByStep(fixtureSteps("rooming", 1)) });
  assert.deepEqual(summary.errors, []);
  assert.equal(summary.created.length, 1);
  const threads = mem.threads();
  const fresh = threads.find((t) => t.id === summary.created[0]);
  const old = threads.find((t) => t.id === closed.id);
  assert.equal(fresh.follows.thread_id, closed.id);
  assert.equal(fresh.follows.helped, "Partly");
  assert.equal(old.status, "Closed", "never reopened automatically");
  assert.deepEqual(old.seen_again_after.map((s) => s.thread_id), [fresh.id]);
});

// Synthetic flow rows for this test only, at a second location: one triggering afternoon per day.
const header = "source_id,source_type,domain,location,timestamp,bed_occupancy,room_to_physician_minutes,waiting_room_count,synthetic";
const rowsAtB = (days) => days.map((d) => `HC-FLOW-TESTB-202608${d},emr_flow,Healthcare,Synthetic UCC B,2026-08-${d}T15:00,0.95,50,10,true`);
const flowFile = (name, days) => ({ name, text: [header, ...rowsAtB(days)].join("\n") });

test("occasions of a pattern joined into another Thread are recorded on that Thread, without the model", async () => {
  const mem = await oneThread();
  const policy = loadEvalPack("healthcare", key).files.find((f) => f.name === "Policy_CTAS_Escalation.json");
  mem.put([flowFile("Flow_B_Aug_1.csv", ["01"]), policy]);
  const second = await checkForSignals({ ...base, io: mem.io, ask: askByStep(fixtureSteps("rooming")) });
  assert.equal(second.created.length, 1);
  const threads = mem.threads();
  const a = threads.find((t) => t.location === "Synthetic UCC A");
  const b = threads.find((t) => t.location === "Synthetic UCC B");
  joinInto(b, a, "Manager", "Same pattern across both sites.", NOW);
  await mem.io.saveThread(a);
  await mem.io.saveThread(b);

  mem.put([flowFile("Flow_B_Aug_2.csv", ["02"])]);
  const third = await checkForSignals({ ...base, io: mem.io, ask: noModel });
  assert.deepEqual(third.errors, []);
  assert.deepEqual(third.created, [], "no new Thread for the joined pattern");
  assert.deepEqual(third.seenAgain, [a.id]);
  const after = mem.threads();
  const a2 = after.find((t) => t.id === a.id);
  const b2 = after.find((t) => t.id === b.id);
  assert.equal(a2.later_occasions.length, 1);
  assert.equal(a2.later_occasions[0].why, "joined");
  assert.equal(a2.later_occasions[0].from_thread, b.id);
  assert.equal(a2.later_occasions[0].location, "Synthetic UCC B");
  assert.equal(b2.status, "Closed");
  assert.equal(a2.runs.length, a.runs.length);
});
