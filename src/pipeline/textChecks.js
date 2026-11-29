// textChecks.js — the checks on the model's free text (a field, or one item of a list) that more
// than one step uses: the figures in it must be in the records the step was given, and a time of
// day may not be used as a length of time. Moved here unchanged from the old runPipeline.

import { claimNumberProblems } from "../verify.js";
import { clockAsWaitProblem } from "../wording.js";

// Which fields and lists those checks look at.
export const VIGNETTE_PARTS = ["situation", "what_appears_to_happen", "observed_effects"];
export const GAP_LINES = ["what_policy_expects", "what_records_suggest"];

// The analysis claims checked against their records: contributing conditions and the pressure map.
export const CLAIM_LISTS = [["contributing_conditions", (c) => [c.condition]], ["pressure_map", (p) => [p.pressure_carried, p.shifting_to]]];

// The rest of the text that describes the records (pattern statement, vignette, "evidence that
// does not fit", compounding factors, the policy gap's wording): numbers must be in the records
// given to that step. After the retry, a field is replaced by a plain line, a list item removed.
// (Options, other explanations and open questions are proposals and questions, not claims.)
export const PLAIN = "The drafted wording mentioned figures that aren't in the records, so the wording was removed.";
const PLAIN_TIME = "The drafted wording used a time of day as a length of time, so the wording was removed.";

export function makeTextChecks({ thresholds, byReference, labelsFor, verification, meaning }) {
  const wording = verification.wording;
  // The wording check's wrong-fact problems on each answer checked, per step (the first answers'
  // counts add up to meaning.asked, to see how often the retry is spent on them).
  const meaningPerAnswer = {};
  let meaningStep = null;
  const startAnswer = (stepName) => { meaningStep = stepName; (meaningPerAnswer[stepName] ??= []).push(0); return []; };
  const countMeaning = (n) => { if (n && meaningStep) meaningPerAnswer[meaningStep][meaningPerAnswer[meaningStep].length - 1] += n; };
  const fieldIssues = (field, holder, key, records, fallback) => {
    const problems = claimNumberProblems(holder[key] ?? "", records, thresholds, { where: "this Thread's records", byReference, labels: labelsFor(records) });
    const clock = clockAsWaitProblem(holder[key] ?? "");
    countMeaning(clock ? 1 : 0);
    if (problems.length === 0 && !clock) return [];
    const problem = `${field}: ${[...problems, ...(clock ? [clock] : [])].join(" ")}`;
    return [{
      problem,
      remove: () => {
        wording.replaced.push({ field, text: holder[key], problem });
        if (clock) meaning.contradictions.push({ where: field, text: holder[key], kind: "time of day as a length of time", problem });
        holder[key] = typeof fallback === "function" ? fallback() : (fallback === PLAIN && problems.length === 0 ? PLAIN_TIME : fallback);
        return `${field}: unverified, replaced with a plain line`;
      },
    }];
  };
  const itemIssues = (list, holder, records) => holder[list].flatMap((text) => {
    const problems = claimNumberProblems(text, records, thresholds, { where: "this Thread's records", byReference, labels: labelsFor(records) });
    const clock = clockAsWaitProblem(text);
    countMeaning(clock ? 1 : 0);
    if (problems.length === 0 && !clock) return [];
    const problem = `${list}: ${[...problems, ...(clock ? [clock] : [])].join(" ")}`;
    return [{
      problem,
      remove: () => {
        holder[list].splice(holder[list].indexOf(text), 1);
        wording.removed.push({ list, text, problem });
        if (clock) meaning.contradictions.push({ where: list, text, kind: "time of day as a length of time", problem });
        return `${list}: "${text}": unverified, removed`;
      },
    }];
  });
  return { wording, meaningPerAnswer, startAnswer, countMeaning, fieldIssues, itemIssues };
}
