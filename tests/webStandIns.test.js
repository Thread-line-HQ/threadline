// The web build's stand-ins for src/verify.js and src/names.js (vite.config.js): the quote
// check's answers are worked out at build time (web/quote-answers.js) and must agree with the
// real check on every sample quote; Roles setup is hidden, so the names check isn't shipped.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sampleFiles, quoteAnswers, quoteCheckStandIn, answerKey } from "../web/quote-answers.js";
import { quoteProblem } from "../src/verify.js";
import { peoplesNamesIn } from "../src/names.js";
import { parseRecordFile } from "../src/records.js";
import { peoplesNamesIn as standInNames } from "../web/no-names-check.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const standIn = async (answers) =>
  import(`data:text/javascript,${encodeURIComponent(quoteCheckStandIn(answers))}`);

test("the sample files are read from web/sample-storage.js, and all exist", () => {
  const { runs, recordFiles } = sampleFiles(root);
  // web/sample-storage.js may change which samples it shows (AGENTS.md), so no fixed counts.
  assert.ok(runs.length > 0);
  assert.ok(recordFiles.length > 0);
  for (const f of [...runs, ...recordFiles]) assert.ok(existsSync(resolve(root, f)), f);
});

// If web/sample-storage.js ever lists its samples in another form, sampleFiles() could miss some,
// and their quotes would quietly drop out of the web build (never shown as checked when they
// weren't, but missing). These two tests catch that without fixing how many samples there are.
test("every sample file web/sample-storage.js names is found by sampleFiles()", () => {
  const source = readFileSync(resolve(root, "web/sample-storage.js"), "utf8");
  const named = new Set([...source.matchAll(/"\.\.\/((?:docs|data)\/[^"]+)"/g)].map((m) => m[1]));
  named.delete("data/roles.json"); // the shipped roles, not a sample record or run
  const { runs, recordFiles } = sampleFiles(root);
  assert.deepEqual([...named].sort(), [...runs, ...recordFiles].sort());
});

test("every quoted finding in the sample runs has its record among the sample files", () => {
  const { runs, recordFiles } = sampleFiles(root);
  const ids = new Set(recordFiles.flatMap((f) => parseRecordFile(basename(f), readFileSync(resolve(root, f), "utf8"))).map((r) => r.source_id));
  let quoted = 0;
  for (const file of runs) {
    for (const thread of JSON.parse(readFileSync(resolve(root, file), "utf8")).threads) {
      for (const run of thread.runs) {
        for (const e of run.steps.pattern.supporting_evidence) {
          if (!String(e.quote ?? "").trim()) continue;
          assert.ok(ids.has(e.source_id), `${file}: no sample record ${e.source_id}`);
          quoted++;
        }
      }
    }
  }
  assert.ok(quoted > 0);
});

test("the stand-in agrees with the real quote check on every sample quote", async () => {
  const answers = quoteAnswers(root);
  const { quoteProblem: lookUp } = await standIn(answers);
  const { runs, recordFiles } = sampleFiles(root);
  const records = recordFiles.flatMap((f) => parseRecordFile(basename(f), readFileSync(resolve(root, f), "utf8")));
  const byId = new Map(records.map((r) => [r.source_id, r]));
  let compared = 0;
  for (const file of runs) {
    for (const thread of JSON.parse(readFileSync(resolve(root, file), "utf8")).threads) {
      for (const run of thread.runs) {
        for (const e of run.steps.pattern.supporting_evidence) {
          const record = byId.get(e.source_id);
          const quote = String(e.quote ?? "").trim();
          if (!record || !quote) continue;
          assert.equal(lookUp(quote, record) === null, quoteProblem(quote, record) === null, `${e.source_id}: ${quote}`);
          compared++;
        }
      }
    }
  }
  assert.ok(compared > 0);
  assert.ok([...answers.values()].some(Boolean), "at least one sample quote passes");
});

test("a quote that wasn't checked at build time counts as not matching", async () => {
  const record = { source_id: "HC-CMP-4471", text: "Patient expressed strong frustration after waiting 85 minutes." };
  const { quoteProblem: lookUp } = await standIn(new Map([[answerKey("HC-CMP-4471", "Patient expressed strong frustration after waiting"), true]]));
  assert.equal(lookUp("  Patient expressed strong frustration after waiting ", record), null);
  assert.notEqual(lookUp("Patient expressed strong frustration after waiting 85 minutes", record), null);
  assert.notEqual(lookUp("Patient expressed strong frustration after waiting", { ...record, source_id: "HC-CMP-9999" }), null);
});

test("a quote the real check refused is not on the shipped list", async () => {
  const key = answerKey("HC-CMP-4471", "words that are not in the record at all");
  const source = quoteCheckStandIn(new Map([[key, false]]));
  assert.ok(!source.includes("not in the record at all"));
  const { quoteProblem: lookUp } = await standIn(new Map([[key, false]]));
  assert.notEqual(lookUp("words that are not in the record at all", { source_id: "HC-CMP-4471" }), null);
});

test("the stand-in ships answers only, not the checking logic", () => {
  const source = quoteCheckStandIn(quoteAnswers(root));
  assert.ok(!/normalize|includes\(|split\(|MIN_QUOTE_WORDS/.test(source));
});

test("the names stand-in finds no names, and the shipped roles pass the real names check", () => {
  assert.deepEqual(standInNames("Dr. Patel"), []);
  const roles = JSON.parse(readFileSync(resolve(root, "data/roles.json"), "utf8"));
  const names = [...roles.default, ...Object.values(roles.domains ?? {}).flat()].map((r) => r.name);
  assert.ok(names.length > 0);
  for (const name of names) assert.deepEqual(peoplesNamesIn(name), [], name);
});

test("the web build hides Roles setup", () => {
  const css = readFileSync(resolve(root, "web/sample.css"), "utf8");
  assert.match(css, /body\[data-sample-data\] #signals-roles-setup/);
});
