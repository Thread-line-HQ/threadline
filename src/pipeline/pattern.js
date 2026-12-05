// pattern.js — step 1 of 4: the pattern and the vignette (Prompt 1).
//
//   prompt        buildPatternPrompt (src/prompts/pattern.js), given the Thread's records
//   answer format schemas.pattern (src/schemas/pattern.json)
//   code checks   the statement must begin "Records suggest" (retry, then the run stops)
//   checked against the records
//                 every finding, time window, safety-relevant record and line of wording
//                 (retry, then removed, replaced or accepted, and logged)
//   hands on      the pattern as kept (with its fixes), and the set of record ids it cites
//
// Moved here unchanged from the old runPipeline.

import { buildPatternPrompt } from "../prompts/pattern.js";
import { safetyConditionsClaimedBy, maxConfidence, CONFIDENCE_ORDER, isGoodCatch } from "../records.js";
import { windowLabel } from "../recurrence.js";
import { evidenceProblems, fittingTrustLabel } from "../verify.js";
import { negationProblem, figureProblem, clockAsWaitProblem } from "../wording.js";
import { forModel } from "./helpers.js";
import { VIGNETTE_PARTS, PLAIN } from "./textChecks.js";

// What each confidence level needs from the cited records (Prompt 1 rule 5; see maxConfidence).
const SUPPORTS = {
  High: "two or more source types agree in more than one time window",
  Medium: "two or more source types agree in one time window",
  Low: "one source type, or a single short window",
};
// Issue 14, option (a) (founder, 2026-11-24): after the not-fit retry the model sometimes set
// Low although its cited records support Medium ("the other records do not fit").
const NOT_FIT_CONFIDENCE = "Moving records between the lists doesn't change how confidence is set: " +
  "count only the source types and time windows in supporting_evidence (rule 5).";

export function patternStep(ctx) {
  const {
    windows, nearByWindow, flowRecords, qualitativeRecords, byId, recordIds, pack, trigger, domain, pattern_type, location,
    thresholds, safetyHits, safetyNegated, labelsFor, byReference, verification, meaning, note,
    countMeaning, startAnswer, fieldIssues, itemIssues,
  } = ctx;

  // Update runs under-used new evidence (2026-09-28 results): every time window must have at
  // least one cited record. After the retry, an uncited window is accepted and noted (confidence
  // already counts only cited records, so it isn't inflated).
  const windowRecords = windows.map((w, i) => [...w.flowRecords, ...nearByWindow[i]]);
  const verifyWindows = (o) => {
    const cited = new Set(o.supporting_evidence.map((e) => e.source_id));
    return windows.flatMap((w, i) => {
      if (windowRecords[i].some((r) => cited.has(r.source_id))) return [];
      const label = windowLabel(w);
      const examples = w.flowRecords.slice(0, 2).map((r) => r.source_id).join(", ");
      return [{
        problem: `The time window ${label} has no cited record. Cite at least one record from each time window (for example ${examples}), with its quote or values.`,
        remove: () => `${label}: still no cited record after the retry (accepted; confidence counts only cited records)`,
      }];
    });
  };

  const patternInputs = [...flowRecords, ...qualitativeRecords];

  // A finding that claims one of the domain's word-based safety-relevant conditions must cite a
  // record that describes that same condition (issue 11: the good-catch report EN-INC-20260920-06,
  // where work did NOT begin before sign-off, was cited for "Work started before zero-energy
  // verification"). The quote check alone can't see this: the quote was copied exactly.
  const describedBy = new Map(safetyHits.map((h) => [h.id, new Set(h.source_ids)]));
  const safetyClaimProblems = (e) => safetyConditionsClaimedBy(e.finding, pack)
    .filter((c) => !describedBy.get(c.id)?.has(e.source_id))
    .map((c) => `${e.source_id}: the finding says "${e.finding}", a safety-relevant condition ("${c.label}"), ` +
      `but ${e.source_id} doesn't describe it. Cite a record that does. If this record contradicts the pattern, ` +
      "list it under evidence_that_does_not_fit instead.");
  // The other way round (issue 1): a record that describes a safety-relevant condition, listed
  // under "evidence that does not fit", gets one retry. An entry that names a record is judged by
  // that record; an entry that names none, by its own wording. After the retry the answer is
  // accepted as the model wrote it and noted: code never moves a record into support, because
  // that would mean writing a finding and a quote the model didn't.
  const labelOf = new Map((pack.safety_relevant_conditions ?? []).map((c) => [c.id, c.label]));
  const namedIn = (entry) => patternInputs.map((r) => r.source_id)
    .filter((id) => new RegExp(`${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(entry));
  const safetyNotFit = (o) => o.evidence_that_does_not_fit.flatMap((entry) => {
    const named = namedIn(entry);
    if (named.length) {
      return named.flatMap((id) => [...describedBy].filter(([, ids]) => ids.has(id))
        .map(([conditionId]) => ({ entry, ids: [id], label: labelOf.get(conditionId), byWording: false })));
    }
    return safetyConditionsClaimedBy(entry, pack).filter((c) => describedBy.has(c.id))
      .map((c) => ({ entry, ids: [...describedBy.get(c.id)], label: c.label, byWording: true }));
  });
  const notFitPerAnswer = []; // how many such entries each answer checked had
  const verifySafetyNotFit = (o) => {
    const hits = safetyNotFit(o);
    notFitPerAnswer.push(hits.length);
    return hits.map((h, i) => {
      const ids = h.ids.join(", ");
      const one = h.ids.length === 1;
      // Issue 14, option (a): said once, after the last entry.
      const confidenceNote = i === hits.length - 1 ? ` ${NOT_FIT_CONFIDENCE}` : "";
      return {
        problem: (h.byWording
          ? `evidence_that_does_not_fit: "${h.entry}" describes a safety-relevant condition ("${h.label}"), which ${ids} record${one ? "s" : ""}. ` +
            `A record that describes a safety-relevant condition supports the pattern. Cite ${ids} under supporting_evidence, with ` +
            "its quote or values, and take this entry out of evidence_that_does_not_fit."
          : `evidence_that_does_not_fit: ${ids} describes a safety-relevant condition ("${h.label}"), so it supports the pattern. ` +
            "Cite it under supporting_evidence, with its quote or values, and take it out of evidence_that_does_not_fit. " +
            "Keep it there only if it shows the condition did not happen, and say so in its entry.") + confidenceNote,
        remove: () => `evidence_that_does_not_fit: ${ids} describe${one ? "s" : ""} a safety-relevant condition ("${h.label}") but ` +
          `${one ? "is" : "are"} still listed as not fitting after the retry (accepted as the model wrote it)`,
      };
    });
  };
  // Issue 12: a record that code matched to a safety-relevant condition must be accounted for.
  // For a word-based condition (incident and complaint records), each matched record must be
  // cited as support or listed as not fitting (by its ID, or in the condition's words: the
  // not-fit rule above judges those). For a number-based condition, one cited flow row is
  // enough. Otherwise one retry; after it, the answer is kept as the model wrote it and noted.
  const isMetric = new Set((pack.safety_relevant_conditions ?? []).filter((c) => c.metric).map((c) => c.id));
  const safetyLeftOut = (o) => {
    const cited = new Set(o.supporting_evidence.map((e) => e.source_id));
    const listed = new Set(o.evidence_that_does_not_fit.flatMap(namedIn));
    const listedByWords = new Set(o.evidence_that_does_not_fit.flatMap((entry) => safetyConditionsClaimedBy(entry, pack).map((c) => c.id)));
    return safetyHits.flatMap((h) => {
      if (isMetric.has(h.id)) return h.source_ids.some((id) => cited.has(id)) ? [] : [{ source_ids: h.source_ids, label: h.label, metric: true }];
      if (listedByWords.has(h.id)) return [];
      return h.source_ids.filter((id) => !cited.has(id) && !listed.has(id)).map((id) => ({ source_ids: [id], label: h.label, metric: false }));
    });
  };
  const leftOutPerAnswer = []; // how many each answer checked had
  const leftOutLogged = new Set(); // already noted by remove() after the retry
  const verifySafetyLeftOut = (o) => {
    const gaps = safetyLeftOut(o);
    leftOutPerAnswer.push(gaps.length);
    return gaps.map((g) => {
      const ids = g.source_ids.length > 3 ? `${g.source_ids.slice(0, 3).join(", ")} and ${g.source_ids.length - 3} more` : g.source_ids.join(", ");
      return {
        problem: g.metric
          ? `None of the records that show a safety-relevant condition ("${g.label}") is cited (${ids}). ` +
            "Cite at least one of them under supporting_evidence, with its values."
          : `${ids} describes a safety-relevant condition ("${g.label}") and is in neither supporting_evidence nor evidence_that_does_not_fit. ` +
            "Cite it under supporting_evidence, with its quote. List it under evidence_that_does_not_fit, by its ID, only if it shows the condition did not happen.",
        remove: () => {
          leftOutLogged.add(`${g.label}|${g.source_ids.join(",")}`);
          return g.metric
            ? `none of the records that show a safety-relevant condition ("${g.label}") is cited after the retry (${ids}; accepted as the model wrote it)`
            : `${ids} describes a safety-relevant condition ("${g.label}") but is still in neither list after the retry (accepted as the model wrote it)`;
        },
      };
    });
  };
  // A good catch is never support (founder, 2026-12-05): a record that says a safety-relevant
  // condition did NOT happen (safetyConditionsIn: mentioned only negated, "did not begin work until
  // sign-off was complete"), or that calls itself a "good catch" (isGoodCatch). Its finding can be
  // true ("wait time 90 minutes") and still be the wrong use of the record: a crew that waited for
  // sign-off goes against a pattern of work starting before it. One retry; after it, code takes the
  // record out of supporting_evidence (it never writes an entry for the model) and logs it.
  const negatedLabel = new Map(safetyNegated.flatMap((h) => h.source_ids.map((id) => [id, h.label])));
  const goodCatchWhy = (id) => {
    if (negatedLabel.has(id)) return `says a safety-relevant condition ("${negatedLabel.get(id)}") did not happen`;
    return isGoodCatch(byId.get(id)) ? "is a good-catch report (a hazard noticed and stopped)" : null;
  };
  const goodCatchPerAnswer = [];
  const verifyGoodCatch = (o) => {
    const cited = o.supporting_evidence.filter((e) => goodCatchWhy(e.source_id));
    goodCatchPerAnswer.push(cited.length);
    return cited.map((e, i) => ({
      problem: `supporting_evidence: ${e.source_id} ${goodCatchWhy(e.source_id)}, so it doesn't support the pattern, ` +
        "even if its finding is true. Take it out of supporting_evidence and list it under evidence_that_does_not_fit, " +
        `by its ID, saying what it shows.${i === cited.length - 1 ? ` ${NOT_FIT_CONFIDENCE}` : ""}`,
      remove: () => {
        const at = o.supporting_evidence.indexOf(e);
        if (at >= 0) o.supporting_evidence.splice(at, 1);
        verification.good_catch.removed.push({ source_id: e.source_id, finding: e.finding });
        return `supporting_evidence ${e.source_id}: "${e.finding}": a good catch, taken out of support`;
      },
    }));
  };

  // The wording check on a quoted finding (src/wording.js): its quote says the opposite (W2;
  // skipped when the safety-condition check above already asks about it), or gives a figure on
  // the wrong side of the finding's threshold (W3), or the finding uses a time of day as a wait (W6).
  const findingMeaningProblems = (e, safetyAsked) => [
    ["says the opposite of its quote", safetyAsked ? null : negationProblem(e.finding, e.quote)],
    ["figure contradicts its quote", figureProblem(e.finding, e.quote)],
    ["time of day as a length of time", clockAsWaitProblem(e.finding)],
  ].filter(([, p]) => p).map(([kind, p]) => ({ kind, problem: `${e.source_id}: ${p}` }));
  const failingPerAnswer = []; // how many findings failed on each answer checked
  const verifyFindings = (o) => {
    failingPerAnswer.push(0);
    return o.supporting_evidence.flatMap((e) => {
      const record = byId.get(e.source_id);
      const safety = record ? safetyClaimProblems(e) : [];
      const meant = record ? findingMeaningProblems(e, safety.length > 0) : [];
      countMeaning(meant.length);
      const problems = record ? [...evidenceProblems(e, record, thresholds, { byReference, labels: labelsFor([record]) }), ...safety, ...meant.map((m) => m.problem)] : [];
      if (problems.length === 0) return [];
      failingPerAnswer[failingPerAnswer.length - 1] += 1;
      const problem = problems.join(" ");
      return [{
        problem,
        remove: () => {
          o.supporting_evidence.splice(o.supporting_evidence.indexOf(e), 1);
          verification.findings_removed.push({ source_id: e.source_id, finding: e.finding, problem });
          for (const m of meant) meaning.contradictions.push({ where: `supporting_evidence ${e.source_id}`, text: e.finding, kind: m.kind, problem: m.problem });
          return `${e.source_id}: unverified, removed`;
        },
      }];
    });
  };

  // Issue 14: each answer's confidence as the model wrote it (the first one is kept in meta, to
  // see whether a retry changes it). Records only; asks for nothing.
  const confidencePerAnswer = [];
  const recordConfidence = (o) => {
    confidencePerAnswer.push(o.confidence);
    return [];
  };

  return {
    name: "pattern",
    schema: "pattern",
    prompt: () => {
      const promptThresholds = {
        pattern_type,
        trigger_conditions: trigger.all.map((c) => `${c.label} (${c.metric} ${c.op} ${c.value})`),
        safety_relevant_conditions: (pack.safety_relevant_conditions ?? []).map((c) => c.label),
      };
      return buildPatternPrompt({ thresholds: promptThresholds, flowRecords: forModel(flowRecords), qualitativeRecords: forModel(qualitativeRecords), timeWindows: windows.map(windowLabel), byReference });
    },
    sourceIds: () => recordIds,
    checks: (o) => (/^Records suggest\b/.test(o.pattern_statement.trim()) ? [] : ['pattern_statement must begin with "Records suggest".']),
    verify: (o) => [
      ...startAnswer("pattern"),
      ...recordConfidence(o),
      ...verifyFindings(o),
      ...verifyGoodCatch(o),
      ...verifyWindows(o),
      ...verifySafetyNotFit(o),
      ...verifySafetyLeftOut(o),
      ...fieldIssues("pattern_statement", o, "pattern_statement", patternInputs, `Records suggest a possible pattern: ${pattern_type} at ${location}.`),
      ...VIGNETTE_PARTS.flatMap((key) =>
        fieldIssues(`possible_vignette.${key}`, o.possible_vignette, key, patternInputs, PLAIN)),
      ...itemIssues("evidence_that_does_not_fit", o, patternInputs),
    ],
    retry: "One retry, with the problems listed. After it: a finding that still doesn't match its record is removed; " +
      "wording with figures that aren't in the records is replaced by a plain line (or the list item removed); " +
      "a time window nobody cites, or a safety-relevant record left out or listed as not fitting, is accepted as written and noted; " +
      "a good catch still cited as support is taken out of supporting_evidence and noted; " +
      'a statement that does not begin "Records suggest" stops the run.',
    after: (pattern) => {
      verification.good_catch.asked = goodCatchPerAnswer[0] ?? 0;
      verification.findings_verified = pattern.supporting_evidence.length;
      {
        const cited = new Set(pattern.supporting_evidence.map((e) => e.source_id)); // after removals
        const uncited = windows.filter((w, i) => !windowRecords[i].some((r) => cited.has(r.source_id)));
        verification.windows = { total: windows.length, cited: windows.length - uncited.length, uncited: uncited.map(windowLabel) };
      }
      verification.findings_checked = verification.findings_verified + verification.findings_removed.length;
      {
        // Safety records still listed as not fitting in the answer that was kept (one line per record and condition).
        const left = new Map(safetyNotFit(pattern).flatMap((h) => h.ids.map((id) => [`${id}|${h.label}`, { source_id: id, label: h.label }])));
        verification.safety_not_fit = { asked: notFitPerAnswer[0] ?? 0, left: [...left.values()] };
      }
      {
        // Safety records in neither list in the answer that was kept: left out after the retry, or
        // dropped when their finding was removed after it (the retry was already used).
        const gaps = safetyLeftOut(pattern);
        for (const g of gaps) {
          if (leftOutLogged.has(`${g.label}|${g.source_ids.join(",")}`)) continue;
          note("pattern", g.metric
            ? `none of the records that show a safety-relevant condition ("${g.label}") is cited: they dropped out when findings were removed after the retry (accepted)`
            : `${g.source_ids[0]} describes a safety-relevant condition ("${g.label}") but dropped out when its finding was removed after the retry; it is now in neither list (accepted)`);
        }
        verification.safety_left_out = { asked: leftOutPerAnswer[0] ?? 0, left: gaps.map(({ source_ids, label }) => ({ source_ids, label })) };
      }
      // Findings that failed on the answer before the last and didn't need removing from the last
      // one: the model fixed them or dropped them (it can't tell which).
      verification.fixed_on_retry = failingPerAnswer.length >= 2
        ? Math.max(0, failingPerAnswer.at(-2) - verification.findings_removed.length) : 0;
      // Each finding's trust label must fit the record it cites (corrected in code, logged).
      for (const e of pattern.supporting_evidence) {
        const fit = fittingTrustLabel(e.trust_label, [byId.get(e.source_id)].filter(Boolean));
        if (fit === e.trust_label) continue;
        note("pattern", `supporting_evidence ${e.source_id}: trust_label "${e.trust_label}" → "${fit}" (from the record it cites)`);
        e.trust_label = fit;
        verification.findings_labels_corrected += 1;
      }

      // Facts the code knows better than the model.
      for (const [field, value] of [["domain", domain], ["pattern_type", pattern_type], ["location", location]]) {
        if (pattern[field] !== value) note("pattern", `${field} "${pattern[field]}" → "${value}" (from the trigger that fired)`);
        pattern[field] = value;
      }
      pattern.time_window = windows.map(windowLabel).join("; ");

      // Confidence can't exceed what the cited records support (by the spec's own definition).
      const cited = new Set(pattern.supporting_evidence.map((e) => e.source_id));
      const citedByWindow = windows.map((w, i) => [...w.flowRecords, ...nearByWindow[i]].filter((r) => cited.has(r.source_id)));
      const allowed = maxConfidence(citedByWindow);
      // Issue 14: below what the cited records support is noted, not changed (people decide).
      verification.confidence = { first: confidencePerAnswer[0] ?? pattern.confidence, model: pattern.confidence, supported: allowed };
      if (CONFIDENCE_ORDER.indexOf(pattern.confidence) < CONFIDENCE_ORDER.indexOf(allowed)) {
        note("pattern", `confidence ${pattern.confidence} is lower than the cited records support (${allowed}: ${SUPPORTS[allowed]}); kept as the model wrote it`);
      }
      if (CONFIDENCE_ORDER.indexOf(pattern.confidence) > CONFIDENCE_ORDER.indexOf(allowed)) {
        note("pattern", `confidence ${pattern.confidence} → ${allowed}: the cited records cover ${windows.length} time window(s)`);
        pattern.confidence_reason += ` [Adjusted to ${allowed} by Threadline: the cited records cover ${windows.length} time window(s) and ${new Set(citedByWindow.flat().map((r) => r.source_type)).size} source type(s).]`;
        pattern.confidence = allowed;
      }
      return { pattern, cited };
    },
  };
}
