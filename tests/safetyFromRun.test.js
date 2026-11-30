// The safety-relevant mark on the Thread page (key quotes) and the Map comes from what the run
// saved (meta.safety_conditions), not from the current house rules, so the screens agree with
// the Overview even after the rules change. Synthetic benchmark records only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecordFile } from "../src/records.js";
import { loadAnswerKey, loadEvalPack, loadRules } from "../scripts/eval/packs.js";
import { keyQuotes, safetyMarkOf } from "../src/signalsData.js";
import { timelineData } from "../src/signalsMap.js";
import { overviewData } from "../src/signalsOverview.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { clone } from "./helpers.js";

const NOW = new Date("2026-11-12T13:00:00");
const rules = loadRules();
const key = loadAnswerKey();
const records = [...new Map(["healthcare", "healthcare_update"].flatMap((name) => loadEvalPack(name, key).files.flatMap((f) => parseRecordFile(f.name, f.text))).map((r) => [r.source_id, r])).values()];
const byId = new Map(records.map((r) => [r.source_id, r]));

const INCIDENT = "HC-INC-99102"; // "no available monitored bed when an EMS CTAS 2 chest pain patient arrived"
const INCIDENT_QUOTE = "no available monitored bed when an EMS CTAS 2 chest pain patient arrived";
const COMPLAINT_QUOTE = "waiting 85 minutes after being placed in an exam room";
const flowIds = (hours) => hours.map((h) => `HC-FLOW-20260920-${h}00`);
const finding = (source_id, more = {}) => ({ source_id, trust_label: "Observed", finding: "A finding.", quote: "", record_values: [], ...more });
const CONDITION = { id: "no_monitored_bed_acute", label: "No monitored bed for a CTAS 1 or 2 arrival", source_ids: [INCIDENT] };
const INPUT_IDS = [...flowIds([15, 16, 17, 18]), INCIDENT, "HC-CMP-4471", "HC-INC-99110", "HC-CMP-4475", "HC-CMP-4480", "HC-POL-CTAS-ESC"];

/** A healthcare Thread with one run that saved these safety conditions. */
function thread(safety_conditions, { source_ids = INPUT_IDS, earlier = [] } = {}) {
  return {
    id: "THR-20261110-1", domain: "Healthcare", pattern_type: "Rooming during slow physician pace", location: "Synthetic UCC A", status: "Flagged",
    windows: [{ start: "2026-09-20T15:00", end: "2026-09-20T18:00", source_ids: flowIds([15, 16, 17, 18]) }],
    runs: [...earlier, {
      steps: { pattern: {
        confidence: "Medium",
        supporting_evidence: [...flowIds([15, 16, 17, 18]).map((id) => finding(id)), finding(INCIDENT, { quote: INCIDENT_QUOTE }), finding("HC-CMP-4471", { quote: COMPLAINT_QUOTE })],
        evidence_that_does_not_fit: ["HC-INC-99110", "HC-CMP-4475"],
      } },
      meta: { source_ids, safety_conditions },
    }],
    history: [{ time: "2026-11-10T12:00:00.000Z", status: "Flagged", by: "Threadline", note: "Flagged" }],
  };
}

// The house rules as they might be after a change: the monitored-bed condition no longer matches.
const changedRules = clone(rules);
changedRules.Healthcare.safety_relevant_conditions = changedRules.Healthcare.safety_relevant_conditions.filter((c) => c.id !== "no_monitored_bed_acute");

const quoteMark = (t, r) => keyQuotes(t, records, r, NOW).find((q) => q.source_id === INCIDENT)?.safety;
const mapMark = (t, r) => timelineData(t, records, r, NOW).occasions[0].lanes.find((l) => l.id === "incidents").items.find((i) => i.key === INCIDENT)?.safety;
const overviewMark = (t, r) => overviewData([t], records, r, {}, SIGNALS_CONFIG, NOW).attention[0].safety;

test("a record the run listed in meta.safety_conditions is marked, even when the current rules no longer match it", () => {
  const t = thread([CONDITION]);
  assert.equal(quoteMark(t, changedRules), true);
  assert.equal(mapMark(t, changedRules), true);
});

test("a record the current rules match but the run didn't list is not marked", () => {
  const t = thread([]);
  assert.ok(byId.get(INCIDENT), "the incident record should be in the pack");
  assert.equal(quoteMark(t, rules), false);
  assert.equal(mapMark(t, rules), false);
});

test("Overview and Thread page agree for the same Thread, whatever the current rules say", () => {
  for (const saved of [[CONDITION], []]) {
    for (const current of [rules, changedRules]) {
      const t = thread(saved);
      const anyQuoteMarked = keyQuotes(t, records, current, NOW).some((q) => q.safety);
      assert.equal(overviewMark(t, current), saved.length > 0);
      assert.equal(anyQuoteMarked, overviewMark(t, current), `saved ${saved.length} condition(s)`);
      assert.equal(mapMark(t, current), overviewMark(t, current));
    }
  }
});

test("the current run decides for a record it covered; an earlier run is not consulted then", () => {
  const earlier = { steps: {}, meta: { source_ids: INPUT_IDS, safety_conditions: [CONDITION] } };
  const t = thread([], { earlier: [earlier] });
  assert.equal(safetyMarkOf(t, byId.get(INCIDENT), rules.Healthcare), false);
});

test("a record the current run didn't cover is decided by the newest earlier run that did", () => {
  const notCovering = INPUT_IDS.filter((id) => id !== INCIDENT);
  const marked = { steps: {}, meta: { source_ids: INPUT_IDS, safety_conditions: [CONDITION] } };
  const unmarked = { steps: {}, meta: { source_ids: INPUT_IDS, safety_conditions: [] } };
  // Newest first: the run just before the current one decides.
  assert.equal(safetyMarkOf(thread([], { source_ids: notCovering, earlier: [unmarked, marked] }), byId.get(INCIDENT), changedRules.Healthcare), true);
  assert.equal(safetyMarkOf(thread([], { source_ids: notCovering, earlier: [marked, unmarked] }), byId.get(INCIDENT), rules.Healthcare), false);
});

test("a record no run covered gets no mark", () => {
  const notCovering = INPUT_IDS.filter((id) => id !== INCIDENT);
  const t = thread([], { source_ids: notCovering, earlier: [{ steps: {}, meta: { source_ids: notCovering, safety_conditions: [] } }] });
  assert.equal(safetyMarkOf(t, byId.get(INCIDENT), rules.Healthcare), false);
});
