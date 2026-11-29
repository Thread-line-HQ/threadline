// replayDiff.js — what differs between a saved stage and the same stage replayed (scripts/eval/replay.js).
//
// Both sides are cleaned first, so only real differences show: times are dropped, and Thread ids
// (which carry the date they were made) are written as one placeholder. The seconds a stage took
// are never compared.

const THREAD_ID = /THR-\d{8}-\d+/g;

/** A copy with times removed and Thread ids made alike. */
export function clean(value) {
  if (typeof value === "string") return value.replace(THREAD_ID, "THR-…");
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([k]) => k !== "time").map(([k, v]) => [k, clean(v)]));
  }
  return value;
}

const short = (v, n = 90) => {
  const text = typeof v === "string" ? JSON.stringify(v) : v === undefined ? "(not there)" : JSON.stringify(v);
  return text.length > n ? `${text.slice(0, n - 1)}…` : text;
};

/** Every place two values differ: [{ path, saved, replay }]. */
export function deepDiff(saved, replay, path = "") {
  if (saved === replay) return [];
  const object = (v) => v && typeof v === "object";
  if (!object(saved) || !object(replay) || Array.isArray(saved) !== Array.isArray(replay)) {
    return [{ path, saved, replay }];
  }
  if (Array.isArray(saved)) {
    const out = [];
    if (saved.length !== replay.length) out.push({ path: `${path}.length`, saved: saved.length, replay: replay.length });
    for (let i = 0; i < Math.min(saved.length, replay.length); i++) out.push(...deepDiff(saved[i], replay[i], `${path}[${i}]`));
    return out;
  }
  return [...new Set([...Object.keys(saved), ...Object.keys(replay)])]
    .flatMap((k) => deepDiff(saved[k], replay[k], path ? `${path}.${k}` : k));
}

const shown = (diffs, max = 3) => {
  const lines = diffs.slice(0, max).map((d) => `${d.path || "(value)"}: ${short(d.saved)} → ${short(d.replay)}`);
  return diffs.length > max ? [...lines, `and ${diffs.length - max} more`] : lines;
};

const logKey = (e) => `${e.step} · ${e.type}${e.attempt ? ` (attempt ${e.attempt})` : ""}: ${e.detail}`;
const onlyIn = (a, b) => { const rest = [...b]; return a.filter((x) => { const i = rest.indexOf(x); if (i < 0) return true; rest.splice(i, 1); return false; }); };
const setOnlyIn = (a, b) => a.filter((x) => !b.includes(x));
const passWord = (p) => (p ? "passed" : "failed");

/**
 * The checks of the saved stage and the replayed one, by id: changed results, and checks only one
 * side has (each with its result, so a new check that fails is seen).
 */
function checkDiff(kind, saved, replay) {
  const s = new Map((saved ?? []).map((c) => [c.id, c]));
  const r = new Map((replay ?? []).map((c) => [c.id, c]));
  const changed = [];
  for (const [id, c] of s) if (r.has(id) && r.get(id).pass !== c.pass) changed.push(`${kind} check ${id}: ${passWord(c.pass)} → ${passWord(r.get(id).pass)}`);
  const added = [...r.values()].filter((c) => !s.has(c.id)).map((c) => `${kind} check ${c.id} (${passWord(c.pass)})`);
  const gone = [...s.values()].filter((c) => !r.has(c.id)).map((c) => `${kind} check ${c.id} (${passWord(c.pass)})`);
  return { changed, added, gone };
}

/**
 * What differs. `mode` is "exact" or "approximate".
 *  - exact: everything the code produced.
 *  - approximate: only what the final answers decide. The saved log, retries and adjustments
 *    describe the first answers, which an older run did not keep, so they can't be compared.
 * Returns { differences: string[], notes: string[] }. A check that exists on only one side is a
 * difference of that run: the result the scoring gives now is not the result that was saved.
 */
export function compareStage({ mode, saved, savedEntry, replayed, replayedEntry }) {
  const exact = mode === "exact";
  const differences = [];
  const notes = [];

  if ((saved.error ?? null) !== (replayed.error ?? null)) {
    differences.push(`Error: ${short(saved.error ?? "none", 320)} → ${short(replayed.error ?? "none", 320)}`);
  }

  const savedSteps = clean(savedEntry?.steps ?? {});
  const replaySteps = clean(replayedEntry?.steps ?? {});
  const changedSteps = [];
  for (const name of new Set([...Object.keys(savedSteps), ...Object.keys(replaySteps)])) {
    const diffs = deepDiff(savedSteps[name], replaySteps[name], name);
    if (diffs.length) changedSteps.push(...shown(diffs, 2));
  }
  if (changedSteps.length) differences.push(`Final answers: ${changedSteps.join("; ")}`);

  const hard = checkDiff("hard", saved.hard, replayed.hard);
  const soft = checkDiff("soft", saved.soft, replayed.soft);
  differences.push(...hard.changed, ...soft.changed);
  const added = [...hard.added, ...soft.added];
  const gone = [...hard.gone, ...soft.gone];
  if (added.length) differences.push(`Checks in the replay that the saved run didn't have: ${added.join(", ")}`);
  if (gone.length) {
    const why = replayed.error && !saved.error ? " (the replay stopped with an error before these checks)" : "";
    differences.push(`Checks the saved run had that the replay doesn't: ${gone.join(", ")}${why}`);
  }

  if (saved.passed !== replayed.passed && !hard.changed.length) {
    differences.push(`Hard checks passed: ${saved.passed} → ${replayed.passed}`);
  }
  if ((saved.confidence ?? null) !== (replayed.confidence ?? null)) differences.push(`Confidence: ${short(saved.confidence ?? null)} → ${short(replayed.confidence ?? null)}`);
  if ((saved.leadingOptionType ?? null) !== (replayed.leadingOptionType ?? null)) differences.push(`Leading option: ${short(saved.leadingOptionType ?? null)} → ${short(replayed.leadingOptionType ?? null)}`);

  const savedCited = saved.citedIds ?? [];
  const replayCited = replayed.citedIds ?? [];
  const lost = setOnlyIn(savedCited, replayCited);
  const gained = setOnlyIn(replayCited, savedCited);
  if (lost.length || gained.length) {
    differences.push(`Cited records: ${lost.length ? `no longer cited ${lost.join(", ")}` : ""}${lost.length && gained.length ? "; " : ""}${gained.length ? `now also cited ${gained.join(", ")}` : ""}`);
  }

  // The wording check's findings come from the final answers, so they can be compared in both
  // modes. An older scorecard saved none (the check came later). In an approximate replay only the
  // sentences flagged and kept can be compared: what was asked of the first answers, and what was
  // removed or relabelled after a retry, belongs to answers that were not saved. In an exact replay
  // the run file is newer than the wording check, so findings only the replay has are a difference.
  if (saved.meaning == null && !exact) {
    if (replayed.meaning != null) notes.push("The wording check's findings: not recorded in this scorecard (the check came later), so they are not compared.");
  } else {
    const pick = (m) => (exact ? m : { causes: m?.causes ?? null, one_as_many: m?.one_as_many ?? null });
    const meaning = deepDiff(clean(pick(saved.meaning)), clean(pick(replayed.meaning)), "meaning");
    if (meaning.length) differences.push(`Wording check: ${shown(meaning).join("; ")}`);
  }

  if (exact) {
    const savedLog = (savedEntry?.log ?? []).map(logKey);
    const replayLog = (replayedEntry?.log ?? []).map(logKey);
    const gone = onlyIn(savedLog, replayLog);
    const extra = onlyIn(replayLog, savedLog);
    if (gone.length || extra.length) {
      differences.push(`Log: ${gone.length} line(s) only in the saved run${gone.length ? ` (${short(gone[0], 120)})` : ""}; ${extra.length} only in the replay${extra.length ? ` (${short(extra[0], 120)})` : ""}`);
    }
    if (saved.retries !== replayed.retries) differences.push(`Retries: ${saved.retries} → ${replayed.retries}`);
    if (saved.adjustments !== replayed.adjustments) differences.push(`Adjustments: ${saved.adjustments} → ${replayed.adjustments}`);
    const meta = deepDiff(clean(savedEntry?.meta ?? null), clean(replayedEntry?.meta ?? null), "meta")
      .filter((d) => !d.path.startsWith("meta.meaning"));
    if (meta.length) differences.push(`What the code recorded: ${shown(meta).join("; ")}`);
  }
  return { differences, notes };
}
