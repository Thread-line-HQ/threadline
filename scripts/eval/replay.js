// replay.js — runs the code side of the pipeline again on saved answers, with no model.
//
//   node scripts/eval/replay.js <scorecard folder> [more folders]     e.g. 2026-11-28 or docs/eval/2026-11-28
//   node scripts/eval/replay.js --all                                 every folder in docs/eval/
//
// It calls the same checkForSignals() as the scorecard (scripts/evaluate.js), with a stand-in for
// the model's `ask`, so every check in src/ runs for real. Then it compares what came out with
// what the scorecard saved. Nothing in docs/eval/ is written to.
//
//   Exact replay: the run file has `exchanges` (scripts/eval/exchanges.js). The model's raw answers
//     are fed back in the order they were given, and the messages the code sends this time are
//     compared with the saved ones. Any difference from the saved result is a real effect of the code.
//   Approximate replay: older run files kept only each step's final answer, after the code had
//     adjusted it. Those are fed back instead, so the first answers, the retries and the
//     adjustments made then can't be reproduced. Marked "approximate" everywhere. Use it to compare
//     one version of a check against another (replay before and after the change), not to see
//     what a run really did.
//
// It writes a short Markdown summary per run to the terminal and to docs/eval-history/replay-<folder>.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkForSignals } from "../../src/monitor.js";
import { SIGNALS_CONFIG } from "../../src/config.js";
import { ReplyTooLongError } from "../../src/model.js";
import { ROOT, loadAnswerKey, loadEvalPack, loadRules, loadEvidenceLibrary, loadSchemas, rulesForEvalPack } from "./packs.js";
import { memoryIo } from "./memoryIo.js";
import { scoreRun } from "./score.js";
import { listScorecardFolders, readScorecardFolder } from "./scorecardFiles.js";
import { stepOfMessages } from "./exchanges.js";
import { clean, compareStage, deepDiff } from "./replayDiff.js";

export const EVAL_DIR = join(ROOT, "docs/eval");
export const OUT_DIR = join(ROOT, "docs/eval-history");
const SKIPPED = /^Skipped because/;

/** What the code needs that doesn't come from a scorecard: the answer key, rules, schemas, evidence. */
export function loadInputs() {
  return { answerKey: loadAnswerKey(), base: { rules: loadRules(), schemas: loadSchemas(), evidenceLibrary: loadEvidenceLibrary() } };
}

/** Restore the model and experiment switches recorded in the scorecard's settings.json. */
function configFor(settings) {
  return {
    ...SIGNALS_CONFIG,
    model: settings.model ?? SIGNALS_CONFIG.model,
    numbersByReference: settings.numbers_by_reference ?? SIGNALS_CONFIG.numbersByReference,
    codeReviewCard: settings.code_review_card ?? SIGNALS_CONFIG.codeReviewCard,
  };
}

/** A saved error turned back into the same kind of error the code saw. */
function errorFrom(saved) {
  if (saved.kind === "ReplyTooLongError") return new ReplyTooLongError(saved.limit, saved.tail);
  return new Error(saved.message);
}

/**
 * The stand-in for the model, exact replay: the stage's saved exchanges, in order. Anything that
 * doesn't match what was saved is written to `problems`.
 */
function exactAsk(exchanges, problems) {
  let next = 0;
  return async (messages, settings) => {
    const saved = exchanges[next];
    if (!saved) {
      problems.push(`The code asked the model ${next + 1} time(s) this stage; the saved run has only ${exchanges.length}.`);
      throw new Error("Replay: no more saved answers for this stage.");
    }
    next++;
    const where = `call ${next} (${saved.step ?? "unknown step"}, attempt ${saved.attempt})`;
    const sent = deepDiff(clean(saved.messages), clean(messages));
    if (sent.length) problems.push(`The messages sent at ${where} differ from the saved ones (${sent.length} place(s), first: ${sent[0].path}).`);
    const asked = deepDiff(saved.settings, { model: settings?.model, temperature: settings?.temperature, format: settings?.format });
    if (asked.length) problems.push(`The model settings at ${where} differ: ${asked.slice(0, 2).map((d) => d.path).join(", ")}.`);
    if (saved.error) throw errorFrom(saved.error);
    return saved.answer;
  };
}

/** The stand-in for the model, approximate replay: each step's saved final answer, again on a retry. */
function approximateAsk(steps, problems) {
  const answers = { pattern: steps.pattern, analysis: steps.analysis, options: steps.options, reviewCard: steps.card };
  return async (messages) => {
    const step = stepOfMessages(messages);
    if (!step || answers[step] === undefined) {
      problems.push(`The code asked for a step that was not saved (${step ?? "unknown"}).`);
      throw new Error("Replay: no saved answer for this step.");
    }
    return JSON.stringify(answers[step]);
  };
}

const errorLine = (text) => String(text ?? "").split("\n")[0].slice(0, 140);

/**
 * Replay one saved run file. Returns { run, pack, mode, stages: [{ stage, status, differences, notes }] }
 * where status is "same", "differs", "not replayed".
 */
export async function replayRun(run, settings, inputs) {
  const mode = Array.isArray(run.exchanges) ? "exact" : "approximate";
  const config = configFor(settings);
  const mem = memoryIo();
  const result = { run: run.run, pack: run.pack, file: run.file, mode, stages: [], notes: [] };
  let stopped = null; // why the later stages are not replayed
  let entriesBefore = 0;
  let savedEntries = 0;

  for (const saved of run.stages) {
    const stage = saved.packKey;
    const savedEntry = saved.error ? null : run.threads?.[0]?.runs?.[savedEntries++] ?? null;
    const row = { stage, status: "same", differences: [], notes: [] };
    result.stages.push(row);
    if (saved.error && SKIPPED.test(saved.error)) {
      Object.assign(row, { status: "not replayed", notes: ["Saved as skipped, because the stage before it stopped."] });
      continue;
    }
    if (stopped) { Object.assign(row, { status: "not replayed", notes: [stopped] }); continue; }
    if (saved.error && mode === "approximate") {
      stopped = `The saved ${stage} stage stopped with an error (${errorLine(saved.error)}), and an older run file has no answers to feed back for it.`;
      Object.assign(row, { status: "not replayed", notes: [stopped] });
      continue;
    }

    const problems = [];
    const ask = mode === "exact"
      ? exactAsk(run.exchanges.filter((e) => e.stage === stage), problems)
      : approximateAsk(savedEntry?.steps ?? {}, problems);
    let error;
    mem.put(loadEvalPack(stage, inputs.answerKey).files);
    try {
      // The pack's own rules: the "imported" pack adds its customer-style trigger (packs.js).
      const rules = rulesForEvalPack(stage, inputs.answerKey, inputs.base.rules);
      const summary = await checkForSignals({ ...inputs.base, rules, config, io: mem.io, ask });
      if (summary.errors.length) error = summary.errors.join("; ");
    } catch (err) {
      error = err.message;
    }
    const replayed = scoreRun({ packKey: stage, answerKey: inputs.answerKey, threads: mem.threads(), error, seconds: 0 });
    const runs = mem.threads()[0]?.runs ?? [];
    const replayedEntry = runs.length > entriesBefore ? runs.at(-1) : null;
    entriesBefore = runs.length;
    if (error) stopped = `The replayed ${stage} stage stopped with an error, so the stages after it were not replayed.`;

    const { differences, notes } = compareStage({ mode, saved, savedEntry, replayed, replayedEntry });
    result.notes.push(...notes.filter((n) => !result.notes.includes(n)));
    if (error && !saved.error && mode === "approximate") {
      row.notes.push("An approximate replay gives the code the same saved answer again, so it can't do what a real run does after a problem (ask the model once more). The saved answer was also already trimmed by the code, which can leave it short of what the schema asks for.");
    }
    // Messages or settings that differ from the saved ones come first: they explain what follows.
    row.differences = [...problems, ...differences];
    row.status = row.differences.length ? "differs" : "same";
  }
  return result;
}

/** Replay every run in a scorecard folder (read with readScorecardFolder). */
export async function replayFolder(card, inputs = loadInputs()) {
  const runs = [];
  for (const run of card.runs) runs.push(await replayRun(run, card.settings, inputs));
  return { folder: card.folder, settings: card.settings, runs };
}

const MODE_WORD = { exact: "exact replay", approximate: "approximate replay" };

/** The Markdown summary of one folder: a line per run, then what differs. */
export function renderFolder(replay) {
  const lines = [];
  const modes = replay.runs.map((r) => r.mode);
  const nExact = modes.filter((m) => m === "exact").length;
  const nApprox = modes.length - nExact;
  const stagesOf = (r) => r.stages.filter((s) => s.status !== "not replayed");
  const same = replay.runs.filter((r) => stagesOf(r).length && stagesOf(r).every((s) => s.status === "same")).length;
  const differ = replay.runs.filter((r) => stagesOf(r).some((s) => s.status === "differs")).length;

  lines.push(`# Replay of scorecard ${replay.folder}${nApprox ? " (approximate)" : ""}`, "");
  lines.push(`Code version of the scorecard: ${replay.settings.git_commit ?? "not recorded"}. Model: ${replay.settings.model ?? "not recorded"}. Replayed with today's code in \`src/\` and today's packs in \`data/\`; no model was used.`, "");
  if (nExact) lines.push(`**Exact replay** (${nExact} run${nExact === 1 ? "" : "s"}): the model's raw answers saved with the run are fed back in order, so any difference below is an effect of the code.`, "");
  if (nApprox) {
    lines.push(`**Approximate replay** (${nApprox} run${nApprox === 1 ? "" : "s"}): this older run file kept only each step's final answer, after the code had already adjusted it. Those are fed back, so the first answers, the retries and the adjustments made at the time can't be reproduced. Only what the final answers decide is compared: the final answers, the hard and soft checks, confidence, cited records, leading option and the wording check's findings. Compare an approximate replay with another approximate replay (before and after a change), not with what the run really did.`, "");
  }
  lines.push(`**${same} of ${replay.runs.length} run${replay.runs.length === 1 ? "" : "s"} give the same result; ${differ} differ.**`, "");
  lines.push("| Run | How | Result |", "| --- | --- | --- |");
  for (const r of replay.runs) {
    const done = stagesOf(r);
    const result = !done.length ? "not replayed"
      : done.every((s) => s.status === "same") ? "same result"
      : `differs (${done.filter((s) => s.status === "differs").map((s) => s.stage).join(", ")})`;
    lines.push(`| ${r.pack} run ${r.run} | ${MODE_WORD[r.mode]} | ${result}${r.stages.some((s) => s.status === "not replayed") && done.length ? " (a later stage was not replayed)" : ""} |`);
  }
  lines.push("");
  for (const r of replay.runs) {
    lines.push(`## ${r.pack} run ${r.run} — ${MODE_WORD[r.mode]}`, "");
    for (const s of r.stages) {
      lines.push(`- **${s.stage}:** ${s.status === "same" ? "same result" : s.status === "differs" ? "differs" : "not replayed"}`);
      for (const d of s.differences) lines.push(`  - ${d}`);
      for (const n of s.notes) lines.push(`  - Note: ${n}`);
    }
    lines.push("");
  }
  const folderNotes = [...new Set(replay.runs.flatMap((r) => r.notes ?? []))];
  if (folderNotes.length) lines.push("## Notes for this folder", "", ...folderNotes.map((n) => `- ${n}`), "");
  return lines.join("\n").replace(/\n+$/, "\n");
}

/**
 * A summary split into its run sections: Map of "healthcare run 1" → [how, ...lines], each line
 * starting with the stage it belongs to ("healthcare_update: Confidence: ...").
 */
function sectionsOf(markdown) {
  const sections = new Map();
  for (const block of markdown.split(/^## /m).slice(1)) {
    const [heading, ...body] = block.split("\n");
    const [name, how] = heading.split(" — ");
    if (!how) continue;
    let stage = "";
    const lines = [];
    for (const line of body.filter((l) => l.trim())) {
      const top = line.match(/^- \*\*(.+?):\*\* (.*)$/);
      if (top) { stage = top[1]; lines.push(`${stage}: ${top[2]}`); } else lines.push(`${stage}: ${line.replace(/^\s*-\s*/, "")}`);
    }
    sections.set(name, [how, ...lines]);
  }
  return sections;
}

/**
 * Compare replays just made with the summaries an earlier replay wrote (replay-<folder>.md in
 * `earlierDir`). Lists the runs whose summary is not the same: this is "what the change did".
 */
export function compareWithEarlier(results, earlierDir) {
  const changed = [];
  const missing = [];
  let runs = 0;
  for (const { folder, markdown } of results) {
    const file = join(earlierDir, `replay-${folder}.md`);
    if (!existsSync(file)) { missing.push(folder); continue; }
    const before = sectionsOf(readFileSync(file, "utf8"));
    const after = sectionsOf(markdown);
    for (const name of new Set([...before.keys(), ...after.keys()])) {
      runs++;
      const b = before.get(name) ?? ["(not in the earlier replay)"];
      const a = after.get(name) ?? ["(not in this replay)"];
      const gone = b.filter((l) => !a.includes(l));
      const added = a.filter((l) => !b.includes(l));
      if (gone.length || added.length) changed.push({ folder, run: name, gone, added });
    }
  }
  return { changed, missing, runs };
}

/** The comparison as Markdown. */
export function renderComparison({ changed, missing, runs }, earlierDir) {
  const lines = [`# What changed since the earlier replay (${earlierDir})`, ""];
  lines.push(`**${changed.length} of ${runs} run${runs === 1 ? "" : "s"} replayed differently from the earlier replay.**`, "");
  if (missing.length) lines.push(`No earlier replay to compare with for: ${missing.join(", ")}.`, "");
  if (changed.length) {
    lines.push("| Scorecard | Run |", "| --- | --- |", ...changed.map((c) => `| ${c.folder} | ${c.run} |`), "");
    for (const c of changed) {
      lines.push(`## ${c.folder}, ${c.run}`, "");
      for (const l of c.gone) lines.push(`- before: ${l}`);
      for (const l of c.added) lines.push(`- now: ${l}`);
      lines.push("");
    }
  }
  return lines.join("\n").replace(/\n+$/, "\n");
}

/** Where a folder name or path points. A bare name such as 2026-11-28 is looked up in docs/eval/. */
export function resolveFolder(arg, evalDir = EVAL_DIR) {
  const direct = resolve(arg);
  if (existsSync(join(direct, "settings.json"))) return direct;
  const inEval = join(evalDir, arg);
  if (existsSync(join(inEval, "settings.json"))) return inEval;
  throw new Error(`No scorecard folder "${arg}" (looked for ${direct} and ${inEval}).`);
}

/** Replay folders and write docs/eval-history/replay-<folder>.md for each. Returns what it wrote. */
export async function replayFolders(args, { outDir = OUT_DIR, evalDir = EVAL_DIR, write = true, print = () => {} } = {}) {
  const inputs = loadInputs();
  const results = [];
  if (write) mkdirSync(outDir, { recursive: true });
  for (const arg of args) {
    const card = readScorecardFolder(resolveFolder(arg, evalDir));
    const replay = await replayFolder(card, inputs);
    const markdown = renderFolder(replay);
    const file = join(outDir, `replay-${basename(card.dir)}.md`);
    if (write) writeFileSync(file, markdown);
    print(markdown);
    results.push({ folder: card.folder, file, replay, markdown });
  }
  return results;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const usage = [
    "Usage: node scripts/eval/replay.js <scorecard folder> [more folders]",
    "       node scripts/eval/replay.js --all",
    "  --out <folder>      write the summaries there instead of docs/eval-history/",
    "  --compare <folder>  compare with the summaries an earlier replay wrote in <folder>, and list the runs",
    "                      that changed. Writes nothing unless --out is given.",
  ].join("\n");
  const argv = process.argv.slice(2);
  const take = (flag) => { const at = argv.indexOf(flag); return at >= 0 ? argv.splice(at, 2)[1] : undefined; };
  const outFlag = take("--out");
  const compareFlag = take("--compare");
  const all = argv.includes("--all");
  const names = argv.filter((a) => a !== "--all");
  const folders = all ? listScorecardFolders(EVAL_DIR) : names;
  if (!folders.length || names.some((n) => n.startsWith("--")) || outFlag === "" || compareFlag === "") {
    console.error(usage);
    process.exit(2);
  }
  try {
    const compare = compareFlag === undefined ? null : resolve(compareFlag);
    const outDir = outFlag === undefined ? OUT_DIR : resolve(outFlag);
    const write = !compare || outFlag !== undefined;
    const results = await replayFolders(folders, { outDir, write, print: compare ? () => {} : (md) => console.log(`${md}\n`) });
    if (compare) {
      const comparison = renderComparison(compareWithEarlier(results, compare), compare);
      console.log(comparison);
      if (write) writeFileSync(join(outDir, "replay-changes.md"), comparison);
    }
    if (write) for (const r of results) console.log(`Wrote ${r.file}`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
