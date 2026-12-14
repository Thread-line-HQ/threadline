// The checks under a gap analysis (review of 2026-12-05). A finding the model writes as a
// numbered item with the requirement and the evidence as bullets under it is ONE claim
// citing both sides; it used to be split per bullet, so every requirement bullet was
// marked "Unsupported: no Observed evidence cited" while its evidence sat right below it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { splitClaims, unsupportedGapClaims, citationEvidence, matchHouseRules } from "../src/passages.js";

// Passages 1-2 come from a policy, 3-5 from logs.
const numbers = { 1: { docId: "pol" }, 2: { docId: "pol" }, 3: { docId: "log" }, 4: { docId: "log" }, 5: { docId: "log" } };
const trustOf = (id) => ({ pol: "Authoritative", log: "Observed" })[id];

const NESTED = [
  "**Deviation from policy**",
  "",
  "1. **Weekend waits**  ",
  "   - **Requirement**: Patients are seen within 60 minutes [1].  ",
  "   - **Observed**: Waits reached 399 minutes on Sunday [3][4].  ",
  "   - **Trigger**: Weekend staffing.  ",
  "",
  "2. **Escalation not called**",
  "",
  "   - **Requirement**: Escalate after 90 minutes [2].",
  "   - **Observed**: No escalation was logged [5].",
].join("\n");

test("a numbered finding with nested bullets is one claim", () => {
  const claims = splitClaims(NESTED);
  assert.equal(claims.length, 2);
  assert.match(claims[0], /^1\. \*\*Weekend waits[\s\S]*\[1\][\s\S]*\[3\]\[4\][\s\S]*Weekend staffing\./);
  assert.match(claims[1], /^2\. \*\*Escalation not called[\s\S]*\[2\][\s\S]*\[5\]/); // a blank line before the bullets
});

test("nested requirement and evidence are not marked unsupported", () => {
  assert.deepEqual(unsupportedGapClaims(NESTED, numbers, trustOf), []);
  assert.deepEqual(citationEvidence(NESTED, numbers, trustOf), { Authoritative: 2, Observed: 3, Experiential: 0, Unlabelled: 0 });
});

test("a finding that cites only the policy is still marked unsupported", () => {
  const reply = [
    "1. **Weekend waits**",
    "   - **Requirement**: Patients are seen within 60 minutes [1].",
    "   - **Observed**: Waits were long on weekends.",
    "2. **Escalation**",
    "   - **Requirement**: Escalate after 90 minutes [2].",
    "   - **Observed**: Escalation was late [5].",
  ].join("\n");
  const problems = unsupportedGapClaims(reply, numbers, trustOf);
  assert.equal(problems.length, 1);
  assert.match(problems[0].claim, /^1\. \*\*Weekend waits/);
  assert.equal(problems[0].missing, "Observed");
});

test("flat list items and paragraphs are still separate claims", () => {
  const reply = [
    "Practice differs from policy in two ways.",
    "",
    "- Policy requires review within 60 minutes [1].",
    "- The log shows 120 minutes [3].",
    "",
    "Overall, staffing explains most of it [4].",
  ].join("\n");
  const claims = splitClaims(reply);
  assert.deepEqual(claims, [
    "- Policy requires review within 60 minutes [1].",
    "- The log shows 120 minutes [3].",
    "Overall, staffing explains most of it [4].",
  ]);
  assert.equal(unsupportedGapClaims(reply, numbers, trustOf).length, 1); // the flat policy bullet stands alone
});

test("a list after a paragraph starts a new claim, even when indented", () => {
  const reply = "The policy says one thing [1].\n  - The log says another [3].";
  assert.equal(splitClaims(reply).length, 2);
});

test("'no gap' statements and bare citation lines are still left alone", () => {
  const reply = [
    "1. **Triage**",
    "   - **Requirement**: Triage within 15 minutes [1].",
    "   - No deviation was detected.",
    "",
    "[2] [3]",
  ].join("\n");
  assert.deepEqual(unsupportedGapClaims(reply, numbers, trustOf), []);
  assert.equal(splitClaims(reply).length, 1);
});

test("house rules match a nested finding as a whole", () => {
  const passages = { 1: "Escalate to the charge nurse after 90 minutes.", 5: "No escalation logged during the surge." };
  const rules = [{ pattern: "escalation surge", action: "Classified as: missed escalation" }];
  const reply = "1. **Escalation**\n   - **Requirement**: as written [1].\n   - **Observed**: as logged [5].";
  const matches = matchHouseRules(reply, rules, (n) => passages[n] ?? "");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].action, "Classified as: missed escalation");
});
