// The scorecard runner, with a stand-in model and a temporary output folder.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runEvaluation, OLLAMA_MESSAGE } from "../scripts/evaluate.js";
import { fixtureSteps, replayAsk } from "./helpers.js";
import { SIGNALS_CONFIG } from "../src/config.js";
// These tests were recorded before the review card was built in code by default (2026-12-05), so they
// keep the model-written card. The code-built card has its own tests: tests/codeReviewCard.test.js.
SIGNALS_CONFIG.codeReviewCard = false;

const four = (run) => {
  const s = fixtureSteps("rooming", run);
  return [s.pattern, s.analysis, s.options, s.card];
};
// The recorded update run cites only Sept 20 (window retry) and its rationale has 3 sentences
// (options retry), so the update stage takes six answers.
const update = () => {
  const s = fixtureSteps("rooming", 1);
  return [s.pattern, s.pattern, s.analysis, s.options, s.options, s.card];
};
const healthcareRun = () => [...four(0), ...update()]; // the pack, then the update file
const outDir = () => mkdtempSync(join(tmpdir(), "threadline-eval-"));
const options = (ask, dir) => ({ packs: ["healthcare"], runs: 2, ask, outDir: dir, checkOllama: async () => {}, now: new Date("2026-11-04T12:00:00"), gitCommit: "abc1234" });

test("writes the scorecard, settings and one file per run", async () => {
  const dir = outDir();
  const replay = replayAsk([...healthcareRun(), ...healthcareRun()]);
  await runEvaluation(options(replay.ask, dir));
  for (const f of ["scorecard.md", "settings.json", "runs/healthcare-1.json", "runs/healthcare-2.json"]) assert.ok(existsSync(join(dir, f)), f);
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /Answer key: approved/);
  assert.match(card, /\| Findings checked against their source \| 12 of 12 verified \(0 removed as unverified; 0 fixed or dropped on retry\) \|/);
  assert.match(card, /\| Policy quote verified \| 2 of 2 runs \|/);
  assert.match(card, /\| Analysis claims checked against their records \| 8 of 8 verified \(0 removed as unverified; 0 trust labels corrected\) \|/);
  assert.match(card, /\| Map nodes checked against their records \| 18 of 18 verified \(0 removed as unverified; 4 trust labels corrected\) \|/);
  assert.match(card, /\| Review card wording verified \| 2 of 2 runs \|/);
  assert.match(card, /\| Other wording checked for numbers \| 14 of 14 verified \(0 replaced, 0 removed\) \|/);
  assert.match(card, /## Healthcare pack[\s\S]*\| Time windows with a cited record \| 2 of 2 \|/);
  assert.match(card, /## Healthcare update[\s\S]*\| Time windows with a cited record \| 2 of 4 \(uncited: 2026-09-22 14:00 to 16:00 in runs 1, 2\) \|/);
  assert.match(card, /## Healthcare update[\s\S]*\| Recommendation rationale shortened to two sentences \| 2 of 2 runs \|/);
  assert.match(card, /abc1234/);
  const settings = JSON.parse(readFileSync(join(dir, "settings.json"), "utf8"));
  assert.equal(settings.answer_key_status, "approved");
  assert.equal(settings.runs, 2);
});

test("a run that fails is listed as failed and the next run still happens", async () => {
  const dir = outDir();
  const replay = replayAsk([new Error("model stalled"), ...healthcareRun()]);
  const { summary } = await runEvaluation(options(replay.ask, dir));
  const scored = summary.stages.healthcare.scored;
  assert.equal(scored.length, 2);
  assert.equal(scored[0].passed, false);
  assert.match(scored[0].error, /model stalled/);
  assert.ok(scored[1].confidence, "run 2 was scored");
  assert.match(readFileSync(join(dir, "scorecard.md"), "utf8"), /Run 1: no_step_errors: .*model stalled/);
});

test("stops before any run when Ollama can't be reached", async () => {
  const dir = outDir();
  const replay = replayAsk([]);
  await assert.rejects(
    runEvaluation({ ...options(replay.ask, dir), checkOllama: async () => { throw new Error("connect ECONNREFUSED"); } }),
    (err) => err.message === OLLAMA_MESSAGE,
  );
  assert.equal(replay.calls.length, 0);
  assert.deepEqual(readdirSync(dir), []);
});

test("a second scorecard on the same day gets its own folder instead of overwriting the first", async () => {
  const baseDir = outDir();
  const run = (ask) => runEvaluation({ ...options(ask, undefined), runs: 1, baseDir });
  const first = await run(replayAsk(healthcareRun()).ask);
  const second = await run(replayAsk(healthcareRun()).ask);
  assert.match(first.scorecardPath, /2026-11-04\/scorecard\.md$/);
  assert.match(second.scorecardPath, /2026-11-04-2\/scorecard\.md$/);
});

test("findings removed as unverified are counted and listed on the scorecard", async () => {
  const dir = outDir();
  const [pattern, ...rest] = four(0);
  const bad = { ...pattern, supporting_evidence: pattern.supporting_evidence.map((e) =>
    (e.source_id === "HC-CMP-4471" ? { ...e, quote: "waited two hours in the exam room" } : e)) };
  const replay = replayAsk([bad, bad, ...rest, ...update()]);
  await runEvaluation({ ...options(replay.ask, dir), runs: 1 });
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /\| Findings checked against their source \| 5 of 6 verified \(1 removed as unverified; 0 fixed or dropped on retry\) \|/);
  assert.match(card, /\*\*Removed or replaced as unverified\*\*\n- Run 1: HC-CMP-4471: .*isn't in that record/);
});

test("run numbers for uncited windows count failed runs too", async () => {
  const dir = outDir();
  // Run 1 fails at its first step (so its update stage is skipped); run 2 completes.
  const replay = replayAsk([new Error("model stalled"), ...healthcareRun()]);
  await runEvaluation(options(replay.ask, dir));
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /## Healthcare update[\s\S]*\| Time windows with a cited record \| 1 of 2 \(uncited: 2026-09-22 14:00 to 16:00 in run 2\) \|/);
});

test("the scorecard can be run with numbers by reference, and says so", async () => {
  const dir = outDir();
  await runEvaluation({ ...options(replayAsk(healthcareRun()).ask, dir), runs: 1, byReference: true });
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /- Numbers by reference: on/);
  assert.match(card, /\| References filled in \| \d+ \(0 not found\) \|/);
  assert.equal(JSON.parse(readFileSync(join(dir, "settings.json"), "utf8")).numbers_by_reference, true);
});

test("without the option the scorecard says numbers by reference is off", async () => {
  const dir = outDir();
  await runEvaluation({ ...options(replayAsk(healthcareRun()).ask, dir), runs: 1 });
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /- Numbers by reference: off/);
  assert.doesNotMatch(card, /References filled in/);
});

test("the scorecard says how often a safety record was listed as not fitting, and where it was left", async () => {
  const dir = outDir();
  const notFit = () => {
    const p = fixtureSteps("rooming", 0).pattern;
    return { ...p, supporting_evidence: p.supporting_evidence.filter((e) => e.source_id !== "HC-INC-99102"), evidence_that_does_not_fit: ["HC-INC-99102"] };
  };
  // Run 1: listed as not fitting on both answers (left). Run 2: listed, then fixed on the retry.
  const replay = replayAsk([notFit(), notFit(), ...four(0).slice(1), ...update(), notFit(), ...four(0), ...update()]);
  await runEvaluation(options(replay.ask, dir));
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /## Healthcare pack[\s\S]*?\| Safety records listed as not fitting \| 2 asked about on a retry \(1 fixed; 1 left as the model wrote it: HC-INC-99102 in run 1\) \|/);
  assert.match(card, /## Healthcare update[\s\S]*\| Safety records listed as not fitting \| none \|/);
});

test("the scorecard shows confidence changed after the first answer, and confidence below what the records support (issue 14)", async () => {
  const dir = outDir();
  const s = fixtureSteps("rooming", 0);
  const notFit = { ...s.pattern, supporting_evidence: s.pattern.supporting_evidence.filter((e) => e.source_id !== "HC-INC-99102"), evidence_that_does_not_fit: ["HC-INC-99102"] };
  const low = { ...s.pattern, confidence: "Low" };
  // Run 1: Medium with a record listed as not fitting, then Low on the retry. Run 2: as recorded.
  const replay = replayAsk([notFit, low, ...four(0).slice(1), ...update(), ...healthcareRun()]);
  await runEvaluation(options(replay.ask, dir));
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /## Healthcare pack[\s\S]*?\| Confidence changed after the first answer \| run 1 \(Medium → Low\) \|/);
  assert.match(card, /## Healthcare pack[\s\S]*?\| Confidence below what the cited records support \| 1 of 2 runs: run 1 \(Low; the records support Medium\) \|/);
  assert.match(card, /## Healthcare update[\s\S]*\| Confidence changed after the first answer \| none \|/);
  assert.match(card, /## Healthcare update[\s\S]*\| Confidence below what the cited records support \| none \|/);
});

test("the scorecard says how often a safety record was left out of both lists, and where it was still left out (issue 12)", async () => {
  const dir = outDir();
  const leftOut = () => {
    const p = fixtureSteps("rooming", 0).pattern;
    return { ...p, supporting_evidence: p.supporting_evidence.filter((e) => e.source_id !== "HC-INC-99102") };
  };
  // Run 1: left out on both answers. Run 2: left out, then fixed on the retry.
  const replay = replayAsk([leftOut(), leftOut(), ...four(0).slice(1), ...update(), leftOut(), ...four(0), ...update()]);
  await runEvaluation(options(replay.ask, dir));
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /## Healthcare pack[\s\S]*?\| Safety records in neither list \| 2 on a first answer; still in neither list at the end: HC-INC-99102 in run 1 \|/);
  assert.match(card, /## Healthcare update[\s\S]*\| Safety records in neither list \| none \|/);
});

test("a step that stops has both attempts' answers and problems saved in the run file (issue 15)", async () => {
  const dir = outDir();
  const s = fixtureSteps("rooming", 0);
  const noLearnMore = { ...s.options, options: s.options.options.map((x) => ({ ...x, type: "Process adjustment" })) };
  // The options step leaves out "Learn more" twice, so the step stops.
  const replay = replayAsk([s.pattern, s.analysis, noLearnMore, noLearnMore]);
  await runEvaluation({ ...options(replay.ask, dir), runs: 1 });
  const run = JSON.parse(readFileSync(join(dir, "runs/healthcare-1.json"), "utf8"));
  const [failed] = run.stages[0].failed_steps;
  assert.equal(failed.step, "options");
  assert.deepEqual(failed.attempts.map((a) => a.attempt), [1, 2]);
  assert.match(failed.attempts[1].problems.join(" "), /Include at least one option whose "type" is exactly "Learn more"/);
  assert.ok(failed.attempts[0].answer.options.every((x) => x.type === "Process adjustment"));
  assert.equal(run.stages[1].failed_steps, undefined, "the skipped update stage has none");
});

test("a step that stops also has its prompt saved in the run file, so it can be replayed (issue 15, 2026-11-25)", async () => {
  const dir = outDir();
  const s = fixtureSteps("rooming", 0);
  const noLearnMore = { ...s.options, options: s.options.options.map((x) => ({ ...x, type: "Process adjustment" })) };
  const replay = replayAsk([s.pattern, s.analysis, noLearnMore, noLearnMore]);
  await runEvaluation({ ...options(replay.ask, dir), runs: 1 });
  const run = JSON.parse(readFileSync(join(dir, "runs/healthcare-1.json"), "utf8"));
  const [failed] = run.stages[0].failed_steps;
  assert.equal(failed.prompt, replay.calls[2][0].content, "the options prompt as the model was given it");
  assert.match(failed.prompt, /At least one must be a "Learn more" option/);
});

test("the scorecard says how often the policy quote was extended to its whole sentence (issue 13)", async () => {
  const dir = outDir();
  const [pattern, analysis, ...rest] = four(0);
  const short = { ...analysis, policy_practice_gap: { ...analysis.policy_practice_gap, policy_quote: "immediate access" } };
  const replay = replayAsk([pattern, short, ...rest, ...update(), ...healthcareRun()]);
  await runEvaluation(options(replay.ask, dir));
  const card = readFileSync(join(dir, "scorecard.md"), "utf8");
  assert.match(card, /## Healthcare pack[\s\S]*?\| Policy quote extended to its whole sentence \(no retry\) \| 1 of 2 runs \|/);
});
