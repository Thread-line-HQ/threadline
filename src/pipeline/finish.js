// finish.js — the two closing parts of a run. Both are code only and run quietly (no progress
// line, no retry): they flag what the wording claims, and fill in the numbers that were checked
// by reference. Moved here unchanged from the end of the old runPipeline, including the second
// check of a code-built card that the code review card change (#19) added after the references
// are filled in.

import { checkStepOutput } from "../llm.js";
import { causesStatedAsFact, oneAsMany } from "../wording.js";
import { resolveReferences } from "../verify.js";
import { VIGNETTE_PARTS } from "./textChecks.js";

// W1 and W4 (src/wording.js): flagged and shown, kept as written, no retry (founder,
// 2026-11-26). The records show things happening together; people decide what caused what.
export function wordingFlagsStep(ctx) {
  const { pattern, analysis, card, runCited, meaning, meaningPerAnswer, note } = ctx;
  return {
    name: "wording",
    announce: false,
    run: () => {
      const FLAGGED_TEXT = [
        ["pattern_statement", pattern.pattern_statement],
        ...VIGNETTE_PARTS.map((key) => [`possible_vignette.${key}`, pattern.possible_vignette[key]]),
        ["policy_practice_gap.what_records_suggest", analysis.policy_practice_gap.what_records_suggest],
        ["card.noticed", card.noticed],
        ["card.why_it_may_matter", card.why_it_may_matter],
      ];
      for (const [field, text] of FLAGGED_TEXT) {
        for (const c of causesStatedAsFact(text)) {
          meaning.causes.push({ field, sentence: c.sentence, words: c.words });
          note("wording", `${field}: states a cause ("${c.words.join('", "')}"); the records show these happened together (flagged, kept as written)`);
        }
        const many = oneAsMany(text, runCited);
        if (many) {
          meaning.one_as_many.push({ field, phrase: many.phrase, records: many.records, text });
          note("wording", `${field}: "${many.phrase}" written about many, from ${many.records} record${many.records === 1 ? "" : "s"} (flagged, kept as written)`);
        }
      }
      meaning.asked = Object.values(meaningPerAnswer).reduce((n, answers) => n + (answers[0] ?? 0), 0);
    },
    retry: "None: flagged and shown, kept as written.",
  };
}

// Numbers by reference: every check above ran on the references; now fill them in with the
// records' real values, so people read "90 minutes", "96%", "15:30".
export function referencesStep(ctx) {
  const { pattern, analysis, evidence, options, card, cardStep, byId, byReference, config, log, verification, note } = ctx;
  return {
    name: "references",
    announce: false,
    run: () => {
      let steps = { pattern, analysis, evidence, options, card };
      if (byReference) {
        const { value, resolved, unresolved } = resolveReferences({ pattern, analysis, options, card }, byId);
        // Reference expansion can add words. Check the actual displayed card too.
        if (config.codeReviewCard) {
          const checked = checkStepOutput({ ...cardStep, output: value.card, verify: (o) => cardStep.verify(o, false) });
          value.card = checked.output;
          log.push(...checked.log);
        }
        steps = { ...value, evidence };
        verification.references = { resolved, unresolved };
        if (unresolved) note("references", `${unresolved} reference(s) couldn't be filled in and show as "[figure not found]"`);
      }
      return steps;
    },
    retry: "None: filled in by code.",
    after: (steps) => ({ steps }),
  };
}
