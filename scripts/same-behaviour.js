// same-behaviour.js — proves that tidying the code changed nothing Threadline does.
//
// It runs the four Signals steps (runPipeline) on each benchmark pack in data/benchmarks/, and
// on a few more cases built from them, with a stand-in for the model that gives fixed answers
// taken from saved runs in docs/eval/. Nothing here talks to Ollama.
//
// For each case it records every conversation sent to the model (the whole prompt, the
// temperature and the answer format), the order of the steps, the final result, and the log
// (with the times taken out: they are the only thing that changes from one run to the next).
//
//   node scripts/same-behaviour.js --out <file>       run every case and save a snapshot
//   node scripts/same-behaviour.js --compare <file>   run every case and report any difference
//                                                      from a saved snapshot (exit code 1 if any)
//
// scripts/same-behaviour/baseline.json is the saved snapshot. It was first taken before the code was
// split up (2026-11-29), and captured again after pull request #22 added two fields to each run.
// A change meant to leave behaviour alone must compare with "No difference"; a change made on
// purpose saves a new baseline, with the founder's approval.
//
// Read-only: it only reads data/ and docs/eval/, and only writes the file given to --out. It is
// not part of `npm test`: whoever changes a prompt or a check on purpose should save a new baseline.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { runPipeline, cardWordCount } from "../src/pipeline.js";
import { SIGNALS_CONFIG } from "../src/config.js";
import { parseRecordFile, findTriggeredWindows, isFlow } from "../src/records.js";
import { ROOT, loadAnswerKey, loadRules, loadEvidenceLibrary, loadSchemas, loadEvalPack } from "./eval/packs.js";
import { differences, withoutTimes } from "./same-behaviour/compare.js";

const readJson = (relPath) => JSON.parse(readFileSync(join(ROOT, relPath), "utf8"));

// ---------- The records and the answers ----------

/** The records of one benchmark pack (data/benchmarks/<pack>/), files in name order. */
function benchmarkRecords(pack) {
  const dir = join(ROOT, "data/benchmarks", pack);
  return readdirSync(dir).filter((f) => !f.startsWith(".")).sort()
    .flatMap((name) => parseRecordFile(name, readFileSync(join(dir, name), "utf8")));
}

/** The second healthcare flow file (Sept 22). The benchmark pack doesn't have it. */
const updateRecords = () => loadEvalPack("healthcare_update", loadAnswerKey()).files.flatMap((f) => parseRecordFile(f.name, f.text));

// Saved runs the stand-in answers are taken from (docs/eval/ is only read).
const HEALTHCARE_RUN = "docs/eval/2026-11-28-2/runs/healthcare-1.json";
const ENERGY_RUN = "docs/eval/2026-11-26/runs/energy-1.json";

/** The four answers (pattern, analysis, options, card) of one run of a saved Thread. */
const saved = (relPath, run = 0) => structuredClone(readJson(relPath).threads[0].runs[run].steps);

/** Each step's answers as a list: one answer, given every time the step is asked. */
const each = ({ pattern, analysis, options, card }) => ({ pattern: [pattern], analysis: [analysis], options: [options], card: [card] });

/** The answers of a saved run after `change` has edited them (it is handed the four answers). */
function savedThen(relPath, run, change) {
  const answers = saved(relPath, run);
  change(answers);
  return each(answers);
}

/** A pattern answer whose first finding mentions a figure that isn't in the record it cites. */
function withWrongFigure(pattern) {
  const next = structuredClone(pattern);
  next.supporting_evidence[0].finding = "Waits after rooming reached 140 minutes.";
  return next;
}

/** One finding about a flow record, with its figures written as references ({ID.field}) the code fills in. */
function writeAsReferences(pattern) {
  const item = pattern.supporting_evidence.find((e) => e.source_id.startsWith("HC-FLOW-"));
  if (!item) throw new Error("The saved pattern answer has no flow record to write as references.");
  const id = item.source_id;
  item.finding = `Occupancy reached {${id}.bed_occupancy%} and room time {${id}.room_to_physician_minutes} minutes at {${id}.time}.`;
}

/** The first finding in a pattern answer that cites this record. */
function findingFor(pattern, sourceId) {
  const item = pattern.supporting_evidence.find((e) => e.source_id === sourceId);
  if (!item) throw new Error(`The saved pattern answer has no finding for ${sourceId}.`);
  return item;
}

/** A card padded with plain words (on its last option) to a given length, counted the way the 80-word limit is. */
function paddedCard(card, words) {
  const missing = words - cardWordCount(card);
  if (missing < 0) throw new Error("The card is already longer than the length asked for.");
  const options = [...card.possible_options];
  options[options.length - 1] = `${options.at(-1)} ${Array.from({ length: missing }, () => "again").join(" ")}`.trim();
  return { ...card, possible_options: options };
}

/** Did the log of this case say something that matches? */
const logHas = (c, pattern) => Boolean(c.result?.log.some((l) => pattern.test(l.detail)));

// ---------- The stand-in for the model ----------

// How to tell which step a prompt is for (the same words the tests use).
const PROMPTS = [["PATTERN AND VIGNETTE", "pattern"], ["SYSTEM ANALYSIS", "analysis"], ["OPTIONS AND RECOMMENDATION", "options"], ["REVIEW CARD", "card"]];
const SCHEMA_NAMES = ["pattern", "analysis", "options", "reviewCard"];

/**
 * The stand-in: answers by step, in order; when a step is asked again after its list is used up,
 * it gives the last answer again (a model that doesn't fix its mistake). Records every call.
 */
function standIn(answers, schemas, trace, conversations) {
  const given = {};
  return async (messages, options) => {
    const found = PROMPTS.find(([marker]) => messages[0].content.includes(`SYSTEM PROMPT: ${marker}`));
    if (!found) throw new Error("The stand-in model was sent a prompt it doesn't recognise.");
    const step = found[1];
    const schema = SCHEMA_NAMES.find((name) => schemas[name] === options.format) ?? "(not one of the four schemas)";
    trace.push(`ask ${step}`);
    // The retry adds to the same list of messages, so keep a copy of what was sent this time.
    conversations.push({ step, model: options.model, temperature: options.temperature, schema, messages: structuredClone(messages) });
    const list = answers[step];
    const n = given[step] ?? 0;
    given[step] = n + 1;
    return JSON.stringify(list[Math.min(n, list.length - 1)]);
  };
}

// ---------- The cases ----------

const asked = (c, step) => c.trace.filter((t) => t === `ask ${step}`).length;

const CASES = [
  {
    name: "healthcare",
    about: "The healthcare benchmark pack, with the answers of a saved run. The saved answers cite records the benchmark pack doesn't have, so the pattern step is sent back once (a retry) and those findings are removed as unverified.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => each(saved(HEALTHCARE_RUN)),
    reaches: ["a retry", (c) => asked(c, "pattern") > 1],
  },
  {
    name: "energy",
    about: "The energy benchmark pack, with the answers of a saved run. Like the healthcare case, the pattern step is sent back once.",
    records: () => benchmarkRecords("energy"),
    answers: () => each(saved(ENERGY_RUN)),
    reaches: ["a retry", (c) => asked(c, "pattern") > 1],
  },
  {
    name: "healthcare-update",
    about: "The healthcare pack plus the second flow file: a Thread with two time windows (Sept 20 and Sept 22), with the answers of the saved update run.",
    records: () => [...benchmarkRecords("healthcare"), ...updateRecords()],
    answers: () => each(saved(HEALTHCARE_RUN, 1)),
    reaches: ["two time windows", (c) => c.input.windows.length === 2],
  },
  {
    name: "healthcare-fixed-on-retry",
    about: "The healthcare pack. The first pattern answer has a finding with a figure that isn't in its record; on the retry the model gives the saved answer, so the mistake is fixed by the model, not removed by the code.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => {
      const s = saved(HEALTHCARE_RUN);
      return { ...each(s), pattern: [withWrongFigure(s.pattern), s.pattern] };
    },
    reaches: ["a mistake fixed on the retry", (c) => c.result?.meta.verification.fixed_on_retry > 0],
  },
  {
    name: "healthcare-numbers-by-reference",
    about: "The healthcare pack with \"numbers by reference\" on, and one finding written with references ({ID.field}) that the code fills in from the record.",
    config: { numbersByReference: true },
    records: () => benchmarkRecords("healthcare"),
    answers: () => {
      const s = saved(HEALTHCARE_RUN);
      writeAsReferences(s.pattern);
      return each(s);
    },
    reaches: ["references filled in", (c) => c.result?.meta.verification.references?.resolved > 0],
  },
  {
    name: "energy-learn-more-check",
    about: "The energy pack with the \"Learn more\" check on, and the Learn more option described as a change, not as gathering information: it is sent back once, then relabelled.",
    config: { learnMoreCheck: true },
    records: () => benchmarkRecords("energy"),
    answers: () => {
      const s = saved(ENERGY_RUN);
      for (const o of s.options.options) if (o.type === "Learn more") o.description = "Implement a new permit sequencing process for every inspector.";
      return each(s);
    },
    reaches: ["a Learn more option relabelled", (c) => c.result?.meta.verification.learn_more === "relabelled"],
  },
  {
    name: "healthcare-card-too-long",
    about: "The healthcare pack, but the review card is over 80 words both times it is asked, so the run stops with an error (what the app shows as a failed step).",
    records: () => benchmarkRecords("healthcare"),
    answers: () => {
      const s = saved(HEALTHCARE_RUN);
      s.card.why_it_may_matter = Array.from({ length: 100 }, () => "word").join(" ");
      return each(s);
    },
    reaches: ["the run stopping at the card", (c) => c.outcome === "error" && c.error.step === "reviewCard"],
  },
  {
    name: "healthcare-update-uncited-window",
    about: "The two-window update case, but the pattern answer cites nothing from the second window (Sept 22): it is sent back once, then accepted with a note.",
    records: () => [...benchmarkRecords("healthcare"), ...updateRecords()],
    answers: () => savedThen(HEALTHCARE_RUN, 1, (s) => {
      s.pattern.supporting_evidence = s.pattern.supporting_evidence.filter((e) => !e.source_id.includes("20260922"));
    }),
    reaches: ["a time window with no cited record", (c) => c.result?.meta.verification.windows.uncited.length === 1],
  },
  {
    name: "healthcare-safety-listed-as-not-fitting",
    about: "The healthcare pack. The incident report (a safety-relevant record) is listed as not fitting the pattern, once by its ID and once in the condition's own words: sent back once, then accepted with a note.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => savedThen(HEALTHCARE_RUN, 0, (s) => {
      s.pattern.evidence_that_does_not_fit = [
        "HC-INC-99102 is about a different patient group.",
        "A monitored bed was unavailable when a CTAS 2 patient arrived.",
      ];
    }),
    reaches: ["safety records still listed as not fitting", (c) => c.result?.meta.verification.safety_not_fit.left.length > 0],
  },
  {
    name: "healthcare-safety-records-left-out",
    about: "The healthcare pack. The pattern answer cites only the complaint: the flow rows and the incident report (both safety-relevant) are in neither list. Sent back once, then accepted with a note; the cited records support only Low confidence, so the model's Medium is lowered.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => savedThen(HEALTHCARE_RUN, 0, (s) => {
      s.pattern.supporting_evidence = s.pattern.supporting_evidence.filter((e) => e.source_id === "HC-CMP-4471");
    }),
    reaches: ["safety records left out of both lists", (c) => c.result?.meta.verification.safety_left_out.left.length > 0 && c.result.meta.verification.confidence.supported === "Low"],
  },
  {
    name: "healthcare-findings-removed",
    about: "The healthcare pack. Findings that stay wrong after the retry are removed: wrong figures on every flow row and on the incident report, a quote that contradicts the finding's threshold, and a time of day used as a length of time.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => savedThen(HEALTHCARE_RUN, 0, (s) => {
      const found = s.pattern.supporting_evidence;
      for (const e of found) if (e.source_id.startsWith("HC-FLOW-")) e.finding = "Waits after rooming reached 140 minutes.";
      findingFor(s.pattern, "HC-INC-99102").finding = "No monitored bed was reported for 3 arrivals.";
      const complaint = findingFor(s.pattern, "HC-CMP-4471");
      found.push({ ...complaint, finding: "Waits after rooming under 60 minutes", record_values: [] });
      found.push({ ...complaint, finding: "Waited 16:10 after being roomed", record_values: [] });
    }),
    reaches: ["findings removed, with the wording check's reasons", (c) => c.result?.meta.verification.findings_removed.length > 8 && c.result.meta.meaning.contradictions.length === 2 && logHas(c, /dropped out when/)],
  },
  {
    name: "healthcare-labels-and-confidence",
    about: "The healthcare pack. Labels the code corrects (a finding, a claim and a map node marked Authoritative without a policy; a role no record names), a map label over six words that is shortened, a policy quote too short that is extended to its sentence, and a confidence of High that one time window can't support.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => savedThen(HEALTHCARE_RUN, 0, (s) => {
      s.pattern.confidence = "High";
      findingFor(s.pattern, "HC-FLOW-20260920-1500").trust_label = "Authoritative";
      s.analysis.contributing_conditions[0].trust_label = "Authoritative";
      s.analysis.pressure_map[2].role = "Pharmacy team";
      s.analysis.graph.nodes.find((n) => n.id === "HC-CMP-4471").trust_label = "Authoritative";
      s.analysis.graph.nodes.find((n) => n.id === "HC-POL-CTAS-ESC").label = "Policy: CTAS escalation and monitored beds on arrival";
      s.analysis.policy_practice_gap.policy_quote = "monitored bed on";
    }),
    reaches: ["the policy quote extended, a role relabelled and a long label shortened", (c) => Boolean(c.result?.meta.verification.policy_quote_extended) && c.result.meta.meaning.roles_inferred.length === 1 && c.result.meta.verification.confidence.model === "High" && logHas(c, /confidence High → Medium/) && logHas(c, /label shortened to 6 words/)],
  },
  {
    name: "healthcare-analysis-removed",
    about: "The healthcare pack. Parts of the analysis that stay wrong after the retry are removed: a contributing condition and a map node with a figure that isn't in their records, and a policy id that points at an incident report.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => savedThen(HEALTHCARE_RUN, 0, (s) => {
      s.analysis.contributing_conditions[1].condition = "Slow physician pace, 140 minutes at its worst";
      s.analysis.graph.nodes.find((n) => n.id === "HC-INC-99102").label = "Incident: 7 monitored beds";
      s.analysis.policy_practice_gap.policy_source_id = "HC-INC-99102";
    }),
    reaches: ["a claim, a node and the policy quote removed", (c) => {
      const v = c.result?.meta.verification;
      return v?.analysis.claims_removed.length === 1 && v.map.nodes_removed.length === 1 && v.policy_quote === "removed";
    }],
  },
  {
    name: "healthcare-options-fixed-on-retry",
    about: "The healthcare pack with a Low pattern confidence. The first options answer has no \"Learn more\" option; on the retry the answer has one, but a rationale of four sentences, no evidence on the first option and a confidence above the pattern's, which the code shortens, marks and lowers.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => {
      const s = saved(HEALTHCARE_RUN);
      s.pattern.confidence = "Low";
      const better = structuredClone(s.options);
      better.recommendation.rationale = "Adjusting rooming pace may help. It changes little. It can be undone. It costs little.";
      better.recommendation.confidence = "High";
      better.options[0].evidence_ids = [];
      const without = structuredClone(better);
      without.options[1].type = "Process adjustment";
      return { ...each(s), options: [without, better] };
    },
    reaches: ["the options step fixed on the retry", (c) => asked(c, "options") === 2 && c.result?.meta.verification.rationale === "shortened" && logHas(c, /cannot exceed pattern confidence/)],
  },
  {
    name: "healthcare-options-full-list-without-learn-more",
    about: "The healthcare pack. The options answer has the most options the format allows (three) and none is \"Learn more\", both times it is asked, so the run stops with an error at the options step.",
    records: () => benchmarkRecords("healthcare"),
    answers: () => savedThen(HEALTHCARE_RUN, 0, (s) => {
      const third = structuredClone(s.options.options[0]);
      Object.assign(third, { option_id: "O3", title: "Review rooming order" });
      s.options.options[1].type = "Process adjustment";
      s.options.options.push(third);
    }),
    reaches: ["the run stopping at the options", (c) => c.outcome === "error" && c.error.step === "options"],
  },
  {
    name: "energy-no-library-evidence",
    about: "The energy pack, but nothing the analysis says matches the evidence library: no evidence is offered, the options' evidence is dropped, and the recommendation's confidence is lowered to Low.",
    records: () => benchmarkRecords("energy"),
    answers: () => savedThen(ENERGY_RUN, 0, (s) => {
      for (const c of s.analysis.contributing_conditions) c.condition = "Weather delays outdoors";
      s.analysis.compounding_factors = ["Weather delays outdoors"];
      s.analysis.policy_practice_gap.what_records_suggest = "Weather delays outdoors.";
      s.analysis.policy_practice_gap.what_policy_expects = "Weather delays outdoors.";
      s.options.recommendation.confidence = "Medium";
    }),
    reaches: ["no library evidence", (c) => c.result?.steps.evidence.length === 0 && logHas(c, /\(no library evidence\)/)],
  },
  {
    name: "energy-safety-claim-wrong-record",
    about: "The energy pack. A finding says work started before zero-energy verification but cites a permit row, which doesn't describe that: sent back once, then removed.",
    records: () => benchmarkRecords("energy"),
    answers: () => savedThen(ENERGY_RUN, 0, (s) => {
      s.pattern.supporting_evidence.push({
        source_id: "EN-PERMIT-20260920-0700", trust_label: "Observed", finding: "Work started before zero-energy verification",
        quote: "", record_values: [{ field: "permits_per_inspector", value: 9 }],
      });
    }),
    reaches: ["a finding removed for citing the wrong record", (c) => c.result?.meta.verification.findings_removed.some((r) => r.source_id === "EN-PERMIT-20260920-0700")],
  },
  {
    name: "healthcare-card-flagged-and-replaced",
    about: "The healthcare pack. The review card has wording with a figure that isn't in the records (replaced by a plain line, which makes the card longer than 80 words) and wording that writes one complaint up as many patients (flagged, kept as written).",
    records: () => benchmarkRecords("healthcare"),
    answers: () => savedThen(HEALTHCARE_RUN, 0, (s) => {
      s.card.noticed = "Threadline noticed that patients expressed frustration while waiting.";
      s.card.why_it_may_matter = "Waits reached 140 minutes.";
      s.card = paddedCard(s.card, 78);
    }),
    reaches: ["a card replaced and made longer, and one record written up as many", (c) => logHas(c, /words after the replacement/) && c.result.meta.meaning.one_as_many.length > 0],
  },
];

// ---------- Running them ----------

/** Run one case and record everything. */
async function runCase(def, shared) {
  const { rules, evidenceLibrary, schemas } = shared;
  const records = def.records();
  const windows = findTriggeredWindows(records.filter(isFlow), rules);
  const answers = def.answers(records);
  const trace = [];
  const conversations = [];
  const recorded = {
    about: def.about,
    config_changes: def.config ?? {},
    input: {
      records: records.map((r) => r.source_id),
      windows: windows.map((w) => ({ ...w, flowRecords: w.flowRecords.map((r) => r.source_id) })),
    },
    answers,
  };
  // The saved answers include a model-written review card, so the card stays model-written here
  // (it has been built in code by default since 2026-12-05; tests/codeReviewCard.test.js covers that).
  const config = { ...SIGNALS_CONFIG, codeReviewCard: false, ...def.config };
  const ask = standIn(answers, schemas, trace, conversations);
  try {
    const result = await runPipeline({ windows, records, rules, evidenceLibrary, schemas, config, ask, onStep: (name) => trace.push(`step ${name}`) });
    Object.assign(recorded, { outcome: "finished", trace, conversations, result: { ...result, log: withoutTimes(result.log) } });
  } catch (error) {
    const { name, message, step, problems, attempts } = error;
    Object.assign(recorded, { outcome: "error", trace, conversations, error: { name, message, step, problems, attempts } });
  }
  return recorded;
}

/** Run every case. Done twice: the two runs must be the same, or the check can't be trusted. */
async function takeSnapshot() {
  const shared = { rules: loadRules(), evidenceLibrary: loadEvidenceLibrary(), schemas: loadSchemas() };
  const once = async () => {
    const cases = {};
    for (const def of CASES) cases[def.name] = await runCase(def, shared);
    return JSON.parse(JSON.stringify({ format: 1, cases })); // plain data, as it would be read back from a file
  };
  const snapshot = await once();
  const again = differences(snapshot, await once());
  if (again.length) throw new Error(`Two runs on the same code differ, so this check can't be trusted. First difference: ${again[0].path}`);
  return snapshot;
}

// ---------- Reporting ----------

/** What a case did, in a line. */
function describe(c) {
  const steps = ["pattern", "analysis", "options", "card"];
  const retries = steps.reduce((n, s) => n + Math.max(0, asked(c, s) - 1), 0);
  const log = c.result ? `${c.result.log.length} log entries` : `stopped: ${c.error.step}`;
  return `${c.conversations.length} prompts, ${retries} ${retries === 1 ? "retry" : "retries"}, ${log}`;
}

const MAX_SHOWN = 30;
const NAME_WIDTH = Math.max(...CASES.map((c) => c.name.length)) + 2;

function report(before, after, label) {
  let total = 0;
  for (const def of CASES) {
    const [was, now] = [before.cases[def.name], after.cases[def.name]];
    const found = was ? differences(was, now, def.name) : [{ path: def.name, before: "(not in the saved snapshot)", after: "(new case)" }];
    console.log(`  ${def.name.padEnd(NAME_WIDTH)} ${found.length ? `DIFFERENT (${found.length})` : "same"}   ${describe(now)}`);
    for (const d of found.slice(0, Math.max(0, MAX_SHOWN - total))) console.log(`      ${d.path}\n        before: ${d.before}\n        after:  ${d.after}`);
    total += found.length;
  }
  for (const name of Object.keys(before.cases)) {
    if (!CASES.some((c) => c.name === name)) { console.log(`  ${name}: in the saved snapshot but no longer run`); total += 1; }
  }
  if (total > MAX_SHOWN) console.log(`  … and ${total - MAX_SHOWN} more differences`);
  console.log(total ? `\nDIFFERENT: ${total} difference${total === 1 ? "" : "s"} from ${label}.` : `\nNo difference from ${label}.`);
  return total;
}

// ---------- The command line ----------

const USAGE = "Usage:\n  node scripts/same-behaviour.js --out <file>       save a snapshot\n  node scripts/same-behaviour.js --compare <file>   report any difference from a saved snapshot";

async function main() {
  const args = process.argv.slice(2);
  const value = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const [out, compareWith] = [value("--out"), value("--compare")];
  const unknown = args.filter((a, i) => !["--out", "--compare"].includes(a) && !["--out", "--compare"].includes(args[i - 1]));
  if ((!out && !compareWith) || unknown.length || args.includes("--out") && !out || args.includes("--compare") && !compareWith) {
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }
  const snapshot = await takeSnapshot();
  const unreached = CASES.filter((def) => !def.reaches[1](snapshot.cases[def.name]));
  for (const def of unreached) console.log(`(!) ${def.name} no longer reaches ${def.reaches[0]}.`);
  if (out) {
    mkdirSync(dirname(resolve(out)), { recursive: true });
    writeFileSync(out, `${JSON.stringify(snapshot, null, 2)}\n`);
    console.log(`Saved ${out}`);
    for (const def of CASES) console.log(`  ${def.name.padEnd(NAME_WIDTH)} ${describe(snapshot.cases[def.name])}`);
  }
  if (compareWith) {
    const before = JSON.parse(readFileSync(compareWith, "utf8"));
    console.log(`Comparing with ${compareWith}`);
    if (report(before, snapshot, compareWith)) process.exitCode = 1;
  }
  if (unreached.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 2;
});
