// Tests for the Overview's date filter in src/signalsOverview.js: which days a choice covers,
// which Threads fall inside, and what a range leaves out (so the screen can say so).
// Only synthetic Threads; the counts above the list never change with the range.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dateRange, threadInRange, rangeReport, hiddenWarning, occasionDays, overviewData } from "../src/signalsOverview.js";

const NOW = new Date("2026-11-23T13:00:00");
const settings = { dailyFlagCap: 3, recurrenceEvery: 10 };
const SAFETY = [{ id: "no_monitored_bed_acute", label: "No monitored bed", source_ids: ["HC-INC-99102"] }];

// A synthetic open Thread with one occasion per [start, end] pair.
function thread(id, windows, { status = "Flagged", safety = [] } = {}) {
  return {
    id, domain: "Healthcare", pattern_type: `Pattern ${id}`, location: "Synthetic UCC A", status,
    windows: windows.map(([start, end]) => ({ start, end, source_ids: [] })),
    runs: [{ steps: { pattern: { confidence: "Medium", supporting_evidence: [] } }, meta: { safety_conditions: safety } }],
    history: [], decision: null, outcome: null,
  };
}
const early = thread("THR-EARLY", [["2026-08-01T09:00", "2026-08-01T11:00"]], { status: "Flagged", safety: SAFETY });
const mid = thread("THR-MID", [["2026-09-05T09:00", "2026-09-05T11:00"], ["2026-09-12T09:00", "2026-09-12T11:00"]], { status: "Under review" });
const late = thread("THR-LATE", [["2026-09-22T14:00", "2026-09-22T16:00"]], { status: "Flagged" });
const all = [early, mid, late];
const days = occasionDays(all);
const overview = (dates) => overviewData(all, [], {}, {}, settings, NOW, dates);

test("all dates: no range, every Thread is in", () => {
  assert.equal(dateRange({ mode: "all" }, days), null);
  assert.equal(dateRange(undefined, days), null);
  assert.ok(all.every((t) => threadInRange(t, null)));
  assert.deepEqual(overview({ mode: "all" }).attention.map((a) => a.id).sort(), ["THR-EARLY", "THR-LATE", "THR-MID"]);
});

test("last 7 and 30 days count back from the latest occasion, not from today", () => {
  assert.deepEqual(dateRange({ mode: "7" }, days), { from: "2026-09-16", to: "2026-09-22" });
  assert.deepEqual(dateRange({ mode: "30" }, days), { from: "2026-08-24", to: "2026-09-22" });
  assert.equal(dateRange({ mode: "7" }, []), null); // nothing to count back from
});

test("a custom range, with either end left open, or swapped", () => {
  assert.deepEqual(dateRange({ mode: "custom", from: "2026-09-01", to: "2026-09-10" }, days), { from: "2026-09-01", to: "2026-09-10" });
  assert.deepEqual(dateRange({ mode: "custom", from: "2026-09-10" }, days), { from: "2026-09-10", to: "2026-09-22" });
  assert.deepEqual(dateRange({ mode: "custom", to: "2026-09-10" }, days), { from: "2026-08-01", to: "2026-09-10" });
  assert.deepEqual(dateRange({ mode: "custom", from: "2026-09-10", to: "2026-09-01" }, days), { from: "2026-09-01", to: "2026-09-10" });
  assert.equal(dateRange({ mode: "custom" }, days), null);
  assert.equal(dateRange({ mode: "custom", from: "not a date", to: "" }, days), null);
});

test("a Thread is in range if any occasion overlaps it, edges included", () => {
  const range = { from: "2026-09-05", to: "2026-09-06" };
  assert.ok(threadInRange(mid, range)); // its first occasion is on the first day
  assert.ok(threadInRange(mid, { from: "2026-09-12", to: "2026-09-30" })); // its second, on the first day of the range
  assert.ok(threadInRange(mid, { from: "2026-08-20", to: "2026-09-05" })); // and on the last day
  assert.ok(!threadInRange(mid, { from: "2026-09-06", to: "2026-09-11" })); // between its two occasions
  // An occasion that runs past midnight still touches the next day.
  const overnight = thread("THR-N", [["2026-09-10T22:00", "2026-09-11T02:00"]]);
  assert.ok(threadInRange(overnight, { from: "2026-09-11", to: "2026-09-12" }));
  assert.ok(!threadInRange(overnight, { from: "2026-09-12", to: "2026-09-13" }));
  assert.ok(!threadInRange(thread("THR-NONE", []), range)); // no occasions: nothing to overlap
});

test("an empty range lists nothing, and the report says all of it is outside", () => {
  const data = overview({ mode: "custom", from: "2026-10-01", to: "2026-10-05" });
  assert.deepEqual(data.attention, []);
  assert.equal(data.strip.rows.length, 0);
  assert.deepEqual(data.dates.report, { total: 3, shown: 0, hidden: 3, flagged: 2, safety: 1, needsEyes: 2 });
});

test("last 7 days narrows the list and the strip, and reports what is hidden", () => {
  const data = overview({ mode: "7" });
  assert.deepEqual(data.attention.map((a) => a.id), ["THR-LATE"]);
  assert.deepEqual(data.strip.rows.map((r) => r.id), ["THR-LATE"]);
  assert.equal(data.strip.days.length, 7);
  assert.equal(data.strip.range, "Sep 16 to 22");
  assert.equal(data.dates.latest, "2026-09-22");
  assert.equal(data.dates.label, "Sep 16 to 22");
  assert.deepEqual(data.dates.report, { total: 3, shown: 1, hidden: 2, flagged: 1, safety: 1, needsEyes: 1 });
});

test("the strip follows the range, and a long range is capped at 31 days with a note", () => {
  const short = overview({ mode: "custom", from: "2026-09-04", to: "2026-09-06" }).strip;
  assert.equal(short.days.length, 3);
  assert.deepEqual(short.rows.map((r) => r.id), ["THR-MID"]);
  assert.equal(short.rows[0].occasions.length, 1); // only the occasion inside the range
  const long = overview({ mode: "custom", from: "2026-07-01", to: "2026-09-22" }).strip;
  assert.equal(long.days.length, 31);
  assert.equal(long.dayKeys[30], "2026-09-22");
  assert.match(long.note, /earlier occasion/);
  assert.match(long.note, /31 days/);
});

test("an occasion that starts before the range is cut at the strip's edge, not drawn outside it", () => {
  const overnight = thread("THR-N", [["2026-09-10T22:00", "2026-09-11T02:00"]]);
  const strip = overviewData([overnight], [], {}, {}, settings, NOW, { mode: "custom", from: "2026-09-11", to: "2026-09-12" }).strip;
  const [o] = strip.rows[0].occasions;
  assert.equal(o.from, 0);
  assert.equal(o.hours, 2);
});

test("the count tiles ignore the range (every open Thread is counted)", () => {
  const counted = (dates) => overview(dates).counts.map((c) => [c.id, c.value]);
  assert.deepEqual(counted({ mode: "7" }), counted({ mode: "all" }));
  assert.deepEqual(counted({ mode: "custom", from: "2026-10-01", to: "2026-10-05" }), counted({ mode: "all" }));
  assert.equal(overview({ mode: "7" }).headline, overview({ mode: "all" }).headline);
});

test("hidden flagged and safety-relevant Threads are named in words", () => {
  assert.equal(hiddenWarning(rangeReport(all, null)), "");
  const range = { from: "2026-09-16", to: "2026-09-22" };
  // One hidden Thread that is both flagged and safety-relevant is one Thread, not two.
  assert.equal(hiddenWarning(rangeReport(all, range)), "1 Thread outside these dates is flagged and safety-relevant.");
  const two = [early, thread("THR-E2", [["2026-08-02T09:00", "2026-08-02T10:00"]], { safety: SAFETY })];
  assert.equal(hiddenWarning(rangeReport(two, range)), "2 Threads outside these dates are flagged and safety-relevant.");
  assert.equal(hiddenWarning({ safety: 1, flagged: 0, needsEyes: 1 }), "1 safety-relevant Thread is outside these dates.");
  assert.equal(hiddenWarning({ safety: 0, flagged: 2, needsEyes: 2 }), "2 flagged Threads are outside these dates.");
  assert.equal(
    hiddenWarning({ safety: 1, flagged: 2, needsEyes: 2 }),
    "2 Threads outside these dates are flagged or safety-relevant (2 flagged, 1 safety-relevant)."
  );
  // Hidden but neither flagged nor safety-relevant: nothing extra to say.
  assert.equal(hiddenWarning(rangeReport([mid, late], range)), "");
});
