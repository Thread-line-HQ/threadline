// import.js — bringing a spreadsheet's rows into Signals ("Watch in Signals").
// Spec: docs/specs/2026-12-05-chat-to-signals.md (founder's decisions of 2026-12-05).
//
// Plain code, no AI. A person picks the columns in a form (filled in by guessColumns); this file
// turns the table into the record files Signals already reads (src/records.js):
//  • Numbers become one flow record per location per hour, holding the hour's highest value of
//    the watched column (and how many rows that hour had). Rolling up to hours keeps a large log
//    small enough for one analysis, and the trigger checks exactly what the records hold.
//  • Text (optional) becomes incident, complaint or near-miss records, one per row, which Signals
//    already finds within two hours of an occasion. Every text cell goes through the people's-names
//    check first: a row where it finds a name is left out and listed (by row number only).
//  • The suggested value for the trigger is the 90th percentile of the hourly values (decision 1).
// Nothing the model wrote is used: the columns, the value and the name are the person's.

import { peoplesNamesIn } from "./names.js";
import { MAX_RECORD_FILE_BYTES } from "./records.js";

export const TEXT_KINDS = { incident_report: "Incident report", complaint: "Complaint", near_miss: "Near-miss report" };
export const OPS = { ">": "above", ">=": "at or above", "<": "below", "<=": "at or below" };
// One analysis gets every crossing hour at a location in its prompt: past this many, the form asks
// for a higher value or a shorter period instead of saving a trigger the model can't read.
export const MAX_CROSSING_HOURS = 48;
export const MAX_TEXT_CHARS = 1000; // per text record
export const NO_LOCATION = "All locations";
const RESERVED = new Set(["source_id", "source_type", "domain", "location", "timestamp", "file", "text", "title", "synthetic", "rows_in_hour"]);

// ---------- Reading the table ----------

/**
 * The sheets of a file, as rows of cells (the first row is the header).
 * CSV and TSV are read here; Excel needs the SheetJS module (src/vendor/xlsx.mjs) passed in.
 * @returns {Array<{name: string, rows: Array<Array>}>}  Only sheets with a header and a row.
 */
export function sheetsOf(fileName, data, XLSX) {
  const lower = String(fileName).toLowerCase();
  let sheets;
  if (/\.(xlsx|xls)$/.test(lower)) {
    if (!XLSX) throw new Error("Reading Excel files needs the spreadsheet reader.");
    const book = XLSX.read(data, { type: "array", cellDates: true });
    sheets = book.SheetNames.map((name) => ({
      name, rows: XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, blankrows: false, defval: "" }),
    }));
  } else if (/\.(csv|tsv)$/.test(lower)) {
    const text = typeof data === "string" ? data : new TextDecoder().decode(data);
    sheets = [{ name: fileName, rows: splitDelimited(text, lower.endsWith(".tsv") ? "\t" : ",") }];
  } else {
    throw new Error(`"${fileName}" isn't a spreadsheet or CSV file.`);
  }
  return sheets.filter((s) => s.rows.length >= 2 && s.rows[0].some((c) => String(c).trim()));
}

// CSV with quoted cells ("a, b", "say ""hi""", line breaks inside quotes).
function splitDelimited(text, sep) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows.map((r) => r.map((c) => c.trim()));
}

/** A column name as a record field: "Wait (Min)" → "wait_min". */
export function fieldKey(name, taken = new Set()) {
  let key = String(name ?? "").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "") || "value";
  if (/^\d/.test(key)) key = `c_${key}`;
  if (RESERVED.has(key)) key = `${key}_value`;
  let unique = key;
  for (let n = 2; taken.has(unique); n++) unique = `${key}_${n}`;
  taken.add(unique);
  return unique;
}

// ---------- Dates and times ----------

const two = (n) => String(n).padStart(2, "0");
const parts = (y, mo, d, h = 0, mi = 0) => ({ y, mo, d, h, mi });
const validParts = (p) => p && p.mo >= 1 && p.mo <= 12 && p.d >= 1 && p.d <= 31 && p.h >= 0 && p.h <= 23 && p.mi >= 0 && p.mi <= 59;

/**
 * A cell as a date (and maybe a time): {y, mo, d, h, mi, hasTime}, or null.
 * Reads Date cells (Excel, read with cellDates), "2026-11-29 23:41", "2026-11-29T23:41",
 * "11/29/2026 11:41 PM" (month first, unless the first number can't be a month).
 */
export function readDate(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const v = new Date(Math.round(value.getTime() / 60000) * 60000);
    const p = parts(v.getFullYear(), v.getMonth() + 1, v.getDate(), v.getHours(), v.getMinutes());
    return { ...p, hasTime: p.h !== 0 || p.mi !== 0 };
  }
  const s = String(value ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?(?:Z|[+-]\d{2}:?\d{2})?$/);
  if (m) {
    const p = parts(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0));
    return validParts(p) ? { ...p, hasTime: m[4] !== undefined } : null;
  }
  m = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{2}|\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?)?$/);
  if (m) {
    let [a, b] = [+m[1], +m[2]];
    if (a > 12 && b <= 12) [a, b] = [b, a]; // day first: 29/11/2026
    const year = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    let h = +(m[4] ?? 0);
    if (m[6]) h = (h % 12) + (/p/i.test(m[6]) ? 12 : 0);
    const p = parts(year, a, b, h, +(m[5] ?? 0));
    return validParts(p) ? { ...p, hasTime: m[4] !== undefined } : null;
  }
  return null;
}

/** A cell as a time of day: {h, mi}, or null. "23:41", "11:41 PM", a Date, or a fraction of a day. */
export function readTime(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const v = new Date(Math.round(value.getTime() / 60000) * 60000);
    return { h: v.getHours(), mi: v.getMinutes() };
  }
  if (typeof value === "number" && value >= 0 && value < 1) {
    const minutes = Math.round(value * 1440) % 1440;
    return { h: Math.floor(minutes / 60), mi: minutes % 60 };
  }
  const m = String(value ?? "").trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/);
  if (!m) return null;
  let h = +m[1];
  if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
  return h <= 23 && +m[2] <= 59 ? { h, mi: +m[2] } : null;
}

const stamp = (p) => `${p.y}-${two(p.mo)}-${two(p.d)}T${two(p.h)}:${two(p.mi)}`;

/** The row's time as a record timestamp ("2026-11-29T23:41"), or null. */
export function rowTime(row, when) {
  const date = readDate(row[when.date]);
  if (!date) return null;
  if (when.time === null || when.time === undefined || when.time === when.date) return stamp(date);
  const time = readTime(row[when.time]);
  return time ? stamp({ ...date, ...time }) : stamp(date);
}

// ---------- Columns ----------

const isBlank = (v) => v === null || v === undefined || String(v).trim() === "";
const asNumber = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v ?? "").trim().replace(/,/g, "");
  return s !== "" && /^-?\d*\.?\d+(e-?\d+)?%?$/i.test(s) ? (s.endsWith("%") ? Number(s.slice(0, -1)) / 100 : Number(s)) : null;
};

/**
 * What each column looks like, from up to 200 filled cells: "date" (with or without a time),
 * "time", "number", "text" or "empty".
 * @returns {Array<{index, name, key, kind, hasTime, filled, distinct}>}
 */
export function describeColumns(rows) {
  const [header, ...body] = rows;
  const taken = new Set();
  return header.map((raw, index) => {
    const name = String(raw ?? "").trim() || `Column ${index + 1}`;
    const cells = body.map((r) => r[index]).filter((v) => !isBlank(v));
    const sample = cells.slice(0, 200);
    const share = (test) => (sample.length ? sample.filter(test).length / sample.length : 0);
    let kind = "empty", hasTime = false;
    if (sample.length) {
      const dates = sample.map((v) => (typeof v === "number" ? null : readDate(v)));
      if (share((v) => typeof v !== "number" && readDate(v)) >= 0.8) {
        kind = "date";
        hasTime = dates.some((d) => d?.hasTime);
      } else if (share((v) => typeof v !== "number" && readTime(v)) >= 0.8) kind = "time";
      else if (share((v) => asNumber(v) !== null) >= 0.8) kind = "number";
      else kind = "text";
    }
    const distinct = new Set(sample.map((v) => String(v).trim())).size;
    const length = sample.length ? Math.round(sample.reduce((n, v) => n + String(v).trim().length, 0) / sample.length) : 0;
    return { index, name, key: fieldKey(name, taken), kind, hasTime, filled: cells.length, distinct, length };
  });
}

const looksLike = (name, words) => words.test(name.toLowerCase());
const PLACE_WORDS = /facility|site|location|unit|ward|department|dept|hospital|clinic|plant|station|branch|region|area|place|building/;
const TEXT_WORDS = /description|narrative|summary|details?|comment|notes?|what happened|text|event/;

/**
 * A first guess at the form, which the person checks: the date column (and a time column), the
 * location column, the number to watch and a text column. Any of them may be null.
 * @returns {{date, time, location, watch, text}}  Column indexes.
 */
export function guessColumns(columns) {
  const pick = (list, prefer) => (list.find((c) => prefer && looksLike(c.name, prefer)) ?? list[0])?.index ?? null;
  const dates = columns.filter((c) => c.kind === "date");
  const date = pick([...dates.filter((c) => c.hasTime), ...dates.filter((c) => !c.hasTime)], /time|date|arriv|start|when/);
  const dateCol = columns[date];
  const time = dateCol && !dateCol.hasTime ? pick(columns.filter((c) => c.kind === "time"), /time|hour/) : null;
  const texts = columns.filter((c) => c.kind === "text");
  // A location column repeats a few short values; free text is longer and rarely repeats.
  const places = texts.filter((c) => c.length <= 40 && c.distinct <= Math.max(50, c.filled / 20));
  const location = pick(places.filter((c) => looksLike(c.name, PLACE_WORDS)), null) ?? null;
  const numbers = columns.filter((c) => c.kind === "number" && !/\b(id|number|no|code|zip|year)\b/i.test(c.name));
  const watch = pick(numbers, /wait|time|minutes|min\b|hours|count|occupancy|rate|delay|queue|backlog|length/);
  const freeText = texts.filter((c) => c.index !== location && c.length > 20);
  const text = pick(freeText.filter((c) => looksLike(c.name, TEXT_WORDS)), null) ?? null;
  return { date, time, location, watch, text };
}

// ---------- Numbers ----------

/** The p-th percentile (0–100) of the numbers, by the nearest-rank method; null if none. */
export function percentile(values, p) {
  const sorted = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const rank = Math.max(1, Math.ceil((p / 100) * sorted.length));
  return sorted[rank - 1];
}

const compare = (a, op, b) => (op === ">" ? a > b : op === ">=" ? a >= b : op === "<" ? a < b : op === "<=" ? a <= b : false);
const round = (n) => Math.round(n * 100) / 100;

// ---------- Building the records ----------

const slug = (s, max = 24) => String(s ?? "").normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).toUpperCase() || "X";
const hourOf = (timestamp) => `${timestamp.slice(0, 13)}:00`;

/**
 * The records Signals will read, built from the table and the person's choices.
 * @param {Array<Array>} rows  The sheet's rows; the first is the header.
 * @param {object} choice
 *   date, time, location, watch, text: column indexes (time, location, text may be null)
 *   domain, sourceType: the domain and the flow records' source_type (one per watch)
 *   textKind: "incident_report" | "complaint" | "near_miss" (when there's a text column)
 *   fileName: the spreadsheet's name; from, to: optional "YYYY-MM-DD" limits (inclusive)
 * @returns {{ metric, flow, text, hourly, skipped: {noTime, noValue, outside, names: number[]} }}
 *   metric: the watched column's field name; hourly: every hour's value (for the percentile);
 *   skipped.names: the spreadsheet row numbers (1 = header) left out for a person's name.
 */
export function buildRecords(rows, choice) {
  const columns = describeColumns(rows);
  const metric = columns[choice.watch]?.key;
  if (!metric) throw new Error("Choose the number column to watch.");
  if (choice.date === null || choice.date === undefined) throw new Error("Choose the date column.");
  const stem = slug(String(choice.fileName ?? "sheet").replace(/\.[^.]+$/, ""));
  const skipped = { noTime: 0, noValue: 0, outside: 0, names: [] };
  const hours = new Map();
  const text = [];
  const when = { date: choice.date, time: choice.time };
  rows.slice(1).forEach((row, i) => {
    const rowNumber = i + 2;
    const timestamp = rowTime(row, when);
    if (!timestamp) return void skipped.noTime++;
    const day = timestamp.slice(0, 10);
    if ((choice.from && day < choice.from) || (choice.to && day > choice.to)) return void skipped.outside++;
    const location = choice.location === null || choice.location === undefined
      ? NO_LOCATION : String(row[choice.location] ?? "").trim() || NO_LOCATION;
    const value = asNumber(row[choice.watch]);
    if (value === null) skipped.noValue++;
    else {
      const key = `${location}|${hourOf(timestamp)}`;
      const hour = hours.get(key) ?? { location, timestamp: hourOf(timestamp), value, rows: 0 };
      hour.value = Math.max(hour.value, value);
      hour.rows += 1;
      hours.set(key, hour);
    }
    if (choice.text !== null && choice.text !== undefined) {
      const words = String(row[choice.text] ?? "").trim();
      if (!words) return;
      if (peoplesNamesIn(words).length) return void skipped.names.push(rowNumber);
      text.push({
        source_id: `${stem}-R${rowNumber}`, source_type: choice.textKind ?? "incident_report", domain: choice.domain,
        location, timestamp, title: `${TEXT_KINDS[choice.textKind] ?? "Incident report"}, row ${rowNumber} of ${choice.fileName}`,
        text: words.slice(0, MAX_TEXT_CHARS),
      });
    }
  });
  const flow = [...hours.values()]
    .sort((a, b) => (a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : a.location.localeCompare(b.location)))
    .map((h) => ({
      source_id: `${stem}-${slug(h.location, 24)}-${h.timestamp.replace(/\D/g, "").slice(0, 10)}`,
      source_type: choice.sourceType, domain: choice.domain, location: h.location, timestamp: h.timestamp,
      [metric]: round(h.value), rows_in_hour: h.rows,
    }));
  return { metric, flow, text, hourly: flow.map((r) => r[metric]), skipped };
}

/**
 * What a trigger would do on these records: how many hours cross it, at how many locations, and
 * the most at one location (each location is its own analysis).
 */
export function crossings(flow, metric, op, value) {
  const byPlace = new Map();
  for (const r of flow) if (typeof r[metric] === "number" && compare(r[metric], op, value)) byPlace.set(r.location, (byPlace.get(r.location) ?? 0) + 1);
  const counts = [...byPlace.values()];
  return { hours: counts.reduce((a, b) => a + b, 0), total: flow.length, locations: byPlace.size, mostAtOne: Math.max(0, ...counts) };
}

/**
 * The value to suggest: the 90th percentile of the hourly values (founder, 2026-12-05), and, if
 * that crosses more than MAX_CROSSING_HOURS hours at one location, the nearest value that doesn't.
 * For "<" and "<=" the 10th percentile, the same idea the other way round.
 */
export function suggestValue(flow, metric, op = ">") {
  const values = flow.map((r) => r[metric]).filter((v) => typeof v === "number");
  if (!values.length) return { p90: null, value: null, range: null, capped: false };
  const above = op === ">" || op === ">=";
  const p90 = percentile(values, above ? 90 : 10);
  const range = { min: Math.min(...values), max: Math.max(...values) };
  if (crossings(flow, metric, op, p90).mostAtOne <= MAX_CROSSING_HOURS) return { p90, value: p90, range, capped: false };
  // Try each distinct value, nearest first, until no location has too many crossing hours.
  const candidates = [...new Set(values)].sort((a, b) => (above ? a - b : b - a)).filter((v) => (above ? v >= p90 : v <= p90));
  const fits = candidates.find((v) => crossings(flow, metric, op, v).mostAtOne <= MAX_CROSSING_HOURS);
  return { p90, value: fits ?? p90, range, capped: fits !== undefined };
}

/**
 * The record file to write into the incoming folder: JSON, every record marked as brought in
 * from the spreadsheet. Throws if it's over the record-file limit (split the period).
 */
export function recordFileText(records) {
  const text = JSON.stringify(records);
  if (new TextEncoder().encode(text).length > MAX_RECORD_FILE_BYTES) {
    throw new Error(`These rows make a record file over ${MAX_RECORD_FILE_BYTES / 1024 / 1024} MB. Bring in a shorter period (From and To), for example one month at a time.`);
  }
  return text;
}

/** The file name for the records: unique, and named after the spreadsheet. */
export function recordFileName(fileName, now = new Date()) {
  const stem = String(fileName ?? "sheet").replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 40) || "sheet";
  const t = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
  return `${stem}_watch_${t}.json`;
}

/** A label for the condition, in words: "Wait (Min) above 240". */
export const conditionLabel = (columnName, op, value) => `${columnName} ${OPS[op] ?? op} ${value}`;
