// Part B of the scorecard tools: each run file also keeps the whole exchange with the model
// (`exchanges`, at the top level), and the web build does not publish it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runEvaluation } from "../scripts/evaluate.js";
import { exchangeRecorder, stepOfMessages } from "../scripts/eval/exchanges.js";
import { ReplyTooLongError } from "../src/model.js";
import { labelThread } from "../web/retry-labels.js";
import { ROOT, fixtureSteps, replayAsk } from "./helpers.js";
import { SIGNALS_CONFIG } from "../src/config.js";
// These tests were recorded before the review card was built in code by default (2026-12-05), so they
// keep the model-written card. The code-built card has its own tests: tests/codeReviewCard.test.js.
SIGNALS_CONFIG.codeReviewCard = false;

// The same answers tests/evaluate.test.js uses: the pack (four steps), then the update file (six).
const pack = () => { const s = fixtureSteps("rooming", 0); return [s.pattern, s.analysis, s.options, s.card]; };
const update = () => { const s = fixtureSteps("rooming", 1); return [s.pattern, s.pattern, s.analysis, s.options, s.options, s.card]; };

async function evaluate(answers) {
  const replay = replayAsk(answers);
  const outDir = mkdtempSync(join(tmpdir(), "threadline-exchanges-"));
  await runEvaluation({
    packs: ["healthcare"], runs: 1, ask: replay.ask, outDir, checkOllama: async () => {},
    now: new Date("2026-11-04T12:00:00"), gitCommit: "abc1234",
  });
  return { replay, record: JSON.parse(readFileSync(join(outDir, "runs", "healthcare-1.json"), "utf8")) };
}

test("a run file has a top-level exchanges list: step, attempt, messages sent, raw answer, settings", async () => {
  const { replay, record } = await evaluate([...pack(), ...update()]);
  assert.ok(Array.isArray(record.exchanges));
  assert.deepEqual(Object.keys(record).sort(), ["exchanges", "pack", "run", "stages", "threads"]);
  assert.equal(record.exchanges.length, 10);
  // In the update, the fixture's first answer for the pattern and for the card are wrong, so each is asked twice.
  assert.deepEqual(record.exchanges.map((e) => [e.stage, e.step, e.attempt]), [
    ["healthcare", "pattern", 1], ["healthcare", "analysis", 1], ["healthcare", "options", 1], ["healthcare", "reviewCard", 1],
    ["healthcare_update", "pattern", 1], ["healthcare_update", "pattern", 2], ["healthcare_update", "analysis", 1],
    ["healthcare_update", "options", 1], ["healthcare_update", "reviewCard", 1], ["healthcare_update", "reviewCard", 2],
  ]);
  for (const e of record.exchanges) {
    assert.deepEqual(Object.keys(e).sort(), ["answer", "attempt", "messages", "settings", "stage", "step"]);
    assert.equal(e.settings.model, "qwen3:8b"); // the default model (src/config.js) since 2026-12-04
    assert.equal(typeof e.settings.temperature, "number");
    assert.equal(typeof e.settings.format, "object");
  }
  // Exactly what was sent, and exactly what came back.
  assert.deepEqual(record.exchanges.map((e) => e.messages), replay.calls);
  assert.deepEqual(record.exchanges.map((e) => e.answer), [...pack(), ...update()].map((a) => JSON.stringify(a)));
});

test("exchanges are not inside threads or the stages", async () => {
  const { record } = await evaluate([...pack(), ...update()]);
  assert.ok(!JSON.stringify(record.threads).includes("exchanges"));
  assert.ok(!JSON.stringify(record.stages).includes("exchanges"));
});

test("a retry is attempt 2 with the first answer and the problems in its messages; attempt 1 is not changed by it", async () => {
  const { record } = await evaluate(["this is not JSON", ...pack(), ...update()]);
  const [first, second] = record.exchanges;
  assert.deepEqual([first.step, first.attempt, second.step, second.attempt], ["pattern", 1, "pattern", 2]);
  assert.equal(first.answer, "this is not JSON");
  assert.equal(first.messages.length, 2);
  assert.equal(second.messages.length, 4);
  assert.equal(second.messages[2].role, "assistant");
  assert.equal(second.messages[2].content, "this is not JSON");
  assert.match(second.messages[3].content, /Your answer had these problems/);
  assert.equal(record.exchanges[2].attempt, 1, "the next step starts again at attempt 1");
});

test("a call that fails is saved with its error, and the error still stops the stage", async () => {
  const { record } = await evaluate([new Error("model stalled")]);
  assert.equal(record.exchanges.length, 1);
  assert.equal(record.exchanges[0].answer, null);
  assert.deepEqual(record.exchanges[0].error, { kind: "Error", message: "model stalled" });
  assert.match(record.stages[0].error, /model stalled/);
});

test("the recorder hands the real ask exactly what it was given and returns exactly its answer", async () => {
  const seen = [];
  const real = async (messages, settings) => { seen.push({ messages, settings }); return "the raw answer"; };
  const recorder = exchangeRecorder();
  const ask = recorder.wrap(real, "energy");
  const messages = [{ role: "system", content: "SYSTEM PROMPT: SYSTEM ANALYSIS\n..." }, { role: "user", content: "Output the JSON now." }];
  const settings = { model: "m", temperature: 0.2, format: { type: "object" } };
  assert.equal(await ask(messages, settings), "the raw answer");
  assert.equal(seen[0].messages, messages);
  assert.equal(seen[0].settings, settings);
  messages.push({ role: "assistant", content: "later" });
  assert.equal(recorder.exchanges[0].messages.length, 2, "saved as a copy, taken when it was sent");
  assert.equal(recorder.exchanges[0].step, "analysis");
});

test("a reply that ran on keeps its limit and last words; a prompt it does not know has step null", async () => {
  const recorder = exchangeRecorder();
  const ask = recorder.wrap(async () => { throw new ReplyTooLongError(8192, "and then"); }, "energy");
  const messages = [{ role: "system", content: "something else" }, { role: "user", content: "Output the JSON now." }];
  await assert.rejects(ask(messages, { model: "m" }), ReplyTooLongError);
  const [e] = recorder.exchanges;
  assert.equal(e.step, null);
  assert.equal(e.answer, null);
  assert.deepEqual(e.error, { kind: "ReplyTooLongError", message: new ReplyTooLongError(8192, "and then").message, limit: 8192, tail: "and then" });
  assert.equal(stepOfMessages([{ content: "SYSTEM PROMPT: REVIEW CARD ..." }]), "reviewCard");
});

// ---- the web build publishes only threads ----

test("the web build's transform of a docs/eval run file keeps only threads (vite.config.js, read as text)", () => {
  const text = readFileSync(join(ROOT, "vite.config.js"), "utf8");
  const block = text.slice(text.indexOf('file.startsWith(at("docs/eval/"))')).split("return null;")[0];
  assert.match(block, /JSON\.stringify\(\{ threads: /);
  assert.doesNotMatch(block, /exchanges|\.\.\.JSON\.parse|stages/);
});

// The real plugin, when vite is installed (CI runs the tests without installing packages).
const viteConfig = await import("../vite.config.js").then((m) => m.default, () => null);

test("the real web-build plugin publishes a run file with exchanges as threads only", { skip: !viteConfig && "vite is not installed here" }, async () => {
  const { record } = await evaluate([...pack(), ...update()]);
  assert.ok(record.exchanges.length > 0 && record.stages.length > 0);
  const plugin = viteConfig({ mode: "production" }).plugins.find((p) => p.name === "threadline-web-without-engine");
  const published = JSON.parse(plugin.transform(JSON.stringify(record), join(ROOT, "docs", "eval", "2099-01-01", "runs", "healthcare-1.json")).code);
  assert.deepEqual(Object.keys(published), ["threads"]);
  assert.deepEqual(published.threads, record.threads.map(labelThread));
  assert.ok(!JSON.stringify(published).includes('"exchanges"'));
  // A raw answer must not leak in through the threads either.
  for (const e of record.exchanges) assert.ok(!JSON.stringify(published).includes(e.messages[0].content.slice(0, 200)));
});
