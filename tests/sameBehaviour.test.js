// Tests for scripts/same-behaviour/compare.js: the parts of the same-behaviour check that decide
// whether two snapshots are the same. If these were wrong, the check would say "no difference"
// when something had changed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { differences, withoutTimes } from "../scripts/same-behaviour/compare.js";

test("withoutTimes takes the time out of each log entry and nothing else", () => {
  const log = [
    { step: "pattern", type: "problems", detail: "a", attempt: 1, time: "2026-11-29T10:00:00.000Z" },
    { step: "wording", type: "adjusted", detail: "b", time: "2026-11-29T10:00:01.000Z" },
  ];
  assert.deepEqual(withoutTimes(log), [
    { step: "pattern", type: "problems", detail: "a", attempt: 1 },
    { step: "wording", type: "adjusted", detail: "b" },
  ]);
});

test("withoutTimes refuses an entry with no real time, so nothing else is taken out by mistake", () => {
  assert.throws(() => withoutTimes([{ step: "pattern", detail: "a" }]), /no time/);
  assert.throws(() => withoutTimes([{ step: "pattern", time: "not a time" }]), /no time/);
});

test("the same snapshot has no differences", () => {
  const snapshot = { cases: { a: { trace: ["ask pattern"], result: { log: [{ detail: "x" }], meta: { n: 1, ok: true, none: null } } } } };
  assert.deepEqual(differences(snapshot, structuredClone(snapshot)), []);
});

test("a changed word in a prompt is reported with where it is", () => {
  const before = { cases: { a: { conversations: [{ messages: [{ content: "Cite a record that does. Keep it short." }] }] } } };
  const after = { cases: { a: { conversations: [{ messages: [{ content: "Cite a record that did. Keep it short." }] }] } } };
  const [found, ...rest] = differences(before, after);
  assert.equal(rest.length, 0);
  assert.equal(found.path, "cases.a.conversations[0].messages[0].content");
  assert.match(found.before, /first difference at character 20/);
});

test("changed numbers, true/false, null and kinds of value are reported", () => {
  const found = differences({ a: 1, b: true, c: null, d: "1" }, { a: 2, b: false, c: "x", d: 1 });
  assert.deepEqual(found.map((d) => d.path), ["a", "b", "c", "d"]);
});

test("a missing item, an extra item and a missing or extra key are all reported", () => {
  assert.deepEqual(differences({ list: [1, 2] }, { list: [1] }).map((d) => d.path), ["list (number of items)", "list[1]"]);
  assert.deepEqual(differences({ list: [1] }, { list: [1, 2] }).map((d) => d.path), ["list (number of items)", "list[1]"]);
  assert.deepEqual(differences({ a: 1 }, { a: 1, b: 2 }).map((d) => d.path), ["b"]);
  assert.deepEqual(differences({ a: 1, b: 2 }, { a: 1 }).map((d) => d.path), ["b"]);
});

test("the same keys in another order are a difference (the order is shown to people and read by code)", () => {
  const found = differences({ first: 1, second: 2 }, { second: 2, first: 1 });
  assert.equal(found.length, 1);
  assert.equal(found[0].path, " (order of keys)");
  assert.equal(found[0].before, "first, second");
  assert.equal(found[0].after, "second, first");
});
