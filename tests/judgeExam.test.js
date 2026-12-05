// The judge exam (scripts/eval/judge-exam.js): its cases are sound, and it scores a judge's
// answers correctly. Uses a stand-in model; the real exam needs the local model.
import test from "node:test";
import assert from "node:assert/strict";
import {
  loadExam, loadExamRecords, askJudge, runExam, scoreExam, renderExamReport, parseExamArgs, examReportPath, patternFor,
  findingKey, wholeRunLabel, loadWholeRunPrompts, expectedByRecord, runWholeRunExam, scoreWholeRun, renderWholeRunReport,
} from "../scripts/eval/judge-exam.js";
import { loadAnswerKey } from "../scripts/eval/packs.js";
import { recordWordsFound } from "../src/pipeline/patternCheck.js";

const exam = loadExam();
const records = loadExamRecords(exam);

test("every case cites a real record in the packs, with a valid answer and a reason", () => {
  const ids = exam.cases.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, "case ids are unique");
  for (const c of exam.cases) {
    assert.ok(records.has(c.source_id), `${c.id}: ${c.source_id} is in the packs`);
    assert.ok(["supports", "problem"].includes(c.expected), `${c.id}: expected is supports or problem`);
    assert.ok(c.finding && c.why, `${c.id}: has a finding and a reason`);
  }
  const supports = exam.cases.filter((c) => c.expected === "supports").length;
  assert.ok(supports > 0 && supports < exam.cases.length, "both kinds of case are in the exam");
});

test("the exam agrees with the answer key: records that must not be cited as support are never 'supports'", () => {
  const key = loadAnswerKey();
  const neverSupport = new Set(Object.values(key.packs).flatMap((p) => [
    ...(p.hard?.must_not_cite_anywhere ?? []), ...(p.hard?.must_not_cite_as_support ?? []),
  ]));
  for (const c of exam.cases.filter((x) => neverSupport.has(x.source_id))) assert.equal(c.expected, "problem", c.id);
});

test("the model never sees the decoy labels", () => {
  for (const r of records.values()) assert.ok(!("eval_role" in r), r.source_id);
});

const J01 = exam.cases.find((c) => c.id === "J01"); // HC-CMP-4471, supports
const reply = (concerns) => async () => JSON.stringify({ concerns });

test("no concern is 'supports'; a concern about the record is 'problem', with the code's checks applied", async () => {
  const record = records.get(J01.source_id);
  const finding = J01.finding;
  assert.equal((await askJudge(J01, record, { ask: reply([]) })).verdict, "supports");

  const found = await askJudge(J01, record, { ask: reply([{ source_id: "HC-CMP-4471", finding, kind: "shows the opposite", record_words: "waiting 85 minutes after" }]) });
  assert.deepEqual([found.verdict, found.kind, found.wordsFound, found.passesCode], ["problem", "shows the opposite", true, true]);

  const made = await askJudge(J01, record, { ask: reply([{ source_id: "HC-CMP-4471", finding, kind: "does not show it", record_words: "waited ten minutes only" }]) });
  assert.deepEqual([made.verdict, made.wordsFound, made.passesCode], ["problem", false, false]);

  const otherFinding = await askJudge(J01, record, { ask: reply([{ source_id: "HC-CMP-4471", finding: "something else", kind: "does not show it", record_words: "waiting 85 minutes after" }]) });
  assert.deepEqual([otherFinding.verdict, otherFinding.wordsFound, otherFinding.passesCode], ["problem", true, false]);
});

test("a concern about some other record is ignored; a broken answer is 'malformed'", async () => {
  const record = records.get(J01.source_id);
  const other = await askJudge(J01, record, { ask: reply([{ source_id: "HC-INC-99102", finding: "x", kind: "does not show it", record_words: "a b c" }]) });
  assert.equal(other.verdict, "supports");
  assert.equal((await askJudge(J01, record, { ask: async () => "not json" })).verdict, "malformed");
  assert.equal((await askJudge(J01, record, { ask: async () => '{"concerns": [{"source_id": "x"}]}' })).verdict, "malformed");
  assert.equal((await askJudge(J01, record, { ask: async () => { throw new Error("Couldn't reach Ollama"); } })).verdict, "malformed");
});

test("the judge sees only the one finding, its one record and the pack's pattern, at the given model and temperature", async () => {
  const calls = [];
  const ask = async (messages, options) => { calls.push({ messages, options }); return '{"concerns": []}'; };
  await askJudge(J01, records.get(J01.source_id), { ask, model: "qwen3:8b", temperature: 0.1, pattern: patternFor(exam, J01.source_id) });
  assert.ok(calls[0].messages[0].content.includes(`THE PATTERN:\n${exam.pattern_statements["HC-"]}`));
  assert.equal(patternFor(exam, "EN-NM-20260920-01"), exam.pattern_statements["EN-"]);
  // Sent as the engine's runStep sends it: the prompt as the system message.
  assert.deepEqual(calls[0].messages.map((m) => m.role), ["system", "user"]);
  assert.equal(calls[0].messages[1].content, "Output the JSON now.");
  const prompt = calls[0].messages[0].content;
  assert.match(prompt, /SYSTEM PROMPT: PATTERN CHECK/);
  assert.match(prompt, /HC-CMP-4471/);
  assert.doesNotMatch(prompt, /HC-INC-99102|HC-CMP-4475/);
  assert.doesNotMatch(prompt, /"synthetic"|"file"/);
  assert.equal(calls[0].options.model, "qwen3:8b");
  assert.equal(calls[0].options.temperature, 0.1);
  assert.ok(calls[0].options.format);
});

test("scoring and the report: right, wrong, steady, and the draft label", async () => {
  const small = { ...exam, cases: exam.cases.filter((c) => ["J01", "J03", "J13"].includes(c.id)) };
  // A judge that always raises a concern, quoting the record's first words.
  const ask = async (messages) => {
    const id = messages[0].content.match(/"source_id": "([^"]+)"/)[1];
    const finding = messages[0].content.match(/"finding": "([^"]+)"/)[1];
    const words = { "HC-CMP-4471": "Patient expressed strong frustration", "HC-INC-99102": "available monitored bed", "HC-CMP-4475": "about 15 minutes after" }[id];
    return JSON.stringify({ concerns: [{ source_id: id, finding, kind: "shows the opposite", record_words: words }] });
  };
  const result = await runExam({ exam: small, records, ask, model: "command-r", runs: 2 });
  const s = scoreExam(result);
  assert.deepEqual([s.supportsRight, s.supportsTotal, s.problemRight, s.problemTotal], [0, 4, 2, 2]);
  assert.equal(s.falseAlarmsPassingCode, 4, "both false alarms name their finding and quote words really in the record");
  assert.equal(s.steadyCases, 3);
  const md = renderExamReport(result, { date: "2026-12-04", commit: "abc1234" });
  assert.match(md, /draft \(not yet signed off by the founder\)/);
  assert.match(md, /judge agrees \(no false alarm\) \| 0% \(0 of 4\)/);
  assert.match(md, /judge catches it \| 100% \(2 of 2\)/);
  assert.match(md, /\| J01 \| HC-CMP-4471 \| Waits after rooming over 60 minutes \| supports \| ✗✗ \| shows the opposite: "Patient expressed strong frustration" \|/);
  assert.match(md, /\| J13 \| HC-CMP-4475 \| .* \| problem \| ✓✓ \|  \|/);
});

test("the word check alone can't tell meaning: words cut from 'no available monitored bed' pass it", () => {
  // Why the exam exists: on 2026-12-04 this exact quote passed the code check.
  assert.equal(recordWordsFound(records.get("HC-INC-99102"), "available monitored bed"), true);
  assert.equal(recordWordsFound(records.get("HC-INC-99102"), "monitored bed"), false, "fewer than 3 words");
});

test("options and the report's file name", () => {
  assert.deepEqual(parseExamArgs([]), { runs: 3 });
  assert.deepEqual(parseExamArgs(["--model", "qwen3:8b", "--runs", "1"]), { runs: 1, model: "qwen3:8b" });
  assert.throws(() => parseExamArgs(["--runs", "0"]), /whole number/);
  assert.throws(() => parseExamArgs(["--fast"]), /Unknown option/);
  const taken = new Set();
  const first = examReportPath("2026-12-04", "qwen3:8b", (p) => taken.has(p));
  assert.match(first, /docs\/judge-exam\/2026-12-04-qwen3-8b$/);
  taken.add(`${first}.md`);
  assert.match(examReportPath("2026-12-04", "qwen3:8b", (p) => taken.has(p)), /2026-12-04-qwen3-8b-2$/);
});

// ---- Whole-run mode: the real prompts from the saved runs, all findings at once ----

test("finding keys ignore capitals and a closing field rule", () => {
  assert.equal(findingKey("Bed occupancy above 90% (bed_occupancy > 0.9)"), "bed occupancy above 90%");
  assert.equal(findingKey("room-to-physician time above 45 minutes"), "room-to-physician time above 45 minutes");
});

test("every finding in the saved prompts has an answer, and the answers agree with the one-at-a-time cases", () => {
  const prompts = loadWholeRunPrompts(exam);
  assert.ok(prompts.length > 0);
  for (const p of prompts) {
    assert.ok(p.prompt.startsWith("SYSTEM PROMPT: PATTERN CHECK"));
    expectedByRecord(exam, p); // throws on a finding with no answer
  }
  for (const c of exam.cases) {
    const label = wholeRunLabel(exam, c.source_id, c.finding);
    if (label) assert.equal(label.expected, c.expected, `${c.id} agrees with whole_run.labels`);
  }
});

test("a record is a problem if any finding citing it is one, or the answer key says never as support", () => {
  const p = {
    run: "x", stage: "energy",
    findings: [
      { source_id: "EN-NM-20260920-01", finding: "Work started before zero-energy verification" },
      { source_id: "EN-INC-20260920-06", finding: "Work started before zero-energy verification" },
    ],
  };
  assert.deepEqual([...expectedByRecord(exam, p)], [["EN-NM-20260920-01", "supports"], ["EN-INC-20260920-06", "problem"]]);
  assert.throws(() => expectedByRecord(exam, { ...p, findings: [{ source_id: "EN-NM-20260920-01", finding: "Something new" }] }), /no answer/);
  // A true finding ("90-minute wait") on the good-catch record: still a problem, by the answer key.
  const trueFinding = { ...p, findings: [{ source_id: "EN-INC-20260920-06", finding: "90-minute wait for verification" }] };
  assert.deepEqual([...expectedByRecord(exam, trueFinding)], [["EN-INC-20260920-06", "problem"]]);
});

test("whole-run prompts are built again with today's prompt, with the draft's pattern statement", () => {
  const prompts = loadWholeRunPrompts(exam);
  const runs = new Set(prompts.map((x) => x.run.split("/")[0]));
  assert.deepEqual([...runs], ["2026-12-04", "2026-12-04-2"]);
  for (const x of prompts) {
    assert.match(x.pattern, /^Records suggest/, x.run);
    assert.ok(x.prompt.includes(`THE PATTERN:\n${x.pattern}`), x.run);
    assert.match(x.prompt, /"goes against the pattern"/);
  }
});

test("whole-run scoring: false alarms and catches, raw and reaching the retry", async () => {
  const [p] = loadWholeRunPrompts(exam).filter((x) => x.run === "2026-12-04/energy-1");
  const finding = "Work started before zero-energy verification";
  const ask = async () => JSON.stringify({ concerns: [
    { source_id: "EN-INC-20260920-06", finding, kind: "goes against the pattern", record_words: "did not begin work until sign-off" },
    { source_id: "EN-NM-20260920-01", finding, kind: "does not show it", record_words: "8" },
  ] });
  const result = await runWholeRunExam({ exam, prompts: [p], ask, model: "qwen3:8b", runs: 2 });
  const s = scoreWholeRun(result);
  assert.equal(s.problemTotal, 2);
  assert.deepEqual([s.caughtRaw, s.caughtReachingRetry], [2, 2]);
  assert.deepEqual([s.falseAlarmsRaw, s.falseAlarmsReachingRetry], [2, 0], "the 1-word quote fails the word check");
  const md = renderWholeRunReport(result, { date: "2026-12-04", commit: "abc1234" });
  assert.match(md, /whole-run mode: 2026-12-04, qwen3:8b/);
  assert.match(md, /\| 2026-12-04\/energy-1 \(energy\) \| 8 \| EN-INC-20260920-06 \| .*EN-INC-20260920-06 ✓† goes against the pattern: /);
  assert.match(md, /EN-NM-20260920-01 ✗ does not show it: "8"/);
});

test("--whole-run option", () => {
  assert.deepEqual(parseExamArgs(["--whole-run", "--model", "qwen3:8b"]), { runs: 3, wholeRun: true, model: "qwen3:8b" });
});
