// patternCheck.js — the pattern check (SIGNALS_CONFIG.patternChecker; off by default).
//
// Design: docs/specs/2026-11-29-agentic-design.md, candidate 2 ("a short checker after the
// pattern"). When on, the pattern step's FIRST answer gets a second, short reading:
//
//   prompt        buildPatternCheckPrompt (src/prompts/patternCheck.js), given the first answer's
//                 pattern statement, its findings and only the records they cite
//   answer format PATTERN_CHECK_SCHEMA below: at most 5 concerns, each naming a cited record, the
//                 finding it is about (copied as given), a kind and the record's own words. Kinds:
//                   "does not show it" / "shows the opposite"   the record and its finding
//                   "goes against the pattern"   the record may support its own finding, but shows
//                                                the pattern's main event did not happen (founder,
//                                                2026-12-04: the good-catch record cited for a
//                                                true "90-minute wait for verification")
//   checked in code
//                 the source guard drops a concern about a record the findings don't cite; the
//                 finding must be one that cites that record; the record's words must really be
//                 in that record (at least 3 words). Its own one retry; after it, a concern that
//                 still fails is removed and logged. An answer that still doesn't fit the format
//                 stops the run (a clear step error).
//   then          the concerns that passed join the pattern step's one retry, with that
//                 retry's other problems. The check runs once: never on the retry, never in a loop.
//   afterwards    a concern whose record is still cited as support in the kept answer is noted
//                 in the log and kept as the model wrote it (people decide). The concerns are
//                 kept in meta.verification.pattern_check.
//
// It never writes a pattern, never moves a record, never changes confidence.

import { buildPatternCheckPrompt } from "../prompts/patternCheck.js";
import { forModel } from "./helpers.js";

export const CONCERN_KINDS = ["does not show it", "shows the opposite", "goes against the pattern"];

export const PATTERN_CHECK_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["concerns"],
  properties: {
    concerns: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["source_id", "finding", "kind", "record_words"],
        properties: {
          source_id: { type: "string" },
          finding: { type: "string" },
          kind: { type: "string", enum: CONCERN_KINDS },
          record_words: { type: "string" },
        },
      },
    },
  },
};

/** The start of every concern sent back to the pattern step (web/retry-labels.js labels it). */
export const SECOND_READING = "A second reading of the records found a problem";

const norm = (text) => String(text ?? "").toLowerCase()
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
/** A record as one piece of text: "field: value" for each field the model sees. */
const recordText = (record) => norm(Object.entries(forModel([record])[0])
  .map(([field, value]) => `${field}: ${typeof value === "object" ? JSON.stringify(value) : value}`).join("\n"));
/** The code check on a concern's words: at least 3 words, found in the record (also used by the judge exam). */
export const recordWordsFound = (record, words) => {
  const w = String(words ?? "").trim();
  return w.split(/\s+/).length >= 3 && recordText(record).includes(norm(w));
};

/** The finding a concern names, if it is one of the findings citing that record (else undefined). */
export const findingOf = (findings, concern) =>
  findings.find((f) => f.source_id === concern.source_id && norm(f.finding) === norm(concern.finding));

/** The message sent back to the pattern step for one concern. */
export function concernMessage(c) {
  if (c.kind === "goes against the pattern") {
    return `${SECOND_READING} with ${c.source_id}: it is cited as support, but the record goes against the pattern ` +
      `("${c.record_words}"). List ${c.source_id} under evidence_that_does_not_fit, not under supporting_evidence.`;
  }
  const what = c.kind === "shows the opposite" ? "shows the opposite" : "doesn't show it";
  return `${SECOND_READING} with ${c.source_id}: the finding "${c.finding}" cites it, but the record ${what} ` +
    `("${c.record_words}"). Cite a record that shows it, or list ${c.source_id} under evidence_that_does_not_fit.`;
}

const noteWords = { "does not show it": "doesn't show its finding", "shows the opposite": "shows the opposite of its finding", "goes against the pattern": "goes against the pattern" };

/**
 * @param {object} ctx  The run's context (context.js).
 * @returns {{ review: (draft) => Promise<string[]>, settle: (pattern) => void }}
 */
export function makePatternCheck(ctx) {
  const { byId, config, verification, note, step } = ctx;
  let concerns = null; // null until the check has run

  // Called by runStep (src/llm.js) on the pattern step's first answer only.
  const review = async (draft) => {
    const findings = draft.supporting_evidence
      .filter((e) => byId.has(e.source_id))
      .map(({ source_id, finding, quote, record_values }) => ({ source_id, finding, quote, record_values }));
    const ids = [...new Set(findings.map((f) => f.source_id))];
    concerns = [];
    if (ids.length === 0) return [];
    const answer = await step({
      name: "patternCheck",
      schema: PATTERN_CHECK_SCHEMA,
      temperature: config.patternCheckerTemperature ?? 0.1,
      prompt: buildPatternCheckPrompt({ pattern: draft.pattern_statement, findings, records: forModel(ids.map((id) => byId.get(id))) }),
      sourceIds: new Set(ids),
      verify: (o) => o.concerns.flatMap((c) => {
        const remove = (why) => () => {
          o.concerns.splice(o.concerns.indexOf(c), 1);
          return `concern about ${c.source_id}: ${why}, removed`;
        };
        if (!findingOf(findings, c)) {
          return [{
            problem: `concerns, ${c.source_id}: the finding "${c.finding}" isn't one of the findings citing that record. ` +
              "Copy the finding exactly as given, or leave the concern out.",
            remove: remove("its finding isn't one that cites the record"),
          }];
        }
        if (recordWordsFound(byId.get(c.source_id), c.record_words)) return [];
        return [{
          problem: `concerns, ${c.source_id}: the record_words "${c.record_words}" aren't in that record. ` +
            "Copy at least 3 words exactly from that record, or leave the concern out.",
          remove: remove("its words aren't in the record"),
        }];
      }),
    });
    // One concern per finding and record (the first one given); the finding as the pattern wrote it.
    const seen = new Set();
    concerns = answer.concerns
      .map((c) => ({ ...c, finding: findingOf(findings, c).finding }))
      .filter((c) => {
        const key = `${c.source_id}\n${norm(c.finding)}`;
        return !seen.has(key) && seen.add(key);
      });
    return concerns.map(concernMessage);
  };

  // Called from the pattern step's after(), with the answer that was kept.
  const settle = (pattern) => {
    // The check runs only on a first answer of the right shape; otherwise it didn't run.
    if (concerns === null) { verification.pattern_check = { ran: false, concerns: [], still_cited: 0 }; return; }
    const cited = new Set(pattern.supporting_evidence.map((e) => e.source_id));
    const kept = concerns.map(({ source_id, finding, kind, record_words }) => ({ source_id, finding, kind, record_words, still_cited: cited.has(source_id) }));
    for (const c of kept.filter((k) => k.still_cited)) {
      note("pattern", `second reading: ${c.source_id} ${noteWords[c.kind]} ("${c.record_words}") ` +
        "but is still cited as support after the retry (kept as the model wrote it; people decide)");
    }
    verification.pattern_check = { ran: true, concerns: kept, still_cited: kept.filter((k) => k.still_cited).length };
  };

  return { review, settle };
}
