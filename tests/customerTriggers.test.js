// Triggers the customer adds ("Watch in Signals"): kept across starts, merged in memory, manager
// permission only (founder, 2026-12-05). Spec: docs/specs/2026-12-05-chat-to-signals.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { withCustomerTriggers, withoutCustomerTriggers, triggerProblems, customerTriggerFor, findTriggeredWindows, isCustomerTrigger } from "../src/records.js";
import { addTrigger, changeTrigger, removeTrigger, canChangeTriggers, setRoleSetup } from "../src/threads.js";
import { thresholdsOf } from "../src/verify.js";
import { readJson, clone } from "./helpers.js";

// src/storage.js reads the Tauri file API when it loads; mergePackagedRules is plain code.
globalThis.window ??= {};
window.__TAURI__ ??= { fs: { BaseDirectory: {} } };
const { mergePackagedRules } = await import("../src/storage.js");

const NOW = new Date("2026-12-05T12:00:00Z");
const packaged = () => readJson("data/domain_rules.json");
const watch = (extra = {}) => ({
  pattern_type: "ER waits above 240", source_type: "imported_er_waits", source_name: "rows from ER waits.xlsx",
  all: [{ metric: "wait_min", op: ">", value: 240, label: "Wait (Min) above 240", column: "Wait (Min)" }],
  file: "ER waits.xlsx", from_conversation: { id: "conv-1", title: "ER waits" }, ...extra,
});

test("only a manager may add, change or remove a trigger; front-line and no role are refused", () => {
  setRoleSetup(null);
  assert.equal(canChangeTriggers("Manager", "Healthcare"), true);
  assert.equal(canChangeTriggers("Front-line lead", "Healthcare"), false);
  assert.equal(canChangeTriggers("", "Healthcare"), false);
  for (const role of ["Front-line lead", "", "Someone else"]) {
    const rules = clone(packaged());
    assert.throws(() => addTrigger(rules, "Healthcare", watch(), role, NOW));
    assert.equal(rules.Healthcare.user_triggers, undefined, "a refused add changes nothing");
  }
  const rules = clone(packaged());
  const t = addTrigger(rules, "Healthcare", watch(), "Manager", NOW);
  for (const role of ["Front-line lead", ""]) {
    assert.throws(() => changeTrigger(rules, "Healthcare", t.id, { value: 300 }, role, NOW), /manager permission|Choose your role/);
    assert.throws(() => removeTrigger(rules, "Healthcare", t.id, role, "x", NOW), /manager permission|Choose your role/);
  }
  assert.equal(t.all[0].value, 240);
  assert.equal(t.removed, undefined);
});

test("an added trigger joins the shipped ones, records the role, and fires like them", () => {
  setRoleSetup(null);
  const rules = clone(packaged());
  const shipped = rules.Healthcare.triggers.length;
  const t = addTrigger(rules, "Healthcare", watch(), "Manager", NOW);
  assert.equal(rules.Healthcare.triggers.length, shipped + 1);
  assert.ok(isCustomerTrigger(rules.Healthcare.triggers.at(-1)));
  assert.deepEqual(t.history, [{ time: NOW.toISOString(), by: "Manager", note: "Added" }]);
  assert.ok(thresholdsOf(rules.Healthcare).includes(240), "the numbers check knows the customer's value");
  const records = [
    { source_id: "A1", source_type: "imported_er_waits", domain: "Healthcare", location: "Synthetic Site A", timestamp: "2026-11-02T14:00", wait_min: 260 },
    { source_id: "A2", source_type: "imported_er_waits", domain: "Healthcare", location: "Synthetic Site A", timestamp: "2026-11-02T15:00", wait_min: 250 },
    { source_id: "A3", source_type: "emr_flow", domain: "Healthcare", location: "Synthetic Site A", timestamp: "2026-11-02T15:00", wait_min: 999 },
  ];
  const windows = findTriggeredWindows(records, rules);
  assert.deepEqual(windows.map((w) => [w.pattern_type, w.flowRecords.map((r) => r.source_id)]), [["ER waits above 240", ["A1", "A2"]]]);
  assert.equal(customerTriggerFor(rules, "Healthcare", "ER waits above 240"), t);
});

test("customer triggers survive a restart: saved in user_triggers, triggers stay shipped, merging twice adds nothing", () => {
  setRoleSetup(null);
  const rules = clone(packaged());
  addTrigger(rules, "Healthcare", watch(), "Manager", NOW);
  const saved = withoutCustomerTriggers(rules);
  assert.deepEqual(saved.Healthcare.triggers, packaged().Healthcare.triggers, "the file's triggers are the shipped ones");
  assert.equal(saved.Healthcare.user_triggers.length, 1);
  // Next start: the packaged file replaces the shipped fields; user_triggers is the customer's.
  const loaded = withCustomerTriggers(mergePackagedRules(JSON.parse(JSON.stringify(saved)), packaged()));
  assert.deepEqual(loaded.Healthcare.triggers.map((t) => t.pattern_type), [...packaged().Healthcare.triggers.map((t) => t.pattern_type), "ER waits above 240"]);
  withCustomerTriggers(loaded);
  assert.equal(loaded.Healthcare.triggers.length, packaged().Healthcare.triggers.length + 1);
});

test("a domain the customer added keeps its triggers without doubling them", () => {
  setRoleSetup(null);
  const rules = { Aviation: { acronyms: {}, user_overrides: [] } };
  setRoleSetup({ default: [{ name: "Manager", permission: "manager" }, { name: "Front-line lead", permission: "front-line" }], domains: {} });
  addTrigger(rules, "Aviation", watch({ pattern_type: "Turnaround delays above 40" }), "Manager", NOW);
  const again = withCustomerTriggers(mergePackagedRules(withoutCustomerTriggers(rules), packaged()));
  withCustomerTriggers(again);
  assert.deepEqual(again.Aviation.triggers.map((t) => t.pattern_type), ["Turnaround delays above 40"]);
  setRoleSetup(null);
});

test("changing keeps the old name for links, and the history; removing stops it firing but keeps it", () => {
  setRoleSetup(null);
  const rules = clone(packaged());
  const t = addTrigger(rules, "Healthcare", watch(), "Manager", NOW);
  changeTrigger(rules, "Healthcare", t.id, { pattern_type: "ER waits above 300", value: 300 }, "Manager", NOW);
  assert.equal(t.all[0].label, "Wait (Min) above 300");
  assert.deepEqual(t.earlier_names, ["ER waits above 240"]);
  assert.match(t.history.at(-1).note, /renamed from "ER waits above 240"; value 240 → 300/);
  assert.equal(customerTriggerFor(rules, "Healthcare", "ER waits above 240"), t, "Threads under the old name still link back");
  removeTrigger(rules, "Healthcare", t.id, "Manager", "Covered by the new staffing plan", NOW);
  assert.ok(!rules.Healthcare.triggers.some(isCustomerTrigger));
  assert.equal(rules.Healthcare.user_triggers.length, 1);
  assert.equal(t.removed.by, "Manager");
  assert.throws(() => changeTrigger(rules, "Healthcare", t.id, { value: 1 }, "Manager", NOW), /isn't in the house rules/);
});

test("a trigger needs a name (not a person's, not one in use), one numeric condition and its record kind", () => {
  setRoleSetup(null);
  const pack = clone(packaged()).Healthcare;
  assert.deepEqual(triggerProblems(watch(), pack), []);
  assert.match(triggerProblems(watch({ pattern_type: "" }), pack).join(" "), /Give the pattern a name/);
  assert.match(triggerProblems(watch({ pattern_type: pack.triggers[0].pattern_type }), pack).join(" "), /already the name/);
  assert.match(triggerProblems(watch({ all: [] }), pack).join(" "), /one condition/);
  assert.match(triggerProblems(watch({ all: [{ metric: "wait_min", op: "~", value: "high" }] }), pack).join(" "), /above or below.*number/);
  const rules = clone(packaged());
  assert.throws(() => addTrigger(rules, "Healthcare", watch({ pattern_type: "Waits Dr. Example sees" }), "Manager", NOW), /person's name/);
  assert.throws(() => addTrigger(rules, "Nowhere", watch(), "Manager", NOW));
});
