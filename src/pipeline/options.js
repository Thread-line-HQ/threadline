// options.js — step 3 of 4: options and a recommendation (Prompt 3).
//
//   prompt        buildOptionsPrompt (src/prompts/options.js), given the pattern's confidence,
//                 the analysis and the evidence picked for it
//   answer format schemas.options (src/schemas/options.json)
//   code checks   a "Learn more" option; a possible pressure transfer on every option; the leading
//                 option must be one of the options; no monitoring of individuals
//                 (retry, then the run stops)
//   checked against the answer itself
//                 a "Learn more" option must describe gathering information (only when switched on
//                 in config; retry, then relabelled "Process adjustment")
//   hands on      the options as kept (rationale shortened, evidence rules applied)
//
// Moved here unchanged from the old runPipeline.

import { buildOptionsPrompt } from "../prompts/options.js";
import { enforceEvidenceRules, forEvidencePrompt, individualMonitoringProblems, learnMoreProblem } from "./helpers.js";

export function optionsStep(ctx) {
  const { config, schemas, pattern, analysis, evidence, allIds, verification, note } = ctx;

  // "Learn more" options must gather information (only when config.learnMoreCheck is on): the
  // description must use one of config.learnMoreWords. After the retry, one that doesn't is
  // relabelled "Process adjustment", its honest type.
  const gathers = (text) => (config.learnMoreWords ?? []).some((w) =>
    new RegExp(`\\b${w.replace(/\s+/g, "\\s+")}`, "i").test(text));
  const verifyLearnMore = (o) => !config.learnMoreCheck ? [] : o.options
    .filter((x) => x.type === "Learn more" && !gathers(x.description))
    .map((x) => ({
      problem: `Option ${x.option_id} is typed "Learn more" but its description doesn't gather information ` +
        "(for example: track, review, observe, ask, huddle, collect, measure). Make it gather information first, " +
        'or give it its real type and add a genuine "Learn more" option.',
      remove: () => {
        x.type = "Process adjustment";
        verification.learn_more = "relabelled";
        return `${x.option_id}: type "Learn more" → "Process adjustment" (its description doesn't gather information)`;
      },
    }));

  // Prompt 3 rule 4: the recommendation's rationale is two sentences or fewer. Code keeps the
  // first two straight away, without a retry (issue 13, founder 2026-11-24: the retry was asked in
  // about half the runs, and a rewrite of the options on the retry could drop the "Learn more"
  // option, issue 15). The shortening is logged and shown in the brief and on the scorecard.
  const sentencesOf = (text) => text.trim().split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
  const shortenRationale = (o) => {
    const sentences = sentencesOf(o.recommendation.rationale);
    if (sentences.length <= 2) return;
    o.recommendation.rationale = sentences.slice(0, 2).join(" ");
    verification.rationale = "shortened";
    note("options", `rationale: ${sentences.length} sentences; shortened to the first 2 (no retry)`);
  };

  return {
    name: "options",
    schema: "options",
    prompt: () => buildOptionsPrompt({ patternConfidence: pattern.confidence, analysis, evidence: evidence.map(forEvidencePrompt) }),
    evidenceIds: () => new Set(evidence.map((e) => e.evidence_id)),
    sourceIds: () => allIds,
    verify: (o) => verifyLearnMore(o),
    checks: (o) => [
      ...(o.options.some((x) => x.type === "Learn more") ? [] : [learnMoreProblem(o, schemas.options.properties.options.maxItems)]),
      ...o.options.filter((x) => !x.possible_pressure_transfer.trim()).map((x) => `Option ${x.option_id} needs a possible_pressure_transfer.`),
      ...(o.options.some((x) => x.option_id === o.recommendation.leading_option_id) ? [] : ["leading_option_id must be one of the option_ids."]),
      ...individualMonitoringProblems(o),
    ],
    retry: 'One retry, with the problems listed. After it: a "Learn more" option that doesn\'t gather information is relabelled ' +
      '"Process adjustment"; a missing "Learn more" option, a missing pressure transfer, a leading option that isn\'t in the list, ' +
      "or a proposal to monitor individuals stops the run. A rationale longer than two sentences is cut to two with no retry.",
    after: (options) => {
      if (verification.learn_more === "relabelled" && !options.options.some((x) => x.type === "Learn more")) {
        note("options", 'no genuine "Learn more" option is left after relabelling; reviewers should know every option changes something');
      }
      shortenRationale(options);
      enforceEvidenceRules(options, evidence, pattern.confidence, (detail) => note("options", detail));
      return { options };
    },
  };
}
