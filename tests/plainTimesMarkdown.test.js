// Trace answers show record timestamps in plain words, but code and link addresses stay exactly
// as written (founder, 2026-11-27). No model needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { plainTimesInMarkdown } from "../src/signalsFormat.js";

const now = new Date("2026-11-27T12:00:00");
const plain = (text) => plainTimesInMarkdown(text, now);

test("a timestamp in the answer's words reads as plain words", () => {
  assert.equal(plain("On 2026-09-20T16:10, a patient waited 85 minutes ⟦0⟧."), "On Sep 20, 4:10 pm, a patient waited 85 minutes ⟦0⟧.");
});

test("a date inside a link address is left alone; the link text is converted", () => {
  assert.equal(plain("See [the log for 2026-09-20](https://example.test/logs/2026-09-20/)"),
    "See [the log for Sep 20](https://example.test/logs/2026-09-20/)");
});

test("bare and angle-bracket web addresses are left alone", () => {
  assert.equal(plain("https://example.test/2026-09-20T16:10 and <https://example.test/2026-09-22>"),
    "https://example.test/2026-09-20T16:10 and <https://example.test/2026-09-22>");
});

test("inline code and code blocks are left alone", () => {
  assert.equal(plain("Field `2026-09-20T16:10` on 2026-09-22"), "Field `2026-09-20T16:10` on Sep 22");
  assert.equal(plain("```\ntimestamp: 2026-09-20T16:10\n```\nThen 2026-09-20T16:10."), "```\ntimestamp: 2026-09-20T16:10\n```\nThen Sep 20, 4:10 pm.");
});

test("record IDs and file names keep their dates", () => {
  assert.equal(plain("HC-FLOW-20260920-1500 in EHR_Flow_2026-09-20.csv"), "HC-FLOW-20260920-1500 in EHR_Flow_2026-09-20.csv");
});

test("not text: an empty string", () => {
  assert.equal(plain(undefined), "");
});
