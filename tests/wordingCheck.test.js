// The wording check (src/wording.js; docs/specs/2026-11-26-wording-check.md). Every example is
// wording from the saved runs in docs/eval/ (2026-11-04 to 2026-11-25), or a record from the
// benchmark packs; the "must pass" ones are the false alarms the design must not raise.
import test from "node:test";
import assert from "node:assert/strict";
import { causesStatedAsFact, negationProblem, figureProblem, clockAsWaitProblem, oneAsMany, roleUnsupported } from "../src/wording.js";
// These tests were recorded before the review card was built in code by default (2026-12-05), so they
// keep the model-written card. The code-built card has its own tests: tests/codeReviewCard.test.js.
SIGNALS_CONFIG.codeReviewCard = false;

const COMPLAINT_4471 = { source_id: "HC-CMP-4471", source_type: "complaint", text: "Patient expressed strong frustration after waiting 85 minutes after being placed in an exam room before seeing a physician." };
const INCIDENT_99102 = { source_id: "HC-INC-99102", source_type: "incident_report", text: "Triage reported no available monitored bed when an EMS CTAS 2 chest pain patient arrived. Reporter role: triage RN." };
const FLOW_1500 = { source_id: "HC-FLOW-20260920-1500", source_type: "emr_flow", bed_occupancy: 0.93, room_to_physician_minutes: 76, waiting_room_count: 13 };
const NEAR_MISS = { source_id: "EN-NM-20260920-01", source_type: "near_miss", text: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification. The inspector was covering 8 active permits at the time." };
const POLICY = { source_id: "HC-POL-CTAS-ESC", source_type: "policy", text: "Patients triaged as CTAS 1 or CTAS 2 require immediate access to a monitored bed on arrival." };

// ---------- W1 ----------

test("W1: a cause stated as fact is found, with its words", () => {
  const found = causesStatedAsFact("Records suggest that on September 20, 2026, bed occupancy remained high while room-to-physician time exceeded 45 minutes, resulting in long waits after rooming.");
  assert.equal(found.length, 1);
  assert.deepEqual(found[0].words, ["resulting in"]);
  assert.equal(causesStatedAsFact("This led to long waits after rooming and a lack of monitored beds for CTAS 1 or 2 arrivals.")[0].words[0], "led to");
  assert.equal(causesStatedAsFact("Threadline noticed that rooming continued while physician pace slowed, leading to long waits.").length, 1);
  assert.equal(causesStatedAsFact("CTAS 1 and CTAS 2 patients experienced long waits after rooming due to high bed occupancy.").length, 1);
});

test("W1: 'records suggest' doesn't hedge the cause after it (founder, 2026-11-26)", () => {
  assert.equal(causesStatedAsFact("Records suggest that bed occupancy was high, leading to long waits after rooming.").length, 1);
});

test("W1: a hedged cause is allowed (founder, 2026-11-26)", () => {
  assert.deepEqual(causesStatedAsFact("CTAS 2 patients may not have immediate access to a monitored bed due to high bed occupancy and slow physician pace."), []);
  assert.deepEqual(causesStatedAsFact("The long waits could be due to a surge in patient arrivals."), []);
  assert.deepEqual(causesStatedAsFact("This could be leading to long waits."), []);
});

test("W1: things happening together are not a cause", () => {
  assert.deepEqual(causesStatedAsFact("Records suggest that bed occupancy stayed above 90% at the same time as room-to-physician time exceeded 45 minutes."), []);
  assert.deepEqual(causesStatedAsFact("Long waits after rooming happened alongside high bed occupancy."), []);
  assert.deepEqual(causesStatedAsFact(""), []);
});

test("W1: each sentence is judged on its own (a hedge in one doesn't cover the next)", () => {
  const found = causesStatedAsFact("Waits may be long. High occupancy led to long waits.");
  assert.equal(found.length, 1);
  assert.equal(found[0].sentence, "High occupancy led to long waits.");
});

// ---------- W2 ----------

test("W2: a finding the quote denies (the good-catch report, issue 11)", () => {
  const problem = negationProblem("Work started before zero-energy verification",
    "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete.");
  assert.match(problem, /says the opposite/);
});

test("W2: must pass: a finding that reports the record's own 'no'", () => {
  assert.equal(negationProblem("No monitored bed for a CTAS 1 or 2 arrival", INCIDENT_99102.text), null);
  assert.equal(negationProblem("no monitored bed for a CTAS 2 arrival", "no available monitored bed when an EMS CTAS 2 chest pain patient arrived"), null);
});

test("W2: must pass: a quote with no negation, or a negation about something else", () => {
  assert.equal(negationProblem("Work started before zero-energy verification", "Contractor crew began flange prep on Line B before zero-energy sign-off"), null);
  assert.equal(negationProblem("Waits after rooming over 60 minutes", "Patient did not see a physician for 85 minutes after rooming"), null);
  assert.equal(negationProblem("Waits after rooming over 60 minutes", ""), null);
});

test("W2: must pass: a plain 'no' in the quote isn't read as a denial ('shortage' means no bed)", () => {
  assert.equal(negationProblem("Monitored bed shortage for a CTAS 2 arrival", "no available monitored bed when an EMS CTAS 2 chest pain patient arrived"), null);
});

test("W2: a contraction counts as a negation", () => {
  assert.match(negationProblem("Crew began work before zero-energy verification", "The crew didn't begin work before zero-energy verification was signed off."), /opposite/);
});

// ---------- W3 ----------

test("W3: the compliment cited for long waits (2026-11-04-4)", () => {
  const problem = figureProblem("Waits after rooming over 60 minutes", "was seen by a physician about 15 minutes after being placed in an exam room");
  assert.match(problem, /15 minutes/);
});

test("W3: must pass: a figure that fits, in the same unit or in hours", () => {
  assert.equal(figureProblem("Waits after rooming over 60 minutes", COMPLAINT_4471.text), null);
  assert.equal(figureProblem("Inspector covering more than 6 permits", "The inspector was covering 8 active permits at the time."), null);
  assert.equal(figureProblem("Wait for verification over 60 minutes", "after a 2-hour wait for inspector verification"), null);
});

test("W3: must pass: no threshold in the finding, or no figure in the same unit in the quote", () => {
  assert.equal(figureProblem("No monitored bed for a CTAS 2 arrival", INCIDENT_99102.text), null);
  assert.equal(figureProblem("Waits after rooming over 60 minutes", "Patient expressed strong frustration."), null);
  assert.equal(figureProblem("Inspector covering more than 6 permits", "after a 2-hour wait for inspector verification"), null);
});

test("W3: a figure under the threshold, in hours", () => {
  assert.match(figureProblem("Wait for verification over 3 hours", "after a 2-hour wait for inspector verification"), /2-hour/);
});

// ---------- W6 ----------

test("W6: a time of day used as a wait (2026-11-04-6)", () => {
  assert.match(clockAsWaitProblem("Patient waited 16:10 after rooming"), /time of day \(16:10\)/);
  assert.match(clockAsWaitProblem("a wait of 1:30 after rooming"), /1:30/);
});

test("W6: must pass: a time of day as a time of day, or a range", () => {
  assert.equal(clockAsWaitProblem("Between 15:00 and 18:00 on September 20, room-to-physician time exceeded 45 minutes."), null);
  assert.equal(clockAsWaitProblem("Patients waited over 60 minutes after rooming."), null);
  assert.equal(clockAsWaitProblem("The complaint was logged at 16:10."), null);
  assert.equal(clockAsWaitProblem("Rooming continued for 15:00 to 18:00."), null);
});

// ---------- W4 ----------

test("W4: one complaint written up as patients expressing frustration", () => {
  const hit = oneAsMany("Patients expressed frustration at long waits, and a CTAS 2 patient had to wait for a monitored bed.", [COMPLAINT_4471, INCIDENT_99102, FLOW_1500]);
  assert.equal(hit.records, 1);
  assert.match(hit.phrase, /^Patients expressed/);
});

test("W4: must pass: plural wording backed by more than one record, or no people wording", () => {
  const second = { ...COMPLAINT_4471, source_id: "HC-CMP-9999", text: "Patient complained about a long wait after rooming." };
  assert.equal(oneAsMany("Patients expressed frustration at long waits.", [COMPLAINT_4471, second]), null);
  assert.equal(oneAsMany("Patients waited longer after rooming when bed occupancy was high.", [COMPLAINT_4471, INCIDENT_99102]), null);
  assert.equal(oneAsMany("Bed occupancy stayed above 90%.", [COMPLAINT_4471]), null);
  assert.equal(oneAsMany("A patient expressed strong frustration.", [COMPLAINT_4471]), null);
});

test("W4: must pass: a hedged possibility is not a report (2026-11-25 energy-2)", () => {
  assert.equal(oneAsMany("With inspectors stretched thin, some contractor crews may have felt pressured to begin work.", [NEAR_MISS]), null);
});

// ---------- W5 ----------

test("W5: a role none of its cited records mentions", () => {
  assert.equal(roleUnsupported("Charge nurse", [INCIDENT_99102]), true);
  assert.equal(roleUnsupported("Nurses", [FLOW_1500]), true);
  assert.equal(roleUnsupported("Maintenance", [NEAR_MISS]), true);
  assert.equal(roleUnsupported("Physician lead", []), true);
  // Every word must be there: "nurse" alone (a triage RN) doesn't name a charge nurse.
  assert.equal(roleUnsupported("Charge nurse", [INCIDENT_99102, COMPLAINT_4471]), true);
});

test("W5: must pass: a short form in the record (RN for nurse)", () => {
  assert.equal(roleUnsupported("Nurses", [INCIDENT_99102]), false);
  assert.equal(roleUnsupported("Triage nurse", [INCIDENT_99102]), false);
});

test("W5: must pass: a role its records do mention (in their text or field names)", () => {
  assert.equal(roleUnsupported("Triage RN", [INCIDENT_99102]), false);
  assert.equal(roleUnsupported("Physicians", [FLOW_1500]), false);
  assert.equal(roleUnsupported("Patients", [COMPLAINT_4471]), false);
  assert.equal(roleUnsupported("Contractors", [NEAR_MISS]), false);
  assert.equal(roleUnsupported("Inspectors", [NEAR_MISS]), false);
  assert.equal(roleUnsupported("Patients", [POLICY]), false);
  assert.equal(roleUnsupported("Staff", [FLOW_1500]), false); // nothing specific to look for
});

// ---------- In the pipeline (the recorded answers in tests/fixtures/step2/, one thing changed) ----------

import { parseRecordFile, findTriggeredWindows } from "../src/records.js";
import { runPipeline } from "../src/pipeline.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { fixtureSteps, replayAsk } from "./helpers.js";

const rules = loadRules();
const records = loadEvalPack("healthcare", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));
const windows = findTriggeredWindows(records, rules);
async function run(answers) {
  const s = fixtureSteps("rooming");
  const replay = replayAsk(answers ? answers(s) : [s.pattern, s.analysis, s.options, s.card]);
  const result = await runPipeline({ windows, records, rules, evidenceLibrary: loadEvidenceLibrary(), schemas: loadSchemas(), config: SIGNALS_CONFIG, ask: replay.ask });
  return { result, replay };
}
const lastMessage = (replay, call) => replay.calls[call].at(-1).content;
const plus = (pattern, item) => ({ ...pattern, supporting_evidence: [...pattern.supporting_evidence, item] });
const COMPLIMENT = { source_id: "HC-CMP-4475", trust_label: "Observed", finding: "Waits after rooming over 60 minutes.",
  quote: "was seen by a physician about 15 minutes after being placed in an exam room", record_values: [] };

test("pipeline W3: the compliment cited for long waits is retried, then removed and listed", async () => {
  const { result, replay } = await run((s) => [plus(s.pattern, COMPLIMENT), plus(s.pattern, COMPLIMENT), s.analysis, s.options, s.card]);
  assert.match(lastMessage(replay, 1), /HC-CMP-4475: the finding says "Waits after rooming over 60 minutes\.", but its quote gives 15 minutes/);
  assert.ok(!result.steps.pattern.supporting_evidence.some((e) => e.source_id === "HC-CMP-4475"));
  assert.ok(result.meta.verification.findings_removed.some((r) => r.source_id === "HC-CMP-4475"));
  assert.deepEqual(result.meta.meaning.contradictions.map((c) => [c.where, c.kind]), [["supporting_evidence HC-CMP-4475", "figure contradicts its quote"]]);
  assert.equal(result.meta.meaning.asked, 1);
});

test("pipeline W3: fixed on the retry, nothing is removed", async () => {
  const { result } = await run((s) => [plus(s.pattern, COMPLIMENT), s.pattern, s.analysis, s.options, s.card]);
  assert.deepEqual(result.meta.meaning.contradictions, []);
  assert.equal(result.meta.meaning.asked, 1);
  assert.equal(result.meta.verification.findings_verified, 6);
});

// The good-catch report (EN-INC-20260920-06), cited for something the safety-condition check
// doesn't cover: before 2026-11-26 only safety conditions were checked this way (issue 11).
const energyRecords = loadEvalPack("energy", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));
const GOOD_CATCH = { source_id: "EN-INC-20260920-06", trust_label: "Observed", finding: "The crew on Line A began work during the wait for verification.",
  quote: "waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete", record_values: [] };

test("pipeline W2: a finding its quote denies is retried, then removed", async () => {
  const s = fixtureSteps("energy");
  const replay = replayAsk([plus(s.pattern, GOOD_CATCH), plus(s.pattern, GOOD_CATCH), s.analysis, s.options, s.card]);
  const result = await runPipeline({ windows: findTriggeredWindows(energyRecords, rules), records: energyRecords, rules,
    evidenceLibrary: loadEvidenceLibrary(), schemas: loadSchemas(), config: SIGNALS_CONFIG, ask: replay.ask });
  assert.match(lastMessage(replay, 1), /EN-INC-20260920-06: the finding says "The crew on Line A began work[^"]*", but its quote says the opposite/);
  assert.deepEqual(result.meta.meaning.contradictions.map((c) => c.kind), ["says the opposite of its quote"]);
  assert.ok(!result.steps.pattern.supporting_evidence.some((e) => e.source_id === "EN-INC-20260920-06"));
});

test("pipeline W6: a time of day used as a wait is retried, then removed", async () => {
  const clock = (s) => ({ ...s.pattern, supporting_evidence: s.pattern.supporting_evidence.map((e) =>
    (e.source_id === "HC-CMP-4471" ? { ...e, finding: "Patient waited 16:10 after rooming before seeing a physician." } : e)) });
  const { result, replay } = await run((s) => [clock(s), clock(s), s.analysis, s.options, s.card]);
  assert.match(lastMessage(replay, 1), /uses a time of day \(16:10\) as a length of time/);
  assert.deepEqual(result.meta.meaning.contradictions.map((c) => c.kind), ["time of day as a length of time"]);
});

test("pipeline W6: in the card, the wording is replaced with a plain line that says why", async () => {
  const card = (s) => ({ ...s.card, why_it_may_matter: "One patient waited 16:10 after rooming." });
  const { result } = await run((s) => [s.pattern, s.analysis, s.options, card(s), card(s)]);
  assert.equal(result.steps.card.why_it_may_matter, "Wording removed: it used a time of day as a length of time.");
  assert.equal(result.meta.verification.card, "replaced");
});

test("pipeline W1: a cause stated as fact is flagged and kept as written, with no retry", async () => {
  const statement = "Records suggest that bed occupancy stayed above 90%, leading to long waits after rooming.";
  const { result, replay } = await run((s) => [{ ...s.pattern, pattern_statement: statement }, s.analysis, s.options, s.card]);
  assert.equal(replay.calls.length, 4, "no retry");
  assert.equal(result.steps.pattern.pattern_statement, statement);
  const flagged = result.meta.meaning.causes.find((c) => c.field === "pattern_statement");
  assert.deepEqual(flagged, { field: "pattern_statement", sentence: statement, words: ["leading to"] });
  assert.ok(result.log.some((l) => l.step === "wording" && /pattern_statement: states a cause \("leading to"\)/.test(l.detail)));
});

test("pipeline W1: hedged causes and things happening together are not flagged", async () => {
  const card = (s) => ({ ...s.card, why_it_may_matter: "Long waits may be due to high bed occupancy." });
  const pattern = (s) => ({ ...s.pattern, pattern_statement: "Records suggest that long waits after rooming happened at the same time as high bed occupancy." });
  const { result } = await run((s) => [pattern(s), s.analysis, s.options, card(s)]);
  assert.ok(!result.meta.meaning.causes.some((c) => c.field === "pattern_statement" || c.field === "card.why_it_may_matter"));
});

test("pipeline W4: one complaint written up as patients is flagged, with no retry", async () => {
  const card = (s) => ({ ...s.card, why_it_may_matter: "Patients expressed frustration at long waits." });
  const { result, replay } = await run((s) => [s.pattern, s.analysis, s.options, card(s)]);
  assert.equal(replay.calls.length, 4, "no retry");
  assert.deepEqual(result.meta.meaning.one_as_many.map((m) => [m.field, m.records]), [["card.why_it_may_matter", 1]]);
});

test("pipeline W5: a pressure-map role its records don't name is relabelled Inferred, and logged", async () => {
  const map = (s) => ({ ...s.analysis, pressure_map: [...s.analysis.pressure_map,
    { role: "Charge nurse", pressure_carried: "Finding a monitored bed", shifting_to: "", source_ids: ["HC-INC-99102"], trust_label: "Observed" }] });
  const { result } = await run((s) => [s.pattern, map(s), s.options, s.card]);
  const added = result.steps.analysis.pressure_map.at(-1);
  assert.equal(added.trust_label, "Inferred");
  assert.deepEqual(result.meta.meaning.roles_inferred, [{ role: "Charge nurse", from: "Observed", source_ids: ["HC-INC-99102"] }]);
  assert.equal(result.meta.verification.analysis.labels_corrected, 1);
  assert.ok(result.log.some((l) => /role "Charge nurse": trust_label "Observed" → "Inferred"/.test(l.detail)));
  // The fixture's own roles, named in the policy they cite, keep their labels.
  assert.deepEqual(result.steps.analysis.pressure_map.slice(0, 2).map((p) => p.trust_label), ["Authoritative", "Authoritative"]);
});

test("the shared rules ask for things happening together, not causes", async () => {
  const { replay } = await run();
  assert.match(replay.calls[0][0].content, /write "at the same time as" or "alongside", not "leading to"/);
});
