// pipeline.js — the four Signals prompts, run in order, with a code check after each.
//
//   Prompt 1 (pattern) → Prompt 2 (analysis) → evidence selection (code) →
//   Prompt 3 (options) → Prompt 4 (review card)
//
// Each prompt goes through runStep() in llm.js (schema, source guard, name/behaviour
// scan, one retry). The checks here then enforce the spec's rules in code, rather than
// trusting the model, and log every change they make:
//   • pattern type, domain and location come from the trigger that fired
//   • pattern confidence can't exceed what the cited evidence supports
//   • graph edges must join real nodes; labels are at most 6 words
//   • options need a "Learn more" option; no evidence → "None" + "No library evidence"
//   • recommendation confidence ≤ pattern confidence, and Low when there's no evidence
//   • the card begins "Threadline noticed", stays within 80 words, and shows the real
//     record count and pattern confidence
//   • every supporting finding is checked against the record it cites (a quote from its
//     text, or its field values, and the numbers in the finding's wording), and the
//     policy-practice gap's quote against the policy (src/verify.js). What still can't be
//     verified after the retry is removed and logged; a tally goes in meta.verification.
//   • what the wording means (src/wording.js): a finding its own quote contradicts, or a time
//     of day used as a length of time, gets the retry, then is removed or replaced; a cause
//     stated as fact, or one record written up as many, is flagged and shown (no retry); a
//     pressure-map role its records don't name is relabelled Inferred. Tally in
//     meta.verification.meaning.
//
// Nothing here changes a Thread's status or applies anything: it only drafts.
//
// The code is in src/pipeline/: steps.js lists the steps in order, run.js has the one loop that
// runs them, and each step is described in one file (pattern.js, analysis.js, evidence.js,
// options.js, reviewCard.js, finish.js). This file keeps the names other files import.

export { runPipeline } from "./pipeline/run.js";
export { learnMoreProblem, selectEvidence, cardWordCount } from "./pipeline/helpers.js";
