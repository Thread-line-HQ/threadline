// The pattern prompt on an update run (more than one time window) asks the pattern statement to
// say the pattern was seen in each window (founder, 2026-11-27). No model needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPatternPrompt } from "../src/prompts/pattern.js";

const base = { thresholds: {}, flowRecords: [], qualitativeRecords: [] };

test("two windows on different days: the prompt asks the statement to name both days", () => {
  const prompt = buildPatternPrompt({ ...base, timeWindows: ["2026-09-20 15:00 to 18:00", "2026-09-22 14:00 to 16:00"] });
  assert.match(prompt, /In pattern_statement, say that the pattern was seen in each time window, for\nexample "on 2026-09-20 and again on 2026-09-22"\./);
});

test("confidence on multiple windows is assessed by source types within each window", () => {
  const prompt = buildPatternPrompt({ ...base, timeWindows: ["2026-09-20 15:00 to 18:00", "2026-09-22 14:00 to 16:00"] });
  assert.match(prompt.replace(/\s+/g, " "), /For confidence, assess the cited source types within each window: two or more source types in any one window supports at least Medium, even if other windows have only flow records; High requires two or more source types in at least two windows\./);
});

test("two windows on the same day: the example uses the whole window labels", () => {
  const prompt = buildPatternPrompt({ ...base, timeWindows: ["2026-09-20 07:00 to 09:00", "2026-09-20 15:00 to 18:00"] });
  assert.match(prompt, /"on 2026-09-20 07:00 to 09:00 and again on 2026-09-20 15:00 to 18:00"/);
});

test("three windows: every day is named", () => {
  const prompt = buildPatternPrompt({ ...base, timeWindows: ["2026-09-20 15:00 to 18:00", "2026-09-22 14:00 to 16:00", "2026-09-25 09:00 to 11:00"] });
  assert.match(prompt, /"on 2026-09-20, on 2026-09-22 and again on 2026-09-25"/);
});

test("one window: no time windows section, so no such sentence", () => {
  const prompt = buildPatternPrompt({ ...base, timeWindows: ["2026-09-20 15:00 to 18:00"] });
  assert.doesNotMatch(prompt, /say that the pattern was seen in each time window/);
});
