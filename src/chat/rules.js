// rules.js — The House rules window: a domain's terms and rules, and making a rule from a gap check.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "../storage.js";
import { icons } from "../icons.js";
import { canChangeTriggers, changeTrigger, removeTrigger } from "../threads.js";
import { signalsRole } from "../signals-ui.js";
import { chatState } from "./state.js";
import { $, el } from "./elements.js";
import { textSpan } from "./format.js";
import { renderDomainOptions } from "./gaps.js";
import { render } from "./render.js";
import { actionButton } from "./sidebar.js";
import { saveQuietly } from "./start.js";
import { showToast } from "./toast.js";

// ----- The House rules window -----
let rulesDomain = null;
let rulesFromClaim = false;

export function openRulesDialog({ pattern = "", fromClaim = false } = {}) {
  rulesDomain = chatState.domainRules[chatState.conversation.domain] ? chatState.conversation.domain : Object.keys(chatState.domainRules)[0] ?? null;
  rulesFromClaim = fromClaim;
  renderRulesDialog();
  $("rules-pattern").value = pattern;
  $("rules-action").value = "";
  el.rulesDialog.showModal();
  (pattern ? $("rules-action") : $("rules-pattern")).focus();
}

function renderRulesDialog() {
  const select = $("rules-domain");
  select.innerHTML = "";
  for (const name of Object.keys(chatState.domainRules)) select.add(new Option(name, name));
  select.value = rulesDomain ?? "";
  const pack = chatState.domainRules[rulesDomain] ?? { acronyms: {}, user_overrides: [] };

  const terms = $("rules-terms");
  terms.innerHTML = "";
  for (const [short, long] of Object.entries(pack.acronyms ?? {})) {
    terms.append(rulesRow(`${short} = ${long}`, async () => {
      delete pack.acronyms[short];
      await saveRules();
    }));
  }
  if (!terms.children.length) terms.append(textSpan("No terms yet.", "sources-empty"));

  const list = $("rules-list");
  list.innerHTML = "";
  (pack.user_overrides ?? []).forEach((rule, i) => {
    list.append(rulesRow(`When the evidence mentions “${rule.pattern}” → ${rule.action}`, async () => {
      pack.user_overrides.splice(i, 1);
      await saveRules();
    }));
  });
  if (!list.children.length) list.append(textSpan("No rules yet.", "sources-empty"));
  renderTriggers(pack);
}

// ----- What Signals watches: shipped triggers (read-only) and the customer's own -----
// Adding, changing or removing needs manager permission in the domain (threads.js checks it).
let triggerEdit = null; // { id, mode: "change" | "remove" }

const conditionWords = (t) => (t.all ?? []).map((c) => c.label ?? `${c.metric} ${c.op} ${c.value}`).join(" and ");

function renderTriggers(pack) {
  const box = $("rules-triggers");
  box.innerHTML = "";
  const role = signalsRole();
  const allowed = canChangeTriggers(role, rulesDomain);
  for (const t of (pack.triggers ?? []).filter((t) => !t.added_by_customer)) {
    const row = document.createElement("div");
    row.className = "rules-item";
    row.append(textSpan(`${t.pattern_type}: ${conditionWords(t)} (shipped)`, ""));
    box.append(row);
  }
  const own = (pack.user_triggers ?? []).filter((t) => !t.removed);
  for (const t of own) {
    const row = document.createElement("div");
    row.className = "rules-item rules-trigger";
    const added = t.history?.[0];
    const words = textSpan(`${t.pattern_type}: ${conditionWords(t)}`, "");
    const meta = textSpan(`From ${t.file ?? "a spreadsheet"}${t.from_conversation?.title ? `, in “${t.from_conversation.title}”` : ""}${added ? `; added by ${added.by}, ${new Date(added.time).toLocaleDateString()}` : ""}`, "roles-small");
    const text = document.createElement("span");
    text.append(words, document.createElement("br"), meta);
    row.append(text);
    if (allowed) {
      const change = smallButton("Change", () => { triggerEdit = { id: t.id, mode: "change" }; renderRulesDialog(); });
      const remove = smallButton("Remove", () => { triggerEdit = { id: t.id, mode: "remove" }; renderRulesDialog(); });
      row.append(change, remove);
    }
    box.append(row);
    if (allowed && triggerEdit?.id === t.id) box.append(triggerForm(t, role));
  }
  if (!box.children.length) box.append(textSpan("No triggers in this domain.", "sources-empty"));
  if (own.length && !allowed) box.append(textSpan(`A role with manager permission can change or remove the triggers added here. ${role ? `You're acting as ${role}.` : "Choose a role in Signals (Acting as) first."}`, "roles-small"));
}

function triggerForm(t, role) {
  const form = document.createElement("div");
  form.className = "rules-add";
  const message = textSpan("", "roles-problem");
  const done = async (fn, toast) => {
    try {
      fn();
    } catch (err) {
      message.textContent = err.message;
      return;
    }
    triggerEdit = null;
    await saveRules();
    showToast(toast);
  };
  const cancel = smallButton("Cancel", () => { triggerEdit = null; renderRulesDialog(); });
  if (triggerEdit.mode === "remove") {
    const reason = Object.assign(document.createElement("input"), { className: "rules-input", placeholder: "Why? (optional)" });
    const go = smallButton("Remove trigger", () => done(() => removeTrigger(chatState.domainRules, rulesDomain, t.id, role, reason.value), "Trigger removed. Its Threads stay in Signals."));
    form.append(textSpan(`Stop watching for “${t.pattern_type}”? Threads it already opened stay as they are.`, "roles-note"), reason, actionsRow(go, cancel), message);
    return form;
  }
  const c = t.all[0];
  const name = Object.assign(document.createElement("input"), { className: "rules-input", value: t.pattern_type, maxLength: 80 });
  name.setAttribute("aria-label", "Pattern name");
  const op = document.createElement("select");
  op.className = "model-select";
  op.setAttribute("aria-label", "Comparison");
  for (const [v, words] of [[">", "above"], [">=", "at or above"], ["<", "below"], ["<=", "at or below"]]) op.add(new Option(words, v));
  op.value = c.op;
  const value = Object.assign(document.createElement("input"), { className: "rules-input rules-short", type: "number", step: "any", value: c.value });
  value.setAttribute("aria-label", "Value");
  const save = smallButton("Save", () => done(
    () => changeTrigger(chatState.domainRules, rulesDomain, t.id, { pattern_type: name.value, op: op.value, value: Number(value.value) }, role),
    "Trigger changed. It applies from the next Check now.",
  ));
  const row = document.createElement("div");
  row.className = "rules-row";
  row.append(textSpan(c.column ?? c.metric, ""), op, value);
  form.append(name, row, actionsRow(save, cancel), message);
  return form;
}

function smallButton(words, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "text-button";
  b.textContent = words;
  b.onclick = onClick;
  return b;
}
function actionsRow(...buttons) {
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(...buttons);
  return row;
}

function rulesRow(text, onRemove) {
  const row = document.createElement("div");
  row.className = "rules-item";
  const remove = actionButton(icons.x(13), "Remove", onRemove);
  remove.className = "chip-remove";
  row.append(textSpan(text, ""), remove);
  return row;
}

async function saveRules() {
  await storage.saveDomainRules(chatState.domainRules);
  renderRulesDialog();
  renderDomainOptions();
  render({ keepScroll: true }); // re-check gap answers against the new rules
}

$("rules-domain").addEventListener("change", () => {
  rulesDomain = $("rules-domain").value;
  triggerEdit = null;
  renderRulesDialog();
});
$("rules-add-domain").addEventListener("click", async () => {
  const name = $("rules-new-domain").value.trim().slice(0, 40);
  if (!name || name.startsWith("__")) return;
  chatState.domainRules[name] ??= { acronyms: {}, user_overrides: [] };
  rulesDomain = name;
  $("rules-new-domain").value = "";
  await saveRules();
});
$("rules-add-term").addEventListener("click", async () => {
  const short = $("rules-term-short").value.trim();
  const long = $("rules-term-long").value.trim();
  if (!rulesDomain || !short || !long) return;
  (chatState.domainRules[rulesDomain].acronyms ??= {})[short] = long;
  $("rules-term-short").value = $("rules-term-long").value = "";
  await saveRules();
});
$("rules-add-rule").addEventListener("click", async () => {
  const pattern = $("rules-pattern").value.trim();
  const action = $("rules-action").value.trim();
  if (!rulesDomain || !pattern || !action) return;
  (chatState.domainRules[rulesDomain].user_overrides ??= []).push({ pattern, action, weight: 1.0 });
  // A rule made from a finding should apply to this thread.
  if (rulesFromClaim && !chatState.conversation.domain) {
    chatState.conversation.domain = rulesDomain;
    await saveQuietly();
  }
  $("rules-pattern").value = $("rules-action").value = "";
  await saveRules();
  showToast("House rule added");
});
$("rules-close").addEventListener("click", () => el.rulesDialog.close());
