// lifecycle.js — what happens to a Thread after people have acted on it.
// Spec: docs/specs/2026-11-29-thread-lifecycle.md.
//
//  • SEEN SINCE THE DECISION: once a decision is recorded, new occasions of the same pattern are
//    recorded on the Thread in code, with no model call, so the drafts the decision was based on
//    stay as they were. The Thread shows how often the pattern was seen before and after.
//  • SEEN AGAIN AFTER CLOSING: a new Thread about the same pattern as a Closed or Not confirmed
//    one says so and links to it. Nothing is reopened automatically.
//  • WAITING TOO LONG: how many days an open Thread has waited for the role that acts next.
//  • SAME PATTERN AS ANOTHER THREAD: a manager can join one open Thread into another. The joined
//    Thread is closed by this rule (like Reopen, its own rule, outside the usual status table) and
//    can be undone. Later occasions of its pattern are recorded on the Thread it was joined into.
//
// This file is what "Check now" (monitor.js) uses. What the screens need (how long a Thread has
// waited, before and after the decision, joining two Threads and undoing it) is in threads.js, with
// the other status rules. Nothing here calls the model or changes a Thread's status.

import { isOpen, isDecided } from "./threads.js";

/** The key that says two Threads are about the same pattern: domain, pattern type, location. */
export const patternKey = (t) => `${t.domain}|${t.pattern_type}|${t.location}`;

const windowSummary = (w) => ({ start: w.start, end: w.end, source_ids: (w.flowRecords ?? []).map((r) => r.source_id) });

// ---------------------------------------------------------------------------
// Occasions recorded in code (no model call)
// ---------------------------------------------------------------------------

/**
 * Record new occasions on a Thread without re-running the model. `why` says why they weren't
 * analysed: "since_decision" (the Thread has a decision) or "joined" (they belong to a Thread
 * that was joined into this one). An occasion already recorded (same start) is skipped.
 * @returns {number} How many occasions were added.
 */
export function recordOccasions(thread, windows, { files = [], why, from = null, now = new Date() }) {
  thread.later_occasions ??= [];
  const time = now.toISOString();
  // The same occasion (same pattern, same start) is never recorded twice.
  const keyOf = (w) => `${w.pattern_type ?? thread.pattern_type}|${w.start}`;
  const known = new Set([...thread.windows, ...thread.later_occasions.filter((o) => o.kind === "occasion")].map(keyOf));
  const fresh = windows.filter((w) => !known.has(keyOf(w)));
  for (const w of fresh) {
    thread.later_occasions.push({
      kind: "occasion", why, ...windowSummary(w), files: [...files],
      ...(why === "joined" ? { from_thread: from, pattern_type: w.pattern_type, location: w.location } : {}),
      seen_at: time,
    });
  }
  if (fresh.length) {
    thread.updated_at = time;
    const days = fresh.map((w) => w.start.slice(0, 10)).join(", ");
    thread.history.push({
      time, status: thread.status, by: "Threadline", type: "seen_again",
      note: why === "joined"
        ? `Seen again (${days}), as the pattern of ${from}, which was joined into this Thread. Recorded without re-running the analysis.`
        : `Seen again since the decision (${days}). Recorded without re-running the analysis, so the drafts the decision was based on are unchanged.`,
    });
  }
  return fresh.length;
}

/** New incident or complaint records near a decided Thread: listed, not analysed. */
export function recordLaterRecords(thread, records, { files = [], now = new Date() }) {
  thread.later_occasions ??= [];
  const time = now.toISOString();
  const known = new Set(thread.later_occasions.flatMap((o) => (o.kind === "records" ? o.source_ids : [])));
  const fresh = records.filter((r) => !known.has(r.source_id));
  if (!fresh.length) return 0;
  thread.later_occasions.push({ kind: "records", why: "since_decision", source_ids: fresh.map((r) => r.source_id), files: [...files], seen_at: time });
  thread.updated_at = time;
  thread.history.push({
    time, status: thread.status, by: "Threadline", type: "seen_again",
    note: `New records near this pattern since the decision: ${fresh.map((r) => r.source_id).join(", ")}. Listed without re-running the analysis.`,
  });
  return fresh.length;
}

// ---------------------------------------------------------------------------
// Seen again after a Thread was closed
// ---------------------------------------------------------------------------

/** The most recent Closed or Not confirmed Thread about the same pattern (not one joined into another). */
export function earlierThread(threads, key) {
  return threads
    .filter((t) => !isOpen(t) && !t.joined_into && patternKey(t) === key)
    .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))[0] ?? null;
}

/** Link a new Thread to the earlier one about the same pattern. The earlier one stays as it is, apart from the note. */
export function linkToEarlier(thread, earlier, now = new Date()) {
  const time = now.toISOString();
  const closedOn = (earlier.history ?? []).findLast((h) => h.status === earlier.status)?.time ?? earlier.updated_at;
  thread.follows = { thread_id: earlier.id, status: earlier.status, closed_on: String(closedOn).slice(0, 10), helped: earlier.outcome?.helped ?? null };
  thread.history.push({ time, status: thread.status, by: "Threadline", type: "seen_again", note: `Seen again after ${earlier.id} was ${earlier.status === "Closed" ? "closed" : "set aside as not confirmed"} (${thread.follows.closed_on}).` });
  earlier.seen_again_after ??= [];
  earlier.seen_again_after.push({ thread_id: thread.id, time });
  earlier.history.push({ time, status: earlier.status, by: "Threadline", type: "seen_again", note: `The same pattern was seen again: ${thread.id}. This Thread stays ${earlier.status}.` });
}

/**
 * The open Thread new occasions of this pattern belong to: an open Thread with the same key, or
 * the open Thread a closed one with that key was joined into. `joined` says which.
 */
export function threadForPattern(threads, key) {
  const own = threads.find((t) => isOpen(t) && patternKey(t) === key);
  if (own) return { thread: own, joined: null };
  const joined = threads.filter((t) => t.joined_into && patternKey(t) === key)
    .sort((a, b) => String(b.joined_into.time).localeCompare(String(a.joined_into.time)))[0];
  const into = joined && threads.find((t) => t.id === joined.joined_into.thread_id && isOpen(t));
  return into ? { thread: into, joined } : { thread: null, joined: null };
}
