// hover-lines.js — Lines and hovering: the lines that join a citation to its source, drawn again whenever something scrolls or resizes.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { drawLines } from "../lines.js";
import { chatState, pinned } from "./state.js";
import { docIdOf, docStyle } from "./citations.js";
import { linkLines, dragLine } from "./drag-link.js";
import { el } from "./elements.js";
import { updatePageIndicator } from "./review.js";

// ---------- Lines and hovering ----------
// Kinds of hover: a citation, a source card, a cited passage (Sources row), or a Focus note.
export function setHover(value) {
  chatState.hover = value;
  refreshLines();
}

// Hovering something on the right also scrolls the thread to where it's cited,
// after a short pause (so sweeping the mouse across doesn't jerk the page around).
let hoverTimer = 0;
export function hoverSource(value) {
  setHover(value);
  clearTimeout(hoverTimer);
  if (value) hoverTimer = setTimeout(() => scrollToCitations(value), 250);
}

function scrollToCitations(target) {
  const matches = [...el.messages.querySelectorAll(".cite[data-key]")].filter((c) =>
    target.type === "source" ? docIdOf(c.dataset.key) === target.docId : c.dataset.key === target.key
  );
  if (matches.length === 0) return;
  const box = el.scroller.getBoundingClientRect();
  if (matches.some((c) => isInside(centerOf(c), box))) return; // one is already in view

  const middle = box.top + box.height / 2;
  const nearest = matches.reduce((a, b) =>
    Math.abs(centerOf(a).y - middle) <= Math.abs(centerOf(b).y - middle) ? a : b
  );
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scroller.scrollTo({ top: el.scroller.scrollTop + (centerOf(nearest).y - middle), behavior: smooth ? "smooth" : "auto" });
}

// Work out which lines should show and where they start and end, then draw them.
export function refreshLines() {
  if (!chatState.conversation) return; // still starting up: nothing to draw yet
  const traces = [];
  for (const cite of el.messages.querySelectorAll(".cite[data-key]")) {
    const { anchor, key } = cite.dataset;
    const show =
      pinned.has(anchor) ||
      (chatState.docOpen && chatState.review.anchor === anchor) ||
      (chatState.hover?.type === "cite" && chatState.hover.anchor === anchor) ||
      (chatState.hover?.type === "source" && docIdOf(key) === chatState.hover.docId) ||
      (chatState.hover?.type === "passage" && key === chatState.hover.key) ||
      (chatState.hover?.type === "note" && key === chatState.hover.key && chatState.hover.row.contains(cite));
    if (!show) continue;

    const target = lineTargetFor(cite, key);
    if (!target) continue;
    const from = centerOf(cite);
    // In the document, the line lands in the margin beside the passage, where the bar grows.
    const to = chatState.docOpen ? marginOf(target) : centerOf(target);
    if (!isVisible(from, cite) || !isVisible(to, target)) continue;
    traces.push({ key: anchor, from, to, style: docStyle(docIdOf(key)) });
  }

  drawLines(el.lines, { traces, links: linkLines(), drag: dragLine() });
}

// Where a citation's line ends, depending on what the right side shows.
function lineTargetFor(cite, key) {
  if (chatState.docOpen) return el.reviewPage.querySelector(`[data-passage-key="${CSS.escape(key)}"]`);
  if (!chatState.sourcesOpen) return cite.closest(".msg-row")?.querySelector(`[data-note-key="${CSS.escape(key)}"] .cite`);
  return el.sourceCards.querySelector(`[data-row-key="${CSS.escape(key)}"]`);
}

export function centerOf(element) {
  const r = element.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
}
function marginOf(element) {
  const r = element.getBoundingClientRect();
  return { x: Math.round(r.left - 25), y: Math.round(r.top + 10) };
}
export const isInside = (p, box) => p.y >= box.top && p.y <= box.bottom && p.x >= box.left - 30 && p.x <= box.right;

// A point counts as visible if it's inside the scrolling area its element lives in.
function isVisible(point, element) {
  if (!element.isConnected || element.getClientRects().length === 0) return false;
  const area = element.closest(".scroller, .source-cards, .review-scroll");
  return area ? isInside(point, area.getBoundingClientRect()) : true;
}

// Redraw (at most once per frame) whenever something scrolls or the window resizes.
let lineFrame = 0;
export const scheduleLines = () => {
  cancelAnimationFrame(lineFrame);
  lineFrame = requestAnimationFrame(refreshLines);
};
el.scroller.addEventListener("scroll", scheduleLines);
el.sourceCards.addEventListener("scroll", scheduleLines);
el.reviewScroll.addEventListener("scroll", () => {
  scheduleLines();
  updatePageIndicator();
});
window.addEventListener("resize", scheduleLines);
document.fonts?.ready.then(scheduleLines);
