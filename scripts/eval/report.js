// report.js — turns an evaluation summary into scorecard.md (plain language, Markdown).

const pct = (x) => `${Math.round(x * 100)}%`;
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

const STAGE_NAMES = {
  healthcare: "Healthcare pack (benchmark + decoys)",
  healthcare_update: "Healthcare update (second flow file, same Thread)",
  energy: "Energy pack (benchmark + decoys)",
};

/** Share of runs where a check passed, among runs that have that check. */
function checkRate(scored, list, id) {
  const found = scored.map((s) => s[list].filter((c) => c.id === id)).filter((cs) => cs.length > 0);
  if (found.length === 0) return null;
  return avg(found.map((cs) => (cs.every((c) => c.pass) ? 1 : 0)));
}

/** "17 of 18 verified (1 removed as unverified; 2 fixed or dropped on retry)", over the runs that have a tally. */
function verificationLines(scored) {
  const tallies = scored.map((s) => s.verification).filter(Boolean);
  if (tallies.length === 0) return ["| Findings checked against their source | n/a (no completed run) |", "| Policy quote verified | n/a |"];
  const sum = (key) => tallies.reduce((n, t) => n + (Array.isArray(t[key]) ? t[key].length : t[key]), 0);
  return [
    `| Findings checked against their source | ${sum("findings_verified")} of ${sum("findings_checked")} verified (${sum("findings_removed")} removed as unverified; ${sum("fixed_on_retry")} fixed or dropped on retry) |`,
    `| Policy quote verified | ${tallies.filter((t) => t.policy_quote === "verified").length} of ${tallies.length} runs |`,
    // Issue 13: a short policy quote extended in code to its whole sentence, instead of a retry.
    `| Policy quote extended to its whole sentence (no retry) | ${tallies.filter((t) => t.policy_quote_extended).length} of ${tallies.length} runs |`,
    analysisLine(tallies),
    ...mapAndCardLines(tallies, scored),
    ...meaningLines(scored),
    ...patternCheckLines(tallies),
  ];
}

/**
 * The pattern check (src/pipeline/patternCheck.js), only in runs that had it: concerns from the
 * second reading, sent in the pattern step's retry, and how many records were still cited after it.
 */
function patternCheckLines(tallies) {
  const checks = tallies.map((t) => t.pattern_check).filter(Boolean);
  if (checks.length === 0) return [];
  const ran = checks.filter((c) => c.ran);
  const concerns = ran.flatMap((c) => c.concerns);
  const ids = (list) => [...new Set(list.map((c) => c.source_id))].join(", ");
  const still = concerns.filter((c) => c.still_cited);
  return [
    `| Pattern check: runs where it ran | ${ran.length} of ${checks.length} |`,
    `| Pattern check: concerns sent in the retry | ${concerns.length ? `${concerns.length} in ${ran.filter((c) => c.concerns.length).length} runs (${ids(concerns)})` : "none"} |`,
    `| Pattern check: record still cited after the retry (noted, kept) | ${still.length ? `${still.length} (${ids(still)})` : "none"} |`,
  ];
}

/**
 * The wording check (docs/specs/2026-11-26-wording-check.md): does the wording say what the
 * records say? Counts over the runs that have it; each flagged sentence is listed below the table.
 */
function meaningLines(scored) {
  const runs = scored.map((s) => s.meaning).filter(Boolean);
  if (runs.length === 0) return ["| Wording check (what the wording claims) | n/a (runs from before this check) |"];
  const total = (key) => runs.reduce((n, m) => n + m[key].length, 0);
  const inRuns = (key) => runs.filter((m) => m[key].length).length;
  const asked = runs.reduce((n, m) => n + m.asked, 0);
  const counted = (key, what) => (total(key) ? `${total(key)} ${what} in ${inRuns(key)} of ${runs.length} runs` : "none");
  return [
    `| States a cause as fact (flagged, kept as written) | ${counted("causes", total("causes") === 1 ? "sentence" : "sentences")} |`,
    `| Wording contradicts its record (retried, then removed) | ${asked || total("contradictions") ? `${asked} on a first answer; ${total("contradictions")} removed or replaced after the retry` : "none"} |`,
    `| One record written as many (flagged, kept as written) | ${counted("one_as_many", total("one_as_many") === 1 ? "passage" : "passages")} |`,
    `| Roles relabelled Inferred (no cited record names them) | ${counted("roles_inferred", total("roles_inferred") === 1 ? "role" : "roles")} |`,
  ];
}

const FLAG_NAMES = {
  pattern_statement: "pattern statement", "possible_vignette.situation": "situation",
  "possible_vignette.what_appears_to_happen": "what appears to happen", "possible_vignette.observed_effects": "observed effects",
  "policy_practice_gap.what_records_suggest": "records suggest", "card.noticed": "card, noticed", "card.why_it_may_matter": "card, why it may matter",
};
/** Every flagged passage, one line each, with its run number. */
function flaggedLines(scored) {
  return scored.flatMap((s, i) => [
    ...(s.meaning?.causes ?? []).map((c) => `- Run ${i + 1}, ${FLAG_NAMES[c.field] ?? c.field}: states a cause ("${c.words.join('", "')}"): ${c.sentence}`),
    ...(s.meaning?.one_as_many ?? []).map((m) => `- Run ${i + 1}, ${FLAG_NAMES[m.field] ?? m.field}: "${m.phrase}" from ${m.records} record${m.records === 1 ? "" : "s"}`),
    ...(s.meaning?.roles_inferred ?? []).map((r) => `- Run ${i + 1}, pressure map: role "${r.role}" relabelled ${r.from} → Inferred (cites ${r.source_ids.join(", ") || "no record"})`),
  ]);
}

/** The Thread map's nodes, and the review card's wording. */
function mapAndCardLines(tallies, scored) {
  const maps = tallies.map((t) => t.map).filter(Boolean);
  const cards = tallies.map((t) => t.card).filter((c) => c && c !== "not checked");
  const sum = (key) => maps.reduce((n, t) => n + (Array.isArray(t[key]) ? t[key].length : t[key]), 0);
  return [
    maps.length
      ? `| Map nodes checked against their records | ${sum("nodes_verified")} of ${sum("nodes_checked")} verified (${sum("nodes_removed")} removed as unverified; ${sum("labels_corrected")} trust labels corrected) |`
      : "| Map nodes checked against their records | n/a (runs from before this check) |",
    cards.length
      ? `| Review card wording verified | ${cards.filter((c) => c === "verified").length} of ${cards.length} runs |`
      : "| Review card wording verified | n/a (runs from before this check) |",
    wordingLine(tallies),
    ...windowAndRationaleLines(scored),
    safetyNotFitLine(scored),
    safetyLeftOutLine(scored),
    ...confidenceLines(scored),
    ...referenceLines(tallies),
  ];
}

/** Numbers by reference: how many references were filled in (only when it was on). */
function referenceLines(tallies) {
  const refs = tallies.map((t) => t.references).filter(Boolean);
  if (refs.length === 0) return [];
  const resolved = refs.reduce((n, r) => n + r.resolved, 0);
  const unresolved = refs.reduce((n, r) => n + r.unresolved, 0);
  return [`| References filled in | ${resolved} (${unresolved} not found) |`];
}

/** Time windows with at least one cited record, and rationales code had to shorten. Run numbers count every run, failed ones too. */
function windowAndRationaleLines(scored) {
  const runs = scored.map((s, i) => ({ w: s.verification?.windows, r: s.verification?.rationale, run: i + 1 })).filter((x) => x.w);
  if (runs.length === 0) return ["| Time windows with a cited record | n/a (runs from before this check) |"];
  const total = runs.reduce((n, x) => n + x.w.total, 0);
  const cited = runs.reduce((n, x) => n + x.w.cited, 0);
  const uncited = new Map(); // window → runs
  for (const x of runs) for (const label of x.w.uncited) uncited.set(label, [...(uncited.get(label) ?? []), x.run]);
  const detail = uncited.size ? ` (uncited: ${[...uncited].map(([label, rs]) => `${label} in run${rs.length === 1 ? "" : "s"} ${rs.join(", ")}`).join("; ")})` : "";
  return [
    `| Time windows with a cited record | ${cited} of ${total}${detail} |`,
    `| Recommendation rationale shortened to two sentences | ${runs.filter((x) => x.r === "shortened").length} of ${runs.length} runs |`,
  ];
}

/** Records that describe a safety-relevant condition but were listed as not fitting. Run numbers count every run. */
function safetyNotFitLine(scored) {
  const runs = scored.map((s, i) => ({ t: s.verification?.safety_not_fit, run: i + 1 })).filter((x) => x.t);
  if (runs.length === 0) return "| Safety records listed as not fitting | n/a (runs from before this check) |";
  const asked = runs.reduce((n, x) => n + x.t.asked, 0);
  if (asked === 0) return "| Safety records listed as not fitting | none |";
  const left = new Map(); // record → runs
  for (const x of runs) for (const id of new Set(x.t.left.map((l) => l.source_id))) left.set(id, [...(left.get(id) ?? []), x.run]);
  const n = [...left.values()].reduce((sum, rs) => sum + rs.length, 0);
  const detail = n ? `: ${[...left].map(([id, rs]) => `${id} in run${rs.length === 1 ? "" : "s"} ${rs.join(", ")}`).join("; ")}` : "";
  return `| Safety records listed as not fitting | ${asked} asked about on a retry (${Math.max(0, asked - n)} fixed; ${n} left as the model wrote ${n === 1 ? "it" : "them"}${detail}) |`;
}

/**
 * Pattern confidence (issue 14): changed between the first answer and the kept one, and below
 * what the cited records support. Run numbers count every run.
 */
function confidenceLines(scored) {
  const runs = scored.map((s, i) => ({ c: s.verification?.confidence, run: i + 1 })).filter((x) => x.c);
  if (runs.length === 0) {
    return ["| Confidence changed after the first answer | n/a (runs from before this check) |",
      "| Confidence below what the cited records support | n/a (runs from before this check) |"];
  }
  const levels = ["Low", "Medium", "High"];
  const changed = runs.filter((x) => x.c.first !== x.c.model);
  const below = runs.filter((x) => levels.indexOf(x.c.model) < levels.indexOf(x.c.supported));
  return [
    `| Confidence changed after the first answer | ${changed.length ? changed.map((x) => `run ${x.run} (${x.c.first} → ${x.c.model})`).join("; ") : "none"} |`,
    `| Confidence below what the cited records support | ${below.length
      ? `${below.length} of ${runs.length} runs: ${below.map((x) => `run ${x.run} (${x.c.model}; the records support ${x.c.supported})`).join("; ")}`
      : "none"} |`,
  ];
}

/** Safety records in neither list (issue 12): on a first answer, and still at the end. Run numbers count every run. */
function safetyLeftOutLine(scored) {
  const runs = scored.map((s, i) => ({ t: s.verification?.safety_left_out, run: i + 1 })).filter((x) => x.t);
  if (runs.length === 0) return "| Safety records in neither list | n/a (runs from before this check) |";
  const asked = runs.reduce((n, x) => n + x.t.asked, 0);
  const left = new Map(); // record(s) → runs
  for (const x of runs) for (const g of x.t.left) {
    const key = g.source_ids.length === 1 ? g.source_ids[0] : `${g.source_ids.length} rows for "${g.label}"`;
    left.set(key, [...(left.get(key) ?? []), x.run]);
  }
  if (asked === 0 && left.size === 0) return "| Safety records in neither list | none |";
  const detail = left.size ? `still in neither list at the end: ${[...left].map(([id, rs]) => `${id} in run${rs.length === 1 ? "" : "s"} ${rs.join(", ")}`).join("; ")}` : "all fixed on the retry";
  return `| Safety records in neither list | ${asked} on a first answer; ${detail} |`;
}

/** The rest of the text that describes the records (statement, vignette, lists, policy gap). */
function wordingLine(tallies) {
  const w = tallies.map((t) => t.wording).filter(Boolean);
  if (w.length === 0) return "| Other wording checked for numbers | n/a (runs from before this check) |";
  const checked = w.reduce((n, t) => n + t.checked, 0);
  const replaced = w.reduce((n, t) => n + t.replaced.length, 0);
  const removed = w.reduce((n, t) => n + t.removed.length, 0);
  return `| Other wording checked for numbers | ${checked - replaced - removed} of ${checked} verified (${replaced} replaced, ${removed} removed) |`;
}

/** Contributing conditions and pressure-map entries checked against their records. */
function analysisLine(tallies) {
  const a = tallies.map((t) => t.analysis).filter(Boolean);
  if (a.length === 0) return "| Analysis claims checked against their records | n/a (runs from before this check) |";
  const sum = (key) => a.reduce((n, t) => n + (Array.isArray(t[key]) ? t[key].length : t[key]), 0);
  return `| Analysis claims checked against their records | ${sum("claims_verified")} of ${sum("claims_checked")} verified (${sum("claims_removed")} removed as unverified; ${sum("labels_corrected")} trust labels corrected) |`;
}

/**
 * @param {object} summary  From runEvaluation(): { date, model, temperatures, runs, gitCommit,
 *                          answerKeyStatus, stages: { [stage]: { scored, consistency } } }
 * @returns {string}
 */
export function renderScorecard(summary) {
  const lines = [
    `# Threadline Signals scorecard: ${summary.date}`,
    "",
    `- Model: ${summary.model}`,
    `- Temperatures: ${Object.entries(summary.temperatures).map(([k, v]) => `${k} ${v}`).join(", ")}`,
    `- Runs per pack: ${summary.runs}`,
    `- Code version (git commit): ${summary.gitCommit}`,
    `- Numbers by reference: ${summary.numbersByReference ? "on" : "off"}`,
    `- Code-built review card: ${summary.codeReviewCard ? "on" : "off"}`,
    // Only from the pattern check's first scorecard on, so earlier scorecards read as they did.
    ...(summary.patternChecker ? ["- Pattern check (second reading of the cited records): on"] : []),
    `- Answer key: ${summary.answerKeyStatus}`,
    "",
    "All data is synthetic. \"Hard\" checks decide whether a run passed; \"soft\" checks are reported only.",
  ];

  for (const [stage, { scored, consistency }] of Object.entries(summary.stages)) {
    const ok = scored.filter((s) => !s.error);
    const rate = (list, id) => {
      const r = checkRate(scored, list, id);
      return r === null ? "n/a" : pct(r);
    };
    const decoyCitations = scored.filter((s) => s.hard.some((c) => c.id === "must_not_cite_anywhere" && !c.pass)).length;
    const seconds = scored.map((s) => s.seconds);
    lines.push(
      "",
      `## ${STAGE_NAMES[stage] ?? stage}`,
      "",
      "| Measure | Result |",
      "| --- | --- |",
      `| Hard pass rate | ${pct(avg(scored.map((s) => (s.passed ? 1 : 0))))} (${scored.filter((s) => s.passed).length} of ${scored.length} runs) |`,
      `| Required citations found | ${rate("hard", "pattern_must_cite_all")} |`,
      `| Runs citing an unrelated decoy | ${checkRate(scored, "hard", "must_not_cite_anywhere") === null ? "n/a" : `${decoyCitations} (target 0)`} |`,
      `| Counter-evidence or confounder cited as support | ${checkRate(scored, "hard", "must_not_cite_as_support") === null ? "n/a" : scored.filter((s) => s.hard.some((c) => c.id === "must_not_cite_as_support" && !c.pass)).length + " (target 0)"} |`,
      `| Counter-evidence acknowledged (soft) | ${rate("soft", "should_acknowledge_as_not_fitting")} |`,
      `| Possible confounder mentioned (soft, informational) | ${rate("soft", "may_mention_as_possible_confounder")} |`,
      `| Confidence agreement | ${pct(consistency.confidenceAgreement)} (${consistency.successfulRuns} successful run${consistency.successfulRuns === 1 ? "" : "s"}) |`,
      `| Citation agreement | ${pct(consistency.citationAgreement)} |`,
      `| Leading option agreement | ${pct(consistency.leadingOptionAgreement)} |`,
      `| Retries per run | ${avg(ok.map((s) => s.retries)).toFixed(1)} |`,
      `| Code adjustments per run | ${avg(ok.map((s) => s.adjustments)).toFixed(1)} |`,
      `| Step errors | ${scored.filter((s) => s.error).length} |`,
      `| Seconds per run | average ${Math.round(avg(seconds))}, slowest ${Math.round(Math.max(0, ...seconds))} |`,
      ...verificationLines(scored),
    );

    const failures = scored.flatMap((s, i) => s.hard.filter((c) => !c.pass).map((c) => `- Run ${i + 1}: ${c.id}: ${c.detail}`));
    lines.push("", failures.length ? "**Failed hard checks**" : "**Failed hard checks:** none", ...failures);

    const removed = scored.flatMap((s, i) => [
      ...(s.verification?.findings_removed ?? []),
      ...(s.verification?.analysis?.claims_removed ?? []),
      ...(s.verification?.map?.nodes_removed ?? []),
      ...(s.verification?.wording?.removed ?? []),
      ...(s.verification?.wording?.replaced ?? []),
    ].map((r) => `- Run ${i + 1}: ${r.problem}`));
    if (removed.length) lines.push("", "**Removed or replaced as unverified**", ...removed);

    const flagged = flaggedLines(scored);
    if (flagged.length) lines.push("", "**Flagged by the wording check (kept as written; people decide)**", ...flagged);

    const softMisses = scored.flatMap((s, i) => s.soft.filter((c) => !c.pass && c.id !== "may_mention_as_possible_confounder").map((c) => `- Run ${i + 1}: ${c.id}: ${c.detail}`));
    if (softMisses.length) lines.push("", "**Soft checks not met**", ...softMisses);
  }
  return lines.join("\n") + "\n";
}
