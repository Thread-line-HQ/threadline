// signals-lifecycle-text.js — the words the Thread page, the Overview and the digest use for a
// Thread's lifecycle: seen since the decision, seen again after closing, joined Threads, waiting.
// Plain code, no drawing (signals-lifecycle.js draws these). Roles only, never names.
// Spec: docs/specs/2026-11-29-thread-lifecycle.md.

import { beforeAndAfter, analysedSinceDecision, waiting, waitingTooLong, isOpen, isDecided } from "./threads.js";
import { whenText } from "./signalsFormat.js";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const day = (iso, now) => whenText(String(iso ?? "").slice(0, 10), now);
const days = (list, now) => {
  const words = list.map((d) => whenText(d, now));
  return words.length <= 2 ? words.join(" and ") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
};

/** "Waiting 9 days for a front-line lead to confirm…": only when it's too long. Null otherwise. */
export function waitingLine(thread, now = new Date(), limitDays = 7) {
  const w = waiting(thread, now, limitDays);
  if (!w?.tooLong) return null;
  const since = thread.status === "Decision recorded" ? "since the outcome review date" : `in ${thread.status}`;
  return `Waiting ${plural(w.days, "day")} ${since}, for ${w.what}.`;
}

/**
 * What the Thread page says about the Thread's life after people acted on it, in order.
 * Each line: { kind, text, threadId? } (threadId: a Thread the line can open).
 */
export function lifecycleLines(thread, threads = [], now = new Date(), limitDays = 7) {
  const lines = [];
  const byId = (id) => threads.find((t) => t.id === id);

  if (thread.follows) {
    const f = thread.follows;
    const what = f.status === "Closed" ? `was closed on ${whenText(f.closed_on, now)}${f.helped ? ` (outcome: ${f.helped})` : ""}` : `was set aside as not confirmed on ${whenText(f.closed_on, now)}`;
    lines.push({ kind: "follows", text: `Seen again: the same pattern ${what}, in ${f.thread_id}.`, threadId: f.thread_id });
  }
  for (const s of thread.seen_again_after ?? []) {
    lines.push({ kind: "seen_after_close", text: `The same pattern was seen again after this Thread was ${thread.status === "Closed" ? "closed" : "set aside"}: ${s.thread_id} (${day(s.time, now)}).`, threadId: s.thread_id });
  }
  if (thread.joined_into) {
    const j = thread.joined_into;
    lines.push({ kind: "joined_into", text: `Joined into ${j.thread_id} as the same pattern (${j.role}, ${day(j.time, now)}). Why: ${j.reason}`, threadId: j.thread_id });
  }
  for (const j of (thread.joined_from ?? []).filter((x) => !x.undone)) {
    const there = byId(j.thread_id);
    const where = there ? `${there.pattern_type} at ${there.location}` : `${j.pattern_type} at ${j.location}`;
    lines.push({ kind: "joined_from", text: `Joined into this Thread as the same pattern: ${j.thread_id} (${where}, ${plural(j.occasions, "occasion")}; ${j.role}, ${day(j.time, now)}).`, threadId: j.thread_id });
  }
  const joinedOccasions = (thread.later_occasions ?? []).filter((o) => o.why === "joined");
  if (joinedOccasions.length) {
    lines.push({ kind: "joined_occasions", text: `Seen again as the pattern of a joined Thread: ${joinedOccasions.map((o) => `${whenText(o, now)} at ${o.location} (${o.from_thread})`).join("; ")}. Recorded without re-running the analysis.` });
  }
  const wait = waitingLine(thread, now, limitDays);
  if (wait) lines.push({ kind: "waiting", text: wait });
  return lines;
}

/**
 * Before and after the decision, for the Decide step. Null when there's no decision.
 * { heading, lines: string[] }
 */
export function sinceDecision(thread, now = new Date()) {
  const ba = beforeAndAfter(thread);
  if (!ba) return null;
  // While the outcome review is open, new occasions are recorded here. Once the Thread is closed or
  // reopened they go elsewhere (a new, linked Thread), so the part shows only what was found before.
  const decided = isDecided(thread);
  if (!decided && ba.after === 0 && ba.laterRecords.length === 0) return null;
  // "Found" since the decision: the records' own dates can be earlier, if a file arrived late.
  const lines = [
    `Before the decision (${whenText(ba.decidedOn, now)}): seen on ${plural(ba.before, "occasion")}.`,
    ba.after === 0
      ? "Found since the decision: no new occasions so far."
      : `Found ${decided ? "since the decision" : "after the decision"}: ${plural(ba.after, "more occasion")} (${days(ba.afterDays, now)}).`,
  ];
  if (ba.laterRecords.length) lines.push(`New records near this pattern found after the decision: ${ba.laterRecords.join(", ")}.`);
  const again = analysedSinceDecision(thread);
  if (again) {
    lines.push(`Analysed again since the decision (${plural(again.runs, "time")}, latest ${whenText(again.latestRun.slice(0, 10), now)}). Confidence was ${again.confidenceThen} at the decision and is ${again.confidenceNow} now.`);
    lines.push(`The drafts above are the latest analysis. The decision was made on the analysis of ${whenText(again.decidedOnRun.slice(0, 10), now)}, which is kept with the Thread.`);
  }
  return { heading: "Before and after the decision", lines };
}

/**
 * For the Overview: how many decided Threads have been seen again since their decision, and
 * which open Threads have waited too long. Counted by code from the Threads.
 */
export function lifecycleOverview(threads, now = new Date(), limitDays = 7) {
  const seenAgain = threads.filter((t) => isOpen(t) && (beforeAndAfter(t)?.after ?? 0) > 0);
  const waitingLong = waitingTooLong(threads, now, limitDays).map(({ thread, wait }) => ({
    id: thread.id, title: thread.pattern_type, location: thread.location, status: thread.status, days: wait.days, who: wait.what,
  }));
  return {
    rows: [
      { id: "seen-again", label: "Seen again since a decision", value: seenAgain.length, ids: seenAgain.map((t) => t.id) },
      { id: "waiting", label: `Waiting ${limitDays} days or more for the next step`, value: waitingLong.length, ids: waitingLong.map((w) => w.id) },
    ],
    waiting: waitingLong,
  };
}

/** The digest's wording for each kind of change. */
export const DIGEST_KINDS = { new: "new", updated: "updated", seen_again: "seen again since the decision" };
export const digestKinds = (kinds) => kinds.map((k) => DIGEST_KINDS[k] ?? k).join(" and ");
