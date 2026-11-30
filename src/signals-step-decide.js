// signals-step-decide.js — Thread page, step 5 "Decide": the actions panel, the stepper, and the forms the buttons open.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "./storage.js";
import {
  current, isOpen, reopenThread, confirmPattern, addContext, doesNotMatch, sendForValidation,
  notARealPattern, requestMoreInformation, recordDecision, startOutcomeReview, closeWithOutcome,
} from "./threads.js";
import { whenText, actionsHeading } from "./signalsFormat.js";
import { actionButton } from "./signals-parts.js";
import { headerActions } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { text, button } from "./signals-helpers.js";
import { renderSignals, updateBadge } from "./signals-page.js";
import { joinButton, joinForm } from "./signals-lifecycle.js";

// The current role's actions (signalsData.js decides which; threads.js still checks each press).
// Shown twice on the page: under the title ("top") and as the Decide step ("end"). A form opens
// inside the panel whose button opened it, right under that button.
export function actionsPanel(thread, at) {
  const side = document.createElement("div");
  side.className = `tp-actions tp-actions-${at}`;
  const header = headerActions(thread, sigState.role);
  // A Thread joined into another is undone with "Undo join", not reopened (threads.js refuses it).
  const actions = thread.joined_into ? header.actions.filter((a) => a.id !== "reopen") : header.actions;
  const { note } = header;
  const opts = current(thread).steps.options;
  const press = {
    send: () => act(thread, () => sendForValidation(thread, sigState.role), "Sent for front-line validation"),
    accept: () => act(thread, () => recordDecision(thread, sigState.role, opts.recommendation.leading_option_id), "Decision recorded"),
    review: () => act(thread, () => startOutcomeReview(thread, sigState.role), "Outcome review started"),
    confirm: () => act(thread, () => confirmPattern(thread, sigState.role), "Pattern confirmed"),
    choose: () => openForm(thread, "choose", at),
    outcome: () => openForm(thread, "outcome", at),
    info: () => openForm(thread, "info", at),
    notreal: () => openForm(thread, "notreal", at),
    context: () => openForm(thread, "context", at),
    mismatch: () => openForm(thread, "mismatch", at),
    reopen: () => openForm(thread, "reopen", at),
  };
  // The people's part of the page, kept apart from the Thread's facts. Tinted blue only when
  // this role can act now ("needs your review"); plain, with the reason, when it's another role's turn.
  if (actions.length || note) {
    const mine = actions.some((a) => a.primary);
    side.classList.add(mine ? "is-your-move" : "is-waiting");
    // With no role chosen there is no heading: the note says to choose one. A closed or
    // not-confirmed Thread is nobody's turn, so it says what it is (signalsFormat.js).
    const heading = actionsHeading({ role: sigState.role, mine, hasActions: actions.length > 0, open: isOpen(thread), status: thread.status });
    if (heading) side.append(text("div", "tp-actions-label", heading));
  }
  if (actions.length) {
    const row = document.createElement("div");
    row.className = "card-actions";
    for (const a of actions) row.append(actionButton(a.label, { primary: a.primary, onClick: press[a.id] }));
    side.append(row);
  }
  // "Same pattern as another Thread" (or its undo), for manager permission, in the Decide step only.
  const join = at === "end" ? joinButton(thread, at) : null;
  if (join) {
    const row = document.createElement("div");
    row.className = "card-actions";
    row.append(join);
    side.append(row);
  }
  if (note) side.append(text("p", "card-why-disabled", note));
  if (!actions.length && !note) side.append(text("p", "card-why-disabled", nextStep(thread)));
  if (sigState.form?.threadId === thread.id && (sigState.form.at ?? "top") === at) {
    const box = renderOpenForm(thread);
    if (box) side.append(box);
  }
  return side;
}

// ---------- Where the Thread is in its life, and who acts next ----------
// Display only: the order of the statuses and who usually acts. threads.js still decides which
// moves are allowed and checks each button press. "Not confirmed" is a side exit, not a step.
const STEPS = ["Flagged", "Under review", "Validated pattern", "Decision recorded", "Outcome review due", "Closed"];
function nextStep(thread) {
  if (thread.joined_into) return `Joined into ${thread.joined_into.thread_id} as the same pattern. Someone with manager permission can undo the join.`;
  const due = thread.outcome_review_due ? ` (review date ${whenText(thread.outcome_review_due)})` : "";
  return {
    "Inferred": "Next: someone with manager permission sends this for front-line validation, or sets it aside.",
    "Flagged": "Next: someone with manager permission sends this for front-line validation, or sets it aside.",
    "Under review": "Next: a front-line lead confirms the pattern, or says it doesn't match what they see.",
    "Validated pattern": "Next: someone with manager permission chooses an approach.",
    "Decision recorded": `Next: someone with manager permission starts the outcome review${due}.`,
    "Outcome review due": "Next: someone with manager permission records what happened and whether it helped.",
    "Closed": "Closed with its outcome recorded. Someone with manager permission can reopen it.",
    "Not confirmed": "Set aside as not confirmed. Someone with manager permission can reopen it.",
  }[thread.status] ?? "";
}
export function renderStepper(thread) {
  const box = document.createElement("section");
  box.className = "tp-stepper";
  box.setAttribute("aria-label", "Where this Thread is");
  const steps = STEPS.map((s, i) => (i === 0 && thread.status === "Inferred" ? "Inferred" : s));
  const at = steps.indexOf(thread.status);
  const off = thread.status === "Not confirmed";
  const ol = document.createElement("ol");
  ol.className = "tp-steps";
  steps.forEach((name, i) => {
    const li = document.createElement("li");
    li.className = `tp-step${i < at ? " is-done" : ""}${i === at ? " is-current" : ""}`;
    if (i === at) li.setAttribute("aria-current", "step");
    li.append(text("span", "tp-step-mark", i < at ? "✓" : String(i + 1)), text("span", "tp-step-name", name));
    ol.append(li);
  });
  const foot = document.createElement("div");
  foot.className = "tp-stepper-foot";
  const exit = text("span", `tp-step-exit${off ? " is-current" : ""}`, "Side exit: Not confirmed");
  if (off) exit.setAttribute("aria-current", "step");
  foot.append(text("p", "tp-next", nextStep(thread)), exit);
  box.append(ol, foot);
  return box;
}

// The form a header button opened, shown in place under the tabs (no pop-up windows).
function renderOpenForm(thread) {
  if (sigState.form?.threadId !== thread.id) return null;
  const forms = {
    context: () => inlineForm({
      label: "What context should reviewers know? (It will be saved as Experiential, with your role.)", multiline: true, submit: "Save context",
      onSubmit: (value) => act(thread, () => addContext(thread, sigState.role, value), "Context added"),
    }),
    mismatch: () => inlineForm({
      label: "In one line: what doesn't match what you see on shift?", submit: "Submit",
      onSubmit: (value) => act(thread, () => doesNotMatch(thread, sigState.role, value), "Marked as not confirmed"),
    }),
    info: () => inlineForm({ label: "What information would help?", submit: "Add request",
      onSubmit: (v) => act(thread, () => requestMoreInformation(thread, sigState.role, v), "Request added") }),
    notreal: () => inlineForm({ label: "Why isn't this a real pattern? (Saved to help tune the trigger.)", submit: "Mark not confirmed",
      onSubmit: (v) => act(thread, () => notARealPattern(thread, sigState.role, v), "Marked as not a real pattern") }),
    reopen: () => inlineForm({ label: "Why reopen this Thread? It goes back to Under review for a front-line lead to look at again. The earlier decision and outcome are kept.", submit: "Reopen Thread",
      onSubmit: (v) => act(thread, () => reopenThread(thread, sigState.role, v), "Thread reopened: back to Under review") }),
    choose: () => chooseOptionForm(thread),
    outcome: () => outcomeForm(thread),
    join: () => joinForm(thread),
    unjoin: () => joinForm(thread),
  };
  const box = forms[sigState.form.kind]?.();
  if (box) box.classList.add("tp-form");
  return box ?? null;
}

// ---------- Forms opened from the header ----------
function chooseOptionForm(thread) {
  const { options, recommendation } = current(thread).steps.options;
  const box = document.createElement("div");
  box.className = "inline-form";
  box.append(text("label", "", "Which option? (This records a decision only; nothing is applied.)"));
  let chosen = null;
  const choices = [...options.filter((o) => o.option_id !== recommendation.leading_option_id), { option_id: "none", title: "None of these for now" }];
  for (const o of choices) {
    const row = document.createElement("label");
    row.className = "inline-choice";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "signals-option";
    radio.onchange = () => {
      chosen = o.option_id;
      record.disabled = false;
    };
    row.append(radio, ` ${o.title}`);
    box.append(row);
  }
  const record = button("Record decision", "primary", true, () => act(thread, () => recordDecision(thread, sigState.role, chosen), "Decision recorded"));
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(record, button("Cancel", "", false, () => { sigState.form = null; renderSignals(); }));
  box.append(row);
  return box;
}

function outcomeForm(thread) {
  const box = document.createElement("div");
  box.className = "inline-form";
  box.append(text("label", "", "What happened, and did it help?"));
  const input = document.createElement("textarea");
  input.className = "rules-input";
  const helped = document.createElement("select");
  helped.className = "model-select";
  for (const h of ["Yes", "Partly", "No", "Too early to tell"]) helped.add(new Option(h, h));
  const close = button("Close Thread", "primary", true, () => act(thread, () => closeWithOutcome(thread, sigState.role, { whatHappened: input.value, helped: helped.value }), "Thread closed"));
  input.oninput = () => (close.disabled = !input.value.trim());
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(helped, close, button("Cancel", "", false, () => { sigState.form = null; renderSignals(); }));
  box.append(input, row);
  return box;
}

// ---------- Acting on a Thread ----------
function openForm(thread, kind, at = "top") {
  sigState.form = sigState.form?.threadId === thread.id && sigState.form.kind === kind && sigState.form.at === at ? null : { threadId: thread.id, kind, at };
  renderSignals();
  // Keep the panel whose button was pressed in view, with its form under it.
  document.querySelector(`.tp-actions-${at}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// Run a human action (from threads.js), save, and redraw. Refusals show as a message.
export async function act(thread, action, done) {
  try {
    action();
  } catch (err) {
    sigState.toast(err.message);
    return;
  }
  sigState.form = null;
  await storage.saveSignalThread(thread);
  sigState.threads = await storage.listSignalThreads();
  sigState.toast(done);
  updateBadge();
  renderSignals();
}

// A text box that appears in place (no pop-up windows), with Submit and Cancel.
function inlineForm({ label, multiline = false, submit, onSubmit }) {
  const box = document.createElement("div");
  box.className = "inline-form";
  box.append(text("label", "", label));
  const input = document.createElement(multiline ? "textarea" : "input");
  input.className = "rules-input";
  input.maxLength = 1000;
  const send = button(submit, "primary", true, () => onSubmit(input.value));
  if (multiline) input.rows = 2;
  // A text box grows with what's typed (up to a limit set in styles.css, then it scrolls).
  const grow = () => {
    if (!multiline) return;
    input.style.height = "auto";
    input.style.height = `${input.scrollHeight + 2}px`;
  };
  input.oninput = () => {
    send.disabled = !input.value.trim();
    grow();
  };
  const cancel = button("Cancel", "", false, () => {
    sigState.form = null;
    renderSignals();
  });
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(send, cancel);
  box.append(input, row);
  setTimeout(() => input.focus());
  return box;
}
