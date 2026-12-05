// Spreadsheet dates (review of 2026-12-05): Excel stores a date as a day number (2026-11-29 is
// 46355), and the reader used to pass that number on, so the model read "Date: 46355" and
// guessed the dates in its answers. Dates now come out as "2026-11-29" or "2026-11-29 23:41".
import { test } from "node:test";
import assert from "node:assert/strict";
import { extractText, describeRows, cellText } from "../src/extract.js";
import * as XLSX from "../src/vendor/xlsx.mjs";

// A workbook like a real export: date cells hold Excel day numbers with a date format.
function workbookFile() {
  const sheet = {
    "!ref": "A1:D3",
    A1: { t: "s", v: "Timestamp" }, B1: { t: "s", v: "Date" }, C1: { t: "s", v: "Wait (Min)" }, D1: { t: "s", v: "Note" },
    A2: { t: "n", v: 46355 + 23 / 24 + 41 / 1440, z: "yyyy-mm-dd hh:mm" }, B2: { t: "n", v: 46355, z: "yyyy-mm-dd" },
    C2: { t: "n", v: 381 }, D2: { t: "s", v: "open" },
    A3: { t: "n", v: 46356.5, z: "m/d/yy h:mm" }, B3: { t: "n", v: 46356, z: "m/d/yy" },
    C3: { t: "n", v: 42 }, D3: { t: "s", v: "46355 is only a number here" },
  };
  const workbook = { SheetNames: ["Raw Data"], Sheets: { "Raw Data": sheet } };
  const bytes = XLSX.write(workbook, { type: "array", bookType: "xlsx" });
  return new File([bytes], "ER log.xlsx");
}

test("date cells in a spreadsheet are written as dates, not Excel day numbers", async () => {
  const { text } = await extractText(workbookFile());
  assert.match(text, /Timestamp: 2026-11-29 23:41; Date: 2026-11-29; Wait \(Min\): 381; Note: open/);
  assert.match(text, /Timestamp: 2026-11-30 12:00; Date: 2026-11-30; Wait \(Min\): 42/);
  assert.doesNotMatch(text, /Date: 4635\d/);
});

test("numbers and text are left as they are", async () => {
  const { text } = await extractText(workbookFile());
  assert.match(text, /Wait \(Min\): 42; Note: 46355 is only a number here/);
});

test("cellText: a date at midnight has no time; seconds only when there are some", () => {
  assert.equal(cellText(new Date(2026, 10, 29)), "2026-11-29");
  assert.equal(cellText(new Date(2026, 10, 29, 7, 5)), "2026-11-29 07:05");
  assert.equal(cellText(new Date(2026, 10, 29, 7, 5, 9)), "2026-11-29 07:05:09");
  assert.equal(cellText(new Date(2026, 10, 29, 23, 40, 59, 999)), "2026-11-29 23:41"); // a hair off a whole second
  assert.equal(cellText(new Date("not a date")), "");
  assert.equal(cellText("  ward 4B "), "ward 4B");
  assert.equal(cellText(0), "0");
  assert.equal(cellText(undefined), "");
});

test("describeRows names each value, dates included", () => {
  const rows = [["Unit", "Day"], ["4B", new Date(2026, 8, 20)]];
  assert.equal(describeRows(rows), "Unit: 4B; Day: 2026-09-20");
});
