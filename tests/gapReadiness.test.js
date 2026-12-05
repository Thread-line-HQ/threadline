// Getting started with Find gaps, and saying how much of the sources an answer saw
// (review of 2026-12-05, with public spreadsheets: 7 of 8 files got no source type, so
// Find gaps stayed hidden; the "policy" was a README; the model saw 0.3% of a large log).
import { test } from "node:test";
import assert from "node:assert/strict";
import { gapReadiness, coverageNote, guessTrustLabel } from "../src/passages.js";

const doc = (name, trustLabel, text = "") => ({ name, trustLabel, text });

test("spreadsheets and data files are guessed as Observed", () => {
  assert.equal(guessTrustLabel("Service Disruptions (Daily).xlsx", "Sheet \"Raw\"\n\nDate: 2026-11-29; Notes: none"), "Observed");
  assert.equal(guessTrustLabel("weekly_context.csv", "week,comments\n49,steady"), "Observed"); // "comments" is a column name
  assert.equal(guessTrustLabel("ER Wait Times Tracker (5-Min Log).xlsx"), "Observed");
  assert.equal(guessTrustLabel("readings.json"), "Observed");
});

test("a file name still wins over the data-file rule", () => {
  assert.equal(guessTrustLabel("Escalation policy.xlsx"), "Authoritative");
  assert.equal(guessTrustLabel("Staff survey results.csv"), "Experiential");
});

test("other files are guessed as before: name first, then the opening text, else no guess", () => {
  assert.equal(guessTrustLabel("Triage_SOP_v3.pdf"), "Authoritative");
  assert.equal(guessTrustLabel("Night shift handover.docx"), "Observed");
  assert.equal(guessTrustLabel("Notes.docx"), "Experiential");
  assert.equal(guessTrustLabel("Untitled.docx", "Document ID: POL-12. Escalation"), "Authoritative");
  assert.equal(guessTrustLabel("README & Data Dictionary.docx", "This dataset joins data streams."), null);
});

test("gapReadiness: ready with one Authoritative and one Observed source", () => {
  const r = gapReadiness([doc("Escalation policy.pdf", "Authoritative", "Policy: escalate"), doc("log.csv", "Observed")]);
  assert.deepEqual(r, { state: "ready", unlabelled: [], doubtful: [] });
});

test("gapReadiness: says which sources have no type, and what's missing", () => {
  assert.equal(gapReadiness([]).state, "none");
  const unlabelled = gapReadiness([doc("a.docx", null), doc("log.csv", "Observed")]);
  assert.equal(unlabelled.state, "needs-labels");
  assert.deepEqual(unlabelled.unlabelled, ["a.docx"]);
  assert.equal(gapReadiness([doc("log.csv", "Observed")]).state, "needs-policy");
  assert.equal(gapReadiness([doc("SOP.pdf", "Authoritative", "Procedure")]).state, "needs-records");
  assert.equal(gapReadiness([doc("x.docx", "Experiential"), doc("log.csv", "Observed")]).state, "needs-policy");
});

test("gapReadiness: an Authoritative source that doesn't read like a policy is doubtful", () => {
  const r = gapReadiness([
    doc("README & Data Dictionary.docx", "Authoritative", "This dataset joins data streams at different cadences."),
    doc("Escalation.docx", "Authoritative", "Purpose\n\nThis procedure sets out when to escalate."),
    doc("log.csv", "Observed"),
  ]);
  assert.equal(r.state, "ready");
  assert.deepEqual(r.doubtful, ["README & Data Dictionary.docx"]);
});

test("coverageNote: only when the answer saw part of the sources", () => {
  assert.equal(coverageNote({ shown: 40, total: 40 }), null);
  assert.equal(coverageNote(undefined), null);
  assert.equal(coverageNote({ shown: 0, total: 0 }), null);
  assert.equal(
    coverageNote({ shown: 62, total: 20094 }),
    "This answer saw 62 of 20,094 passages from the sources (under 1%): the ones that best match the question. " +
      "It can miss patterns across a whole file, such as trends over time."
  );
  assert.match(coverageNote({ shown: 30, total: 120 }), /30 of 120 passages from the sources \(25%\)/);
});
