// analysis.js — step 2 of 4: the system analysis (Prompt 2).
//
//   prompt        buildAnalysisPrompt (src/prompts/analysis.js), given the policies and the pattern
//   answer format schemas.analysis (src/schemas/analysis.json)
//   code checks   at least one alternative explanation and one open question; unique map node ids
//                 (retry, then the run stops)
//   checked against the records
//                 the figures in each claim and map label, the policy quote, the gap's wording
//                 (retry, then removed, replaced or accepted, and logged)
//   in code       a record the pattern listed as not fitting (unless it's a safety-relevant record)
//                 is taken off whatever cites it (an item left with no record is removed); trust
//                 labels fitted to the records cited
//   hands on      the analysis as kept (with its fixes)
//
// Moved here unchanged from the old runPipeline.

import { buildAnalysisPrompt } from "../prompts/analysis.js";
import { SOURCE_TYPE_NAMES, isPolicy } from "../records.js";
import { claimNumberProblems, fullSentenceFor, policyQuoteProblem, fittingTrustLabel } from "../verify.js";
import { roleUnsupported } from "../wording.js";
import { forModel, tidyGraph } from "./helpers.js";
import { CLAIM_LISTS, GAP_LINES, VIGNETTE_PARTS, PLAIN } from "./textChecks.js";

export function analysisStep(ctx) {
  const {
    pattern, policies, inputRecords, allIds, byId, safetyHits,
    thresholds, labelsFor, byReference, verification, meaning, wording, note,
    startAnswer, fieldIssues, itemIssues,
  } = ctx;

  const citedBy = (claim) => claim.source_ids.map((id) => byId.get(id)).filter(Boolean);

  // A policy quote copied exactly but too short is extended to its whole sentence in the policy,
  // instead of a retry (issue 13, founder 2026-11-24). Set for the answer the step keeps.
  let policyQuoteExtended = null;

  return {
    name: "analysis",
    schema: "analysis",
    prompt: () => buildAnalysisPrompt({ policies: forModel(policies), vignette: pattern, byReference }),
    sourceIds: () => allIds,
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
    retry: "One retry, with the problems listed. After it: a claim or map node whose figures aren't in its records is removed; " +
      "a policy quote that still doesn't match its policy is blanked; wording with figures that aren't in the records is replaced by a plain line " +
      "(or the list item removed); a policy quote that is copied exactly but too short is extended to its whole sentence with no retry; " +
      "a missing alternative explanation or open question, or repeated map node ids, stops the run.",
    after: (analysis) => {
      // A record the pattern step listed under "evidence that does not fit" (and didn't cite as
      // support) isn't cited by the analysis either: code takes its ID off each contributing
      // condition, pressure-map line and map node, and removes an item left with no record.
      // No retry: the pattern step has already judged the record (founder, 2026-12-05; tried on
      // the saved runs first: the eyewash and forklift-alarm decoys in the Thread map).
      // A record code matched to a safety-relevant condition is left alone: code judges that it
      // supports the pattern, and a safety record isn't taken off the map (AGENTS.md rule 3).
      const supported = new Set(pattern.supporting_evidence.map((e) => e.source_id));
      const safetyIds = new Set(safetyHits.flatMap((h) => h.source_ids));
      const namedNotFit = (id) => pattern.evidence_that_does_not_fit
        .some((entry) => new RegExp(`${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(entry));
      const notFit = new Set([...allIds].filter((id) => !supported.has(id) && !safetyIds.has(id) && namedNotFit(id)));
      const notFitLists = [
        ["contributing_conditions", analysis.contributing_conditions, (c) => c.condition],
        ["pressure_map", analysis.pressure_map, (p) => p.role],
        ["graph.nodes", analysis.graph.nodes, (n) => n.label],
      ];
      for (const [list, items, labelOf] of notFitLists) {
        for (const item of [...items]) {
          const ids = item.source_ids.filter((id) => notFit.has(id));
          if (ids.length === 0) continue;
          item.source_ids = item.source_ids.filter((id) => !notFit.has(id));
          const entry = { list, text: labelOf(item), source_ids: ids };
          if (item.source_ids.length === 0) {
            items.splice(items.indexOf(item), 1); // a map node's lines go in tidyGraph below
            verification.not_fit_cited.removed.push(entry);
            note("analysis", `${list}: "${labelOf(item)}": cites only ${ids.join(", ")}, listed as not fitting the pattern; removed`);
          } else {
            verification.not_fit_cited.dropped.push(entry);
            note("analysis", `${list}: "${labelOf(item)}": ${ids.join(", ")} taken off (listed as not fitting the pattern)`);
          }
        }
      }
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
      return { analysis };
    },
  };
}
