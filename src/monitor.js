// monitor.js — the background system-signals monitor.
//
// "Check now" (or the optional timer) looks in the incoming folder for new record files.
// For each new file it:
//   1. reads the records and files them away (so each file is processed once);
//   2. checks the domain triggers in code (Layer 1: no AI unless a trigger fires);
//   3. for each triggered window, looks for an OPEN Thread with the same pattern type,
//      domain and location. If there is one, the new evidence is added to it and the
//      analysis re-run (the update goes in its history). Otherwise a new Thread is made.
//   4. new incident/complaint records near an open Thread's windows also update it.
//
// After a decision (lifecycle.js, docs/specs/2026-11-29-thread-lifecycle.md) new occasions and
// nearby records are first listed on the Thread in code ("found since the decision"), then the
// Thread is analysed again like any open Thread (founder, 2026-11-29). Every run is kept, and the
// decision records which run it was made on. If the new records show a safety-relevant
// condition, the summary says so (seenAgainSafety), so the screen can flag it within the daily
// flag cap. Occasions of a pattern whose Thread was joined into another are recorded on that
// other Thread, in code only. A new Thread about the same pattern as a Closed or Not confirmed one
// is linked to it; nothing is reopened.
//
// Where files live is up to `io` (the app passes one that uses its data folder; tests pass
// their own), so this logic can be tested without the app.

import { flagReason as decideFlag } from "./recurrence.js";
import { parseRecordFile, findTriggeredWindows, isQualitative, isFlow, time, safetyConditionsIn } from "./records.js";
import { runPipeline } from "./pipeline.js";
import { createThread, updateThread, isOpen, isDecided } from "./threads.js";
import { patternKey, threadForPattern, recordOccasions, recordLaterRecords, earlierThread, linkToEarlier } from "./lifecycle.js";

const TWO_HOURS = 2 * 60 * 60 * 1000;

/**
 * @param {object} args
 * @param {object} args.io  { listIncoming, readIncoming, archiveIncoming, loadProcessedRecords, loadThreads, saveThread }
 * @param {object} args.rules, args.schemas, args.config
 * @param {Array}  args.evidenceLibrary
 * @param {Function} [args.ask]  Stand-in for the model (tests)
 * @param {(message: string) => void} [args.onProgress]
 * @returns {Promise<{ files, created, updated, seenAgain, seenAgainSafety, errors }>}  Thread ids created/updated;
 *   seenAgain: decided Threads with something found since the decision (also in updated if analysed);
 *   seenAgainSafety: those of them where the new records show a safety-relevant condition.
 */
export async function checkForSignals({ io, rules, schemas, config, evidenceLibrary, ask, onProgress = () => {} }) {
  const summary = { files: [], created: [], updated: [], seenAgain: [], seenAgainSafety: [], errors: [], failedSteps: [] };
  const names = await io.listIncoming();
  if (names.length === 0) return summary;

  // 1. Read new files; records already seen (same source_id) are ignored.
  const known = await io.loadProcessedRecords();
  const knownIds = new Set(known.map((r) => r.source_id));
  const newRecords = [];
  const filesByRecord = new Map();
  for (const name of names) {
    try {
      const fresh = parseRecordFile(name, await io.readIncoming(name)).filter((r) => !knownIds.has(r.source_id));
      for (const r of fresh) filesByRecord.set(r.source_id, name);
      newRecords.push(...fresh);
      summary.files.push(name);
    } catch (err) {
      summary.errors.push(`${name}: ${err.message}`);
    }
  }
  const all = [...known, ...newRecords];
  // Files whose analysis failed stay in the incoming folder, so the next check tries again.
  const failedFiles = new Set();
  const keepForRetry = (files) => files.forEach((f) => failedFiles.add(f));
  const byId = new Map(all.map((r) => [r.source_id, r]));
  const threads = await io.loadThreads();
  const filesOf = (records) => [...new Set(records.map((r) => filesByRecord.get(r.source_id)).filter(Boolean))];

  const run = async (windows) => {
    onProgress(`Analysing "${windows[0].pattern_type}" at ${windows[0].location}…`);
    const result = await runPipeline({ windows, records: all, rules, evidenceLibrary, schemas, config, ask,
      onStep: (step) => onProgress(`Analysing "${windows[0].pattern_type}": ${STEP_NAMES[step] ?? step}…`) });
    // Flag: Medium+ confidence with a safety-relevant condition, or seen on enough occasions
    // (recurrence.js). Recurrence never changes the confidence itself.
    const reason = decideFlag(
      { confidence: result.steps.pattern.confidence, safetyConditions: result.meta.safety_conditions.length, occasions: windows.length },
      { every: config.recurrenceEvery, flagAt: config.recurrenceFlagAt },
    );
    return { result, flagReason: reason };
  };

  // After a decision: list what was found since, in code, and save it before the model runs, so
  // it's kept even if the analysis fails. Returns how many items were added.
  const noteSinceDecision = async (thread, { occasions = [], nearby = [], files }) => {
    const added = recordOccasions(thread, occasions, { files, why: "since_decision" }) + recordLaterRecords(thread, nearby, { files });
    if (!added) return 0;
    await io.saveThread(thread);
    if (!summary.seenAgain.includes(thread.id)) summary.seenAgain.push(thread.id);
    const fresh = [...occasions.flatMap((w) => w.flowRecords), ...nearby];
    if (safetyConditionsIn(fresh, rules[thread.domain] ?? {}).length && !summary.seenAgainSafety.includes(thread.id)) {
      summary.seenAgainSafety.push(thread.id);
    }
    return added;
  };

  // 2–3. Triggered windows from the new flow records, grouped by pattern type + location.
  const groups = new Map();
  for (const w of findTriggeredWindows(newRecords.filter(isFlow), rules)) {
    const key = `${w.domain}|${w.pattern_type}|${w.location}`;
    groups.set(key, [...(groups.get(key) ?? []), w]);
  }
  for (const newWindows of groups.values()) {
    const { domain, pattern_type, location } = newWindows[0];
    const { thread: match, joined } = threadForPattern(threads, patternKey({ domain, pattern_type, location }));
    const files = filesOf(newWindows.flatMap((w) => w.flowRecords));
    try {
      if (match && joined) {
        // A pattern joined into this Thread: recorded in code only (mixing two patterns in one run would be unreliable).
        const added = recordOccasions(match, newWindows, {
          files: [...files, ...filesOf(qualitativeFor(newWindows, newRecords))], why: "joined", from: joined.id,
        });
        if (added) {
          await io.saveThread(match);
          if (!summary.seenAgain.includes(match.id)) summary.seenAgain.push(match.id);
        }
      } else if (match) {
        const windows = [...rebuildWindows(match, byId), ...newWindows];
        const nearby = qualitativeFor(windows, newRecords);
        const allFiles = [...files, ...filesOf(nearby)];
        if (isDecided(match)) await noteSinceDecision(match, { occasions: newWindows, nearby, files: allFiles });
        const { result, flagReason } = await run(windows);
        await io.saveThread(updateThread(match, result, { windows, files: allFiles, flagReason }));
        summary.updated.push(match.id);
      } else {
        const { result, flagReason } = await run(newWindows);
        const thread = createThread(result, {
          windows: newWindows, files: [...files, ...filesOf(qualitativeFor(newWindows, newRecords))],
          existingIds: threads.map((t) => t.id), flagReason,
        });
        const earlier = earlierThread(threads, patternKey(thread));
        if (earlier) {
          linkToEarlier(thread, earlier);
          await io.saveThread(earlier);
        }
        threads.push(thread);
        await io.saveThread(thread);
        summary.created.push(thread.id);
      }
    } catch (err) {
      summary.errors.push(`${pattern_type} at ${location}: ${err.message} (the file stays in the incoming folder; Check now will try again)`);
      if (err.attempts?.length) summary.failedSteps.push({ where: `${pattern_type} at ${location}`, step: err.step, prompt: err.prompt, attempts: err.attempts });
      keepForRetry([...files, ...filesOf(qualitativeFor(newWindows, newRecords))]);
    }
  }

  // 4. New incident/complaint records that land near an open Thread that wasn't just handled.
  const handled = new Set([...summary.created, ...summary.updated]);
  for (const thread of threads.filter((t) => isOpen(t) && !handled.has(t.id))) {
    const windows = rebuildWindows(thread, byId);
    const nearby = qualitativeFor(windows, newRecords);
    if (nearby.length === 0) continue;
    try {
      if (isDecided(thread)) await noteSinceDecision(thread, { nearby, files: filesOf(nearby) });
      const { result, flagReason } = await run(windows);
      await io.saveThread(updateThread(thread, result, { windows, files: filesOf(nearby), flagReason }));
      summary.updated.push(thread.id);
    } catch (err) {
      summary.errors.push(`${thread.id}: ${err.message} (the file stays in the incoming folder; Check now will try again)`);
      if (err.attempts?.length) summary.failedSteps.push({ where: thread.id, step: err.step, prompt: err.prompt, attempts: err.attempts });
      keepForRetry(filesOf(nearby));
    }
  }

  // Everything handled successfully is filed away; failed files wait for the next check.
  for (const name of summary.files) {
    if (!failedFiles.has(name)) await io.archiveIncoming(name);
  }
  summary.retrying = [...failedFiles];
  return summary;
}

const STEP_NAMES = {
  pattern: "drafting the pattern",
  analysis: "analysing the system",
  evidence: "choosing evidence",
  options: "drafting options",
  reviewCard: "writing the review card",
};

// A Thread's saved windows, with their flow records looked up again.
function rebuildWindows(thread, byId) {
  return thread.windows.map((w) => ({
    domain: thread.domain, pattern_type: thread.pattern_type, location: thread.location,
    start: w.start, end: w.end,
    flowRecords: w.source_ids.map((id) => byId.get(id)).filter(Boolean),
  }));
}

// New incident/complaint records at the windows' location within ±2 hours of any of them.
function qualitativeFor(windows, newRecords) {
  return newRecords.filter((r) => isQualitative(r) && windows.some((w) =>
    r.location === w.location && time(r) >= time({ timestamp: w.start }) - TWO_HOURS && time(r) <= time({ timestamp: w.end }) + TWO_HOURS));
}

/**
 * Run `check` every `minutes` minutes (0 = never: manual "Check now" only).
 * @returns {() => void} Call to stop.
 */
export function startMonitorTimer(minutes, check) {
  if (!minutes || minutes <= 0) return () => {};
  const id = setInterval(check, minutes * 60 * 1000);
  return () => clearInterval(id);
}
