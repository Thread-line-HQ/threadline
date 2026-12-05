// threads.js — Signals Threads: creating them, updating them, and their status rules.
//
// A Thread is one operational pattern Threadline noticed (e.g. "Rooming during slow
// physician pace" at Synthetic UCC A), with everything behind it: the pipeline's
// drafts, the records it cites, notes from people, decisions and a full history.
//
// STATUS RULES (spec section 10)
//   Inferred → Flagged → Under review → Validated pattern | Not confirmed →
//   Decision recorded → Outcome review due → Closed
// The pipeline may only ever set Inferred or Flagged (pipelineStatus below).
// Every later status needs a person to press a button (humanStatus below, which
// requires the role that pressed it, and that role's permission kind). Two moves are their own
// rules, outside the usual table: Reopen (Closed or Not confirmed → Under review) and joining a
// Thread into another as the same pattern (open → Closed, undone back to the status it had).

import { readRoleSetup, permissionIn, DEFAULT_ROLES } from "./roles.js";
import { triggerProblems, withCustomerTriggers } from "./records.js";
import { peoplesNamesIn } from "./names.js";

export const STATUSES = [
  "Inferred", "Flagged", "Under review", "Validated pattern", "Not confirmed",
  "Decision recorded", "Outcome review due", "Closed",
];

// Threads that new evidence can still be added to.
export const isOpen = (t) => !["Closed", "Not confirmed"].includes(t.status);

/**
 * A new Thread from a pipeline result.
 * @param {object} result  From runPipeline().
 * @param {object} info
 * @param {Array}  info.windows  The triggered windows (with flowRecords).
 * @param {string[]} info.files  The record files that led to it.
 * @param {string[]} info.existingIds  Ids already used (to number this one).
 * @param {string|null} info.flagReason  Why it should be flagged (recurrence.js flagReason), or null.
 */
export function createThread(result, { windows, files, existingIds, flagReason, now = new Date() }) {
  const day = now.toISOString().slice(0, 10).replace(/-/g, "");
  let n = 1;
  while (existingIds.includes(`THR-${day}-${n}`)) n++;
  const time = now.toISOString();
  const thread = {
    id: `THR-${day}-${n}`,
    domain: result.meta.domain,
    pattern_type: result.meta.pattern_type,
    location: result.meta.location,
    status: "Inferred",
    created_at: time,
    updated_at: time,
    windows: windows.map(windowSummary),
    files: [...files],
    runs: [{ time, ...result }], // every pipeline run; the last one is current
    context_notes: [],           // "Add context": trust label Experiential, with role and time
    rejections: [],              // "Doesn't match" / "Not a real pattern" reasons
    information_requests: [],    // "Request more information" notes
    decision: null,              // { option_id, option_title, role, date }
    outcome: null,               // { what_happened, helped, role, date }
    notification: null,          // "flag" or "digest" (step 8)
    history: [{ time, status: "Inferred", by: "Threadline", note: `Noticed from ${files.join(", ")}` }],
  };
  if (flagReason) pipelineStatus(thread, "Flagged", flagReason, now);
  return thread;
}

/**
 * New records matched an open Thread (same pattern type, domain and location): add them,
 * keep the new pipeline run, and record the update in the history. Status is only ever
 * raised Inferred → Flagged here; anything a person decided stays as it is.
 */
export function updateThread(thread, result, { windows, files, flagReason, now = new Date() }) {
  const time = now.toISOString();
  const before = current(thread).steps.pattern.confidence;
  thread.runs.push({ time, ...result });
  thread.windows = windows.map(windowSummary);
  thread.files = [...new Set([...thread.files, ...files])];
  thread.updated_at = time;
  const after = result.steps.pattern.confidence;
  thread.history.push({
    time, status: thread.status, by: "Threadline", type: "update",
    note: `New records from ${files.join(", ")}; analysis re-run; confidence ${before} → ${after}`,
  });
  if (flagReason && thread.status === "Inferred") pipelineStatus(thread, "Flagged", flagReason, now);
  return thread;
}

/** The Thread's latest pipeline run. */
export const current = (thread) => thread.runs[thread.runs.length - 1];

const windowSummary = (w) => ({ start: w.start, end: w.end, source_ids: w.flowRecords.map((r) => r.source_id) });

// ---------------------------------------------------------------------------
// Human actions (each is a button in the interface)
// ---------------------------------------------------------------------------
// Roles only, never names. Every action records the role, the time and a note.
// Each customer sets up its own roles (roles.js, docs/specs/2026-11-23-roles-per-customer.md);
// each role has one permission kind, and the checks here use the kind, never the role's name:
// someone with front-line permission confirms whether the pattern is real; someone with
// manager permission decides what to do.

let roleSetup = readRoleSetup({ default: DEFAULT_ROLES }).setup;

/** Use this role setup from now on (from readRoleSetup); null goes back to today's two roles. */
export function setRoleSetup(setup) {
  roleSetup = setup ?? readRoleSetup({ default: DEFAULT_ROLES }).setup;
}

/**
 * The one place that turns a role into its permission kind ("manager" or "front-line"), for a
 * Thread's domain. Null if that role isn't set up there.
 */
export const permissionOf = (role, domain) => permissionIn(roleSetup, role, domain);

/** The role's permission kind for this Thread; throws if there's no role or it isn't set up here. */
function kindOf(thread, role) {
  const kind = permissionOf(role, thread.domain);
  if (kind) return kind;
  if (!String(role ?? "").trim()) throw new Error("Choose your role before acting on a Thread.");
  throw new Error(`Choose your role before acting on a Thread ("${role}" isn't set up for ${thread.domain ? `${thread.domain} ` : ""}Threads).`);
}

const requirePermission = (thread, role, kind, action) => {
  if (kindOf(thread, role) !== kind) throw new Error(`"${action}" needs ${kind} permission.`);
};

// Which statuses a person can move a Thread to, from each status.
const ALLOWED = {
  "Inferred": ["Under review", "Not confirmed"],
  "Flagged": ["Under review", "Not confirmed"],
  "Under review": ["Validated pattern", "Not confirmed"],
  "Validated pattern": ["Decision recorded"],
  "Decision recorded": ["Outcome review due"],
  "Outcome review due": ["Closed"],
  "Not confirmed": [],
  "Closed": [],
};

export const canMove = (thread, to) => ALLOWED[thread.status]?.includes(to) ?? false;

/** Move a Thread to a new status because a person pressed a button. */
function humanStatus(thread, to, role, note, now = new Date()) {
  kindOf(thread, role);
  if (!canMove(thread, to)) throw new Error(`A Thread can't move from "${thread.status}" to "${to}".`);
  thread.status = to;
  thread.updated_at = now.toISOString();
  thread.history.push({ time: now.toISOString(), status: to, by: role, note });
}

const requireText = (text, what) => {
  const clean = String(text ?? "").trim();
  if (!clean) throw new Error(`Please give ${what}.`);
  return clean.slice(0, 1000);
};

// ----- Manager permission -----
export function sendForValidation(thread, role, now = new Date()) {
  requirePermission(thread, role, "manager", "Send for front-line validation");
  humanStatus(thread, "Under review", role, "Sent for front-line validation", now);
}

export function notARealPattern(thread, role, reason, now = new Date()) {
  requirePermission(thread, role, "manager", "Not a real pattern");
  const why = requireText(reason, "a reason");
  thread.rejections.push({ kind: "Not a real pattern", reason: why, role, time: now.toISOString(), pattern_type: thread.pattern_type });
  humanStatus(thread, "Not confirmed", role, `Not a real pattern: ${why}`, now);
}

export function requestMoreInformation(thread, role, text, now = new Date()) {
  requirePermission(thread, role, "manager", "Request more information");
  const request = requireText(text, "what information you need");
  thread.information_requests.push({ text: request, role, time: now.toISOString() });
  thread.updated_at = now.toISOString();
  thread.history.push({ time: now.toISOString(), status: thread.status, by: role, note: `Requested more information: ${request}` });
}

/**
 * Accept the recommendation, or choose another option (or "none"). Only once the pattern
 * is validated. Records the decision (option, role, date) and sets the outcome review date
 * from the option's revisit_after_days. It records a decision only: nothing is applied.
 */
export function recordDecision(thread, role, optionId, now = new Date()) {
  requirePermission(thread, role, "manager", "Record a decision");
  if (thread.status !== "Validated pattern") {
    throw new Error("A decision can only be recorded once a front-line lead has validated the pattern.");
  }
  const options = current(thread).steps.options.options;
  const option = optionId === "none" ? null : options.find((o) => o.option_id === optionId);
  if (optionId !== "none" && !option) throw new Error(`There's no option "${optionId}".`);
  const days = option?.revisit_after_days ?? 14;
  const due = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  thread.decision = {
    option_id: optionId,
    option_title: option?.title ?? "No option chosen",
    was_recommended: optionId === current(thread).steps.options.recommendation.leading_option_id,
    role,
    date: now.toISOString(),
    revisit_or_stop_if: option?.revisit_or_stop_if ?? "",
    // The analysis the decision was made on: "Check now" may analyse the Thread again later,
    // and every run is kept, so the screens can say which one the decision saw.
    based_on_run: current(thread).time,
  };
  thread.outcome_review_due = due.toISOString().slice(0, 10);
  humanStatus(thread, "Decision recorded", role, `Decision: ${thread.decision.option_title}. Outcome review due ${thread.outcome_review_due} (${days} days)`, now);
}

/**
 * The manager starts the outcome review (usually on or after the due date). A button press,
 * never automatic: the date alone doesn't move a Thread.
 */
export function startOutcomeReview(thread, role, now = new Date()) {
  requirePermission(thread, role, "manager", "Start outcome review");
  humanStatus(thread, "Outcome review due", role, `Outcome review started (due ${thread.outcome_review_due})`, now);
}

/** At outcome review: what happened and whether it helped, then close the Thread. */
export function closeWithOutcome(thread, role, { whatHappened, helped }, now = new Date()) {
  requirePermission(thread, role, "manager", "Close with outcome");
  const happened = requireText(whatHappened, "what happened");
  if (!["Yes", "Partly", "No", "Too early to tell"].includes(helped)) throw new Error("Say whether it helped.");
  thread.outcome = { what_happened: happened, helped, role, date: now.toISOString() };
  humanStatus(thread, "Closed", role, `Outcome: ${helped}. ${happened}`, now);
}

// ----- Front-line permission -----
export function confirmPattern(thread, role, now = new Date()) {
  requirePermission(thread, role, "front-line", "Confirm pattern");
  humanStatus(thread, "Validated pattern", role, "Pattern confirmed", now);
}

export function doesNotMatch(thread, role, reason, now = new Date()) {
  requirePermission(thread, role, "front-line", "Doesn't match what I see");
  // Only once a manager has sent it for front-line validation, as the screen offers it (founder, 2026-11-29).
  if (thread.status !== "Under review") throw new Error(`"Doesn't match what I see" is for a Thread under review (this one is ${thread.status}).`);
  const why = requireText(reason, "a one-line reason");
  thread.rejections.push({ kind: "Doesn't match what I see", reason: why, role, time: now.toISOString(), pattern_type: thread.pattern_type });
  humanStatus(thread, "Not confirmed", role, `Doesn't match what I see: ${why}`, now);
}

/** Context from a front-line role (trust label Experiential). Status doesn't change. */
export function addContext(thread, role, text, now = new Date()) {
  kindOf(thread, role);
  const note = requireText(text, "some context");
  thread.context_notes.push({ text: note, role, time: now.toISOString(), trust_label: "Experiential" });
  thread.updated_at = now.toISOString();
  thread.history.push({ time: now.toISOString(), status: thread.status, by: role, note: "Added context" });
}

/**
 * How often each pattern type was rejected, and why (for tuning trigger thresholds).
 * @returns {Object<string, {"Doesn't match what I see": number, "Not a real pattern": number, reasons: string[]}>}
 */
export function rejectionCounts(threads) {
  const counts = {};
  for (const r of threads.flatMap((t) => t.rejections)) {
    counts[r.pattern_type] ??= { "Doesn't match what I see": 0, "Not a real pattern": 0, reasons: [] };
    counts[r.pattern_type][r.kind] += 1;
    counts[r.pattern_type].reasons.push(r.reason);
  }
  return counts;
}

/** The only status change the pipeline is allowed to make. */
export function pipelineStatus(thread, status, note, now = new Date()) {
  if (!["Inferred", "Flagged"].includes(status)) {
    throw new Error(`The pipeline may only set Inferred or Flagged, not "${status}".`);
  }
  thread.status = status;
  thread.history.push({ time: now.toISOString(), status, by: "Threadline", note });
}

// ---------------------------------------------------------------------------
// Corrections (stage 5): docs/specs/2026-11-23-corrections-storage.md
// ---------------------------------------------------------------------------
// Staff input saved beside the Thread: "add a cause" and "mark a record's relevance". A
// correction is signed with the role and the time, needs a reason, and is always Experiential.
// It never changes a record, a pipeline run, the windows or the status, and the pipeline never
// reads it. Undo stamps it instead of removing it, so the history stays complete.

const RELEVANCE = ["supports", "points_other_way", "possibly_related", "unrelated"];
export const RELEVANCE_WORDS = {
  supports: "supports", points_other_way: "points the other way", possibly_related: "possibly related", unrelated: "unrelated",
};
const STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function requireCorrectable(thread, role) {
  kindOf(thread, role);
  if (!isOpen(thread)) throw new Error(`This Thread is ${thread.status}, so it can't be corrected. Reopen it first.`);
}

function saveCorrection(thread, role, kind, reason, details, note, now) {
  const why = requireText(reason, "a reason");
  thread.corrections ??= [];
  const used = thread.corrections.map((c) => Number(c.id.replace("COR-", ""))).filter(Number.isFinite);
  const correction = {
    id: `COR-${Math.max(0, ...used) + 1}`, kind, role, time: now.toISOString(), reason: why,
    trust_label: "Experiential", run: thread.runs.length, ...details, undone: null,
  };
  thread.corrections.push(correction);
  thread.updated_at = now.toISOString();
  thread.history.push({ time: now.toISOString(), status: thread.status, by: role, type: "correction", note: `Correction ${correction.id}: ${note}` });
  return correction;
}

/** Add a cause the records don't show. Time range optional; it goes in the primary or secondary drivers. */
export function addCause(thread, role, { text, timeRange = null, driver = "primary", reason }, now = new Date()) {
  requireCorrectable(thread, role);
  const words = String(text ?? "").trim().slice(0, 200);
  if (!words) throw new Error("Please say what the cause is.");
  if (!["primary", "secondary"].includes(driver)) throw new Error("A cause goes with the primary or secondary drivers.");
  let range = null;
  if (timeRange && (timeRange.start || timeRange.end)) {
    if (!STAMP.test(timeRange.start ?? "") || !STAMP.test(timeRange.end ?? "")) throw new Error("Give the time range as a date and time, like 2026-09-20T15:00.");
    if (timeRange.start > timeRange.end) throw new Error("The time range starts after it ends.");
    range = { start: timeRange.start, end: timeRange.end };
  }
  requireText(reason, "a reason");
  return saveCorrection(thread, role, "add_cause", reason, { cause: { text: words, time_range: range, driver } }, `added a cause: ${words}`, now);
}

/** Mark how a record relates to the pattern: supports, points the other way, possibly related, unrelated. */
export function markRelevance(thread, role, { sourceId, relevance, reason }, now = new Date()) {
  requireCorrectable(thread, role);
  const id = String(sourceId ?? "").trim();
  if (!id) throw new Error("Please choose which record you are marking.");
  if (!RELEVANCE.includes(relevance)) throw new Error("A record supports, points the other way, is possibly related, or is unrelated.");
  requireText(reason, "a reason");
  return saveCorrection(thread, role, "mark_relevance", reason, { record: { source_id: id, relevance } }, `marked ${id} ${RELEVANCE_WORDS[relevance]}`, now);
}

/** Undo a correction: either role, any correction. It is kept, stamped with who undid it and when. */
export function undoCorrection(thread, role, id, now = new Date()) {
  kindOf(thread, role);
  const correction = (thread.corrections ?? []).find((c) => c.id === id);
  if (!correction) throw new Error(`There's no correction ${id} on this Thread.`);
  if (correction.undone) throw new Error(`${id} is already undone.`);
  correction.undone = { role, time: now.toISOString() };
  thread.updated_at = now.toISOString();
  thread.history.push({ time: now.toISOString(), status: thread.status, by: role, type: "correction", note: `Undid correction ${id}` });
}

/** The corrections that haven't been undone, oldest first. Threads saved before stage 5 have none. */
export const activeCorrections = (thread) => (thread.corrections ?? []).filter((c) => !c.undone);

/** For each record, the mark that shows: the latest one not undone. */
export function relevanceMarks(thread) {
  const marks = new Map();
  for (const c of activeCorrections(thread)) if (c.kind === "mark_relevance") marks.set(c.record.source_id, c);
  return marks;
}

/**
 * Reopen a Closed or Not confirmed Thread: back to Under review, so a front-line lead looks
 * again. Needs manager permission and a reason. Nothing is wiped: the earlier decision and
 * outcome move to earlier_decisions, and rejection reasons stay. (This is its own rule: the
 * usual status table still doesn't allow leaving Closed or Not confirmed.)
 */
export function reopenThread(thread, role, reason, now = new Date()) {
  requirePermission(thread, role, "manager", "Reopen Thread");
  if (!["Closed", "Not confirmed"].includes(thread.status)) throw new Error("Only Closed or Not confirmed Threads can be reopened.");
  // A Thread joined into another as the same pattern (lifecycle.js) is undone there, so both Threads stay in step.
  if (thread.joined_into) throw new Error(`This Thread was joined into ${thread.joined_into.thread_id} as the same pattern. Undo the join instead.`);
  const why = requireText(reason, "a reason for reopening");
  const time = now.toISOString();
  if (thread.decision || thread.outcome) {
    thread.earlier_decisions ??= [];
    thread.earlier_decisions.push({
      decision: thread.decision ?? null, outcome: thread.outcome ?? null, outcome_review_due: thread.outcome_review_due ?? null,
      reopened: { role, time, reason: why },
    });
  }
  thread.decision = null;
  thread.outcome = null;
  thread.outcome_review_due = null;
  thread.status = "Under review";
  thread.updated_at = time;
  thread.history.push({ time, status: "Under review", by: role, note: `Reopened: ${why}` });
}

// ---------------------------------------------------------------------------
// Triggers the customer adds ("Watch in Signals", docs/specs/2026-12-05-chat-to-signals.md).
// Manager permission only, in the domain the trigger watches (founder, 2026-12-05). They change
// what Signals looks for, not a Thread, so they act on the domain's rules: each is kept in
// user_triggers with who changed it (a role) and when, and is never deleted (a removed trigger
// stops firing; its Threads keep their link back). The rules are changed in place; the caller
// saves them.
// ---------------------------------------------------------------------------

/** May this role add, change or remove triggers in this domain? */
export const canChangeTriggers = (role, domain) => permissionOf(role, domain) === "manager";

function requireTriggerRole(role, domain, action) {
  const kind = permissionOf(role, domain);
  if (!kind) throw new Error(`Choose your role before changing what Signals watches${String(role ?? "").trim() ? ` ("${role}" isn't set up for ${domain})` : ""}.`);
  if (kind !== "manager") throw new Error(`"${action}" needs manager permission.`);
}

function checkTrigger(trigger, pack) {
  const problems = triggerProblems(trigger, pack);
  if (peoplesNamesIn(trigger.pattern_type).length) problems.push("The name looks like it has a person's name in it. Name the pattern, not a person.");
  if (problems.length) throw new Error(problems.join(" "));
}

/**
 * Add a trigger. `trigger`: { pattern_type, source_type, source_name, all: [{metric, op, value, label}],
 * file, from_conversation: {id, title} }. Returns the saved trigger (with its id and history).
 */
export function addTrigger(rules, domain, trigger, role, now = new Date()) {
  requireTriggerRole(role, domain, "Add a trigger");
  const pack = rules?.[domain];
  if (!pack) throw new Error(`There's no ${domain} domain in the house rules.`);
  const time = now.toISOString();
  const saved = {
    ...structuredClone(trigger),
    pattern_type: String(trigger.pattern_type ?? "").trim(),
    id: trigger.id ?? `watch-${now.getTime().toString(36)}`,
    added_by_customer: true,
    history: [{ time, by: role, note: "Added" }],
  };
  checkTrigger(saved, pack);
  (pack.user_triggers ??= []).push(saved);
  withCustomerTriggers(rules);
  return saved;
}

/**
 * Change a trigger's name, comparison or value. A new name keeps the old one in earlier_names, so
 * Threads it already produced still link back to it. Returns the trigger.
 */
export function changeTrigger(rules, domain, id, { pattern_type, op, value }, role, now = new Date()) {
  requireTriggerRole(role, domain, "Change a trigger");
  const trigger = (rules?.[domain]?.user_triggers ?? []).find((t) => t.id === id && !t.removed);
  if (!trigger) throw new Error("That trigger isn't in the house rules any more.");
  const next = structuredClone(trigger);
  const notes = [];
  const name = pattern_type === undefined ? trigger.pattern_type : String(pattern_type).trim();
  if (name !== trigger.pattern_type) {
    next.pattern_type = name;
    next.earlier_names = [...new Set([...(trigger.earlier_names ?? []), trigger.pattern_type])];
    notes.push(`renamed from "${trigger.pattern_type}"`);
  }
  const c = next.all[0];
  if (op !== undefined && op !== c.op) { notes.push(`comparison ${c.op} → ${op}`); c.op = op; }
  if (value !== undefined && value !== c.value) { notes.push(`value ${c.value} → ${value}`); c.value = value; }
  if (!notes.length) return trigger;
  // The label says the condition in words, from the column's own name ("Wait (Min) above 240").
  if (c.column) c.label = `${c.column} ${{ ">": "above", ">=": "at or above", "<": "below", "<=": "at or below" }[c.op] ?? c.op} ${c.value}`;
  checkTrigger(next, rules[domain]);
  next.history = [...(trigger.history ?? []), { time: now.toISOString(), by: role, note: `Changed: ${notes.join("; ")}` }];
  Object.assign(trigger, next);
  withCustomerTriggers(rules);
  return trigger;
}

/** Stop a trigger firing. It stays in user_triggers, marked removed, with the role and reason. */
export function removeTrigger(rules, domain, id, role, reason, now = new Date()) {
  requireTriggerRole(role, domain, "Remove a trigger");
  const trigger = (rules?.[domain]?.user_triggers ?? []).find((t) => t.id === id && !t.removed);
  if (!trigger) throw new Error("That trigger isn't in the house rules any more.");
  const why = String(reason ?? "").trim().slice(0, 1000);
  const time = now.toISOString();
  trigger.removed = { time, by: role, reason: why || null };
  (trigger.history ??= []).push({ time, by: role, note: why ? `Removed: ${why}` : "Removed" });
  withCustomerTriggers(rules);
  return trigger;
}

// ---------------------------------------------------------------------------
// Lifecycle (docs/specs/2026-11-29-thread-lifecycle.md): what happens after people have acted.
// Recording new occasions in code is in lifecycle.js (used by "Check now").
// ---------------------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000;

/** Statuses after a decision and before the Thread is closed. */
export const DECIDED = ["Decision recorded", "Outcome review due"];
export const isDecided = (thread) => DECIDED.includes(thread.status);

/**
 * How often the pattern was seen before and after the decision. Null when there's no decision.
 * "Before" counts the occasions the decision was based on; "after" the ones recorded since.
 */
export function beforeAndAfter(thread) {
  if (!thread.decision) return null;
  const later = (thread.later_occasions ?? []).filter((o) => o.why === "since_decision");
  const occasions = later.filter((o) => o.kind === "occasion");
  // A Thread analysed again after its decision has the later occasions in its windows too.
  const laterStarts = new Set(occasions.map((o) => o.start));
  return {
    before: thread.windows.filter((w) => !laterStarts.has(w.start)).length,
    after: occasions.length,
    afterDays: [...new Set(occasions.map((o) => o.start.slice(0, 10)))].sort(),
    laterRecords: later.filter((o) => o.kind === "records").flatMap((o) => o.source_ids),
    decidedOn: thread.decision.date.slice(0, 10),
  };
}

/**
 * Analysed again since the decision? Every run is kept; the decision was made on the last run
 * before it (`based_on_run`, or for older decisions the last run dated on or before it).
 * @returns {null | {runs: number, decidedOnRun: string, latestRun: string, confidenceThen: string, confidenceNow: string}}
 */
export function analysedSinceDecision(thread) {
  if (!thread.decision || !thread.runs?.length) return null;
  const cutoff = thread.decision.based_on_run ?? thread.decision.date;
  const at = thread.runs.findLastIndex((r) => r.time <= cutoff);
  if (at < 0 || at === thread.runs.length - 1) return null;
  const then = thread.runs[at];
  const now = thread.runs.at(-1);
  return {
    runs: thread.runs.length - 1 - at,
    decidedOnRun: then.time,
    latestRun: now.time,
    confidenceThen: then.steps.pattern.confidence,
    confidenceNow: now.steps.pattern.confidence,
  };
}

// ---------------------------------------------------------------------------
// Waiting too long
// ---------------------------------------------------------------------------

// Who acts next from each status (for "waiting"; the ALLOWED table above decides what's allowed).
const NEXT = {
  "Inferred": { kind: "manager", what: "a manager to send it for front-line validation or set it aside" },
  "Flagged": { kind: "manager", what: "a manager to send it for front-line validation or set it aside" },
  "Under review": { kind: "front-line", what: "a front-line lead to confirm the pattern or say it doesn't match" },
  "Validated pattern": { kind: "manager", what: "a manager to choose an approach" },
  "Decision recorded": { kind: "manager", what: "a manager to start the outcome review" },
  "Outcome review due": { kind: "manager", what: "a manager to record the outcome" },
};

/** When the Thread entered its current status (from its history). */
export function inStatusSince(thread) {
  let since = thread.created_at;
  let status = null;
  for (const h of thread.history ?? []) {
    if (h.status !== status) since = h.time;
    status = h.status;
  }
  return since;
}

/**
 * How long an open Thread has waited for the next step, and whether that's too long.
 * After a decision, the wait starts on the outcome review date, not the decision date.
 * @returns {{kind, what, since, days, tooLong} | null}  Null for a Thread nobody has to act on now.
 */
export function waiting(thread, now = new Date(), limitDays = 7) {
  if (!isOpen(thread) || thread.joined_into) return null;
  const next = NEXT[thread.status];
  if (!next) return null;
  let since = inStatusSince(thread);
  if (thread.status === "Decision recorded") {
    if (!thread.outcome_review_due) return null;
    since = `${thread.outcome_review_due}T00:00:00.000Z`;
  }
  const start = Date.parse(since);
  if (!Number.isFinite(start) || start > now.getTime()) return null;
  const days = Math.floor((now.getTime() - start) / DAY);
  return { ...next, since, days, tooLong: days >= limitDays };
}

/** Open Threads waiting too long, longest first. */
export function waitingTooLong(threads, now = new Date(), limitDays = 7) {
  return threads
    .map((t) => ({ thread: t, wait: waiting(t, now, limitDays) }))
    .filter((x) => x.wait?.tooLong)
    .sort((a, b) => b.wait.days - a.wait.days);
}

// ---------------------------------------------------------------------------
// Same pattern as another Thread
// ---------------------------------------------------------------------------

/** The open Threads this one could be joined into: same domain, not itself, not joined. */
export const joinCandidates = (thread, threads) =>
  threads.filter((t) => t.id !== thread.id && isOpen(t) && !t.joined_into && t.domain === thread.domain);

/**
 * Mark `thread` as the same pattern as `into`. `thread` is closed by this rule, pointing to
 * `into`; `into` lists it. Nothing is deleted, and later occasions of `thread`'s pattern are
 * recorded on `into` (monitor.js). Undo with undoJoin.
 */
export function joinInto(thread, into, role, reason, now = new Date()) {
  requirePermission(thread, role, "manager", "Same pattern as another Thread");
  requirePermission(into, role, "manager", "Same pattern as another Thread");
  if (thread.id === into.id) throw new Error("A Thread can't be joined into itself.");
  if (!isOpen(thread) || thread.joined_into) throw new Error(`${thread.id} is ${thread.status}: only an open Thread can be joined into another.`);
  if (!isOpen(into) || into.joined_into) throw new Error(`${into.id} is ${into.status}: choose an open Thread to join into.`);
  if (thread.domain !== into.domain) throw new Error("Only Threads in the same domain can be joined.");
  if ((thread.joined_from ?? []).some((j) => !j.undone)) throw new Error(`Other Threads were joined into ${thread.id}. Undo those first, or join them into ${thread.id} instead.`);
  const why = requireText(reason, "a reason");
  const time = now.toISOString();
  thread.joined_into = { thread_id: into.id, role, time, reason: why, status_before: thread.status };
  thread.status = "Closed";
  thread.updated_at = time;
  thread.history.push({ time, status: "Closed", by: role, type: "join", note: `Same pattern as ${into.id}: joined into it. ${why}` });
  into.joined_from ??= [];
  into.joined_from.push({ thread_id: thread.id, pattern_type: thread.pattern_type, location: thread.location, occasions: thread.windows.length, role, time, reason: why, undone: null });
  into.updated_at = time;
  into.history.push({ time, status: into.status, by: role, type: "join", note: `${thread.id} (${thread.pattern_type} at ${thread.location}) joined into this Thread as the same pattern. ${why}` });
}

/** Undo a join: the joined Thread goes back to the status it had; both keep the record of it. */
export function undoJoin(thread, into, role, reason, now = new Date()) {
  requirePermission(thread, role, "manager", "Undo join");
  if (!thread.joined_into || thread.joined_into.thread_id !== into.id) throw new Error(`${thread.id} isn't joined into ${into.id}.`);
  const why = requireText(reason, "a reason");
  const time = now.toISOString();
  const before = thread.joined_into.status_before;
  thread.earlier_joins ??= [];
  thread.earlier_joins.push({ ...thread.joined_into, undone: { role, time, reason: why } });
  thread.joined_into = null;
  thread.status = before;
  thread.updated_at = time;
  thread.history.push({ time, status: before, by: role, type: "join", note: `Join into ${into.id} undone: back to ${before}. ${why}` });
  const entry = (into.joined_from ?? []).findLast((j) => j.thread_id === thread.id && !j.undone);
  if (entry) entry.undone = { role, time, reason: why };
  into.updated_at = time;
  into.history.push({ time, status: into.status, by: role, type: "join", note: `${thread.id} is no longer joined into this Thread. ${why}` });
}
