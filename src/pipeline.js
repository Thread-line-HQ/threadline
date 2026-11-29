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

import { runStep, checkStepOutput } from "./llm.js";
import { buildPatternPrompt } from "./prompts/pattern.js";
import { buildAnalysisPrompt } from "./prompts/analysis.js";
import { buildOptionsPrompt } from "./prompts/options.js";
import { buildReviewCardPrompt } from "./prompts/reviewCard.js";
import { qualitativeNear, policiesFor, safetyConditionsIn, safetyConditionsClaimedBy, maxConfidence, lowerOf, CONFIDENCE_ORDER, SOURCE_TYPE_NAMES, isPolicy } from "./records.js";
import { words } from "./passages.js";
import { windowLabel } from "./recurrence.js";
import { evidenceProblems, policyQuoteProblem, fullSentenceFor, thresholdsOf, safetyLabelsOf, categoryPhrasesFor, claimNumberProblems, fittingTrustLabel, resolveReferences } from "./verify.js";
import { causesStatedAsFact, negationProblem, figureProblem, clockAsWaitProblem, oneAsMany, roleUnsupported } from "./wording.js";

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
  const { domain, pattern_type, location } = windows[0];
  const pack = rules[domain];
  const trigger = pack.triggers.find((t) => t.pattern_type === pattern_type);
  const log = [];
  const note = (step, detail) => log.push({ step, type: "adjusted", detail, time: new Date().toISOString() });
  const common = { model: config.model, ask };
  // Run one prompt through llm.js and keep its log (retries, removed sources…).
  const step = async (args) => {
    const result = await runStep({ ...common, ...args });
    log.push(...result.log);
    return result.output;
  };

  // What goes in: the windows' flow records, incidents/complaints within ±2h, the domain's policies.
  const flowRecords = windows.flatMap((w) => w.flowRecords);
  const nearByWindow = windows.map((w) => qualitativeNear(w, records));
  const qualitativeRecords = unique(nearByWindow.flat());
  const policies = policiesFor(domain, location, records);
  const inputRecords = [...flowRecords, ...qualitativeRecords, ...policies];
  const byId = new Map(inputRecords.map((r) => [r.source_id, r]));
  const recordIds = new Set([...flowRecords, ...qualitativeRecords].map((r) => r.source_id));
  const allIds = new Set(inputRecords.map((r) => r.source_id));

  // Checking findings against their records (src/verify.js). The tally ends up in meta.
  const thresholds = thresholdsOf(pack);
  // A safety-relevant condition's label quoted word for word isn't checked for numbers ("CTAS 1 or 2").
  const labels = safetyLabelsOf(pack);
  // A condition's category phrases ("CTAS 1 or 2") are skipped too, but only in text about a
  // record that safetyConditionsIn() matched to that same condition (issue 7).
  const safetyHits = safetyConditionsIn([...flowRecords, ...qualitativeRecords], pack);
  const labelsFor = (recs) => [...labels, ...categoryPhrasesFor(recs, safetyHits, pack)];
  const byReference = Boolean(config.numbersByReference); // see src/verify.js
  const verification = {
    findings_checked: 0, findings_verified: 0, findings_removed: [], fixed_on_retry: 0, findings_labels_corrected: 0, policy_quote: "none cited",
    analysis: { claims_checked: 0, claims_verified: 0, claims_removed: [], labels_corrected: 0 },
    map: { nodes_checked: 0, nodes_verified: 0, nodes_removed: [], labels_corrected: 0 },
    card: "not checked",
    wording: { checked: 0, replaced: [], removed: [] },
    windows: { total: windows.length, cited: 0, uncited: [] },
    rationale: "ok",
    learn_more: config.learnMoreCheck ? "ok" : "not checked",
    safety_not_fit: { asked: 0, left: [] },
    safety_left_out: { asked: 0, left: [] },
  };
  // The wording check (docs/specs/2026-11-26-wording-check.md), kept beside meta.verification as
  // meta.meaning. contradictions: removed or replaced after the retry (also listed in
  // verification's removed and replaced items); asked: how many such problems the first answers
  // had; causes and one_as_many: flagged, kept as written; roles_inferred: relabelled Inferred
  // in code (also counted in verification.analysis.labels_corrected).
  const meaning = { asked: 0, contradictions: [], causes: [], one_as_many: [], roles_inferred: [] };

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
  // The rest of the text that describes the records (pattern statement, vignette, "evidence that
  // does not fit", compounding factors, the policy gap's wording): numbers must be in the records
  // given to that step. After the retry, a field is replaced by a plain line, a list item removed.
  // (Options, other explanations and open questions are proposals and questions, not claims.)
  const wording = verification.wording;
  const PLAIN = "The drafted wording mentioned figures that aren't in the records, so the wording was removed.";
  const PLAIN_TIME = "The drafted wording used a time of day as a length of time, so the wording was removed.";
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
  const patternInputs = [...flowRecords, ...qualitativeRecords];
  const VIGNETTE_PARTS = ["situation", "what_appears_to_happen", "observed_effects"];
  const GAP_LINES = ["what_policy_expects", "what_records_suggest"];

  // The analysis claims checked against their records: contributing conditions and the pressure map.
  const CLAIM_LISTS = [["contributing_conditions", (c) => [c.condition]], ["pressure_map", (p) => [p.pressure_carried, p.shifting_to]]];
  const citedBy = (claim) => claim.source_ids.map((id) => byId.get(id)).filter(Boolean);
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

  // ---- Prompt 1: pattern and vignette ----
  onStep("pattern");
  const promptThresholds = {
    pattern_type,
    trigger_conditions: trigger.all.map((c) => `${c.label} (${c.metric} ${c.op} ${c.value})`),
    safety_relevant_conditions: (pack.safety_relevant_conditions ?? []).map((c) => c.label),
  };
  const pattern = await step({
    name: "pattern", schema: schemas.pattern, temperature: config.temperatures.pattern,
    prompt: buildPatternPrompt({ thresholds: promptThresholds, flowRecords: forModel(flowRecords), qualitativeRecords: forModel(qualitativeRecords), timeWindows: windows.map(windowLabel), byReference }),
    sourceIds: recordIds,
    checks: (o) => (/^Records suggest\b/.test(o.pattern_statement.trim()) ? [] : ['pattern_statement must begin with "Records suggest".']),
    verify: (o) => [
      ...startAnswer("pattern"),
      ...recordConfidence(o),
      ...verifyFindings(o),
      ...verifyWindows(o),
      ...verifySafetyNotFit(o),
      ...verifySafetyLeftOut(o),
      ...fieldIssues("pattern_statement", o, "pattern_statement", patternInputs, `Records suggest a possible pattern: ${pattern_type} at ${location}.`),
      ...VIGNETTE_PARTS.flatMap((key) =>
        fieldIssues(`possible_vignette.${key}`, o.possible_vignette, key, patternInputs, PLAIN)),
      ...itemIssues("evidence_that_does_not_fit", o, patternInputs),
    ],
  });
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

  // ---- Prompt 2: system analysis ----
  // A policy quote copied exactly but too short is extended to its whole sentence in the policy,
  // instead of a retry (issue 13, founder 2026-11-24). Set for the answer the step keeps.
  let policyQuoteExtended = null;
  onStep("analysis");
  const analysis = await step({
    name: "analysis", schema: schemas.analysis, temperature: config.temperatures.analysis,
    prompt: buildAnalysisPrompt({ policies: forModel(policies), vignette: pattern, byReference }),
    sourceIds: allIds,
    verify: (o) => {
      startAnswer("analysis");
      // Numbers in each claim must be in the records it cites (any input record if it cites none).
      const claimIssues = CLAIM_LISTS.flatMap(([list, textsOf]) => o[list].flatMap((claim) => {
        const records = claim.source_ids.length ? citedBy(claim) : inputRecords;
        const problems = textsOf(claim).filter(Boolean).flatMap((t) => claimNumberProblems(t, records, thresholds, { byReference, labels: labelsFor(records) }));
        if (problems.length === 0) return [];
        const problem = `${list}: ${problems.join(" ")}`;
        return [{
          problem,
          remove: () => {
            o[list].splice(o[list].indexOf(claim), 1);
            verification.analysis.claims_removed.push({ list, text: textsOf(claim)[0], problem });
            return `${list}: "${textsOf(claim)[0]}": unverified, removed`;
          },
        }];
      }));
      // The Thread map's nodes: numbers in a label must be in the node's records too.
      const nodeIssues = o.graph.nodes.flatMap((node) => {
        const records = node.source_ids.length ? citedBy(node) : inputRecords;
        // A label may end with its own cited record's ID numbers, date or time ("Flow Record 1500").
        const problems = claimNumberProblems(node.label, records, thresholds, { byReference, labels: labelsFor(records), ownIdNumbersAtEnd: node.source_ids.length > 0 });
        if (problems.length === 0) return [];
        const problem = `graph.nodes: ${problems.join(" ")}`;
        return [{
          problem,
          remove: () => {
            o.graph.nodes.splice(o.graph.nodes.indexOf(node), 1); // its lines go in tidyGraph below
            verification.map.nodes_removed.push({ id: node.id, text: node.label, problem });
            return `graph.nodes: "${node.label}": unverified, removed`;
          },
        }];
      });
      const gap = o.policy_practice_gap;
      const policy = gap.policy_source_id && byId.get(gap.policy_source_id);
      const sentence = policy && isPolicy(policy) ? fullSentenceFor(gap.policy_quote, policy) : null;
      policyQuoteExtended = sentence ? { source_id: policy.source_id, from: gap.policy_quote, to: sentence } : null;
      if (sentence) gap.policy_quote = sentence;
      // The gap's own wording: "policy expects" against the cited policy, "records suggest"
      // against the step's records. A replaced "policy expects" uses the policy's own words.
      const policyQuoted = () => (gap.policy_quote?.trim() ? `\u201c${gap.policy_quote.trim()}\u201d (quoted from the policy)` : PLAIN);
      const textIssues = [
        ...itemIssues("compounding_factors", o, inputRecords),
        ...GAP_LINES.flatMap((key) => fieldIssues(`policy_practice_gap.${key}`, gap, key,
          key === "what_policy_expects" && policy ? [policy] : inputRecords,
          key === "what_policy_expects" ? policyQuoted : PLAIN)),
      ];
      const kind = policy && !isPolicy(policy) ? (SOURCE_TYPE_NAMES[policy.source_type] ?? policy.source_type) : null;
      const policyIds = inputRecords.filter(isPolicy).map((r) => r.source_id);
      const problem = kind
        ? `policy_practice_gap.policy_source_id: ${policy.source_id} is ${/^[aeiou]/i.test(kind) ? "an" : "a"} ${kind}, not a policy. ` +
          (policyIds.length ? `Cite one of: ${policyIds.join(", ")}.` : 'No policy was given: leave policy_source_id and policy_quote empty.')
        : policy && policyQuoteProblem(gap, policy);
      const quoteIssues = problem ? [{
        problem,
        remove: () => {
          const id = gap.policy_source_id;
          gap.policy_source_id = "";
          gap.policy_quote = "";
          verification.policy_quote = "removed";
          return `policy_practice_gap: ${id}: unverified, removed (policy id and quote blanked)`;
        },
      }] : [];
      // The quote's removal comes before the text's, so a replaced "policy expects" can never
      // borrow an unverified quote.
      return [...claimIssues, ...nodeIssues, ...quoteIssues, ...textIssues];
    },
    checks: (o) => [
      ...(o.alternative_explanations.length ? [] : ["Give at least one alternative explanation."]),
      ...(o.open_questions.length ? [] : ["Give at least one open question for reviewers."]),
      ...(new Set(o.graph.nodes.map((n) => n.id)).size === o.graph.nodes.length ? [] : ["Graph node ids must be unique."]),
    ],
  });
  if (policyQuoteExtended) {
    const { source_id, from, to } = policyQuoteExtended;
    note("analysis", `policy_practice_gap: the quote "${from}" is too short; extended to its whole sentence in ${source_id}: "${to}" (no retry)`);
    verification.policy_quote_extended = { from, to };
  }
  tidyGraph(analysis.graph, (detail) => note("analysis", detail));
  if (analysis.graph.nodes.length < 6) note("analysis", `the map has ${analysis.graph.nodes.length} nodes after removals (usually 6 to 12); nothing was added to make up the number`);
  // Each claim's trust label must fit what it cites (corrected in code, no retry needed).
  for (const [list, textsOf] of CLAIM_LISTS) {
    for (const claim of analysis[list]) {
      const fit = fittingTrustLabel(claim.trust_label, citedBy(claim));
      if (fit === claim.trust_label) continue;
      note("analysis", `${list}: "${textsOf(claim)[0]}": trust_label "${claim.trust_label}" → "${fit}" (from the records it cites)`);
      claim.trust_label = fit;
      verification.analysis.labels_corrected += 1;
    }
  }
  // W5 (src/wording.js): a pressure-map role its cited records don't name is a relationship
  // Threadline proposes, so it's Inferred (shared rule 3). Relabelled in code, no retry
  // (founder, 2026-11-26).
  for (const p of analysis.pressure_map) {
    if (p.trust_label === "Inferred" || !roleUnsupported(p.role, citedBy(p))) continue;
    note("analysis", `pressure_map: role "${p.role}": trust_label "${p.trust_label}" → "Inferred" (no record it cites names this role)`);
    meaning.roles_inferred.push({ role: p.role, from: p.trust_label, source_ids: p.source_ids });
    p.trust_label = "Inferred";
    verification.analysis.labels_corrected += 1;
  }
  for (const node of analysis.graph.nodes) {
    const fit = fittingTrustLabel(node.trust_label, citedBy(node));
    if (fit === node.trust_label) continue;
    note("analysis", `graph.nodes: "${node.label}": trust_label "${node.trust_label}" → "${fit}" (from the records it cites)`);
    node.trust_label = fit;
    verification.map.labels_corrected += 1;
  }
  // Single fields checked: the pattern statement, the vignette's parts, and the gap's two lines.
  wording.checked = 1 + VIGNETTE_PARTS.length + GAP_LINES.length +
    pattern.evidence_that_does_not_fit.length + analysis.compounding_factors.length + wording.removed.length;
  verification.map.nodes_verified = analysis.graph.nodes.length;
  verification.map.nodes_checked = verification.map.nodes_verified + verification.map.nodes_removed.length;
  verification.analysis.claims_verified = CLAIM_LISTS.reduce((n, [list]) => n + analysis[list].length, 0);
  verification.analysis.claims_checked = verification.analysis.claims_verified + verification.analysis.claims_removed.length;
  if (verification.policy_quote !== "removed" && analysis.policy_practice_gap.policy_source_id) verification.policy_quote = "verified";

  // ---- Evidence selection (code, not a prompt) ----
  onStep("evidence");
  const evidence = selectEvidence(evidenceLibrary, domain, analysis);
  if (evidence.length === 0) note("evidence", "No library evidence matched this Thread's contributing conditions.");

  // ---- Prompt 3: options and recommendation ----
  onStep("options");
  const options = await step({
    name: "options", schema: schemas.options, temperature: config.temperatures.options,
    prompt: buildOptionsPrompt({ patternConfidence: pattern.confidence, analysis, evidence: evidence.map(forEvidencePrompt) }),
    evidenceIds: new Set(evidence.map((e) => e.evidence_id)),
    sourceIds: allIds,
    verify: (o) => verifyLearnMore(o),
    checks: (o) => [
      ...(o.options.some((x) => x.type === "Learn more") ? [] : [learnMoreProblem(o, schemas.options.properties.options.maxItems)]),
      ...o.options.filter((x) => !x.possible_pressure_transfer.trim()).map((x) => `Option ${x.option_id} needs a possible_pressure_transfer.`),
      ...(o.options.some((x) => x.option_id === o.recommendation.leading_option_id) ? [] : ["leading_option_id must be one of the option_ids."]),
      ...individualMonitoringProblems(o),
    ],
  });
  if (verification.learn_more === "relabelled" && !options.options.some((x) => x.type === "Learn more")) {
    note("options", 'no genuine "Learn more" option is left after relabelling; reviewers should know every option changes something');
  }
  shortenRationale(options);
  enforceEvidenceRules(options, evidence, pattern.confidence, (detail) => note("options", detail));

  // The badge shown to people comes from the records the analysis cites, not the model's wording.
  const citedRecords = unique([...cited, ...analysis.contributing_conditions.flatMap((c) => c.source_ids)])
    .map((id) => byId.get(id)).filter((r) => r && r.source_type !== "policy");
  const sourceTypes = unique(citedRecords.map((r) => SOURCE_TYPE_NAMES[r.source_type] ?? r.source_type)).join(", ");
  const badge = `Based on ${citedRecords.length} records${sourceTypes ? `: ${sourceTypes}` : ""}`;

  // ---- Front-line review card: Prompt 4 by default, code when opted in ----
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
  verification.card = "verified";
  const verifyCard = (o, checkByReference = byReference) => [...startAnswer("reviewCard"), ...Object.keys(CARD_FALLBACK).flatMap((field) => {
    const problems = claimNumberProblems(o[field], cardRecords, cardCounts, { byReference: checkByReference, labels: labelsFor(cardRecords) });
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
  const checkCard = (o) => [
    ...(/^Threadline noticed\b/.test(o.noticed.trim()) ? [] : ['"noticed" must begin with "Threadline noticed".']),
    ...(cardWordCount({ ...o, evidence_badge: badge }) <= 80 ? [] : [`The card has ${cardWordCount({ ...o, evidence_badge: badge })} words; the limit is 80 across all text fields. Shorten it.`]),
  ];
  const cardStep = { name: "reviewCard", schema: schemas.reviewCard, verify: verifyCard, checks: checkCard };
  onStep("reviewCard");
  let card;
  if (config.codeReviewCard) {
    const checked = checkStepOutput({
      ...cardStep,
      output: {
        card_title: `Possible pattern: ${pattern_type}`,
        noticed: `Threadline noticed a possible pattern at ${location}.`,
        why_it_may_matter: "Review the full findings, including records that do not fit, before deciding.",
        possible_options: options.options.map((o) => o.title),
        evidence_badge: badge,
        confidence: pattern.confidence,
        question: "Does this match what you see on shift?",
      },
    });
    card = checked.output;
    log.push(...checked.log);
  } else {
    card = await step({
      ...cardStep, temperature: config.temperatures.reviewCard,
      prompt: buildReviewCardPrompt({ vignette: pattern, analysis, options, byReference }),
    });
  }

  if (card.evidence_badge !== badge) note("reviewCard", `evidence_badge "${card.evidence_badge}" → "${badge}"`);
  card.evidence_badge = badge;
  if (card.confidence !== pattern.confidence) note("reviewCard", `confidence ${card.confidence} → ${pattern.confidence} (the pattern's confidence)`);
  card.confidence = pattern.confidence;
  // A replaced line can make the card longer: say so rather than hide it.
  if (verification.card === "replaced" && cardWordCount(card) > 80) {
    note("reviewCard", `the card is ${cardWordCount(card)} words after the replacement (limit 80)`);
  }

  // W1 and W4 (src/wording.js): flagged and shown, kept as written, no retry (founder,
  // 2026-11-26). The records show things happening together; people decide what caused what.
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

  // Numbers by reference: every check above ran on the references; now fill them in with the
  // records' real values, so people read "90 minutes", "96%", "15:30".
  let steps = { pattern, analysis, evidence, options, card };
  if (byReference) {
    const { value, resolved, unresolved } = resolveReferences({ pattern, analysis, options, card }, byId);
    // Reference expansion can add words. Check the actual displayed card too.
    if (config.codeReviewCard) {
      const checked = checkStepOutput({ ...cardStep, output: value.card, verify: (o) => verifyCard(o, false) });
      value.card = checked.output;
      log.push(...checked.log);
    }
    steps = { ...value, evidence };
    verification.references = { resolved, unresolved };
    if (unresolved) note("references", `${unresolved} reference(s) couldn't be filled in and show as "[figure not found]"`);
  }

  return {
    steps,
    log,
    meta: {
      domain, pattern_type, location,
      windows: windows.map((w) => ({ start: w.start, end: w.end })),
      source_ids: [...allIds],
      verification,
      meaning,
      safety_conditions: safetyConditionsIn([...flowRecords, ...qualitativeRecords], pack),
      placeholder_evidence: evidence.some((e) => e.synthetic_placeholder) &&
        options.options.some((o) => o.evidence_ids.some((id) => evidence.find((e) => e.evidence_id === id)?.synthetic_placeholder)),
    },
  };
}

// ---------- Helpers for the steps ----------

// Records as the model sees them (without the app's bookkeeping fields).
const forModel = (records) => records.map(({ file, synthetic, ...rest }) => rest);
const forEvidencePrompt = ({ evidence_id, title, source_type, strength, summary, applies_when }) =>
  ({ evidence_id, title, source_type, strength, summary, applies_when });
const unique = (list) => [...new Set(list)];

/**
 * The retry message when no option is "Learn more". Issue 15 (founder, 2026-11-25): with the
 * most options the schema allows, "keep your other options" left no room for one, and the model
 * sent the same answer back (the step stopped 3 times, never fixed by the retry). So with a full
 * list, it asks to replace the lowest-ranked option that isn't the leading one.
 */
export function learnMoreProblem(options, maxOptions = 3) {
  const ask = 'Include at least one option whose "type" is exactly "Learn more": for example, track this pattern for two weeks, ' +
    "or bring it to an existing huddle, before changing anything.";
  if (options.options.length < maxOptions) return `${ask} Keep your other options.`;
  return `${ask} You already have ${options.options.length} options, the most allowed: replace the one you rank lowest ` +
    `(not the leading option, ${options.recommendation.leading_option_id}) with the "Learn more" option, and keep the others as they are.`;
}

/** Remove edges that point at missing nodes; shorten labels longer than 6 words. */
function tidyGraph(graph, note) {
  const ids = new Set(graph.nodes.map((n) => n.id));
  const before = graph.edges.length;
  graph.edges = graph.edges.filter((e) => ids.has(e.source) && ids.has(e.target));
  if (graph.edges.length < before) note(`removed ${before - graph.edges.length} graph edge(s) pointing at missing nodes`);
  for (const n of graph.nodes) {
    const w = n.label.trim().split(/\s+/);
    if (w.length > 6) {
      note(`node "${n.id}" label shortened to 6 words`);
      n.label = w.slice(0, 6).join(" ");
    }
  }
}

/**
 * Pick evidence items for this Thread: same domain, and an applies_when phrase that
 * shares at least 2 meaningful words with what the analysis found (its contributing
 * conditions, compounding factors and policy gap). Best matches first, at most 4.
 */
export function selectEvidence(library, domain, analysis) {
  const found = new Set(words([
    ...analysis.contributing_conditions.map((c) => c.condition),
    ...analysis.compounding_factors,
    analysis.policy_practice_gap.what_records_suggest,
    analysis.policy_practice_gap.what_policy_expects,
  ].join(" ")));
  return library
    .filter((e) => e.domain === domain)
    .map((e) => ({ e, score: Math.max(0, ...e.applies_when.map((phrase) => words(phrase).filter((w) => found.has(w)).length)) }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.e);
}

// Rule 6 of Prompt 3: never propose monitoring, scoring or disciplining individuals.
function individualMonitoringProblems(o) {
  const text = JSON.stringify(o);
  const m = text.match(/\b(monitor|track|score|rank|audit|disciplin)\w*\s+(individual|each|every|specific)\s+(staff|nurses?|physicians?|workers?|operators?|inspectors?|contractors?|employees?|members?)\b/i);
  return m ? [`Don't propose monitoring, scoring or disciplining individuals ("${m[0]}"). Focus on system conditions and roles.`] : [];
}

/** Evidence and confidence rules for Prompt 3's output (changes `options`). */
function enforceEvidenceRules(options, evidence, patternConfidence, note) {
  for (const o of options.options) {
    if (o.evidence_ids.length === 0) {
      if (o.evidence_strength !== "None") note(`${o.option_id}: evidence_strength ${o.evidence_strength} → None (no library evidence cited)`);
      o.evidence_strength = "None";
      if (!/No library evidence/i.test(o.local_fit)) {
        note(`${o.option_id}: local_fit now states "No library evidence"`);
        o.local_fit = `No library evidence. ${o.local_fit}`.trim();
      }
    }
    o.trust_label = "Suggested";
  }
  const rec = options.recommendation;
  rec.trust_label = "Suggested";
  if (evidence.length === 0 && rec.confidence !== "Low") {
    note(`recommendation confidence ${rec.confidence} → Low (no library evidence)`);
    rec.confidence = "Low";
  }
  const capped = lowerOf(rec.confidence, patternConfidence);
  if (capped !== rec.confidence) {
    note(`recommendation confidence ${rec.confidence} → ${capped} (cannot exceed pattern confidence)`);
    rec.confidence = capped;
  }
}

/** Words across all of the card's text fields. */
export function cardWordCount(card) {
  const text = [card.card_title, card.noticed, card.why_it_may_matter, ...card.possible_options, card.evidence_badge, card.confidence, card.question].join(" ");
  return text.split(/\s+/).filter(Boolean).length;
}
