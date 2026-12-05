// context.js — everything one pipeline run shares: what goes in, the log, the tallies, and the
// checking set-up that more than one step uses. Moved here unchanged from the start of the old
// runPipeline; the steps read what they need from it.

import { runStep } from "../llm.js";
import { qualitativeNear, policiesFor, safetyConditionsIn } from "../records.js";
import { thresholdsOf, safetyLabelsOf, categoryPhrasesFor } from "../verify.js";
import { unique } from "./helpers.js";
import { makeTextChecks } from "./textChecks.js";

export function makeContext({ windows, records, rules, evidenceLibrary, schemas, config, ask, onStep }) {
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
  const { hits: safetyHits, negated: safetyNegated } = safetyConditionsIn([...flowRecords, ...qualitativeRecords], pack, { withNegated: true });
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
    good_catch: { asked: 0, removed: [] },
    not_fit_cited: { dropped: [], removed: [] },
  };
  // The wording check (docs/specs/2026-11-26-wording-check.md), kept beside meta.verification as
  // meta.meaning. contradictions: removed or replaced after the retry (also listed in
  // verification's removed and replaced items); asked: how many such problems the first answers
  // had; causes and one_as_many: flagged, kept as written; roles_inferred: relabelled Inferred
  // in code (also counted in verification.analysis.labels_corrected).
  const meaning = { asked: 0, contradictions: [], causes: [], one_as_many: [], roles_inferred: [] };

  const context = {
    windows, records, rules, evidenceLibrary, schemas, config, onStep,
    domain, pattern_type, location, pack, trigger,
    log, note, step,
    flowRecords, nearByWindow, qualitativeRecords, policies, inputRecords, byId, recordIds, allIds,
    thresholds, safetyHits, safetyNegated, labelsFor, byReference, verification, meaning,
  };
  return Object.assign(context, makeTextChecks(context));
}
