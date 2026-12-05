// signals-trace.js — Links with Trace (the conversations): what the Thread page and Trace tell each other.
// The list of conversations Trace hands over is sigState.traces (see signals-state.js).
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "./storage.js";
import { addContext } from "./threads.js";
import { actionButton } from "./signals-parts.js";
import { dayOfAction } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { text, plural } from "./signals-helpers.js";
import { updateBadge } from "./signals-page.js";
import { section } from "./signals-thread.js";

export function setTraces(list) {
  sigState.traces = list ?? [];
}
const baseName = (name) => String(name).toLowerCase().replace(/\.[a-z0-9]+$/, "");
// The trigger a customer added from a conversation ("Watch in Signals") that this Thread's
// pattern comes from, read from the house rules (user_triggers), or null. Matched by name, or a
// name it had before it was renamed.
const namesOf = (t) => [t.pattern_type, ...(t.earlier_names ?? [])];
function watchOf(thread) {
  return (sigState.rules?.[thread.domain]?.user_triggers ?? []).find((t) => namesOf(t).includes(thread.pattern_type)) ?? null;
}
function tracesOf(thread) {
  const mine = new Set((thread.files ?? []).map(baseName));
  const watchedFrom = watchOf(thread)?.from_conversation?.id ?? null;
  const started = sigState.traces.filter((c) => c.fromThread === thread.id);
  const watched = sigState.traces.filter((c) => c.id === watchedFrom && c.fromThread !== thread.id);
  const related = sigState.traces.filter((c) => c.fromThread !== thread.id && c.id !== watchedFrom && (c.files ?? []).some((f) => mine.has(baseName(f))));
  return { started, watched, related };
}
/**
 * For Trace: the Threads a trigger added from a conversation has produced, newest first.
 * @returns {Array<{id, title, status}>}
 */
export function threadsWatching(domain, triggerId) {
  const trigger = (sigState.rules?.[domain]?.user_triggers ?? []).find((t) => t.id === triggerId);
  if (!trigger) return { trigger: null, threads: [] };
  const names = namesOf(trigger);
  const threads = sigState.threads.filter((t) => t.domain === domain && names.includes(t.pattern_type))
    .map((t) => ({ id: t.id, title: `${t.pattern_type} (${t.location})`, status: t.status }));
  return { trigger, threads };
}
/** For Trace: the Signals Threads whose record files a conversation also uses (a suggestion). */
export function relatedThreads(files) {
  const names = new Set((files ?? []).map(baseName));
  return sigState.threads.filter((t) => (t.files ?? []).some((f) => names.has(baseName(f))))
    .map((t) => ({ id: t.id, title: `${t.pattern_type} (${t.location})` }));
}
/** For Trace: the role a finding would be saved with (the role chosen in Signals). */
export const signalsRole = () => sigState.role;
/**
 * For Trace: "Add a finding to the Thread". The person's own words are saved on the Thread as
 * context from staff (Experiential, with their role), marked with the conversation they came
 * from. Nothing the AI wrote is copied in. threads.js checks the role, as for any context.
 */
export async function addTraceFinding(threadId, words, trace) {
  const thread = sigState.threads.find((t) => t.id === threadId);
  if (!thread) throw new Error("That Thread is no longer in Signals.");
  addContext(thread, sigState.role, words);
  const from = { id: trace.id, title: trace.title };
  thread.context_notes.at(-1).from_trace = from;
  thread.history.at(-1).from_trace = from;
  await storage.saveSignalThread(thread);
  sigState.threads = await storage.listSignalThreads();
  updateBadge();
}
export function traceTitle(c) {
  return c.title || "Untitled conversation";
}
// A small "Traced" tag on a Thread someone has looked into in Trace.
export function tracedTag(thread) {
  const n = tracesOf(thread).started.length;
  if (!n) return null;
  const tag = text("span", "tag traced-tag", "Traced");
  tag.title = `Looked into in ${plural(n, "Trace conversation")}`;
  return tag;
}
// On the Thread page, at the end of "Is it real?": the conversations about this Thread, ones
// using the same records, and the way to start one.
export function traceSection(thread) {
  const { started, watched, related } = tracesOf(thread);
  if (!sigState.discussInThread && !started.length && !watched.length && !related.length) return null;
  const row = (c, why) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "trace-row";
    b.append(text("span", "trace-title", traceTitle(c)),
      text("span", "trace-meta", `${why}${plural(c.questions, "question")} asked · last used ${dayOfAction(c.updatedAt) || "—"}`));
    b.onclick = () => sigState.openTraceIn?.(c.id);
    b.title = "Open this conversation in Trace";
    return b;
  };
  const parts = [];
  if (watched.length) {
    const watch = watchOf(thread);
    const by = watch.history?.[0]?.by;
    parts.push(text("div", "card-label", `Watched since a conversation: "${watch.pattern_type}" was added from its records${by ? ` (${by})` : ""}`));
    parts.push(...watched.map((c) => row(c, "")));
  }
  if (started.length) parts.push(...started.map((c) => row(c, "")));
  if (related.length) {
    parts.push(text("div", "card-label", "Using the same records (a suggestion, matched by file name)"));
    parts.push(...related.map((c) => row(c, "")));
  }
  if (!started.length && !watched.length && !related.length) parts.push(text("p", "brief-small", "No conversations about this Thread yet."));
  if (sigState.discussInThread) {
    const go = actionButton("Start a conversation in Trace", { onClick: () => discussSignal(thread) });
    go.title = "Open these records in a Trace conversation, with citations and Find gaps";
    const foot = document.createElement("div");
    foot.className = "card-actions";
    foot.append(go);
    parts.push(foot);
  }
  return section("tp-traces", "Looked into in Trace",
    "Conversations in Trace about this Thread's records. Their answers cite the exact passages. What you find there, you can bring back here as context, in your own words.",
    ...parts);
}

// "Discuss in a conversation": the records behind this Thread, opened in a Chat conversation.
async function discussSignal(thread) {
  try {
    const files = [];
    for (const name of thread.files) {
      const raw = await storage.readProcessedFile(name);
      files.push({ name, raw });
    }
    await sigState.discussInThread({ title: `Signal: ${thread.pattern_type} (${thread.location})`, domain: thread.domain, files,
      threadId: thread.id, threadTitle: `${thread.pattern_type} (${thread.location})` });
  } catch (err) {
    sigState.toast(`Couldn't open the records: ${err.message}`);
  }
}
