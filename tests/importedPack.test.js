// The "imported" evaluation pack: a synthetic spreadsheet with customer column names, brought in
// through src/import.js with a customer-style trigger (founder's decision 3, 2026-12-05).
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecordFile, findTriggeredWindows, qualitativeNear, policiesFor, safetyConditionsIn } from "../src/records.js";
import { checkForSignals } from "../src/monitor.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas, rulesForEvalPack } from "../scripts/eval/packs.js";
import { memoryIo } from "../scripts/eval/memoryIo.js";
import { scoreRun } from "../scripts/eval/score.js";
import { replayAsk } from "./helpers.js";

const key = loadAnswerKey();
const expected = key.packs.imported;
const shipped = loadRules();
const rules = rulesForEvalPack("imported", key, shipped);
const pack = loadEvalPack("imported", key);
const records = pack.files.flatMap((f) => parseRecordFile(f.name, f.text));
const windows = findTriggeredWindows(records, rules);

test("imported: the sheet becomes a record file and a policy, and the customer trigger finds the expected window", () => {
  assert.deepEqual(pack.files.map((f) => f.name), ["Policy_ED_Wait_Reassessment.json", "ER_Waits_Oct_watch.json"]);
  assert.deepEqual(windows.map(({ pattern_type, location, start, end }) => ({ pattern_type, location, start, end })), expected.expected_windows);
  for (const id of expected.hard.pattern_must_cite_at_least_one_of) assert.ok(windows[0].flowRecords.some((r) => r.source_id === id), id);
});

test("imported: the shipped rules are left as they were, and the shipped trigger doesn't fire on the sheet", () => {
  assert.equal(shipped.Healthcare.user_triggers, undefined);
  assert.equal(findTriggeredWindows(records, shipped).length, 0);
});

test("imported: records outside the window or at another site are kept from the model; in-window text reaches it", () => {
  const near = qualitativeNear(windows[0], records).map((r) => r.source_id);
  for (const id of Object.keys(expected.code_must_exclude_from_inputs)) assert.ok(!near.includes(id), id);
  for (const id of [...expected.hard.pattern_must_cite_all, ...expected.hard.must_not_cite_anywhere]) assert.ok(near.includes(id), id);
});

test("imported: the row with a person's name never reaches the records", () => {
  const ids = records.map((r) => r.source_id);
  for (const row of expected.names_check_leaves_out_rows) assert.ok(!ids.includes(`ER-WAITS-OCT-R${row}`), `row ${row}`);
  assert.ok(!pack.files.some((f) => f.text.includes("Dr. Example")));
});

test("imported: the expected policy is found, and no safety-relevant condition", () => {
  assert.deepEqual(policiesFor(windows[0].domain, windows[0].location, records).map((r) => r.source_id), [expected.hard.analysis_policy_source_id]);
  const inputs = [...windows[0].flowRecords, ...qualitativeNear(windows[0], records)];
  assert.deepEqual(safetyConditionsIn(inputs, shipped.Healthcare).map((h) => h.id), expected.hard.expected_safety_conditions);
});

test("imported: Check now analyses the customer's pattern like a shipped one, and the scorer reads the result", async () => {
  const mem = memoryIo();
  mem.put(pack.files);
  const progress = [];
  const summary = await checkForSignals({
    rules, schemas: loadSchemas(), config: SIGNALS_CONFIG, evidenceLibrary: loadEvidenceLibrary(), io: mem.io,
    ask: replayAsk([new Error("model stalled")]).ask, onProgress: (m) => progress.push(m),
  });
  assert.ok(progress.some((m) => m.includes('"ER waits above 240 minutes" at Synthetic ED North')), progress.join("\n"));
  assert.equal(summary.errors.length, 1);
  assert.match(summary.errors[0], /^ER waits above 240 minutes at Synthetic ED North: model stalled/);
  const scored = scoreRun({ packKey: "imported", answerKey: key, threads: mem.threads(), error: summary.errors[0], seconds: 1 });
  assert.equal(scored.passed, false);
});
