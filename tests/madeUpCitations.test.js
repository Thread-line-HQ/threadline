// Chat: source numbers the model made up (cited, but never sent with the question) are kept
// visible and marked "no such source", with a warning, on screen and in the export. Real
// citations, other text and code are unchanged (founder's choice B, 2026-12-03).
import test from "node:test";
import assert from "node:assert/strict";
import { madeUpCitations, markMadeUpCitations, madeUpWarning, replaceCitations } from "../src/passages.js";
import { threadToMarkdown } from "../src/export.js";

const sent = { 1: { docId: "d1", index: 0 }, 2: { docId: "d1", index: 1 } };
const mark = (n) => `[${n}: no such source]`;

test("finds the numbers that weren't sent, in order, each once", () => {
  assert.deepEqual(madeUpCitations("Hourly [1]. Every 2 hours [7]. Again [7], and [passage 9].", sent), [7, 9]);
  assert.deepEqual(madeUpCitations("Hourly [1] and [2].", sent), []);
  assert.deepEqual(madeUpCitations("No sources here.", sent), []);
});

test("code is never read as a citation", () => {
  assert.deepEqual(madeUpCitations("Use `rows[0]` for the first shift.", sent), []);
  assert.deepEqual(madeUpCitations("```js\nconst first = beds[5];\n```\nSee [2].", sent), []);
  assert.equal(markMadeUpCitations("Use `rows[7]` and [7].", [7], mark), "Use `rows[7]` and [7: no such source].");
});

test("made-up numbers are marked, not removed; real ones are untouched", () => {
  const reply = "Three levels [1], [2] and [3] of escalation.";
  const madeUp = madeUpCitations(reply, sent);
  assert.deepEqual(madeUp, [3]);
  assert.equal(markMadeUpCitations(reply, madeUp, mark), "Three levels [1], [2] and [3: no such source] of escalation.");
});

test("a marker mixing real and made-up numbers keeps the real ones as a citation", () => {
  const marked = markMadeUpCitations("Both [1, 7].", [7], mark);
  assert.equal(marked, "Both [1][7: no such source].");
  // The real number still becomes a citation; the marked one is left alone.
  assert.equal(replaceCitations(marked, sent, (n) => `<${n}>`), "Both <1>[7: no such source].");
});

test("a reply with no made-up numbers is unchanged", () => {
  const reply = "Hourly [1]; see also [1, 2] and `a[3]`.";
  assert.equal(markMadeUpCitations(reply, madeUpCitations(reply, sent), mark), reply);
});

test("the warning counts the sources", () => {
  assert.match(madeUpWarning(1), /^This answer cites 1 source that doesn't exist/);
  assert.match(madeUpWarning(2), /^This answer cites 2 sources that don't exist/);
});

const exportOf = (messages) => threadToMarkdown({
  conversation: { title: "Test", messages },
  documents: [{ id: "d1", name: "Synthetic policy.pdf", type: "PDF", pages: 1 }],
  passagesOf: () => [{ text: "First passage.", page: 1 }, { text: "Second passage.", page: 1 }],
  numberOf: new Map([["d1#0", 1], ["d1#1", 2]]),
  modelLabel: (m) => m,
});

test("the export marks made-up numbers and shows the warning above the reply", () => {
  const md = exportOf([{ role: "assistant", text: "Hourly [1]. Every 2 hours [7].", citations: { 1: sent[1] }, madeUpCitations: [7] }]);
  assert.match(md, /> ⚠️ This answer cites 1 source that doesn't exist/);
  assert.match(md, /Hourly \[\^1\]\. Every 2 hours \[7: no such source\]\./);
});

test("the export works it out for replies saved before the warning existed", () => {
  const md = exportOf([{ role: "assistant", text: "Hourly [1]. Every 2 hours [7].", citations: { 1: sent[1] } }]);
  assert.match(md, /\[7: no such source\]/);
  assert.match(md, /⚠️/);
});

test("the export of a reply with only real citations has no warning", () => {
  const md = exportOf([{ role: "assistant", text: "Hourly [1] and [2].", citations: sent }]);
  assert.doesNotMatch(md, /no such source|⚠️/);
  assert.match(md, /Hourly \[\^1\] and \[\^2\]\./);
});
