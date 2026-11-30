// rules.js — The House rules window: a domain's terms and rules, and making a rule from a gap check.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "../storage.js";
import { icons } from "../icons.js";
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
