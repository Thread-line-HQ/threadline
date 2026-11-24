// Tests for src/signalsOverview.js: the Overview dashboard in Signals mode
// (docs/specs/2026-11-12-signals-redesign.md, section 2). Every number on that page is counted
// by code from the Threads and the records. Records are the synthetic benchmark packs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecordFile } from "../src/records.js";
import { loadAnswerKey, loadEvalPack, loadRules } from "../scripts/eval/packs.js";
import { overviewData } from "../src/signalsOverview.js";

const NOW = new Date("2026-11-23T13:00:00");
const rules = loadRules();
const key = loadAnswerKey();
const recordsOf = (name) => loadEvalPack(name, key).files.flatMap((f) => parseRecordFile(f.name, f.text));
const records = [...new Map([...recordsOf("healthcare"), ...recordsOf("healthcare_update"), ...recordsOf("energy")].map((r) => [r.source_id, r])).values()];
const settings = { dailyFlagCap: 3, recurrenceEvery: 10 };

const flowIds = (day, hours) => hours.map((h) => `HC-FLOW-202609${day}-${h}00`);
const SAFETY = [{ id: "no_monitored_bed_acute", label: "No monitored bed", source_ids: ["HC-INC-99102"] }];

function healthcare({ id = "THR-1", status = "Flagged", safety = SAFETY, windows, more = {} } = {}) {
  return {
    id, domain: "Healthcare", pattern_type: "Rooming during slow physician pace", location: "Synthetic UCC A", status,
    windows: windows ?? [
      { start: "2026-09-20T15:00", end: "2026-09-20T18:00", source_ids: flowIds("20", [15, 16, 17, 18]) },
      { start: "2026-09-22T14:00", end: "2026-09-22T16:00", source_ids: flowIds("22", [14, 15, 16]) },
    ],
    runs: [{ steps: { pattern: { confidence: "Medium", supporting_evidence: [] } }, meta: { safety_conditions: safety } }],
    history: [], decision: null, outcome: null,
    ...more,
  };
}
function energy({ id = "THR-2", status = "Flagged", safety = [{ id: "x", label: "y", source_ids: [] }] } = {}) {
  return {
    id, domain: "Energy", pattern_type: "Permit issuance during inspector backlog", location: "Synthetic Site B", status,
    windows: [{ start: "2026-09-20T07:00", end: "2026-09-20T11:00", source_ids: ["07", "08", "09", "10", "11"].map((h) => `EN-PERMIT-20260920-${h}00`) }],
    runs: [{ steps: { pattern: { confidence: "Medium", supporting_evidence: [] } }, meta: { safety_conditions: safety } }],
    history: [], decision: null, outcome: null,
  };
}
const flagsAt = (...times) => ({ flags: times.map((time, i) => ({ thread_id: `THR-${i}`, time })) });
const count = (data, id) => data.counts.find((c) => c.id === id);

// ---------- The four counts ----------

test("counts: needs your review, flags today (of the daily limit), safety-relevant, recurring", () => {
  const data = overviewData([healthcare(), energy()], records, rules, flagsAt("2026-11-23T08:00:00", "2026-11-23T09:30:00", "2026-11-22T09:00:00"), settings, NOW);
  assert.deepEqual(data.counts.map(({ id, label, value, under }) => ({ id, label, value, under })), [
    { id: "review", label: "Needs your review", value: "2", under: "Flagged and not yet sent on" },
    { id: "flags", label: "Flags today", value: "2 of 3", under: "The daily limit keeps alerts few" },
    { id: "safety", label: "Safety-relevant", value: "2", under: "Open Threads with a safety condition" },
    { id: "recurring", label: "Recurring", value: "1", under: "Seen on 2 or more occasions" },
  ]);
  for (const c of data.counts) assert.ok(c.help.length > 20, `${c.id} has hover help`);
});

test("counts: only Flagged Threads need review; closed and not-confirmed Threads count for nothing", () => {
  const threads = [healthcare({ status: "Under review" }), energy({ status: "Closed" }), healthcare({ id: "THR-3", status: "Not confirmed" })];
  const data = overviewData(threads, records, rules, {}, settings, NOW);
  assert.equal(count(data, "review").value, "0");
  assert.equal(count(data, "safety").value, "1");
  assert.equal(count(data, "recurring").value, "1");
  assert.equal(count(data, "flags").value, "0 of 3");
});

test("headline: says in words how many patterns need review", () => {
  const headline = (threads) => overviewData(threads, records, rules, {}, settings, NOW).headline;
  assert.equal(headline([healthcare(), energy()]), "Two patterns need your review");
  assert.equal(headline([healthcare()]), "One pattern needs your review");
  assert.equal(headline([healthcare({ status: "Under review" })]), "Nothing needs your review right now");
  assert.equal(headline([]), "No Threads yet");
});

// ---------- Needs your attention ----------

test("attention: one row per open Thread, with what it is and when it happened", () => {
  const rows = overviewData([healthcare(), energy(), healthcare({ id: "THR-9", status: "Closed" })], records, rules, {}, settings, NOW).attention;
  assert.deepEqual(rows.map(({ id, domain, location, title, status, confidence, occasions, when }) => ({ id, domain, location, title, status, confidence, occasions, when })), [
    { id: "THR-1", domain: "Healthcare", location: "Synthetic UCC A", title: "Rooming during slow physician pace", status: "Flagged", confidence: "Medium", occasions: 2, when: "Sep 20 and 22" },
    { id: "THR-2", domain: "Energy", location: "Synthetic Site B", title: "Permit issuance during inspector backlog", status: "Flagged", confidence: "Medium", occasions: 1, when: "Sep 20, 7 to 11 am" },
  ]);
});

test("attention: the action opens the Thread; Flagged ones are worded as a review", () => {
  const rows = overviewData([healthcare(), energy({ status: "Decision recorded" })], records, rules, {}, settings, NOW).attention;
  assert.deepEqual(rows.map((r) => r.action), ["Review pattern", "Open Thread"]);
});

test("attention: Flagged Threads come first, then the others in the list's order", () => {
  const rows = overviewData([energy({ status: "Under review" }), healthcare()], records, rules, {}, settings, NOW).attention;
  assert.deepEqual(rows.map((r) => r.id), ["THR-1", "THR-2"]);
});

test("attention: occasions on different months, or more than two days, are worded plainly", () => {
  const when = (windows) => overviewData([healthcare({ windows })], records, rules, {}, settings, NOW).attention[0].when;
  const w = (start) => ({ start, end: start, source_ids: [] });
  assert.equal(when([w("2026-09-30T15:00"), w("2026-10-02T15:00")]), "Sep 30 and Oct 2");
  assert.equal(when([w("2026-09-20T15:00"), w("2026-09-21T15:00"), w("2026-09-24T15:00")]), "Sep 20 to 24 (3 occasions)");
  assert.equal(when([w("2026-09-20T15:00"), w("2026-09-20T19:00")]), "Sep 20");
});

test("attention: the trend line is the leading trigger metric by hour, with the trigger value", () => {
  const [row] = overviewData([healthcare()], records, rules, {}, settings, NOW).attention;
  assert.equal(row.trend.label, "Room to physician, minutes");
  assert.equal(row.trend.trigger, 45);
  assert.deepEqual(row.trend.occasions.map((o) => o.map((p) => p.value)), [[58, 76, 90, 96, 90], [52, 66, 78, 84, 75]]);
  assert.deepEqual(row.trend.occasions[0].map((p) => p.crossed), [false, true, true, true, true]);
  assert.equal(row.trend.max, 96);
  assert.match(row.trend.text, /^Room to physician, minutes, by hour: Sep 20: 58, 76, 90, 96, 90; Sep 22: 52, 66, 78, 84, 75\. Trigger 45\.$/);
});

test("attention: a Thread whose flow records aren't found has no trend line, and says so", () => {
  const [row] = overviewData([healthcare()], [], rules, {}, settings, NOW).attention;
  assert.equal(row.trend.occasions.length, 0);
  assert.equal(row.trend.text, "The flow records weren't found in the processed folder.");
});

// ---------- When patterns occurred ----------

test("strip: the 7 days ending on the latest occasion, one dot per occasion per Thread", () => {
  const { strip } = overviewData([healthcare(), energy()], records, rules, {}, settings, NOW);
  assert.equal(strip.range, "Sep 16 to 22");
  assert.deepEqual(strip.days, ["Sep 16", "Sep 17", "Sep 18", "Sep 19", "Sep 20", "Sep 21", "Sep 22"]);
  assert.deepEqual(strip.rows.map((r) => [r.id, r.title, r.location, r.dots]), [
    ["THR-1", "Rooming during slow physician pace", "Synthetic UCC A", [0, 0, 0, 0, 1, 0, 1]],
    ["THR-2", "Permit issuance during inspector backlog", "Synthetic Site B", [0, 0, 0, 0, 1, 0, 0]],
  ]);
});

test("strip: when the occasions spread over more than a week, it covers them all (up to 31 days)", () => {
  const w = (start) => ({ start, end: start, source_ids: [] });
  const long = healthcare({ windows: [w("2026-09-01T15:00"), w("2026-09-12T15:00")] });
  const { strip } = overviewData([long], records, rules, {}, settings, NOW);
  assert.equal(strip.days.length, 12);
  assert.equal(strip.range, "Sep 1 to 12");
  const veryLong = healthcare({ windows: [w("2026-07-01T15:00"), w("2026-09-12T15:00")] });
  const s = overviewData([veryLong], records, rules, {}, settings, NOW).strip;
  assert.equal(s.days.length, 31);
  assert.equal(s.days.at(-1), "Sep 12");
  assert.deepEqual(s.rows[0].dots.reduce((a, b) => a + b, 0), 1);
  assert.equal(s.note, "1 earlier occasion isn't shown.");
});

test("strip: two occasions on the same day are two dots; the range spans months plainly", () => {
  const w = (start) => ({ start, end: start, source_ids: [] });
  const { strip } = overviewData([healthcare({ windows: [w("2026-09-30T09:00"), w("2026-09-30T15:00"), w("2026-10-02T15:00")] })], records, rules, {}, settings, NOW);
  assert.equal(strip.range, "Sep 26 to Oct 2");
  assert.deepEqual(strip.rows[0].dots, [0, 0, 0, 0, 2, 0, 1]);
});

// ---------- Decisions and follow-ups ----------

test("follow-ups: counted from each Thread's status, decision and outcome", () => {
  const threads = [
    healthcare({ id: "A", status: "Under review" }),
    healthcare({ id: "B", status: "Decision recorded", more: { outcome_review_due: "2026-12-01" } }),
    healthcare({ id: "C", status: "Decision recorded", more: { outcome_review_due: "2027-02-01" } }),
    healthcare({ id: "D", status: "Outcome review due", more: { outcome_review_due: "2026-11-20" } }),
    healthcare({ id: "E", status: "Closed", more: { outcome: { helped: "Yes" } } }),
    healthcare({ id: "F", status: "Not confirmed" }),
  ];
  const { followUps } = overviewData(threads, records, rules, {}, settings, NOW);
  assert.deepEqual(followUps.map(({ label, value }) => [label, value]), [
    ["Waiting for front-line validation", 1],
    ["Decisions recorded", 2],
    ["Outcome reviews due in 14 days", 2],
    ["Closed, with outcome recorded", 1],
  ]);
});

test("the page says where its numbers come from", () => {
  assert.equal(overviewData([], records, rules, {}, settings, NOW).footnote, "Every number on this page is counted by code from the records.");
});
