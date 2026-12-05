// "Watch in Signals": a spreadsheet's rows brought in as records (src/import.js).
// Spec: docs/specs/2026-12-05-chat-to-signals.md. Synthetic tables only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "../src/vendor/xlsx.mjs";
import {
  sheetsOf, describeColumns, guessColumns, readDate, readTime, buildRecords, percentile, suggestValue,
  crossings, recordFileText, recordFileName, fieldKey, NO_LOCATION, MAX_CROSSING_HOURS,
} from "../src/import.js";
import { parseRecordFile, findTriggeredWindows, qualitativeNear, isFlow, isQualitative } from "../src/records.js";

// A synthetic wait-time log: two sites, several rows an hour, a free-text column.
const HEADER = ["Facility", "Date", "Time", "Wait (Min)", "Visit ID", "Description"];
const rows = () => [
  HEADER,
  ["Synthetic Site A", "2026-11-02", "14:05", 120, 1001, ""],
  ["Synthetic Site A", "2026-11-02", "14:40", 260, 1002, "Waiting room full, two stretchers in the hall."],
  ["Synthetic Site A", "2026-11-02", "15:10", 250, 1003, ""],
  ["Synthetic Site B", "2026-11-02", "14:20", 90, 1004, "Dr. Example said the wait was long."],
  ["Synthetic Site B", "2026-11-02", "16:00", "", 1005, ""],
  ["Synthetic Site A", "not a date", "16:00", 300, 1006, ""],
];
const choice = (extra = {}) => ({
  date: 1, time: 2, location: 0, watch: 3, text: 5, textKind: "incident_report",
  domain: "Healthcare", sourceType: "imported_er_waits", fileName: "ER waits.xlsx", ...extra,
});

test("columns are described and guessed: date, time, location, number to watch, text", () => {
  const cols = describeColumns(rows());
  assert.deepEqual(cols.map((c) => c.kind), ["text", "date", "time", "number", "number", "text"]);
  assert.deepEqual(cols.map((c) => c.key), ["facility", "date", "time", "wait_min", "visit_id", "description"]);
  assert.deepEqual(guessColumns(cols), { date: 1, time: 2, location: 0, watch: 3, text: 5 });
});

test("field names never take a record's own field", () => {
  assert.equal(fieldKey("Location"), "location_value");
  assert.equal(fieldKey("Source ID"), "source_id_value");
  const taken = new Set();
  assert.deepEqual([fieldKey("Wait", taken), fieldKey("wait", taken)], ["wait", "wait_2"]);
});

test("dates and times read from Excel dates, ISO text, month-first and day-first text", () => {
  assert.deepEqual(readDate("2026-11-29 23:41"), { y: 2026, mo: 11, d: 29, h: 23, mi: 41, hasTime: true });
  assert.deepEqual(readDate("11/29/2026 11:41 PM"), { y: 2026, mo: 11, d: 29, h: 23, mi: 41, hasTime: true });
  assert.deepEqual(readDate("29/11/2026"), { y: 2026, mo: 11, d: 29, h: 0, mi: 0, hasTime: false });
  assert.equal(readDate("2026-13-01"), null);
  assert.equal(readDate("Unit 4B"), null);
  assert.deepEqual(readDate(new Date(2026, 10, 29, 23, 41)), { y: 2026, mo: 11, d: 29, h: 23, mi: 41, hasTime: true });
  assert.deepEqual(readTime("7:05 am"), { h: 7, mi: 5 });
  assert.deepEqual(readTime(0.5), { h: 12, mi: 0 });
  assert.equal(readTime("25:00"), null);
});

test("numbers roll up to one record per location per hour, holding the hour's highest value", () => {
  const { metric, flow, skipped } = buildRecords(rows(), choice());
  assert.equal(metric, "wait_min");
  assert.deepEqual(flow.map((r) => [r.location, r.timestamp, r.wait_min, r.rows_in_hour]), [
    ["Synthetic Site A", "2026-11-02T14:00", 260, 2],
    ["Synthetic Site B", "2026-11-02T14:00", 90, 1],
    ["Synthetic Site A", "2026-11-02T15:00", 250, 1],
  ]);
  assert.equal(new Set(flow.map((r) => r.source_id)).size, flow.length, "source ids are unique");
  assert.ok(flow.every((r) => r.source_type === "imported_er_waits" && r.domain === "Healthcare" && isFlow(r)));
  assert.equal(skipped.noTime, 1);
  assert.equal(skipped.noValue, 1);
});

test("text rows become incident records; a row with a person's name is left out and listed by row number", () => {
  const { text, skipped } = buildRecords(rows(), choice());
  assert.equal(text.length, 1);
  assert.equal(text[0].source_id, "ER-WAITS-R3");
  assert.equal(text[0].timestamp, "2026-11-02T14:40");
  assert.ok(isQualitative(text[0]));
  assert.deepEqual(skipped.names, [5]);
  assert.ok(!JSON.stringify(text).includes("Dr. Example"));
});

test("From and To leave out rows outside the period; no location column means one location", () => {
  const out = buildRecords(rows(), choice({ from: "2026-11-03" }));
  assert.equal(out.flow.length, 0);
  assert.equal(out.skipped.outside, 5);
  const one = buildRecords(rows(), choice({ location: null, text: null }));
  assert.deepEqual([...new Set(one.flow.map((r) => r.location))], [NO_LOCATION]);
  assert.deepEqual(one.flow.map((r) => r.wait_min), [260, 250]);
});

test("the records go through the record reader, a customer-style trigger finds the window, and the text is near it", () => {
  const { flow, text } = buildRecords(rows(), choice());
  const name = recordFileName("ER waits.xlsx", new Date(2026, 11, 5, 9, 30, 0));
  assert.equal(name, "ER_waits_watch_20261205-093000.json");
  const records = parseRecordFile(name, recordFileText([...flow, ...text]));
  const rules = { Healthcare: { triggers: [{ pattern_type: "ER waits above 240", source_type: "imported_er_waits", all: [{ metric: "wait_min", op: ">", value: 240 }] }] } };
  const windows = findTriggeredWindows(records, rules);
  assert.equal(windows.length, 1);
  assert.equal(windows[0].location, "Synthetic Site A");
  assert.equal(windows[0].flowRecords.length, 2);
  assert.deepEqual(qualitativeNear(windows[0], records).map((r) => r.source_id), ["ER-WAITS-R3"]);
});

test("the suggested value is the 90th percentile of the hourly values, with the range", () => {
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 90), 9);
  assert.equal(percentile([], 90), null);
  const { flow, metric } = buildRecords(rows(), choice());
  const s = suggestValue(flow, metric);
  assert.equal(s.p90, 260);
  assert.deepEqual(s.range, { min: 90, max: 260 });
  assert.equal(s.capped, false);
  assert.deepEqual(crossings(flow, metric, ">=", 250), { hours: 2, total: 3, locations: 1, mostAtOne: 2 });
});

test("when the 90th percentile crosses too many hours at one location, the suggestion goes up until it fits", () => {
  const table = [["Site", "When", "Queue"]];
  for (let h = 0; h < 1000; h++) {
    const t = new Date(Date.UTC(2026, 0, 1, h));
    table.push(["Synthetic Site A", `${t.toISOString().slice(0, 10)} ${String(t.getUTCHours()).padStart(2, "0")}:00`, h % 100]);
  }
  const { flow, metric } = buildRecords(table, { date: 1, time: null, location: 0, watch: 2, text: null, domain: "Healthcare", sourceType: "x", fileName: "q.csv" });
  const s = suggestValue(flow, metric);
  assert.equal(s.p90, 89);
  assert.ok(crossings(flow, metric, ">=", s.p90).mostAtOne > MAX_CROSSING_HOURS);
  assert.equal(s.capped, true);
  assert.ok(crossings(flow, metric, ">", s.value).mostAtOne <= MAX_CROSSING_HOURS);
  assert.ok(s.value >= s.p90);
});

test("CSV (quoted cells) and Excel (date cells) both read as sheets", () => {
  const csv = 'Facility,When,Wait (Min)\n"Synthetic Site A, East",2026-11-02 14:05,120\n';
  const [sheet] = sheetsOf("waits.csv", csv);
  assert.deepEqual(sheet.rows, [["Facility", "When", "Wait (Min)"], ["Synthetic Site A, East", "2026-11-02 14:05", "120"]]);
  const ws = XLSX.utils.aoa_to_sheet([["Facility", "When", "Wait (Min)"], ["Synthetic Site A", new Date(2026, 10, 2, 14, 5), 120]], { cellDates: true });
  const bytes = XLSX.write({ SheetNames: ["Raw"], Sheets: { Raw: ws } }, { type: "array", bookType: "xlsx" });
  const [xs] = sheetsOf("waits.xlsx", new Uint8Array(bytes), XLSX);
  const { flow } = buildRecords(xs.rows, { date: 1, time: null, location: 0, watch: 2, text: null, domain: "Healthcare", sourceType: "x", fileName: "waits.xlsx" });
  assert.deepEqual(flow.map((r) => [r.timestamp, r.wait_min]), [["2026-11-02T14:00", 120]]);
  assert.throws(() => sheetsOf("notes.pdf", ""), /isn't a spreadsheet/);
});

test("a record file over the limit is refused, saying to bring in a shorter period", () => {
  const big = Array.from({ length: 120000 }, (_, i) => ({ source_id: `X-${i}`, text: "x".repeat(100) }));
  assert.throws(() => recordFileText(big), /shorter period/);
});
