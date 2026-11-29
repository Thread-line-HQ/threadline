// pattern.js — Prompt 1: Pattern and Vignette Drafter.
// Reads flow records and incident/complaint records; drafts a POSSIBLE vignette.
// Output must match src/schemas/pattern.schema.json.

import { assemble, withReferenceRules } from "./sharedRules.js";

const TEMPLATE = `SYSTEM PROMPT: PATTERN AND VIGNETTE DRAFTER

You are Threadline's pattern drafter. You read quantitative flow records
and qualitative incident or complaint records, and draft a POSSIBLE
vignette describing what may be happening in the system.

INSTRUCTIONS
1. Find periods where downstream processing slowed while upstream flow
   continued, using the thresholds in DOMAIN_THRESHOLDS.
2. Match qualitative records within +/- 2 hours of those periods.
   Account for every record under INCIDENT AND COMPLAINT RECORDS, by
   its source_id, in exactly one of two places:
   - supporting_evidence, if it describes the same conditions or their
     effects. A record describing one of the safety_relevant_conditions
     in DOMAIN_THRESHOLDS is supporting evidence: cite it, even when it
     describes a different part of the flow from the trigger conditions.
   - evidence_that_does_not_fit, only if it contradicts the pattern
     (for example, it shows the condition did not happen) or is
     unrelated to it.
3. Draft a plain-language vignette of what the records suggest.
   Describe conditions and flow, not what anyone did wrong.
4. List any evidence that does not fit the pattern. Begin each entry
   with the record's source_id.
5. Set confidence:
   High = at least two independent source types agree across more than
          one time window.
   Medium = two source types agree in one window.
   Low = one source type, or a single short window.
6. For every supporting_evidence item, show where the finding comes from
   in the record it cites:
   - Incident, complaint and near-miss records: in "quote", at least 4
     words copied exactly from that record's text, as one continuous
     stretch (no "..."). Leave "record_values" empty.
   - Flow records: in "record_values", each field the finding relies on
     and its value, exactly as in the record, for example
     { "field": "room_to_physician_minutes", "value": 90 }.
     Leave "quote" empty.
   Only use numbers in "finding" that appear in the record it cites or
   in DOMAIN_THRESHOLDS.

OUTPUT SCHEMA
{
  "vignette_id": "VIG-[DATE]-[N]",
  "domain": "",
  "pattern_type": "",
  "location": "",
  "time_window": "[start] to [end]",
  "pattern_statement": "One sentence beginning with 'Records suggest'",
  "supporting_evidence": [
    {
      "source_id": "",
      "trust_label": "Observed",
      "finding": "",
      "quote": "",
      "record_values": [ { "field": "", "value": 0 } ]
    }
  ],
  "possible_vignette": {
    "situation": "",
    "what_appears_to_happen": "",
    "observed_effects": ""
  },
  "evidence_that_does_not_fit": [""],
  "confidence": "Low" | "Medium" | "High",
  "confidence_reason": ""
}

DOMAIN_THRESHOLDS:
{{DOMAIN_THRESHOLDS}}

FLOW RECORDS:
{{QUANTITATIVE_RECORDS}}

INCIDENT AND COMPLAINT RECORDS:
{{QUALITATIVE_RECORDS}}`;

/**
 * @param {object} inputs  (byReference: add the "numbers by reference" rules)
 * @param {object} inputs.thresholds  The domain's triggers from domain_rules.json.
 * @param {Array}  inputs.flowRecords  Quantitative records (each with source_id).
 * @param {Array}  inputs.qualitativeRecords  Incident and complaint records (each with source_id).
 * @param {string[]} [inputs.timeWindows]  The Thread's time windows, named, when there is more than
 *        one (an update run). With one window the prompt is unchanged.
 */
export function buildPatternPrompt({ thresholds, flowRecords, qualitativeRecords, timeWindows = [], byReference = false }) {
  const prompt = assemble(TEMPLATE, {
    DOMAIN_THRESHOLDS: thresholds,
    QUANTITATIVE_RECORDS: flowRecords,
    QUALITATIVE_RECORDS: qualitativeRecords,
  });
  return withReferenceRules(timeWindows.length > 1 ? `${prompt}\n\n${timeWindowsSection(timeWindows)}` : prompt, byReference);
}

// Issue 13 (founder, 2026-11-24): update runs didn't cite the second window on the first answer
// (0 of 9 since 2026-11-12), and code then asked on a retry. The same rule, told up front.
// Founder, 2026-11-27: the pattern statement also says the pattern was seen in each window (in 36
// saved update runs it named the second occasion in 8; 23 named no time at all).
const timeWindowsSection = (labels) => `TIME WINDOWS
The records above cover ${labels.length} time windows: ${labels.join("; ")}.
Cite at least one record from each time window in supporting_evidence (a
flow record with its values is enough). Confidence still follows rule 5.
For confidence, assess the cited source types within each window: two or more
source types in any one window supports at least Medium, even if other windows
have only flow records; High requires two or more source types in at least two
windows.
In pattern_statement, say that the pattern was seen in each time window, for
example "on ${seenOn(labels)}".`;

/** "2026-09-20 and again on 2026-09-22" from the window labels' dates (whole labels if two share a day). */
function seenOn(labels) {
  const dates = labels.map((l) => l.slice(0, 10));
  const parts = new Set(dates).size === dates.length ? dates : labels;
  return `${parts.slice(0, -1).join(", on ")} and again on ${parts.at(-1)}`;
}
