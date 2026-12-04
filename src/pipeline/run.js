// run.js — runs the list of steps (steps.js) with one loop, then builds the result.
//
// A step's description (see pattern.js, analysis.js, evidence.js, options.js, reviewCard.js and
// finish.js) has these parts:
//   name          the step's name. For a step that asks the model it is also the name of its
//                 answer format (in the schemas) and of its temperature (in the config); it is
//                 what the progress callback (onStep) is told.
//   schema        the answer format the model's answer must follow
//   prompt()      builds the prompt
//   sourceIds()   the record ids the answer may cite (and evidenceIds(), the evidence ids)
//   checks(answer)  the code checks: a problem sends the answer back once (runStep, src/llm.js);
//                 one still there after the retry stops the run
//   verify(answer)  the checks against the records: a problem sends the answer back once; one
//                 still there after the retry is removed, replaced or accepted, and logged
//   review(answer)  a second reading of the first answer (the pattern check, patternCheck.js;
//                 only when config.patternChecker is on): its concerns join the one retry
//   retry         the retry rule, in plain words
//   run()         a step that doesn't ask the model does its work here instead (the review card
//                 has one only when it is built in code: config.codeReviewCard)
//   before()      anything to do just before the step
//   after(answer) corrects the kept answer in code and returns what is handed on to the later
//                 steps (they read it from the context)
//   announce      false for a step that shows no progress line

import { safetyConditionsIn } from "../records.js";
import { makeContext } from "./context.js";
import { STEPS } from "./steps.js";

/**
 * @param {object} run
 * @param {Array}  run.windows   Triggered windows for this Thread (one, or more after updates), from findTriggeredWindows.
 * @param {Array}  run.records   All known records (flow, incidents, complaints, policies).
 * @param {object} run.rules     domain_rules.json
 * @param {Array}  run.evidenceLibrary  All items from data/evidence/
 * @param {object} run.schemas   { pattern, analysis, options, reviewCard } JSON Schemas
 * @param {object} run.config    SIGNALS_CONFIG (model, temperatures)
 * @param {Function} [run.ask]   Stand-in for the model (tests)
 * @param {(stepName: string) => void} [run.onStep]  Called as each step starts (for progress).
 * @returns {Promise<{steps, log, meta}>}
 */
export async function runPipeline({ windows, records, rules, evidenceLibrary, schemas, config, ask, onStep = () => {} }) {
  const ctx = makeContext({ windows, records, rules, evidenceLibrary, schemas, config, ask, onStep });
  await runSteps(ctx, STEPS);
  const { domain, pattern_type, location, flowRecords, qualitativeRecords, allIds, pack, verification, meaning, evidence, options, log, steps } = ctx;
  // Safety-relevant conditions code found in the records; a record that only mentions one negated
  // ("work was not started before zero-energy verification") is kept apart and never counts.
  const safety = safetyConditionsIn([...flowRecords, ...qualitativeRecords], pack, { withNegated: true });
  return {
    steps,
    log,
    meta: {
      domain, pattern_type, location,
      // Which house rules judged this run (the domain's "version" in domain_rules.json), or null.
      rules_version: pack?.version ?? null,
      windows: windows.map((w) => ({ start: w.start, end: w.end })),
      source_ids: [...allIds],
      verification,
      meaning,
      safety_conditions: safety.hits,
      safety_conditions_negated: safety.negated,
      placeholder_evidence: evidence.some((e) => e.synthetic_placeholder) &&
        options.options.some((o) => o.evidence_ids.some((id) => evidence.find((e) => e.evidence_id === id)?.synthetic_placeholder)),
    },
  };
}

/** The one loop: for each step, in order, build its description, announce it, run it, then hand its result on. */
export async function runSteps(ctx, list) {
  for (const makeStep of list) {
    const step = makeStep(ctx);
    step.before?.();
    if (step.announce !== false) ctx.onStep(step.name);
    const answer = step.run ? step.run() : await ctx.step({
      name: step.name,
      schema: ctx.schemas[step.schema],
      temperature: ctx.config.temperatures[step.name],
      prompt: step.prompt(),
      sourceIds: step.sourceIds?.(),
      evidenceIds: step.evidenceIds?.(),
      checks: step.checks,
      verify: step.verify,
      ...(step.review ? { review: step.review } : {}), // only when the pattern check is on
    });
    Object.assign(ctx, step.after?.(answer));
  }
}
