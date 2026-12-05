// gaps.js — Find gaps, trust labels and the domain picker.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import {
  stripCitations, formatRulePack, matchHouseRules, unsupportedGapClaims, citationEvidence, gapReadiness,
} from "../passages.js";
import { toggleSources } from "./sources.js";
import { chatState, docs } from "./state.js";
import { askModel } from "./ask.js";
import { docIdOf, passageOf, docById, existingCitations } from "./citations.js";
import { el } from "./elements.js";
import { textSpan, plural } from "./format.js";
import { render } from "./render.js";
import { openRulesDialog } from "./rules.js";
import { saveQuietly } from "./start.js";

// ---------- Gaps, trust labels, domains and house rules ----------

// "Find gaps": compare what the Authoritative sources require with what the Observed ones show.
el.findGaps.addEventListener("click", findGaps);
async function findGaps() {
  if (chatState.isWaiting) return;
  const byLabel = (label) => documentsIn(chatState.conversation).filter((d) => d.trustLabel === label);
  const list = (ds) => ds.map((d) => d.name).join(", ");
  // Trying again after a request that got no answer (the model stopped, say) replaces that
  // request instead of adding a second copy of it to the conversation.
  const messages = chatState.conversation.messages;
  if (messages.at(-1)?.role === "user" && messages.at(-1).task === "gaps") messages.pop();
  messages.push({
    role: "user", kind: "gaps", task: "gaps", time: new Date().toISOString(),
    text: `${list(byLabel("Authoritative"))} vs. ${list(byLabel("Observed"))}`,
    prompt: "Where does practice deviate from policy? Check each requirement against what was observed.",
    // Search the policies with the words of what was observed.
    query: byLabel("Observed").map((d) => (docs[d.id]?.text ?? "").slice(0, 1500)).join(" "),
  });
  await storage.saveConversation(chatState.conversation);
  await askModel();
}

// The sources with their text, for gapReadiness.
const sourcesWithText = () =>
  documentsIn(chatState.conversation).map((d) => ({ name: d.name, trustLabel: d.trustLabel, text: docs[d.id]?.text ?? "" }));
const quoted = (names) => names.map((n) => `“${n}”`).join(", ");
const doubtfulWords = (names) =>
  `${quoted(names)} ${names.length === 1 ? "is" : "are"} marked Authoritative but ${names.length === 1 ? "doesn't" : "don't"} ` +
  `read like a policy, procedure or standard. Gaps are only as good as the rule they're compared with.`;

// ---------- The next step, under the conversation ----------
// Once files are added, a line above the message box suggests what to do next: Find gaps
// when there's a policy and records to compare, or what's missing for it. Shown until a gap
// analysis has run, or until "Not now" (remembered with the conversation).
const hint = document.createElement("div");
hint.id = "gap-hint";
hint.className = "gap-hint";
hint.setAttribute("role", "status");
hint.hidden = true;
el.composer.before(hint);

export function renderGapHint() {
  const conv = chatState.conversation;
  const ranGaps = conv.messages.some((m) => m.role === "user" && m.task === "gaps");
  const { state, unlabelled, doubtful } = gapReadiness(sourcesWithText());
  hint.innerHTML = "";
  hint.hidden = state === "none" || ranGaps || conv.gapHintDismissed || chatState.isWaiting || chatState.pending.length > 0;
  if (hint.hidden) return;

  const total = documentsIn(conv).length;
  const words = {
    ready: "Next step: Find gaps compares what the Authoritative sources require with what the Observed ones show.",
    "needs-labels": `To find gaps, give each source a type: ${unlabelled.length} of ${total} ${total === 1 ? "has" : "have"} none yet. ` +
      "Mark policies and standards Authoritative, and logs, reports and data Observed, on their cards in Sources.",
    "needs-policy": "To find gaps, add the policy or standard these records should follow, or mark one Authoritative in Sources.",
    "needs-records": "To find gaps, add records of what happened (logs, reports, data), or mark one Observed in Sources.",
  }[state];
  hint.append(textSpan(words, "gap-hint-text"));
  if (doubtful.length) hint.append(textSpan(`Check first: ${doubtfulWords(doubtful)}`, "gap-hint-text gap-hint-warn"));

  const button = (text, onClick, primary = false) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = primary ? "gaps-button" : "text-button";
    b.textContent = text;
    b.onclick = onClick;
    return b;
  };
  const actions = document.createElement("span");
  actions.className = "gap-hint-actions";
  if (state === "ready") actions.append(button("Find gaps", findGaps, true));
  if (state !== "ready" || doubtful.length) {
    actions.append(button("Show sources", () => {
      if (!chatState.sourcesOpen || chatState.docOpen) toggleSources();
    }));
  }
  actions.append(button("Not now", async () => {
    conv.gapHintDismissed = true;
    await saveQuietly();
    renderGapHint();
  }));
  hint.append(actions);
}

// The checks under a gap answer, worked out fresh each time it's shown (so relabelling a
// source or adding a house rule updates earlier answers):
//   • claims citing only one side get an "Unsupported" badge
//   • claims that match a house rule get its classification
//   • a line counting the Observed and Authoritative evidence
//   • "Make a rule" on each claim, to record how you'd classify it
export function showGapChecks(block, body, item) {
  const citations = existingCitations(item.citations) ?? {};
  const trustOf = (id) => docById(id)?.trustLabel;
  const passageText = (n) => (citations[n] ? passageOf(`${citations[n].docId}#${citations[n].index}`)?.text ?? "" : "");
  const unsupported = unsupportedGapClaims(item.text, citations, trustOf);
  const rules = matchHouseRules(item.text, formatRulePack(chatState.conversation.domain, chatState.domainRules).applied, passageText);
  const evidence = citationEvidence(item.text, citations, trustOf);

  // Find the paragraph or list item on screen that shows a claim.
  const plain = (s) => stripCitations(s).replace(/[*_`#>]/g, "").replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/\s+/g, " ").trim().toLowerCase();
  const shown = (element) => {
    const copy = element.cloneNode(true);
    copy.querySelectorAll(".cite, .claim-badges").forEach((c) => c.remove());
    return plain(copy.textContent);
  };
  const everyBlock = [...body.querySelectorAll("li, p")];
  const blocks = everyBlock.filter((b) => !b.querySelector("li, p"));
  // A claim is a paragraph, a list item, or a list item with the items nested under it
  // (splitClaims): look among the innermost blocks first, then the outer ones.
  const blockFor = (claim) => {
    const key = plain(claim).slice(0, 40);
    for (const list of [blocks, everyBlock]) {
      const found = list.find((b) => shown(b).startsWith(key)) ?? list.find((b) => shown(b).includes(key.slice(0, 25)));
      if (found) return found;
    }
    return undefined;
  };
  // Badges go at the end of the block's own line: before a list nested in it, not after.
  const badgesOf = (b) => {
    let row = b.querySelector(":scope > .claim-badges");
    if (!row) {
      row = document.createElement("span");
      row.className = "claim-badges";
      const nested = b.querySelector(":scope > ul, :scope > ol");
      if (nested) b.insertBefore(row, nested);
      else b.append(row);
    }
    return row;
  };

  const missingByClaim = new Map();
  for (const u of unsupported) missingByClaim.set(u.claim, [...(missingByClaim.get(u.claim) ?? []), u.missing]);
  for (const [claim, missing] of missingByClaim) {
    const b = blockFor(claim);
    if (!b) continue;
    b.classList.add("is-unsupported");
    const badge = textSpan(`Unsupported: no ${missing.join(" or ")} evidence cited`, "claim-badge badge-warn");
    badge.title = "A gap needs both what happened (Observed) and the rule it breaks (Authoritative).";
    badgesOf(b).append(badge);
  }
  for (const r of rules) {
    const b = blockFor(r.claim);
    if (!b) continue;
    const badge = textSpan(r.action, "claim-badge badge-rule");
    badge.title = `House rule (${chatState.conversation.domain}): when the evidence mentions "${r.pattern}"`;
    badgesOf(b).append(badge);
  }
  // "Make a rule" on each finding (a claim citing both a requirement and a log entry);
  // it starts from the log entry, since rules are matched against what happened.
  for (const b of blocks) {
    const keys = [...b.querySelectorAll(".cite[data-key]")].map((c) => c.dataset.key);
    const labelOf = (k) => docById(docIdOf(k))?.trustLabel;
    const observed = keys.find((k) => labelOf(k) === "Observed");
    if (!observed || !keys.some((k) => labelOf(k) === "Authoritative")) continue;
    const add = document.createElement("button");
    add.type = "button";
    add.className = "claim-action";
    add.textContent = "Make a rule";
    add.title = "Record how situations like this should be classified";
    const evidenceText = (passageOf(observed)?.text ?? "").replace(/^\s*\d{1,2}:\d{2}\s*[-–—]\s*/, "");
    add.onclick = () => openRulesDialog({ pattern: evidenceText.split(/\s+/).slice(0, 12).join(" "), fromClaim: true });
    badgesOf(b).append(add);
  }

  const claimsWithIssues = missingByClaim.size;
  block.append(textSpan(
    `Evidence cited: ${plural(evidence.Observed, "Observed passage")} · ${plural(evidence.Authoritative, "Authoritative passage")}` +
      (claimsWithIssues ? ` · ${plural(claimsWithIssues, "unsupported claim")}` : "") +
      (rules.length ? ` · ${plural(rules.length, "house rule")} applied` : ""),
    "gap-evidence"
  ));
  // The "rule" side of every gap is an Authoritative source: say so when one doesn't read like one.
  const { doubtful } = gapReadiness(sourcesWithText());
  if (doubtful.length) block.append(textSpan(`Check the comparison: ${doubtfulWords(doubtful)}`, "gap-evidence gap-hint-warn"));
}

// The domain picker in the message box.
export function renderDomainOptions() {
  el.domainSelect.innerHTML = "";
  el.domainSelect.add(new Option("No domain", ""));
  for (const name of Object.keys(chatState.domainRules)) el.domainSelect.add(new Option(name, name));
  el.domainSelect.add(new Option("Edit house rules…", "__rules"));
}
el.domainSelect.addEventListener("change", async () => {
  if (el.domainSelect.value === "__rules") {
    el.domainSelect.value = chatState.conversation.domain ?? "";
    return openRulesDialog();
  }
  chatState.conversation.domain = el.domainSelect.value || null;
  await saveQuietly();
  render({ keepScroll: true }); // house-rule badges depend on the domain
});
