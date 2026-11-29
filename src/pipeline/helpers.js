// helpers.js — small helpers the pipeline steps share. Moved here unchanged from the bottom of
// the old src/pipeline.js; only "export" was added so the step files can use them.

import { words } from "../passages.js";
import { lowerOf } from "../records.js";

// Records as the model sees them (without the app's bookkeeping fields).
export const forModel = (records) => records.map(({ file, synthetic, ...rest }) => rest);
export const forEvidencePrompt = ({ evidence_id, title, source_type, strength, summary, applies_when }) =>
  ({ evidence_id, title, source_type, strength, summary, applies_when });
export const unique = (list) => [...new Set(list)];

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
export function tidyGraph(graph, note) {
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
export function individualMonitoringProblems(o) {
  const text = JSON.stringify(o);
  const m = text.match(/\b(monitor|track|score|rank|audit|disciplin)\w*\s+(individual|each|every|specific)\s+(staff|nurses?|physicians?|workers?|operators?|inspectors?|contractors?|employees?|members?)\b/i);
  return m ? [`Don't propose monitoring, scoring or disciplining individuals ("${m[0]}"). Focus on system conditions and roles.`] : [];
}

/** Evidence and confidence rules for Prompt 3's output (changes `options`). */
export function enforceEvidenceRules(options, evidence, patternConfidence, note) {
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
