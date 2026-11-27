// Quick search (quickSearch.js): how results are ranked, and which keys open it. The panel itself
// needs a page; these are the rules it follows, so they can't drift.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rankResults, isSearchShortcut } from "../src/quickSearch.js";

const item = (key, kind, label, sub = "") => ({ key, kind, label, sub });
const items = [
  item("view:overview", "View", "Overview", "Signals"),
  item("view:threads", "View", "Threads", "Signals"),
  item("view:activity", "View", "Activity", "Signals"),
  item("view:help", "View", "Help", "Signals"),
  item("thread:1", "Thread", "Rooming during slow physician pace", "Healthcare · Synthetic UCC A · Flagged for review"),
  item("thread:2", "Thread", "Permit issuance during inspector backlog", "Energy · Synthetic Site B · Flagged for review"),
  item("record:HC-CMP-4471", "Record", "HC-CMP-4471 · Complaint", "Long wait after rooming · in Rooming during slow physician pace"),
  item("record:HC-INC-99102", "Record", "HC-INC-99102 · Incident", "in Rooming during slow physician pace"),
];
const keys = (list) => list.map((it) => it.key);

test("quick search: the label starting with the query comes first, then the label containing it, then the rest", () => {
  const list = keys(rankResults(items, "rooming"));
  // "Rooming during…" starts with it; the two records only mention it in their secondary text.
  assert.deepEqual(list, ["thread:1", "record:HC-CMP-4471", "record:HC-INC-99102"]);
  // Both Threads contain it in their label; the records only in their secondary text, so they follow.
  assert.deepEqual(keys(rankResults(items, "during")), ["thread:1", "thread:2", "record:HC-CMP-4471", "record:HC-INC-99102"]);
  assert.deepEqual(keys(rankResults(items, "HC-")), ["record:HC-CMP-4471", "record:HC-INC-99102"]);
});

test("quick search: case and surrounding spaces don't matter; ties keep the order given", () => {
  assert.deepEqual(keys(rankResults(items, "  PERMIT ")), ["thread:2"]);
  assert.deepEqual(keys(rankResults(items, "flagged")), ["thread:1", "thread:2"]);
  // The kind counts as secondary text: "record" finds every record, after nothing else.
  assert.deepEqual(keys(rankResults(items, "record")), ["record:HC-CMP-4471", "record:HC-INC-99102"]);
});

test("quick search: nothing typed shows the first nine; a query shows at most twelve; nothing twice", () => {
  const many = Array.from({ length: 30 }, (_, i) => item(`thread:${i}`, "Thread", `Pattern ${i}`));
  assert.equal(rankResults(many, "").length, 9);
  assert.equal(rankResults(many, "pattern").length, 12);
  const twice = [items[0], items[0], items[1]];
  assert.deepEqual(keys(rankResults(twice, "")), ["view:overview", "view:threads"]);
  assert.deepEqual(rankResults(items, "no such thing"), []);
});

test("quick search: ⌘K on a Mac, Ctrl+K elsewhere; key events with no key are ignored", () => {
  assert.equal(isSearchShortcut({ key: "k", metaKey: true }, true), true);
  assert.equal(isSearchShortcut({ key: "K", metaKey: true }, true), true);
  assert.equal(isSearchShortcut({ key: "k", ctrlKey: true }, true), false);
  assert.equal(isSearchShortcut({ key: "k", ctrlKey: true }, false), true);
  assert.equal(isSearchShortcut({ key: "k", metaKey: true }, false), false);
  assert.equal(isSearchShortcut({ key: "k", metaKey: true, shiftKey: true }, true), false);
  assert.equal(isSearchShortcut({ metaKey: true }, true), false); // autofill sends keydown with no key
  assert.equal(isSearchShortcut({ key: "j", metaKey: true }, true), false);
});
