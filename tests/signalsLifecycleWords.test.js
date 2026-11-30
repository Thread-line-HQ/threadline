// The lifecycle wording on the Thread page, the Overview and the digest (src/signals-lifecycle-text.js),
// and Threads saved before the lifecycle work, which must show as they did.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { sendForValidation, confirmPattern, recordDecision, joinInto, isOpen } from "../src/threads.js";
import { recordOccasions, recordLaterRecords, linkToEarlier } from "../src/lifecycle.js";
import { lifecycleLines, sinceDecision, lifecycleOverview, waitingLine, digestKinds } from "../src/signals-lifecycle-text.js";
import { overviewData } from "../src/signalsOverview.js";
import { readJson, clone } from "./helpers.js";
import { findGuardrailProblems } from "../src/llm.js";

const NOW = new Date("2026-11-04T12:00:00Z");
const later = (days) => new Date(NOW.getTime() + days * 864e5);

function freshThread(id = "THR-A") {
  const t = clone(readJson("docs/test-results/2026-09-28/rooming-thread.json"));
  Object.assign(t, { id, status: "Inferred", decision: null, outcome: null, created_at: NOW.toISOString(), history: [{ time: NOW.toISOString(), status: "Inferred", by: "Threadline", note: "Noticed" }] });
  return t;
}
function decided(id = "THR-A") {
  const t = freshThread(id);
  sendForValidation(t, "Manager", NOW);
  confirmPattern(t, "Front-line lead", NOW);
  recordDecision(t, "Manager", "O1", NOW);
  return t;
}

test("before and after the decision: counts, days, later records", () => {
  const t = decided();
  assert.deepEqual(sinceDecision(t, NOW).lines.slice(0, 2), [
    `Before the decision (Nov 4): seen on ${t.windows.length === 1 ? "1 occasion" : `${t.windows.length} occasions`}.`,
    "Found since the decision: no new occasions so far.",
  ]);
  recordOccasions(t, [{ start: "2026-11-10T15:00", end: "2026-11-10T18:00", flowRecords: [] }, { start: "2026-11-12T15:00", end: "2026-11-12T18:00", flowRecords: [] }], { why: "since_decision", now: later(8) });
  recordLaterRecords(t, [{ source_id: "HC-CMP-9" }], { now: later(8) });
  const lines = sinceDecision(t, NOW).lines;
  assert.equal(lines[1], "Found since the decision: 2 more occasions (Nov 10 and Nov 12).");
  assert.equal(lines[2], "New records near this pattern found after the decision: HC-CMP-9.");
  assert.equal(lines.length, 3, "not analysed again yet: no line about it");
  assert.equal(sinceDecision(freshThread(), NOW), null);
  // Closed: what was found stays, worded in the past; a Closed Thread with nothing found shows no part.
  t.status = "Closed";
  assert.equal(sinceDecision(t, NOW).lines[1], "Found after the decision: 2 more occasions (Nov 10 and Nov 12).");
  const quiet = decided("Q");
  quiet.status = "Closed";
  assert.equal(sinceDecision(quiet, NOW), null);
});

test("analysed again since the decision: the Thread page says so, with confidence then and now", () => {
  const t = decided();
  t.runs.push({ ...clone(t.runs.at(-1)), time: later(30).toISOString() });
  t.runs.at(-1).steps.pattern.confidence = "High";
  const lines = sinceDecision(t, later(30)).lines;
  assert.equal(lines[2], "Analysed again since the decision (1 time, latest Dec 4). Confidence was Medium at the decision and is High now.");
  assert.equal(lines[3], "The drafts above are the latest analysis. The decision was made on the analysis of Sep 28, which is kept with the Thread.");
  for (const line of lines) assert.deepEqual(findGuardrailProblems({ text: line }), [], line);
});

test("Thread page lines: seen again after closing, joined Threads, waiting too long", () => {
  const closed = decided("THR-OLD");
  closed.status = "Closed";
  closed.outcome = { helped: "Partly" };
  closed.history.push({ time: later(1).toISOString(), status: "Closed", by: "Manager", note: "closed" });
  const fresh = freshThread("THR-NEW");
  linkToEarlier(fresh, closed, later(20));
  assert.deepEqual(lifecycleLines(fresh, [closed, fresh], later(20)).map((l) => [l.kind, l.text, l.threadId]), [
    ["follows", "Seen again: the same pattern was closed on Nov 5 (outcome: Partly), in THR-OLD.", "THR-OLD"],
    ["waiting", "Waiting 20 days in Inferred, for a manager to send it for front-line validation or set it aside.", undefined],
  ]);
  assert.equal(lifecycleLines(closed, [closed, fresh], later(20))[0].text, "The same pattern was seen again after this Thread was closed: THR-NEW (Nov 24).");

  const a = freshThread("A");
  const b = freshThread("B");
  joinInto(b, a, "Manager", "Same afternoons.", NOW);
  assert.equal(lifecycleLines(b, [a, b], NOW)[0].text, "Joined into A as the same pattern (Manager, Nov 4). Why: Same afternoons.");
  assert.match(lifecycleLines(a, [a, b], NOW)[0].text, /^Joined into this Thread as the same pattern: B \(Rooming during slow physician pace at /);
  assert.deepEqual(lifecycleLines(a, [a, b], later(10)).map((l) => l.kind), ["joined_from", "waiting"]);
  assert.equal(waitingLine(a, later(10), 7), "Waiting 10 days in Inferred, for a manager to send it for front-line validation or set it aside.");
  assert.equal(waitingLine(a, later(3), 7), null);
});

test("Overview rows and the digest's words", () => {
  const t = decided("D");
  recordOccasions(t, [{ start: "2026-11-10T15:00", end: "2026-11-10T18:00", flowRecords: [] }], { why: "since_decision", now: later(8) });
  const o = lifecycleOverview([t, freshThread("W")], later(9), 7);
  assert.deepEqual(o.rows.map((r) => [r.label, r.value, r.ids]), [
    ["Seen again since a decision", 1, ["D"]],
    ["Waiting 7 days or more for the next step", 1, ["W"]],
  ]);
  assert.equal(digestKinds(["new", "seen_again"]), "new and seen again since the decision");
});

test("no people's names and no behaviour labels in the lifecycle wording", () => {
  const t = decided();
  recordOccasions(t, [{ start: "2026-11-10T15:00", end: "2026-11-10T18:00", flowRecords: [] }], { why: "since_decision", now: later(8) });
  const words = [...lifecycleLines(t, [t], later(30)).map((l) => l.text), ...sinceDecision(t, NOW).lines, ...lifecycleOverview([t], later(30)).rows.map((r) => r.label)];
  // The same check the AI's answers go through: people's names and labels for individual behaviour.
  assert.deepEqual(findGuardrailProblems(words), []);
});

// ---------- Threads saved before this change ----------

const savedThreads = () => readdirSync("docs/eval").flatMap((folder) =>
  readdirSync(`docs/eval/${folder}/runs`).filter((f) => f.endsWith(".json")).flatMap((f) => readJson(`docs/eval/${folder}/runs/${f}`).threads ?? []));

test("Threads saved before the lifecycle work show as before: no lifecycle lines but waiting, and the Overview unchanged", () => {
  const threads = savedThreads();
  assert.ok(threads.length > 50, `found ${threads.length} saved Threads`);
  for (const t of threads) {
    assert.equal(t.later_occasions, undefined, "saved before: no new fields");
    const lines = lifecycleLines(t, threads, NOW);
    assert.ok(lines.every((l) => l.kind === "waiting"), `${t.id}: only "waiting" can apply to an old Thread`);
    if (t.decision && ["Decision recorded", "Outcome review due"].includes(t.status)) assert.equal(sinceDecision(t, NOW).lines[1], "Found since the decision: no new occasions so far.");
    if (t.decision && t.status === "Closed") assert.equal(sinceDecision(t, NOW), null, "a Thread closed before this change shows no new part");
  }
  const rules = readJson("data/domain_rules.json");
  const sample = threads.slice(0, 6);
  const data = overviewData(sample, [], rules, {}, { dailyFlagCap: 3, recurrenceEvery: 10 }, NOW);
  assert.equal(data.counts.length, 4, "the Overview's four counts are as they were");
  assert.equal(lifecycleOverview(sample, NOW).rows[0].value, 0);
  assert.ok(sample.every((t) => isOpen(t) !== undefined));
});
