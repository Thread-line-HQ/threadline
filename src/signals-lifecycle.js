// signals-lifecycle.js — the Thread page's lifecycle parts: what happened since the decision,
// links to earlier and joined Threads, how long it has waited, and the "Same pattern as another
// Thread" action with its undo. The wording is in signals-lifecycle-text.js; threads.js decides what's
// allowed and checks each button press. Spec: docs/specs/2026-11-29-thread-lifecycle.md.

import * as storage from "./storage.js";
import { isOpen, joinInto, undoJoin, joinCandidates, permissionOf } from "./threads.js";
import { SIGNALS_CONFIG } from "./config.js";
import { lifecycleLines, sinceDecision } from "./signals-lifecycle-text.js";
import { sigState } from "./signals-state.js";
import { text, button } from "./signals-helpers.js";
import { renderSignals, updateBadge } from "./signals-page.js";
import { section, showSignalThread } from "./signals-thread.js";

const limit = () => SIGNALS_CONFIG.waitingTooLongDays ?? 7;

/** Lines under the Thread's title: earlier and joined Threads, and waiting too long. */
export function lifecycleNotes(thread) {
  return lifecycleLines(thread, sigState.threads, new Date(), limit()).map((line) => {
    const row = text("p", `brief-small lifecycle-line lifecycle-${line.kind}`, `${line.text} `);
    if (line.threadId && sigState.threads.some((t) => t.id === line.threadId)) {
      const open = button(`Open ${line.threadId}`, "", false, () => showSignalThread(line.threadId));
      open.classList.add("text-button");
      row.append(open);
    }
    return row;
  });
}

/** The Decide step's "Before and after the decision". Null when there's no decision. */
export function sinceDecisionSection(thread) {
  const since = sinceDecision(thread);
  if (!since) return null;
  return section("lifecycle-since", since.heading,
    "Counted by code. After a decision, new occasions of the same pattern are recorded here without asking the AI again.",
    ...since.lines.map((l) => text("p", "brief-small", l)));
}

// ---------- Same pattern as another Thread ----------

const isManagerHere = (thread) => permissionOf(sigState.role, thread.domain) === "manager";

/** The join or undo button, for someone with manager permission. Null when there's nothing to offer. */
export function joinButton(thread, at) {
  if (!isManagerHere(thread)) return null;
  const kind = thread.joined_into ? "unjoin" : isOpen(thread) && joinCandidates(thread, sigState.threads).length ? "join" : null;
  if (!kind) return null;
  const label = kind === "join" ? "Same pattern as another Thread…" : "Undo join…";
  const b = button(label, "", false, () => {
    const same = sigState.form?.threadId === thread.id && sigState.form.kind === kind && sigState.form.at === at;
    sigState.form = same ? null : { threadId: thread.id, kind, at };
    renderSignals();
  });
  return b;
}

/** The form the join or undo button opens. Null for any other form. */
export function joinForm(thread) {
  const kind = sigState.form?.kind;
  if (kind !== "join" && kind !== "unjoin") return null;
  const box = document.createElement("div");
  box.className = "inline-form";
  let target = null;
  if (kind === "join") {
    box.append(text("label", "", "Which Thread is this the same pattern as? This Thread closes and points to it; later occasions of this pattern are recorded there. It can be undone."));
    const pick = document.createElement("select");
    pick.className = "model-select";
    pick.add(new Option("Choose a Thread", ""));
    for (const t of joinCandidates(thread, sigState.threads)) pick.add(new Option(`${t.id}: ${t.pattern_type} at ${t.location} (${t.status})`, t.id));
    pick.onchange = () => {
      target = pick.value || null;
      update();
    };
    box.append(pick);
  } else {
    target = thread.joined_into.thread_id;
    box.append(text("label", "", `Undo the join into ${target}? This Thread goes back to ${thread.joined_into.status_before}. Why?`));
  }
  const reason = document.createElement("input");
  reason.className = "rules-input";
  reason.maxLength = 1000;
  reason.placeholder = "Reason";
  const go = button(kind === "join" ? "Join" : "Undo join", "primary", true, () => save(thread, kind, target, reason.value));
  const update = () => (go.disabled = !target || !reason.value.trim());
  reason.oninput = update;
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(go, button("Cancel", "", false, () => { sigState.form = null; renderSignals(); }));
  box.append(reason, row);
  return box;
}

async function save(thread, kind, targetId, reason) {
  const into = sigState.threads.find((t) => t.id === targetId);
  try {
    if (!into) throw new Error(`There's no Thread ${targetId}.`);
    if (kind === "join") joinInto(thread, into, sigState.role, reason);
    else undoJoin(thread, into, sigState.role, reason);
  } catch (err) {
    sigState.toast(err.message);
    return;
  }
  sigState.form = null;
  await storage.saveSignalThread(thread);
  await storage.saveSignalThread(into);
  sigState.threads = await storage.listSignalThreads();
  sigState.toast(kind === "join" ? `Joined into ${into.id}` : `Join undone: back to ${thread.status}`);
  updateBadge();
  renderSignals();
}
