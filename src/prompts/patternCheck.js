// patternCheck.js — the pattern check: a second, short reading of the records the pattern cites.
// Used only when SIGNALS_CONFIG.patternChecker is on (off by default; npm run eval --
// --pattern-checker). It never writes a pattern, never changes confidence and decides nothing:
// it lists findings whose cited record doesn't show them. Code checks each concern against the
// record (src/pipeline/patternCheck.js) before it can be sent back to the pattern step.
// Design: docs/specs/2026-11-29-agentic-design.md, candidate 2.

// Not built with the shared rules (sharedRules.js): those are for drafting a pattern (an
// alternative explanation, questions for reviewers), and this reader drafts nothing.

const TEMPLATE = `SYSTEM PROMPT: PATTERN CHECK

You are Threadline's second reader. Another step wrote the findings
below, each citing one record. Read each finding beside the record it
cites. Do not write a new pattern and do not judge the pattern as a whole.

For each finding, ask only: does the cited record show what the finding says?
- "does not show it": the record is about something else, or gives no
  figure or event that supports the finding.
- "shows the opposite": the record shows the reverse of the finding
  (for example a short wait cited for a long wait, or a step that was
  done cited as a step that was skipped).

RULES
- List a concern only when you are sure. If the record supports the
  finding, list nothing for it. An empty list is a good answer.
- At most 5 concerns.
- source_id: the record the finding cites, exactly as given.
- record_words: copy, word for word, the words of that record that show
  the problem (at least 3 words, from the record's own text or values).
- Roles only, never people's names.

OUTPUT SCHEMA
{
  "concerns": [
    {
      "source_id": "",
      "kind": "does not show it" | "shows the opposite",
      "record_words": ""
    }
  ]
}

FINDINGS:
{{FINDINGS_JSON}}

THE RECORDS THEY CITE:
{{RECORDS_JSON}}`;

/**
 * @param {object} inputs
 * @param {Array} inputs.findings  The pattern's supporting_evidence: { source_id, finding, quote, record_values }.
 * @param {Array} inputs.records   The records those findings cite, as the model sees them.
 */
export function buildPatternCheckPrompt({ findings, records }) {
  return TEMPLATE
    .replace("{{FINDINGS_JSON}}", () => JSON.stringify(findings, null, 2))
    .replace("{{RECORDS_JSON}}", () => JSON.stringify(records, null, 2));
}
