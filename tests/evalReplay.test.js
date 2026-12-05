// Part C of the scorecard tools: replaying saved runs without the model (scripts/eval/replay.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { runEvaluation } from "../scripts/evaluate.js";
import { compareWithEarlier, renderComparison, renderFolder, replayFolder, replayFolders, resolveFolder } from "../scripts/eval/replay.js";
import { listScorecardFolders, readScorecardFolder } from "../scripts/eval/scorecardFiles.js";
import { compareStage } from "../scripts/eval/replayDiff.js";
import { ROOT, fixtureSteps, replayAsk } from "./helpers.js";
import { SIGNALS_CONFIG } from "../src/config.js";
// These tests were recorded before the review card was built in code by default (2026-12-05), so they
// keep the model-written card. The code-built card has its own tests: tests/codeReviewCard.test.js.
SIGNALS_CONFIG.codeReviewCard = false;

const pack = () => { const s = fixtureSteps("rooming", 0); return [s.pattern, s.analysis, s.options, s.card]; };
const update = () => { const s = fixtureSteps("rooming", 1); return [s.pattern, s.pattern, s.analysis, s.options, s.options, s.card]; };
const tmp = () => mkdtempSync(join(tmpdir(), "threadline-replay-"));

/** A real scorecard folder, made by the real evaluation with the model stood in for. */
async function scorecard(answers, name = "2099-01-01") {
  const dir = join(tmp(), name);
  await runEvaluation({
    packs: ["healthcare"], runs: 1, ask: replayAsk(answers).ask, outDir: dir, checkOllama: async () => {},
    now: new Date("2026-11-04T12:00:00"), gitCommit: "abc1234",
  });
  return dir;
}
const good = () => [...pack(), ...update()];
const withoutExchanges = (dir) => {
  const file = join(dir, "runs", "healthcare-1.json");
  const { exchanges, ...older } = JSON.parse(readFileSync(file, "utf8"));
  writeFileSync(file, JSON.stringify(older, null, 2));
};
const changeExchanges = (dir, change) => {
  const file = join(dir, "runs", "healthcare-1.json");
  const record = JSON.parse(readFileSync(file, "utf8"));
  change(record.exchanges);
  writeFileSync(file, JSON.stringify(record, null, 2));
};
const changeSavedStage = (dir, change) => {
  const file = join(dir, "runs", "healthcare-1.json");
  const record = JSON.parse(readFileSync(file, "utf8"));
  change(record.stages[0]);
  writeFileSync(file, JSON.stringify(record, null, 2));
};
const replayed = (dir) => replayFolder(readScorecardFolder(dir));
const statuses = (replay) => replay.runs.flatMap((r) => r.stages.map((s) => s.status));
const snapshot = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => `${e.parentPath}/${e.name}:${readFileSync(join(e.parentPath, e.name), "utf8").length}`).sort();

test("a run saved with exchanges replays exactly, with the same result", async () => {
  const dir = await scorecard(good());
  const replay = await replayed(dir);
  assert.equal(replay.runs[0].mode, "exact");
  assert.deepEqual(statuses(replay), ["same", "same"]);
  const md = renderFolder(replay);
  assert.match(md, /Exact replay/);
  assert.doesNotMatch(md, /pproximate/);
  assert.match(md, /1 of 1 run give the same result; 0 differ/);
});

test("an exact replay includes a retry: the first answer, the problems, then the second answer", async () => {
  const dir = await scorecard(["this is not JSON", ...good()]);
  const saved = JSON.parse(readFileSync(join(dir, "runs", "healthcare-1.json"), "utf8"));
  assert.equal(saved.stages[0].retries, 1);
  assert.deepEqual(statuses(await replayed(dir)), ["same", "same"]);
});

test("exact replay of a step that stopped reproduces the stop", async () => {
  const dir = await scorecard(["not JSON", "still not JSON"]);
  const replay = await replayed(dir);
  assert.deepEqual(statuses(replay), ["same", "not replayed"]);
  assert.match(replay.runs[0].stages[1].notes[0], /skipped/i);
});

test("an exact replay shows a changed answer as a difference, in plain words", async () => {
  const dir = await scorecard(good());
  changeExchanges(dir, (exchanges) => {
    const answer = JSON.parse(exchanges[0].answer);
    answer.confidence = answer.confidence === "Low" ? "High" : "Low";
    exchanges[0].answer = JSON.stringify(answer);
  });
  const replay = await replayed(dir);
  assert.equal(statuses(replay)[0], "differs");
  const lines = replay.runs[0].stages[0].differences.join("\n");
  assert.match(lines, /Confidence: /);
  assert.match(lines, /Final answers: pattern\.confidence/);
  assert.match(renderFolder(replay), /0 of 1 run give the same result; 1 differ/);
});

test("an exact replay notices that the messages sent now are not the ones that were saved", async () => {
  const dir = await scorecard(good());
  changeExchanges(dir, (exchanges) => { exchanges[0].messages[0].content += "\nAn extra line the code no longer sends."; });
  const lines = (await replayed(dir)).runs[0].stages[0].differences.join("\n");
  assert.match(lines, /The messages sent at call 1 \(pattern, attempt 1\) differ from the saved ones/);
});

test("an exact replay says so when the code asks the model more often than the run did", async () => {
  const dir = await scorecard(good());
  changeExchanges(dir, (exchanges) => exchanges.splice(3, 1)); // the last call of the first stage
  const replay = await replayed(dir);
  assert.equal(statuses(replay)[0], "differs");
  assert.match(replay.runs[0].stages[0].differences.join("\n"), /asked the model 4 time\(s\) this stage; the saved run has only 3/);
});

test("an exact replay shows a check only the replay has as a difference of that run, not a folder note", async () => {
  const dir = await scorecard(good());
  let removed;
  changeSavedStage(dir, (stage) => { removed = stage.hard.pop(); }); // as if the check came after the scorecard
  const replay = await replayed(dir);
  assert.deepEqual(statuses(replay), ["differs", "same"]);
  const lines = replay.runs[0].stages[0].differences.join("\n");
  assert.ok(lines.includes(`Checks in the replay that the saved run didn't have: hard check ${removed.id} (passed)`), lines);
  const md = renderFolder(replay);
  assert.match(md, /\| healthcare run 1 \| exact replay \| differs \(healthcare\) \|/);
  assert.doesNotMatch(md, /Notes for this folder/);
});

test("an exact replay shows a check only the saved run has as a difference of that run", async () => {
  const dir = await scorecard(good());
  changeSavedStage(dir, (stage) => { stage.soft.push({ id: "an_older_check", pass: false, detail: "Synthetic." }); });
  const replay = await replayed(dir);
  assert.deepEqual(statuses(replay), ["differs", "same"]);
  assert.match(replay.runs[0].stages[0].differences.join("\n"), /Checks the saved run had that the replay doesn't: soft check an_older_check \(failed\)/);
  assert.match(renderFolder(replay), /0 of 1 run give the same result; 1 differ/);
});

test("a new check that fails is a difference, and so is the change in hard checks passed", () => {
  const ok = { id: "no_step_errors", pass: true };
  const { differences, notes } = compareStage({
    mode: "exact",
    saved: { passed: true, hard: [ok], soft: [], meaning: null },
    replayed: { passed: false, hard: [ok, { id: "a_new_check", pass: false }], soft: [], meaning: null },
  });
  assert.deepEqual(notes, []);
  assert.ok(differences.includes("Checks in the replay that the saved run didn't have: hard check a_new_check (failed)"), differences.join("\n"));
  assert.ok(differences.includes("Hard checks passed: true → false"), differences.join("\n"));
});

test("an exact replay shows wording-check findings the saved run didn't record as a difference", () => {
  const { differences, notes } = compareStage({
    mode: "exact",
    saved: { passed: true, hard: [], soft: [], meaning: null },
    replayed: { passed: true, hard: [], soft: [], meaning: { causes: 1 } },
  });
  assert.deepEqual(notes, []);
  assert.match(differences.join("\n"), /^Wording check: meaning/m);
});

test("an older run, saved without exchanges, is replayed from its final answers and is labelled approximate everywhere", async () => {
  const dir = await scorecard(good());
  withoutExchanges(dir);
  const replay = await replayed(dir);
  assert.equal(replay.runs[0].mode, "approximate");
  const md = renderFolder(replay);
  assert.match(md, /^# Replay of scorecard 2099-01-01 \(approximate\)/);
  assert.match(md, /\| healthcare run 1 \| approximate replay \|/);
  assert.match(md, /## healthcare run 1 — approximate replay/);
  assert.doesNotMatch(md, /exact replay/i);
  assert.ok(statuses(replay).every((s) => s === "same" || s === "differs"));
});

test("an approximate replay of a run with no problems gives the same result for the stages it replays", async () => {
  const dir = await scorecard(good());
  withoutExchanges(dir);
  const replay = await replayed(dir);
  assert.equal(replay.runs[0].mode, "approximate");
  assert.deepEqual(statuses(replay), ["same", "same"]);
});

test("an approximate replay does not guess for a stage that stopped: it says it was not replayed", async () => {
  const dir = await scorecard(["not JSON", "still not JSON"]);
  withoutExchanges(dir);
  const replay = await replayed(dir);
  assert.deepEqual(statuses(replay), ["not replayed", "not replayed"]);
  assert.match(replay.runs[0].stages[0].notes[0], /stopped with an error/);
  assert.match(renderFolder(replay), /not replayed/);
});

test("replaying never writes to the scorecard folder", async () => {
  const dir = await scorecard(good());
  const before = snapshot(dir);
  await replayFolders([dir], { outDir: tmp(), write: true });
  assert.deepEqual(snapshot(dir), before);
});

test("a folder is found by its name in docs/eval or by its path, and a wrong name says so", () => {
  const name = listScorecardFolders(join(ROOT, "docs/eval")).at(-1);
  assert.equal(resolveFolder(name), join(ROOT, "docs/eval", name));
  assert.equal(resolveFolder(join(ROOT, "docs/eval", name)), join(ROOT, "docs/eval", name));
  assert.throws(() => resolveFolder("1999-01-01"), /No scorecard folder "1999-01-01"/);
});

test("every saved scorecard in docs/eval can be replayed, and says approximate where it has no exchanges", async () => {
  const folders = listScorecardFolders(join(ROOT, "docs/eval"));
  assert.ok(folders.length >= 27);
  const results = await replayFolders(folders, { write: false });
  for (const { folder, replay, markdown } of results) {
    const card = readScorecardFolder(join(ROOT, "docs/eval", folder));
    assert.equal(replay.runs.length, card.runs.length, folder);
    const stages = replay.runs.flatMap((r) => r.stages);
    assert.equal(stages.length, card.runs.flatMap((r) => r.stages).length, folder);
    for (const [i, run] of replay.runs.entries()) {
      assert.equal(run.mode, Array.isArray(card.runs[i].exchanges) ? "exact" : "approximate", folder);
    }
    if (replay.runs.some((r) => r.mode === "approximate")) assert.match(markdown, /pproximate replay/, folder);
    assert.ok(stages.every((s) => ["same", "differs", "not replayed"].includes(s.status)), folder);
  }
});

test("a replay is compared with an earlier one, and only the runs that changed are listed", async () => {
  const dir = await scorecard(good());
  const earlier = tmp();
  await replayFolders([dir], { outDir: earlier });
  const same = compareWithEarlier(await replayFolders([dir], { write: false }), earlier);
  assert.deepEqual([same.changed.length, same.runs, same.missing], [0, 1, []]);

  changeExchanges(dir, (exchanges) => {
    const answer = JSON.parse(exchanges[0].answer);
    answer.confidence = answer.confidence === "Low" ? "High" : "Low";
    exchanges[0].answer = JSON.stringify(answer);
  });
  const changed = compareWithEarlier(await replayFolders([dir], { write: false }), earlier);
  assert.equal(changed.changed.length, 1);
  assert.equal(changed.changed[0].run, "healthcare run 1");
  const md = renderComparison(changed, earlier);
  assert.match(md, /1 of 1 run replayed differently from the earlier replay/);
  assert.match(md, /- before: healthcare: same result/);
  assert.match(md, /- now: healthcare: Confidence: /);

  const none = compareWithEarlier(await replayFolders([dir], { write: false }), tmp());
  assert.deepEqual(none.missing, ["2099-01-01"]);
});

test("the command prints each summary and writes it to --out; bad use is refused", async () => {
  const dir = await scorecard(good(), "2099-02-02");
  const out = tmp();
  const run = (...args) => spawnSync(process.execPath, [join(ROOT, "scripts/eval/replay.js"), ...args], { encoding: "utf8" });
  const ok = run(dir, "--out", out);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /# Replay of scorecard 2099-02-02/);
  assert.match(readFileSync(join(out, "replay-2099-02-02.md"), "utf8"), /same result/);
  assert.equal(run("1999-01-01", "--out", out).status, 1);
  assert.equal(run().status, 2);
  const compared = run(dir, "--compare", out);
  assert.equal(compared.status, 0, compared.stderr);
  assert.match(compared.stdout, /0 of 1 run replayed differently/);
  assert.equal(readdirSync(out).length, 1, "--compare alone writes nothing");
});

test("a scorecard copied into a scratch folder replays there too (the way a change is tried out)", async () => {
  const dir = await scorecard(good());
  const copy = join(tmp(), "2099-03-03");
  mkdirSync(copy);
  cpSync(dir, copy, { recursive: true });
  const results = await replayFolders([copy], { write: false });
  assert.equal(results[0].folder, "2099-03-03");
  assert.deepEqual(statuses(results[0].replay), ["same", "same"]);
});
