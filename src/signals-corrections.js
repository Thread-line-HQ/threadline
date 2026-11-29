// signals-corrections.js — The map's Edit mode: adding causes, marking a box, and the list of corrections.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import {
  isOpen, RELEVANCE_WORDS, addCause, markRelevance, undoCorrection, activeCorrections,
} from "./threads.js";
import { whenText } from "./signalsFormat.js";
import { trustTag, reference, actionButton } from "./signals-parts.js";
import { markOf } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { text, button, shortWhen, saveSetting } from "./signals-helpers.js";
import { renderSignals } from "./signals-page.js";
import { kindHere } from "./signals-setup.js";
import { act } from "./signals-step-decide.js";
import { rerenderKeepingFocus } from "./signals-step-why.js";
import { section } from "./signals-thread.js";

// ---------- Corrections: Edit mode on the Map tab (stage 5; rules in threads.js) ----------
// Staff input saved beside the Thread, signed with the role and the time. It never changes the
// records or Threadline's draft, and it is not sent to the AI.
const CORRECTIONS_USED = [
  "Saved as staff input, signed with your role and the time. The records and Threadline's draft are never changed.",
  "They stay with this Thread and are shown again after every update. Threadline's analysis doesn't use them yet.",
  "Nothing you write here is sent to the AI.",
];
export const canCorrect = (thread) => Boolean(kindHere(thread)) && isOpen(thread);

// The row under the map heading: Edit mode, Add a cause, and "Show Threadline's original".
export function mapTools(thread) {
  const row = document.createElement("div");
  row.className = "tm-tools";
  const original = document.createElement("label");
  original.className = "tm-original";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = sigState.showOriginal;
  box.dataset.focus = "show-original";
  box.onchange = () => {
    sigState.showOriginal = box.checked;
    saveSetting("signalsShowOriginal", String(sigState.showOriginal));
    rerenderKeepingFocus("show-original");
  };
  original.append(box, " Show Threadline's original");
  original.title = "Hide every correction on the map, for you only. Nothing is deleted.";

  if (canCorrect(thread)) {
    const edit = actionButton(sigState.editMode ? "Done editing" : "Edit mode", {
      onClick: () => {
        sigState.editMode = !sigState.editMode;
        sigState.causeFormOpen = false;
        rerenderKeepingFocus("edit-mode");
      },
    });
    edit.dataset.focus = "edit-mode";
    edit.setAttribute("aria-pressed", String(sigState.editMode));
    row.append(edit);
    if (sigState.editMode) {
      const add = actionButton("+ Add a cause", {
        onClick: () => {
          sigState.causeFormOpen = !sigState.causeFormOpen;
          renderSignals();
        },
      });
      add.dataset.focus = "add-cause";
      row.append(add);
    }
  } else if (!isOpen(thread)) {
    row.append(text("span", "brief-small", `This Thread is ${thread.status}, so it can't be corrected. ${kindHere(thread) === "manager" ? "Reopen it first (top right)." : "A manager can reopen it."}`));
  } else {
    row.append(text("span", "brief-small", "Choose a role (top right) to correct this map."));
  }
  row.append(original);
  return row;
}

// "+ Add a cause": what it is, when (optional), where it goes on the drivers view, and why.
export function causeForm(thread) {
  const box = document.createElement("div");
  box.className = "inline-form tm-cause-form";
  const field = (labelText, input) => {
    const label = text("label", "tm-field", labelText);
    label.append(input);
    return label;
  };
  const what = document.createElement("input");
  what.className = "rules-input";
  what.maxLength = 200;
  what.placeholder = "For example: one physician short";
  const from = document.createElement("input");
  from.type = "datetime-local";
  from.className = "rules-input";
  const to = document.createElement("input");
  to.type = "datetime-local";
  to.className = "rules-input";
  const first = thread.windows[0];
  if (first) {
    from.min = to.min = `${first.start.slice(0, 10)}T00:00`;
  }
  const driver = document.createElement("select");
  driver.className = "model-select";
  driver.add(new Option("Primary driver", "primary"));
  driver.add(new Option("Secondary driver", "secondary"));
  const why = document.createElement("textarea");
  why.className = "rules-input";
  why.maxLength = 1000;
  why.placeholder = "Why: what you saw that the records don't show";
  const save = button("Save cause", "primary", true, () => act(thread, () => {
    addCause(thread, sigState.role, {
      text: what.value, timeRange: from.value || to.value ? { start: from.value, end: to.value } : null, driver: driver.value, reason: why.value,
    });
    sigState.causeFormOpen = false; // only once it saved; a refused cause keeps the form open
  }, "Cause added as staff input"));
  const check = () => (save.disabled = !what.value.trim() || !why.value.trim());
  what.oninput = why.oninput = check;
  const cancel = button("Cancel", "", false, () => {
    sigState.causeFormOpen = false;
    renderSignals();
  });
  const times = document.createElement("div");
  times.className = "tm-field-row";
  times.append(field("From (optional)", from), field("To", to), field("Goes with", driver));
  const actions = document.createElement("div");
  actions.className = "card-actions";
  actions.append(save, cancel);
  box.append(text("div", "tp-heading", "Add a cause the records don't show"), field("What is the cause?", what), times, field("Why (required)", why),
    text("p", "brief-small", `Signed as ${sigState.role}, with today's date. Shown in amber as staff input.`), actions);
  setTimeout(() => what.focus());
  return box;
}

// In the panel, for one selected record: its current mark, and in Edit mode the form to mark it.
export function markPanel(panel, item, thread) {
  const sourceId = item.source_ids?.length === 1 ? item.source_ids[0] : null;
  if (!sourceId) return;
  const mark = markOf(thread, sourceId, new Date(), { original: sigState.showOriginal });
  if (mark) {
    const note = text("div", "tm-correction", "");
    note.append(trustTag("Experiential"), text("p", "", `${mark.by}.`), text("p", "brief-small", `Why: ${mark.reason}`));
    if (sigState.editMode && canCorrect(thread)) note.append(button("Undo", "", false, () => act(thread, () => undoCorrection(thread, sigState.role, mark.id), `Undid ${mark.id}`)));
    panel.append(note);
  }
  if (!sigState.editMode || !canCorrect(thread)) return;
  const form = document.createElement("fieldset");
  form.className = "tm-mark-form";
  form.append(text("legend", "", mark ? "Change how this record relates" : "How does this record relate to the pattern?"));
  let chosen = null;
  const name = `mark-${sourceId}`;
  const why = document.createElement("textarea");
  why.className = "rules-input";
  why.maxLength = 1000;
  why.placeholder = "Why (required)";
  const save = button("Save mark", "primary", true, () => act(thread, () => markRelevance(thread, sigState.role, { sourceId, relevance: chosen, reason: why.value }), "Mark saved as staff input"));
  const check = () => (save.disabled = !chosen || !why.value.trim());
  for (const [value, words] of Object.entries(RELEVANCE_WORDS)) {
    const label = document.createElement("label");
    label.className = "tm-radio";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = name;
    radio.value = value;
    radio.onchange = () => {
      chosen = value;
      check();
    };
    label.append(radio, ` ${words.replace(/^./, (c) => c.toUpperCase())}`);
    form.append(label);
  }
  why.oninput = check;
  form.append(why, save);
  panel.append(form);
}

// What a correction says, in a line: "Added a cause: one physician short, Sep 20, 3 to 6 pm".
function correctionWhat(c) {
  if (c.kind === "add_cause") return `Added a cause: ${c.cause.text}${c.cause.time_range ? `, ${whenText(c.cause.time_range)}` : ""} (${c.cause.driver} driver)`;
  const r = sigState.records.find((x) => x.source_id === c.record.source_id);
  return `Marked ${r?.title ? `"${r.title}"` : c.record.source_id} as ${RELEVANCE_WORDS[c.record.relevance]}`;
}

// Under the map: every correction on this Thread, newest first, with Undo in Edit mode.
export function correctionsSection(thread) {
  const all = [...(thread.corrections ?? [])].reverse();
  if (!all.length && !sigState.editMode) return null;
  const active = activeCorrections(thread).length;
  const list = document.createElement("div");
  list.className = "tm-corrections";
  if (!all.length) list.append(text("p", "brief-small", "No corrections yet."));
  for (const c of all) {
    const row = document.createElement("div");
    row.className = `tm-correction-row${c.undone ? " is-undone" : ""}`;
    const top = document.createElement("div");
    top.className = "signals-facts";
    top.append(trustTag("Experiential"), text("span", "tp-card-title", c.role), text("span", "meta-updated", shortWhen(c.time)), reference(c.id));
    row.append(top, text("p", "", correctionWhat(c)), text("p", "brief-small", `Why: ${c.reason}`));
    if (c.undone) row.append(text("p", "brief-small", `Undone by ${c.undone.role}, ${shortWhen(c.undone.time)}`));
    else if (sigState.editMode && canCorrect(thread)) {
      const undo = button("Undo", "", false, () => act(thread, () => undoCorrection(thread, sigState.role, c.id), `Undid ${c.id}`));
      undo.setAttribute("aria-label", `Undo ${c.id}: ${correctionWhat(c)}`);
      row.append(undo);
    }
    list.append(row);
  }
  const heading = `Corrections (${active})`;
  const help = "Staff input on this map, signed with a role and a time. Undo keeps a correction in this list, marked as undone.";
  const parts = [list];
  if (sigState.showOriginal && active) parts.unshift(text("p", "brief-small", "Hidden on the map while \"Show Threadline's original\" is on."));
  if (sigState.editMode) {
    const used = document.createElement("ul");
    used.className = "tm-used";
    for (const line of CORRECTIONS_USED) used.append(text("li", "", line));
    parts.push(text("div", "meta-context", "How corrections are used"), used);
  }
  return section("tm-corrections-section", heading, help, ...parts);
}
