// review.js — The document pane: the cited document beside the conversation, with its passages.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { documentsIn } from "../storage.js";
import { icons } from "../icons.js";
import { chatState, docs } from "./state.js";
import { docById, srcColor } from "./citations.js";
import { el } from "./elements.js";
import { textSpan, plural } from "./format.js";
import { refreshLines, centerOf, isInside } from "./hover-lines.js";
import { applyLayout } from "./layout.js";
import { documentMeta } from "./sources.js";
import { wireCitations } from "./thread.js";

// ---------- The document pane ----------
// Shows one of the conversation's documents beside it. Clicking a citation opens its
// document, sweeps a highlight over the passage and draws a line to it.
export function renderReview() {
  if (!chatState.docOpen) return;
  const list = documentsIn(chatState.conversation);
  if (!list.some((d) => d.id === chatState.review.docId)) chatState.review.docId = list[0]?.id ?? null;

  el.reviewTabs.innerHTML = "";
  for (const doc of list) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "review-tab" + (doc.id === chatState.review.docId ? " is-active" : "");
    tab.style.setProperty("--src", srcColor(doc.id));
    tab.innerHTML = icons.fileText(14);
    tab.append(textSpan(doc.name, "review-tab-name"));
    tab.onclick = () => showInReview(doc.id, null, null);
    el.reviewTabs.append(tab);
  }

  el.reviewPage.innerHTML = "";
  const doc = docById(chatState.review.docId);
  if (!doc) {
    el.reviewPage.append(textSpan("Attach documents to review them here, next to the conversation.", "sources-empty"));
    el.reviewIndicator.textContent = "";
    return;
  }

  el.reviewPage.append(textSpan(`${doc.name} · ${documentMeta(doc)}`, "review-doc-meta"));
  let page = 1;
  for (const passage of docs[doc.id]?.passages ?? []) {
    if (passage.page && passage.page !== page) {
      page = passage.page;
      el.reviewPage.append(textSpan(doc.pageUnit === "sheet" ? `Sheet ${page}` : `Page ${page}`, "page-break"));
    }
    const p = document.createElement("p");
    p.className = "review-passage";
    p.dataset.passageKey = `${doc.id}#${passage.index}`;
    p.dataset.page = passage.page ?? "";
    p.textContent = passage.text;
    el.reviewPage.append(p);
  }

  const selected = chatState.review.key && el.reviewPage.querySelector(`[data-passage-key="${CSS.escape(chatState.review.key)}"]`);
  if (selected) {
    selected.scrollIntoView({ block: "center", behavior: "instant" });
    selected.classList.add("is-selected"); // plays the sweep + margin bar animation
  } else {
    el.reviewScroll.scrollTop = 0;
  }
  updatePageIndicator();
}

export function showInReview(docId, key, anchor) {
  chatState.review = { docId, key, anchor };
  if (!chatState.docOpen) {
    chatState.docOpen = true;
    applyLayout();
  }
  renderReview();
  wireCitations();
  refreshLines();
}

// "p. 3 / 18": the page at the top of the viewer (or the highlighted passage's page).
export function updatePageIndicator() {
  const doc = docById(chatState.review.docId);
  if (!doc) return;
  if (!doc.pages) {
    el.reviewIndicator.textContent = plural(docs[doc.id]?.passages.length ?? 0, "passage");
    return;
  }
  // The highlighted passage's page while it's in view; otherwise the page at the top.
  const box = el.reviewScroll.getBoundingClientRect();
  const selected = el.reviewPage.querySelector(".review-passage.is-selected");
  const passages = [...el.reviewPage.querySelectorAll(".review-passage")];
  const current =
    selected && isInside(centerOf(selected), box)
      ? selected
      : passages.find((p) => p.getBoundingClientRect().bottom > box.top + 40) ?? passages[0];
  const unit = doc.pageUnit === "sheet" ? "sheet" : "p.";
  el.reviewIndicator.textContent = `${unit} ${current?.dataset.page || 1} / ${doc.pages}`;
}
