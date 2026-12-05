// packs.js — loading the evaluation packs, answer key, rules, evidence and schemas from disk.
//
// An evaluation pack is a set of record files (the benchmark files plus extra decoy
// records), listed in data/eval/answer-key.json. Decoy records carry an "eval_role"
// (decoy_unrelated, possible_confounder, counter_evidence, excluded_…) so the scorer knows
// what they're for. That field is removed here, before the files are handed to the app's
// code, so the model never sees it.
//
// Read-only: nothing here writes to disk.
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { sheetsOf, describeColumns, buildRecords, recordFileText, conditionLabel } from "../../src/import.js";
import { withCustomerTriggers } from "../../src/records.js";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = (relPath) => JSON.parse(readFileSync(join(ROOT, relPath), "utf8"));

export const loadAnswerKey = () => readJson("data/eval/answer-key.json");
export const loadRules = () => readJson("data/domain_rules.json");

/** Every item in data/evidence/. */
export function loadEvidenceLibrary() {
  const dir = join(ROOT, "data/evidence");
  return readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
}

/** The JSON Schemas for the four Signals steps. */
export function loadSchemas() {
  const read = (name) => readJson(`src/schemas/${name}.schema.json`);
  return { pattern: read("pattern"), analysis: read("analysis"), options: read("options"), reviewCard: read("reviewCard") };
}

// "dir/*" means every file in dir; anything else is one file.
function expand(pattern) {
  if (!pattern.endsWith("/*")) return [pattern];
  const dir = pattern.slice(0, -2);
  return readdirSync(join(ROOT, dir)).filter((f) => !f.startsWith(".")).sort().map((f) => `${dir}/${f}`);
}

/**
 * The record files for one evaluation pack.
 * @param {"healthcare" | "healthcare_update" | "energy"} name
 * @param {object} answerKey  From loadAnswerKey().
 * @returns {{ files: Array<{name: string, text: string}>, roles: Map<string, string> }}
 */
export function loadEvalPack(name, answerKey) {
  const pack = answerKey.packs[name];
  if (!pack) throw new Error(`There's no evaluation pack "${name}".`);
  const roles = new Map();
  const files = (pack.files ?? []).flatMap(expand).map((path) => {
    let text = readFileSync(join(ROOT, path), "utf8");
    if (path.endsWith(".json")) {
      const data = JSON.parse(text);
      const list = Array.isArray(data) ? data : [data];
      if (list.some((r) => "eval_role" in r)) {
        const cleaned = list.map(({ eval_role, ...record }) => {
          if (eval_role) roles.set(record.source_id, eval_role);
          return record;
        });
        text = JSON.stringify(Array.isArray(data) ? cleaned : cleaned[0], null, 2);
      }
    }
    return { name: basename(path), text };
  });
  if (pack.import) files.push(importedSheet(pack.import).file);
  return { files, roles };
}

// ---------- A spreadsheet brought in as "Watch in Signals" does (the "imported" pack) ----------
// Founder's decision 3 (2026-12-05): one synthetic pack scores a customer-style trigger. Its
// spreadsheet has the customer's own column names; src/import.js turns it into records exactly as
// the form does, and the trigger is added as a customer trigger (user_triggers). Customers' own
// triggers never come into the scorecards.

const columnIndex = (columns, name) => {
  if (name === null || name === undefined) return null;
  const column = columns.find((c) => c.name === name);
  if (!column) throw new Error(`The sheet has no column "${name}".`);
  return column.index;
};

/**
 * The record file the import makes from the pack's sheet, and the metric it watches.
 * @param {object} spec  The pack's "import": { sheet, domain, columns: {date, time, location, watch, text}, text_kind, trigger }
 */
export function importedSheet(spec) {
  const fileName = basename(spec.sheet);
  const [sheet] = sheetsOf(fileName, readFileSync(join(ROOT, spec.sheet), "utf8"));
  const columns = describeColumns(sheet.rows);
  const pick = Object.fromEntries(["date", "time", "location", "watch", "text"].map((k) => [k, columnIndex(columns, spec.columns[k])]));
  const built = buildRecords(sheet.rows, {
    ...pick, domain: spec.domain, sourceType: spec.trigger.source_type, textKind: spec.text_kind, fileName,
  });
  const name = fileName.replace(/\.[^.]+$/, "_watch.json");
  return { file: { name, text: recordFileText([...built.flow, ...built.text]) }, built, column: columns[pick.watch].name };
}

/**
 * The house rules for one pack: the shipped rules, plus the pack's customer-style trigger if it
 * has one (as user_triggers, merged as the app merges them at load). Never changes `rules`.
 */
export function rulesForEvalPack(name, answerKey, rules) {
  const spec = answerKey.packs[name]?.import;
  if (!spec) return rules;
  const copy = structuredClone(rules);
  const { built, column } = importedSheet(spec);
  const { pattern_type, source_type, op, value } = spec.trigger;
  (copy[spec.domain].user_triggers ??= []).push({
    id: "watch-benchmark", pattern_type, source_type, source_name: `rows from ${basename(spec.sheet)}`,
    all: [{ metric: built.metric, op, value, label: conditionLabel(column, op, value), column }],
    file: basename(spec.sheet), added_by_customer: true,
  });
  return withCustomerTriggers(copy);
}
