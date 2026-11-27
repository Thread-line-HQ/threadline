// evidenceView.js — the words the manager brief shows about checked evidence (goal D:
// visible reasoning). Each finding with its proof (the exact quote, or the field values
// from the flow row), a one-line summary of the checks, what was removed and why, and the
// policy's own wording. Plain code: signals-ui.js draws it.

import { fieldName } from "./records.js";

const quoted = (s) => `“${s}”`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const LEVELS = ["Low", "Medium", "High"]; // confidence, lowest first

/**
 * @param {object} pattern  Prompt 1's output (after checks).
 * @returns {Array<{source_id: string, finding: string, trust_label: string, proof: string|null}>}
 *          proof is null for runs recorded before findings carried quotes or values.
 */
export function evidenceLines(pattern) {
  return pattern.supporting_evidence.map((e) => {
    let proof = null;
    if (e.quote?.trim()) proof = quoted(e.quote.trim());
    else if (e.record_values?.length) proof = e.record_values.map((v) => `${fieldName(v.field)}: ${v.value}`).join(" · ");
    return { source_id: e.source_id, finding: e.finding, trust_label: e.trust_label, proof };
  });
}

/** One line on what was checked, from meta.verification (undefined for older runs). */
export function verificationSummary(v) {
  if (!v) return "Recorded before findings were checked against their records.";
  const a = v.analysis;
  const m = v.map;
  const w = v.wording;
  const wChanged = w ? w.replaced.length + w.removed.length : 0;
  const counts = [
    `${v.findings_verified} of ${plural(v.findings_checked, "finding")}`,
    ...(a ? [`${a.claims_verified} of ${plural(a.claims_checked, "analysis claim")}`] : []),
    ...(m ? [`${m.nodes_verified} of ${plural(m.nodes_checked, "map node")}`] : []),
    ...(w ? [`${w.checked - wChanged} of ${w.checked} other passage${w.checked === 1 ? "" : "s"}`] : []),
  ];
  const joined = counts.length > 1 ? `${counts.slice(0, -1).join(", ")} and ${counts.at(-1)}` : counts[0];
  const parts = [`Checked against their records: ${joined} verified`];
  const removed = v.findings_removed.length + (a?.claims_removed.length ?? 0) + (m?.nodes_removed.length ?? 0) + (w?.removed.length ?? 0);
  if (removed) parts.push(`${removed} removed as unverified`);
  if (w?.replaced.length) parts.push(`${w.replaced.length} passage${w.replaced.length === 1 ? "'s" : "s'"} wording replaced`);
  if (v.fixed_on_retry) parts.push(`${v.fixed_on_retry} fixed or dropped on retry`);
  const relabelled = (v.findings_labels_corrected ?? 0) + (a?.labels_corrected ?? 0) + (m?.labels_corrected ?? 0);
  if (relabelled) parts.push(`${plural(relabelled, "trust label")} corrected`);
  parts.push({ verified: "policy wording verified", removed: "policy wording couldn't be verified and was removed" }[v.policy_quote] ?? "no policy cited");
  if (v.policy_quote === "verified" && v.policy_quote_extended) parts.push(`the draft's policy quote (“${v.policy_quote_extended.from}”) was too short and was extended to the policy's whole sentence`);
  if (v.card === "verified") parts.push("review card wording verified");
  if (v.card === "replaced") parts.push("review card wording replaced (it mentioned figures not in the records)");
  if (v.windows?.uncited.length) {
    const n = v.windows.uncited.length;
    const listed = n > 3 ? `${v.windows.uncited.slice(0, 3).join("; ")} and ${n - 3} more` : v.windows.uncited.join("; ");
    parts.push(`${n} of ${v.windows.total} time windows ${n === 1 ? "has" : "have"} no cited record (${listed})`);
  }
  if (v.rationale === "shortened") parts.push("recommendation shortened to two sentences");
  if (v.learn_more === "relabelled") parts.push('a "Learn more" option that changed something was relabelled');
  for (const s of v.safety_left_out?.left ?? []) {
    parts.push(s.source_ids.length === 1
      ? `${s.source_ids[0]} describes a safety-relevant condition (${s.label}) but the draft neither cites it nor lists it as not fitting`
      : `none of the ${s.source_ids.length} records that show a safety-relevant condition (${s.label}) is cited in the draft`);
  }
  for (const s of v.safety_not_fit?.left ?? []) {
    parts.push(`${s.source_id} describes a safety-relevant condition (${s.label}) but was listed as not fitting, even after a retry`);
  }
  const c = v.confidence;
  if (c && LEVELS.indexOf(c.model) < LEVELS.indexOf(c.supported)) {
    parts.push(`the draft's confidence (${c.model}) is lower than its cited records support (${c.supported}); kept as the model wrote it`);
  }
  return parts.join("; ") + ".";
}

/**
 * The checks panel: one row per kind of check, from meta.verification (null for older runs).
 * A count row is "complete" only when every item checked was verified; otherwise `missing`
 * says how many were removed or replaced (listed under "Removed or replaced as unverified").
 * @returns {Array<{label: string, value: string, complete: boolean, missing?: number, plain?: boolean}>|null}
 */
export function checkRows(v) {
  if (!v) return null;
  const count = (label, verified, checked) =>
    ({ label, value: `${verified} / ${checked}`, complete: verified === checked, missing: checked - verified });
  const rows = [count("Findings", v.findings_verified, v.findings_checked)];
  if (v.analysis) rows.push(count("Analysis claims", v.analysis.claims_verified, v.analysis.claims_checked));
  if (v.map) rows.push(count("Map nodes", v.map.nodes_verified, v.map.nodes_checked));
  if (v.wording) {
    const changed = v.wording.replaced.length + v.wording.removed.length;
    rows.push(count("Other passages", v.wording.checked - changed, v.wording.checked));
  }
  const policy = { verified: [v.policy_quote_extended ? "verified (extended to its whole sentence)" : "verified", true], removed: ["couldn't be verified; removed", false] }[v.policy_quote] ?? ["no policy cited", true];
  rows.push({ label: "Policy wording", value: policy[0], complete: policy[1] });
  if (v.card) {
    const card = { verified: ["verified", true], replaced: ["replaced (it mentioned figures not in the records)", false] }[v.card] ?? [v.card, true];
    rows.push({ label: "Review card wording", value: card[0], complete: card[1] });
  }
  rows.push({ label: "Fixed or dropped on retry", value: String(v.fixed_on_retry ?? 0), complete: true, plain: true });
  return rows;
}

/**
 * The checks in one short line, for the card under "What Threadline noticed" (the full sentence is
 * under the title and in "What was checked"). Always says how many were removed or replaced.
 */
export function checkShort(v) {
  if (!v) return verificationSummary(v);
  const removed = v.findings_removed.length + (v.analysis?.claims_removed.length ?? 0) + (v.map?.nodes_removed.length ?? 0) +
    (v.wording?.removed.length ?? 0) + (v.policy_quote === "removed" ? 1 : 0);
  const replaced = (v.wording?.replaced.length ?? 0) + (v.card === "replaced" ? 1 : 0);
  const changes = [removed ? `${removed} removed` : "", replaced ? `${replaced} replaced` : ""].filter(Boolean).join(" and ");
  return `Checked against the records; ${changes ? `${changes} as unverified` : "nothing removed"}.`;
}

/**
 * The checking, shown as it happens the first time a Thread opens (design update, phase 4): up
 * to three steps, each with its result, and a one-line summary for under the title. Every number
 * comes from checkRows, so the screen never shows one the saved run doesn't have.
 * @returns {{steps: Array<{doing: string, done: string}>, summary: string, removed: number}|null}
 *          null for runs recorded before findings were checked.
 */
export function checkSequence(v) {
  const rows = checkRows(v);
  if (!rows) return null;
  const row = (label) => rows.find((r) => r.label === label);
  const ONE = { Findings: "finding", "Analysis claims": "analysis claim", "Map nodes": "map node", "Other passages": "other passage" };
  const said = (r) => {
    const [verified, checked] = r.value.split(" / ");
    return `${verified} of ${checked} ${checked === "1" ? ONE[r.label] : r.label.toLowerCase()}`;
  };
  const counted = rows.filter((r) => r.missing !== undefined);
  const steps = [{ doing: "Checking each finding against the record it cites", done: `${said(row("Findings"))} verified` }];
  const deeper = [row("Analysis claims"), row("Map nodes")].filter(Boolean);
  if (deeper.length) steps.push({ doing: "Checking the analysis and the map against the records", done: `${deeper.map(said).join(", ")} verified` });
  const policy = {
    verified: v.policy_quote_extended ? "policy wording verified (extended to its whole sentence)" : "policy wording verified",
    removed: "policy wording couldn't be verified and was removed",
  }[v.policy_quote] ?? "no policy cited";
  const card = { verified: "review card wording verified", replaced: "review card wording replaced (it mentioned figures not in the records)" }[v.card];
  const wording = [row("Other passages") && `${said(row("Other passages"))} verified`, policy, card].filter(Boolean);
  steps.push({ doing: "Checking the wording and the policy", done: capital(wording.join("; ")) });
  const removed = counted.reduce((n, r) => n + r.missing, 0) + (v.policy_quote === "removed" ? 1 : 0) + (v.card === "replaced" ? 1 : 0);
  const summary = `${counted.map(said).join(", ")} verified; ${removed ? `${removed} removed or replaced as unverified` : "nothing removed"}`;
  return { steps, summary: capital(summary), removed };
}
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The wording check's rows (meta.meaning; empty for runs from before it). Flags are kept as the
 * model wrote them and listed by flaggedLines(); relabelled roles are corrections, like trust labels.
 * @returns {Array<{label: string, value: string, complete: boolean, plain?: boolean}>}
 */
export function meaningRows(m) {
  if (!m) return [];
  const flag = (label, n, what) => ({ label, value: n ? `${plural(n, what)} flagged` : "none", complete: n === 0 });
  return [
    flag("Causes stated as fact", m.causes.length, "sentence"),
    flag("One record written as many", m.one_as_many.length, "passage"),
    { label: "Roles relabelled Inferred", value: String(m.roles_inferred.length), complete: true, plain: true },
  ];
}

/** What the wording check flagged, one line each (kept as written; people decide). */
export function flaggedLines(m) {
  if (!m) return [];
  return [
    ...m.causes.map((c) => `${TEXT_NAMES[c.field] ?? CARD_NAMES[c.field] ?? c.field}: ${quoted(c.sentence)} states a cause (${c.words.map(quoted).join(", ")}); the records show these happened together.`),
    ...m.one_as_many.map((x) => `${TEXT_NAMES[x.field] ?? CARD_NAMES[x.field] ?? x.field}: ${quoted(x.phrase)} is written about many, from ${plural(x.records, "record")}.`),
    ...m.roles_inferred.map((r) => `Pressure map: the role ${quoted(r.role)} was ${r.from}; relabelled Inferred, as no record it cites names this role.`),
  ];
}
const CARD_NAMES = { "card.noticed": "Review card, what was noticed", "card.why_it_may_matter": "Review card, why it may matter" };

const TEXT_NAMES = {
  pattern_statement: "Pattern statement",
  "possible_vignette.situation": "Situation",
  "possible_vignette.what_appears_to_happen": "What appears to happen",
  "possible_vignette.observed_effects": "Observed effects",
  evidence_that_does_not_fit: "Evidence that does not fit",
  compounding_factors: "Where small variations combine",
  "policy_practice_gap.what_policy_expects": "Policy expects",
  "policy_practice_gap.what_records_suggest": "Records suggest",
};

/** What was removed as unverified, and why, one line each. */
export function removedLines(v) {
  if (!v) return [];
  const listNames = { contributing_conditions: "Contributing condition", pressure_map: "Pressure map" };
  return [
    ...v.findings_removed.map((r) => `Finding ${quoted(r.finding)} (${r.source_id}): ${r.problem.replace(`${r.source_id}: `, "")}`),
    ...(v.analysis?.claims_removed ?? []).map((r) => `${listNames[r.list] ?? r.list} ${quoted(r.text)}: ${r.problem.replace(`${r.list}: `, "").replace(`"${r.text}" `, "")}`),
    ...(v.map?.nodes_removed ?? []).map((r) => `Map node ${quoted(r.text)}: ${r.problem.replace("graph.nodes: ", "").replace(`"${r.text}" `, "")}`),
    ...(v.wording?.removed ?? []).map((r) => `${TEXT_NAMES[r.list] ?? r.list} ${quoted(r.text)}: ${r.problem.replace(`${r.list}: `, "").replace(`"${r.text}" `, "")}`),
    ...(v.wording?.replaced ?? []).map((r) => `${TEXT_NAMES[r.field] ?? r.field} (wording replaced) ${quoted(r.text)}: ${r.problem.replace(`${r.field}: `, "").replace(`"${r.text}" `, "")}`),
  ];
}

/** "Policy wording (HC-POL-CTAS-ESC): “…”", or null when there's no verified quote. */
export function policyWording(gap) {
  if (!gap.policy_source_id || !gap.policy_quote?.trim()) return null;
  return `Policy wording (${gap.policy_source_id}): ${quoted(gap.policy_quote.trim())}`;
}

/**
 * Trust labels for the policy-practice box, only where the records back them: "what the policy
 * expects" is Authoritative only when a policy is cited (otherwise Inferred, with a note), and
 * "what the records suggest" is Observed only when at least one finding was verified.
 * Runs from before the checks keep the labels they had.
 */
export function gapLabels(gap, v) {
  const expects = gap.policy_source_id ? "Authoritative" : "Inferred";
  const suggests = v && v.findings_verified === 0 ? "Inferred" : "Observed";
  const note = gap.policy_source_id ? null : "No policy was cited for this, so what the policy expects is unconfirmed.";
  return { expects, suggests, note };
}
