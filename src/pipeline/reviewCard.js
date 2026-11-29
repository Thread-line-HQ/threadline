// reviewCard.js — step 4 of 4: the front-line review card (Prompt 4).
//
//   prompt        buildReviewCardPrompt (src/prompts/reviewCard.js), given the pattern, the analysis
//                 and the options
//   answer format schemas.reviewCard (src/schemas/reviewCard.json)
//   code checks   "noticed" begins "Threadline noticed"; at most 80 words in all
//                 (retry, then the run stops)
//   checked against the records
//                 the figures in the card's wording (retry, then replaced by a plain line, and logged)
//   hands on      the card as kept (real badge and pattern confidence put in), and the records
//                 the whole run cites (for the wording flags at the end)
//
// Moved here unchanged from the old runPipeline.

import { buildReviewCardPrompt } from "../prompts/reviewCard.js";
import { SOURCE_TYPE_NAMES } from "../records.js";
import { claimNumberProblems } from "../verify.js";
import { clockAsWaitProblem } from "../wording.js";
import { cardWordCount, unique } from "./helpers.js";
import { CLAIM_LISTS } from "./textChecks.js";

export function reviewCardStep(ctx) {
  const {
    pattern, analysis, options, cited, byId, inputRecords, windows, pattern_type, location,
    thresholds, labelsFor, byReference, verification, meaning, note, countMeaning, startAnswer,
  } = ctx;

  // The badge shown to people comes from the records the analysis cites, not the model's wording.
  const citedRecords = unique([...cited, ...analysis.contributing_conditions.flatMap((c) => c.source_ids)])
    .map((id) => byId.get(id)).filter((r) => r && r.source_type !== "policy");
  const sourceTypes = unique(citedRecords.map((r) => SOURCE_TYPE_NAMES[r.source_type] ?? r.source_type)).join(", ");
  const badge = `Based on ${citedRecords.length} records${sourceTypes ? `: ${sourceTypes}` : ""}`;

  // Numbers in the card's wording must be in the records this run cites (after the checks
  // above), or be domain thresholds. If they still aren't after the retry, that wording is
  // replaced with a plain line written by code (from the trigger), and logged.
  const runCited = unique([
    ...pattern.supporting_evidence.map((e) => e.source_id),
    ...CLAIM_LISTS.flatMap(([list]) => analysis[list].flatMap((c) => c.source_ids)),
    ...analysis.graph.nodes.flatMap((n) => n.source_ids),
    analysis.policy_practice_gap.policy_source_id,
  ]).map((id) => byId.get(id)).filter(Boolean);
  const cardRecords = runCited.length ? runCited : inputRecords;
  const CARD_FALLBACK = {
    card_title: `Possible pattern: ${pattern_type}`,
    noticed: `Threadline noticed a possible pattern: ${pattern_type} at ${location}.`,
    why_it_may_matter: "Wording removed: it mentioned figures not in the records.",
  };
  const CARD_TIME_FALLBACK = "Wording removed: it used a time of day as a length of time.";
  // The card is asked to say how many records and source types support the pattern, and it may
  // say how many time windows: those counts are allowed alongside the thresholds.
  const cardCounts = [...thresholds, citedRecords.length, unique(citedRecords.map((r) => r.source_type)).length, windows.length];
  const verifyCard = (o) => [...startAnswer("reviewCard"), ...Object.keys(CARD_FALLBACK).flatMap((field) => {
    const problems = claimNumberProblems(o[field], cardRecords, cardCounts, { byReference, labels: labelsFor(cardRecords) });
    const clock = clockAsWaitProblem(o[field]);
    countMeaning(clock ? 1 : 0);
    if (problems.length === 0 && !clock) return [];
    return [{
      problem: `card.${field}: ${[...problems, ...(clock ? [clock] : [])].join(" ")}`,
      remove: () => {
        if (clock) meaning.contradictions.push({ where: `card.${field}`, text: o[field], kind: "time of day as a length of time", problem: clock });
        o[field] = field === "why_it_may_matter" && problems.length === 0 ? CARD_TIME_FALLBACK : CARD_FALLBACK[field];
        verification.card = "replaced";
        return `card.${field}: unverified, replaced with a plain line`;
      },
    }];
  })];

  return {
    name: "reviewCard",
    schema: "reviewCard",
    before: () => { verification.card = "verified"; },
    prompt: () => buildReviewCardPrompt({ vignette: pattern, analysis, options, byReference }),
    verify: verifyCard,
    checks: (o) => [
      ...(/^Threadline noticed\b/.test(o.noticed.trim()) ? [] : ['"noticed" must begin with "Threadline noticed".']),
      ...(cardWordCount({ ...o, evidence_badge: badge }) <= 80 ? [] : [`The card has ${cardWordCount({ ...o, evidence_badge: badge })} words; the limit is 80 across all text fields. Shorten it.`]),
    ],
    retry: 'One retry, with the problems listed. After it: wording with figures that aren\'t in the records is replaced by a plain line; ' +
      'a "noticed" line that does not begin "Threadline noticed", or a card over 80 words, stops the run.',
    after: (card) => {
      if (card.evidence_badge !== badge) note("reviewCard", `evidence_badge "${card.evidence_badge}" → "${badge}"`);
      card.evidence_badge = badge;
      if (card.confidence !== pattern.confidence) note("reviewCard", `confidence ${card.confidence} → ${pattern.confidence} (the pattern's confidence)`);
      card.confidence = pattern.confidence;
      // A replaced line can make the card longer: say so rather than hide it.
      if (verification.card === "replaced" && cardWordCount(card) > 80) {
        note("reviewCard", `the card is ${cardWordCount(card)} words after the replacement (limit 80)`);
      }
      return { card, runCited };
    },
  };
}
