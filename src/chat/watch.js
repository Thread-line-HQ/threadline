// watch.js — "Watch in Signals": from a spreadsheet source card to a trigger Signals checks in code.
// Spec: docs/specs/2026-12-05-chat-to-signals.md (founder's decisions of 2026-12-05).
//
// The conversation suggests; Signals checks. The form is filled in by code from the file
// (src/import.js); the person picks the columns, the value and the name. Nothing the model wrote
// is used. Only a role with manager permission in the domain can start watching (threads.js);
// others see the form read-only. Starting writes a record file into the incoming folder, saves
// the trigger in the house rules (user_triggers) and runs Check now.

import * as storage from "../storage.js";
import {
  sheetsOf, describeColumns, guessColumns, buildRecords, suggestValue, crossings, recordFileText, recordFileName,
  conditionLabel, TEXT_KINDS, OPS, MAX_CROSSING_HOURS, NO_LOCATION,
} from "../import.js";
import { withCustomerTriggers } from "../records.js";
import { addTrigger, canChangeTriggers } from "../threads.js";
import { signalsRole, checkSignalsNow } from "../signals-ui.js";
import { icons } from "../icons.js";
import { chatState } from "./state.js";
import { $ } from "./elements.js";
import { textSpan, plural } from "./format.js";
import { renderFromSignal } from "./signals-link.js";
import { saveQuietly } from "./start.js";
import { showToast } from "./toast.js";

/** Can this source be watched? A spreadsheet or CSV marked Observed. */
export const canWatch = (doc) => /\.(xlsx|xls|csv|tsv)$/i.test(doc?.name ?? "") && doc?.trustLabel === "Observed";

const dialog = $("watch-dialog");
$("watch-close").innerHTML = icons.x(18);
$("watch-close").onclick = () => dialog.close();

let form = null; // { doc, sheets, sheet, columns, pick, domain, op, value, name, nameTouched, valueTouched, from, to, error }

/** Open the form for a source card's document. */
export async function openWatchForm(doc) {
  try {
    const XLSX = /\.(xlsx|xls)$/i.test(doc.name) ? await import("../vendor/xlsx.mjs") : null;
    const bytes = await storage.readDocumentBytes(doc);
    const sheets = sheetsOf(doc.name, bytes, XLSX);
    if (!sheets.length) return showToast(`"${doc.name}" has no table to read: a header row and at least one row.`);
    const domains = Object.keys(chatState.domainRules);
    form = {
      doc, sheets, sheet: 0, op: ">", textKind: "incident_report", from: "", to: "",
      domain: chatState.domainRules[chatState.conversation.domain] ? chatState.conversation.domain : domains[0] ?? null,
    };
    useSheet(0);
    renderForm();
    dialog.showModal();
  } catch (err) {
    showToast(`Couldn't read "${doc.name}": ${err.message}`);
  }
}

function useSheet(i) {
  form.sheet = i;
  form.columns = describeColumns(form.sheets[i].rows);
  form.pick = guessColumns(form.columns);
  form.valueTouched = form.nameTouched = false;
}

const columnName = (i) => form.columns[i]?.name ?? "";
const sourceType = () => (form.id ??= Date.now().toString(36), `watch_${form.id}`);

// Build the records for what's chosen now; the value and name follow the column unless edited.
function build() {
  const p = form.pick;
  form.error = null;
  form.built = null;
  if (p.date === null) return (form.error = "Choose the column with the dates.");
  if (p.watch === null) return (form.error = "Choose the number column to watch.");
  try {
    form.built = buildRecords(form.sheets[form.sheet].rows, {
      ...p, domain: form.domain, sourceType: sourceType(), textKind: form.textKind, fileName: form.doc.name,
      from: form.from || null, to: form.to || null,
    });
  } catch (err) {
    return (form.error = err.message);
  }
  form.suggestion = suggestValue(form.built.flow, form.built.metric, form.op);
  if (!form.valueTouched) form.value = form.suggestion.value;
  if (!form.nameTouched) form.name = form.value === null ? "" : conditionLabel(columnName(p.watch), form.op, form.value);
}

function renderForm() {
  build();
  const body = $("watch-body");
  body.innerHTML = "";
  const role = signalsRole();
  const allowed = canChangeTriggers(role, form.domain);
  const p = form.pick;

  body.append(textSpan("Signals checks every row in code and opens a Thread only where rows cross the value you set. You choose the columns, the value and the name; nothing an answer said is used.", "roles-note"));
  if (form.sheets.length > 1) {
    body.append(row("Sheet", select(form.sheets.map((s, i) => [i, s.name]), form.sheet, (v) => { useSheet(Number(v)); renderForm(); })));
  }

  body.append(heading("When"));
  const dates = form.columns.filter((c) => c.kind === "date");
  const times = form.columns.filter((c) => c.kind === "time");
  body.append(row("Date", columnSelect(dates, p.date, (v) => (p.date = v), "Choose…")));
  if (times.length || p.time !== null) body.append(row("Time", columnSelect(times, p.time, (v) => (p.time = v), "(in the date column)")));
  body.append(row("From", dateInput(form.from, (v) => (form.from = v)), "To", dateInput(form.to, (v) => (form.to = v)),
    textSpan("optional: bring in a shorter period", "roles-small")));

  body.append(heading("Where"));
  body.append(row("Location", columnSelect(form.columns.filter((c) => c.kind === "text"), p.location, (v) => (p.location = v), `(none: one location, "${NO_LOCATION}")`)));

  body.append(heading("What to watch"));
  const numbers = form.columns.filter((c) => c.kind === "number");
  const value = document.createElement("input");
  value.type = "number";
  value.step = "any";
  value.className = "rules-input rules-short";
  value.value = form.value ?? "";
  value.setAttribute("aria-label", "Value");
  value.onchange = () => {
    form.value = value.value === "" ? null : Number(value.value);
    form.valueTouched = true;
    renderForm();
  };
  body.append(row(columnSelect(numbers, p.watch, (v) => { p.watch = v; form.valueTouched = false; }, "Choose…", "Number column"),
    select(Object.entries(OPS), form.op, (v) => { form.op = v; form.valueTouched = false; renderForm(); }, "Comparison"), value));
  const s = form.suggestion;
  if (form.built && s?.p90 !== null && s) {
    const above = form.op === ">" || form.op === ">=";
    const words = [`Suggested: ${s.p90}, the ${above ? "90th" : "10th"} percentile of the hourly ${above ? "highs" : "values"} (${above ? "9 in 10 hours are at or below it" : "9 in 10 hours are at or above it"}). The hourly values run from ${s.range.min} to ${s.range.max}.`];
    if (s.capped) words.push(`At ${s.p90}, one location would have more than ${MAX_CROSSING_HOURS} crossing hours, too many for one analysis, so the suggestion is ${s.value}.`);
    body.append(textSpan(words.join(" "), "roles-small watch-line"));
  }
  const name = document.createElement("input");
  name.className = "rules-input";
  name.maxLength = 80;
  name.value = form.name ?? "";
  name.placeholder = "ER waits above 240 minutes";
  name.oninput = () => {
    form.name = name.value;
    form.nameTouched = true;
  };
  name.onchange = renderForm;
  body.append(row("Pattern name", name));
  const domains = Object.keys(chatState.domainRules);
  body.append(row("Domain", select(domains.map((d) => [d, d]), form.domain, (v) => { form.domain = v; renderForm(); })));

  body.append(heading("What happened, in words (optional)"));
  body.append(row(columnSelect(form.columns.filter((c) => c.kind === "text" && c.index !== p.location), p.text, (v) => (p.text = v), "(none)", "Text column"),
    select(Object.entries(TEXT_KINDS), form.textKind, (v) => { form.textKind = v; renderForm(); }, "Kind of record")));
  body.append(textSpan("Each text becomes a record a Thread can cite beside the numbers, when it's within two hours of an occasion at the same location.", "roles-small"));

  body.append(heading("Preview"));
  body.append(...preview());

  const actions = document.createElement("div");
  actions.className = "card-actions watch-actions";
  const start = document.createElement("button");
  start.type = "button";
  start.className = "gaps-button";
  start.textContent = "Start watching";
  const problem = startProblem();
  start.disabled = !allowed || Boolean(problem);
  start.onclick = startWatching;
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "text-button";
  cancel.textContent = "Cancel";
  cancel.onclick = () => dialog.close();
  actions.append(start, cancel);
  if (!allowed) actions.append(textSpan(`A manager can start watching this. ${role ? `You're acting as ${role}.` : "Choose a role in Signals (Acting as) first."}`, "roles-small"));
  else if (problem) actions.append(textSpan(problem, "roles-small"));
  body.append(actions);
}

// What stops "Start watching", in words, or null.
function startProblem() {
  if (form.error) return form.error;
  if (form.value === null || !Number.isFinite(form.value)) return "Set the value to watch for.";
  if (!String(form.name ?? "").trim()) return "Give the pattern a name.";
  if (!form.built.flow.length) return "No rows with a date and a number to bring in.";
  const c = crossings(form.built.flow, form.built.metric, form.op, form.value);
  if (c.mostAtOne > MAX_CROSSING_HOURS) return `At this value one location has ${c.mostAtOne} crossing hours; one analysis can read ${MAX_CROSSING_HOURS}. Raise the value or bring in a shorter period.`;
  return null;
}

function preview() {
  const out = [];
  if (form.error) return [textSpan(form.error, "roles-problem")];
  const { flow, text, metric, skipped } = form.built;
  if (form.value !== null && Number.isFinite(form.value)) {
    const c = crossings(flow, metric, form.op, form.value);
    out.push(textSpan(`${c.hours} of ${plural(c.total, "hour")} cross this${c.locations ? `, at ${plural(c.locations, "location")}` : ""}.`, "roles-message watch-count"));
  }
  const table = document.createElement("table");
  table.className = "watch-table";
  const head = table.createTHead().insertRow();
  for (const h of ["Time (hour)", "Location", `${columnName(form.pick.watch)}, highest in the hour`, "Rows"]) head.append(Object.assign(document.createElement("th"), { textContent: h }));
  const tbody = table.createTBody();
  for (const r of flow.slice(0, 5)) {
    const tr = tbody.insertRow();
    for (const v of [r.timestamp.replace("T", " "), r.location, r[metric], r.rows_in_hour]) tr.insertCell().textContent = String(v);
  }
  out.push(table);
  const notes = [`${plural(flow.length, "hourly record")}${text.length ? ` and ${plural(text.length, "text record")}` : ""} will be written.`];
  if (skipped.noTime) notes.push(`${plural(skipped.noTime, "row")} had no date Signals could read.`);
  if (skipped.noValue) notes.push(`${plural(skipped.noValue, "row")} had no number in "${columnName(form.pick.watch)}".`);
  if (skipped.outside) notes.push(`${plural(skipped.outside, "row")} fell outside the period.`);
  out.push(textSpan(notes.join(" "), "roles-small"));
  if (skipped.names.length) {
    const rows = skipped.names.slice(0, 12).join(", ") + (skipped.names.length > 12 ? ` and ${skipped.names.length - 12} more` : "");
    const warn = document.createElement("div");
    warn.className = "roles-warning";
    warn.textContent = `People's names: the text in ${plural(skipped.names.length, "row")} (${rows}) looks like it has a person's name, so ${skipped.names.length === 1 ? "it's" : "they're"} left out. Threadline works with roles, never names. Remove the names in the file and bring it in again to include ${skipped.names.length === 1 ? "it" : "them"}.`;
    out.push(warn);
  }
  return out;
}

async function startWatching() {
  const role = signalsRole();
  const conv = chatState.conversation;
  const { flow, text, metric } = form.built;
  const column = columnName(form.pick.watch);
  const rules = chatState.domainRules;
  let trigger;
  try {
    const fileText = recordFileText([...flow, ...text]);
    const fileName = recordFileName(form.doc.name);
    trigger = addTrigger(rules, form.domain, {
      id: `watch-${form.id}`, pattern_type: form.name, source_type: sourceType(), source_name: `rows from ${form.doc.name}`,
      all: [{ metric, op: form.op, value: form.value, label: conditionLabel(column, form.op, form.value), column }],
      file: form.doc.name, record_file: fileName, from_conversation: { id: conv.id, title: conv.title },
    }, role);
    try {
      await storage.writeIncoming(fileName, fileText);
      await storage.saveDomainRules(rules);
    } catch (err) {
      // Nothing half-done: take the trigger back out.
      const list = rules[form.domain].user_triggers;
      list.splice(list.indexOf(trigger), 1);
      withCustomerTriggers(rules);
      throw err;
    }
  } catch (err) {
    form.error = err.message;
    return renderForm();
  }
  conv.watching = [...(conv.watching ?? []), { trigger_id: trigger.id, domain: form.domain, time: new Date().toISOString() }];
  await saveQuietly();
  dialog.close();
  renderFromSignal();
  showToast(`Watching in Signals: ${trigger.pattern_type}. Checking the new records now.`);
  checkSignalsNow?.()?.then(() => renderFromSignal());
}

// ----- Small form parts -----
function heading(words) {
  return Object.assign(document.createElement("h3"), { textContent: words });
}
function row(...parts) {
  const div = document.createElement("div");
  div.className = "rules-row";
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (typeof part === "string" && parts[i + 1] instanceof HTMLElement) {
      const label = document.createElement("label");
      label.append(part, parts[++i]);
      div.append(label);
    } else div.append(part);
  }
  return div;
}
function select(options, value, onChange, label) {
  const s = document.createElement("select");
  s.className = "model-select";
  for (const [v, words] of options) s.add(new Option(words, v));
  s.value = String(value ?? "");
  if (label) s.setAttribute("aria-label", label);
  s.onchange = () => onChange(s.value);
  return s;
}
function columnSelect(columns, value, set, none, label) {
  const s = select([["", none], ...columns.map((c) => [c.index, c.name])], value ?? "", (v) => {
    set(v === "" ? null : Number(v));
    renderForm();
  }, label);
  return s;
}
function dateInput(value, set) {
  const input = document.createElement("input");
  input.type = "date";
  input.className = "rules-input rules-short watch-date";
  input.value = value ?? "";
  input.onchange = () => {
    set(input.value);
    renderForm();
  };
  return input;
}
