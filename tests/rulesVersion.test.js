// House rules versions: each domain in data/domain_rules.json has a "version"; the packaged
// (shipped) fields reach an install that already has older copies of them; the customer's own
// acronyms and house rules are kept; each run records which version judged it; and a Thread
// saved before versions still opens and says the version was not recorded. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecordFile, findTriggeredWindows } from "../src/records.js";
import { runPipeline } from "../src/pipeline.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas } from "../scripts/eval/packs.js";
import { rulesVersionText, keyQuotes, numberTiles, historySummary } from "../src/signalsData.js";
import { timelineData } from "../src/signalsMap.js";
import { fixtureSteps, replayAsk, readJson, clone } from "./helpers.js";

// src/storage.js reads the Tauri file API when it loads. mergePackagedRules is plain code, so a
// stand-in with just the names storage.js reads at load time is enough to import it here.
globalThis.window ??= {};
window.__TAURI__ ??= { fs: { BaseDirectory: { AppData: "AppData", Resource: "Resource" } } };
const { mergePackagedRules } = await import("../src/storage.js");

const packaged = loadRules();

// ---------- The packaged file ----------

test("each domain in data/domain_rules.json has a version, inside the domain", () => {
  assert.deepEqual(Object.keys(packaged), ["Healthcare", "Energy"], "no top-level key other than the domains");
  // Energy 2026-12-05: "begin" and "until" added to work_before_zero_energy (founder's approval).
  assert.deepEqual(Object.fromEntries(Object.entries(packaged).map(([d, p]) => [d, p.version])), { Healthcare: "2026-11-29", Energy: "2026-12-05" });
});

// ---------- Merging the packaged rules into an install's own copy ----------

/** An install's copy from before: old thresholds and safety conditions, the customer's own terms and rules. */
function oldInstall() {
  const local = clone(packaged);
  for (const pack of Object.values(local)) delete pack.version;
  local.Healthcare.triggers = [{ pattern_type: "Old trigger", source_type: "ehr_flow", all: [{ metric: "bed_occupancy", op: ">", value: 0.5 }] }];
  local.Healthcare.safety_relevant_conditions = [{ id: "old_condition", label: "An old condition", text_groups: [["old"]] }];
  local.Energy.safety_relevant_conditions = [];
  local.Healthcare.pattern_types = ["Old pattern type"];
  local.Healthcare.stpa_control_actions = ["Old control action"];
  local.Healthcare.acronyms = { CTAS: "My own wording for CTAS", UCC: "Urgent Care Centre" };
  local.Healthcare.user_overrides = [{ pattern: "My house rule", action: "Classify my way", weight: 0.7 }];
  local.Energy.user_overrides = [];
  local["Synthetic Water"] = { acronyms: { WTP: "Water Treatment Plant" }, user_overrides: [{ pattern: "Added rule", action: "Added action", weight: 1 }], triggers: [{ pattern_type: "Mine" }] };
  return local;
}

test("an install with old triggers and safety conditions gets the packaged ones, and the version", () => {
  const merged = mergePackagedRules(oldInstall(), packaged);
  for (const domain of ["Healthcare", "Energy"]) {
    for (const field of ["version", "triggers", "safety_relevant_conditions", "pattern_types", "stpa_control_actions"]) {
      assert.deepEqual(merged[domain][field], packaged[domain][field], `${domain}.${field}`);
    }
  }
});

test("the install's own acronyms and house rules survive unchanged (acronyms merged, the install's wording winning)", () => {
  const local = oldInstall();
  const merged = mergePackagedRules(local, packaged);
  assert.deepEqual(merged.Healthcare.user_overrides, local.Healthcare.user_overrides);
  assert.deepEqual(merged.Energy.user_overrides, []);
  assert.equal(merged.Healthcare.acronyms.CTAS, "My own wording for CTAS");
  assert.equal(merged.Healthcare.acronyms.UCC, "Urgent Care Centre");
  for (const short of Object.keys(packaged.Healthcare.acronyms)) assert.ok(short in merged.Healthcare.acronyms, short);
});

test("a domain the customer added with Add domain is left exactly as it is", () => {
  const local = oldInstall();
  const merged = mergePackagedRules(local, packaged);
  assert.deepEqual(merged["Synthetic Water"], local["Synthetic Water"]);
});

test("a first start (no house rules yet, missing fields) takes everything from the packaged file", () => {
  assert.deepEqual(mergePackagedRules({}, packaged), packaged);
  assert.deepEqual(mergePackagedRules({ Energy: {} }, packaged).Energy, packaged.Energy);
});

test("merging doesn't change either input, and merging twice changes nothing more", () => {
  const local = oldInstall();
  const before = clone(local);
  const once = mergePackagedRules(local, packaged);
  assert.deepEqual(local, before);
  assert.deepEqual(loadRules(), packaged);
  assert.deepEqual(mergePackagedRules(once, packaged), once);
});

test("a shipped field the packaged file no longer has is dropped, so a stale version can't stay", () => {
  const withoutVersion = clone(packaged);
  delete withoutVersion.Energy.version;
  const merged = mergePackagedRules(packaged, withoutVersion);
  assert.equal("version" in merged.Energy, false);
  assert.equal(merged.Healthcare.version, "2026-11-29");
});

// ---------- Each run records the rules version ----------

const records = loadEvalPack("healthcare", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));

async function runWith(rules) {
  const s = fixtureSteps("rooming");
  const { ask } = replayAsk([s.pattern, s.analysis, s.options, s.card]);
  const windows = findTriggeredWindows(records, rules);
  return runPipeline({ windows, records, rules, evidenceLibrary: loadEvidenceLibrary(), schemas: loadSchemas(), config: SIGNALS_CONFIG, ask });
}

test("a run records meta.rules_version: the domain's version", async () => {
  const result = await runWith(packaged);
  assert.equal(result.meta.rules_version, "2026-11-29");
  assert.equal(rulesVersionText(result), "House rules version 2026-11-29");
});

test("a run of a domain whose rules have no version records null", async () => {
  const rules = clone(packaged);
  delete rules.Healthcare.version;
  const result = await runWith(rules);
  assert.equal(result.meta.rules_version, null);
  assert.equal(rulesVersionText(result), "House rules version: none (this domain's rules have no version)");
});

// ---------- A Thread saved before versions ----------

test("a Thread saved before versions opens and shows 'not recorded'", () => {
  // The web build's healthcare sample (web/sample-storage.js), saved before versions existed.
  const [thread] = readJson("docs/eval/2026-11-10/runs/healthcare-1.json").threads;
  const run = thread.runs.at(-1);
  assert.equal("rules_version" in run.meta, false, "this sample should be from before versions");
  assert.equal(rulesVersionText(run), "House rules version: not recorded (run before versions)");
  // The Thread page's parts still work out from it.
  const now = new Date("2026-11-12T13:00:00");
  assert.ok(keyQuotes(thread, records, packaged, now).length > 0);
  assert.ok(numberTiles(thread, records, packaged, now).length > 0);
  assert.ok(timelineData(thread, records, packaged, now).occasions.length > 0);
  assert.equal(typeof historySummary(thread, now), "string");
});

test("a run with no meta at all says 'not recorded' too", () => {
  assert.equal(rulesVersionText({}), "House rules version: not recorded (run before versions)");
  assert.equal(rulesVersionText(undefined), "House rules version: not recorded (run before versions)");
});
