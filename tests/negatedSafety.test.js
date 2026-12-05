// Safety-relevant conditions matched sentence by sentence, with negation: "Crew confirmed work
// was not started before zero-energy verification was complete." is not a safety hit (it was,
// checked on main at cf49945), but it isn't dropped either: it is listed as a negated mention,
// stored on the run, and shown on Full detail. A negation that is one of the condition's own
// words ("no available", "no monitored") still counts. Synthetic records only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecordFile, findTriggeredWindows, safetyConditionsIn, safetyConditionsClaimedBy } from "../src/records.js";
import { runPipeline } from "../src/pipeline.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { negatedMentionsText } from "../src/signalsData.js";
import { overviewData } from "../src/signalsOverview.js";
import { fixtureSteps, replayAsk } from "./helpers.js";

const rules = loadRules();
const energy = rules.Energy;
const healthcare = rules.Healthcare;
const ZERO_ENERGY = "work_before_zero_energy";
const LABEL = "Work started before zero-energy verification";

let n = 0;
const record = (text, more = {}) => ({ source_id: `EN-NM-TEST-${++n}`, source_type: "near_miss", domain: "Energy", title: "Synthetic near-miss report", text, ...more });
const judge = (text, pack = energy) => {
  const r = record(text, pack === healthcare ? { source_id: `HC-INC-TEST-${++n}`, source_type: "incident", domain: "Healthcare", title: "Synthetic incident report" } : {});
  const { hits, negated } = safetyConditionsIn([r], pack, { withNegated: true });
  return { id: r.source_id, hits, negated };
};

// ---------- The two zero-energy sentences ----------

test("negated: 'work was not started before zero-energy verification' is not a hit, and is listed as negated", () => {
  const { id, hits, negated } = judge("Crew confirmed work was not started before zero-energy verification was complete.");
  assert.deepEqual(hits, []);
  assert.deepEqual(negated, [{ id: ZERO_ENERGY, label: LABEL, source_ids: [id] }]);
});

test("plain: 'Work started before zero-energy verification.' is a hit, and nothing is negated", () => {
  const { id, hits, negated } = judge("Work started before zero-energy verification.");
  assert.deepEqual(hits, [{ id: ZERO_ENERGY, label: LABEL, source_ids: [id] }]);
  assert.deepEqual(negated, []);
});

test("without { withNegated } safetyConditionsIn still returns just the hits, as before", () => {
  const plain = record("Work started before zero-energy verification.");
  const negated = record("Crew confirmed work was not started before zero-energy verification was complete.");
  assert.deepEqual(safetyConditionsIn([plain, negated], energy), [{ id: ZERO_ENERGY, label: LABEL, source_ids: [plain.source_id] }]);
});

// ---------- The condition's own negative words ----------

test("'No monitored bed available for a CTAS 2 arrival' is still a hit: the 'no' is the condition's own word", () => {
  const { id, hits, negated } = judge("No monitored bed available for a CTAS 2 arrival", healthcare);
  assert.deepEqual(hits.map((h) => [h.id, h.source_ids]), [["no_monitored_bed_acute", [id]]]);
  assert.deepEqual(negated, []);
});

test("the benchmark incident ('reported no available monitored bed ... CTAS 2') is still a hit", () => {
  const { hits } = judge("Triage reported no available monitored bed when an EMS CTAS 2 chest pain patient arrived.", healthcare);
  assert.deepEqual(hits.map((h) => h.id), ["no_monitored_bed_acute"]);
});

// ---------- One sentence ----------

test("words spread over two sentences are not a hit (nor a negated mention)", () => {
  const { hits, negated } = judge("Work started on Line B at 09:00. The inspector arrived before zero-energy verification of Line A.");
  // "started" is in the first sentence; "before" and "zero-energy" only in the second.
  assert.deepEqual(hits, []);
  assert.deepEqual(negated, []);
});

test("the title and the text are separate sentences", () => {
  const r = record("before zero-energy verification.", { title: "Work started" });
  assert.deepEqual(safetyConditionsIn([r], energy), []);
});

test("one sentence that is a hit makes the record a hit, even if another sentence is negated", () => {
  const { hits, negated } = judge("Line A: work was not started before zero-energy verification. Line B: work started before zero-energy verification.");
  assert.deepEqual(hits.map((h) => h.id), [ZERO_ENERGY]);
  assert.deepEqual(negated, []);
});

// ---------- Which negations count ----------

test("n't forms and 'never' negate", () => {
  assert.deepEqual(judge("The crew hadn't started work before zero-energy verification.").hits, []);
  assert.deepEqual(judge("Work never started before zero-energy verification.").hits, []);
  assert.deepEqual(judge("The crew hadn't started work before zero-energy verification.").negated.map((c) => c.id), [ZERO_ENERGY]);
});

test("a negation more than three words before every matched word doesn't negate", () => {
  const { hits } = judge("There was no delay at all and the crew started work before zero-energy verification.");
  assert.deepEqual(hits.map((h) => h.id), [ZERO_ENERGY]);
});

test("a negation doesn't reach back past a semicolon or comma (when unsure, keep the flag)", () => {
  assert.deepEqual(judge("No injuries; crew started work before zero-energy verification.").hits.map((h) => h.id), [ZERO_ENERGY]);
  assert.deepEqual(judge("Not surprisingly, work started before zero-energy verification.").hits.map((h) => h.id), [ZERO_ENERGY]);
});

test("metric conditions are unchanged", () => {
  const row = { source_id: "EN-PERMIT-TEST", source_type: "permit_log", domain: "Energy", permits_per_inspector: 8 };
  const { hits, negated } = safetyConditionsIn([row], energy, { withNegated: true });
  assert.deepEqual(hits.map((h) => h.id), ["inspector_over_six_permits"]);
  assert.deepEqual(negated, []);
});

// ---------- The model's wording (safetyConditionsClaimedBy) ----------

test("wording: matched within one sentence; a negated sentence still counts as a claim (founder, 2026-11-05)", () => {
  const ids = (text) => safetyConditionsClaimedBy(text, energy).map((c) => c.id);
  assert.deepEqual(ids("Work started before zero-energy verification"), [ZERO_ENERGY]);
  // Still a claim, so the record it cites must describe it: this keeps a good catch out of support.
  assert.deepEqual(ids("Work was not started before zero-energy verification"), [ZERO_ENERGY]);
  assert.deepEqual(ids("Work started on Line B. The inspector arrived before zero-energy verification."), []);
});

// ---------- On the run, and on screen ----------

const energyRecords = loadEvalPack("energy", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));
const NEGATED_RECORD = {
  synthetic: true, source_id: "EN-NM-20260920-90", source_type: "near_miss", domain: "Energy", location: "Synthetic Site B",
  timestamp: "2026-09-20T10:15", title: "Synthetic near-miss report 90",
  text: "Crew confirmed work was not started before zero-energy verification was complete.",
};

async function energyRun(records) {
  const s = fixtureSteps("energy");
  // The recorded energy rationale has 3 sentences, so the options step is retried once.
  const { ask } = replayAsk([s.pattern, s.analysis, s.options, s.options, s.card]);
  return runPipeline({ windows: findTriggeredWindows(records, rules), records, rules,
    evidenceLibrary: loadEvidenceLibrary(), schemas: loadSchemas(), config: SIGNALS_CONFIG, ask });
}

test("a run stores the negated mentions as meta.safety_conditions_negated, apart from meta.safety_conditions", async () => {
  const result = await energyRun([...energyRecords, NEGATED_RECORD]);
  assert.ok(result.meta.source_ids.includes(NEGATED_RECORD.source_id), "the record should be near the window");
  // EN-INC-20260920-06 too: "did not begin work until" since 2026-12-05 ("begin" and "until" added).
  assert.deepEqual(result.meta.safety_conditions_negated, [{ id: ZERO_ENERGY, label: LABEL, source_ids: ["EN-INC-20260920-06", NEGATED_RECORD.source_id] }]);
  const zeroEnergy = result.meta.safety_conditions.find((c) => c.id === ZERO_ENERGY);
  assert.deepEqual(zeroEnergy.source_ids, ["EN-NM-20260920-01"]);
});

test("the benchmark energy run's one negated mention is the good catch, and it finds the same safety conditions as before", async () => {
  const result = await energyRun(energyRecords);
  // "did not begin work until sign-off was complete": negated since 2026-12-05 ("begin", "until").
  assert.deepEqual(result.meta.safety_conditions_negated, [{ id: ZERO_ENERGY, label: LABEL, source_ids: ["EN-INC-20260920-06"] }]);
  assert.deepEqual(result.meta.safety_conditions.map((c) => c.id).sort(), ["inspector_over_six_permits", ZERO_ENERGY]);
});

test("Full detail: 'Mentioned but negated in the record: ...', and nothing for a run without any", () => {
  const run = { meta: { safety_conditions_negated: [{ id: ZERO_ENERGY, label: LABEL, source_ids: ["EN-NM-20260920-90"] }] } };
  assert.equal(negatedMentionsText(run), "Mentioned but negated in the record: Work started before zero-energy verification (EN-NM-20260920-90)");
  assert.equal(negatedMentionsText({ meta: { safety_conditions_negated: [] } }), "");
  assert.equal(negatedMentionsText({ meta: {} }), "", "a run from before negated mentions were recorded");
});

test("negated mentions don't count toward the safety label on the Overview", () => {
  const thread = {
    id: "THR-1", domain: "Energy", pattern_type: "Permit issuance during inspector backlog", location: "Synthetic Site B", status: "Flagged",
    windows: [{ start: "2026-09-20T07:00", end: "2026-09-20T11:00", source_ids: [] }],
    runs: [{ steps: { pattern: { confidence: "Medium", supporting_evidence: [] } },
      meta: { safety_conditions: [], safety_conditions_negated: [{ id: ZERO_ENERGY, label: LABEL, source_ids: ["EN-NM-20260920-90"] }] } }],
    history: [],
  };
  const data = overviewData([thread], energyRecords, rules, {}, SIGNALS_CONFIG, new Date("2026-11-12T13:00:00"));
  assert.equal(data.counts.find((c) => c.id === "safety").value, "0");
  assert.equal(data.attention[0].safety, false);
});
