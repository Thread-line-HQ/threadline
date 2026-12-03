// drag-link.js — Dragging a dot to link things: the drag itself, the saved link lines and reviewing a connection.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { LINK_REVIEW_MODEL } from "../model.js";
import * as storage from "../storage.js";
import { stripCitations } from "../passages.js";
import { chatState } from "./state.js";
import { askModel } from "./ask.js";
import { docById, docStyle } from "./citations.js";
import { renderComposer } from "./composer.js";
import { el } from "./elements.js";
import { centerOf, scheduleLines } from "./hover-lines.js";
import { render } from "./render.js";
import { saveQuietly } from "./start.js";
import { threadItems } from "./thread.js";

// Text placed inside the link-review prompt's """ delimiters: strip bidi/zero-width
// chars and neutralize any triple-quote that would break out of the delimiter.
// Normal message text is unchanged.
const PROMPT_FORMAT = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u0080-\u009F\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;
function sanitizeForPrompt(text) {
  return String(text ?? "").replace(PROMPT_FORMAT, "").replace(/"""/g, "“””");
}

let drag = null;          // while dragging a dot: { from: linkId, to: {x, y} }

// ---------- Drag a dot to link things ----------
// Press on a message's dot (or a source's diamond), drag, and let go over:
//   • another message or a source card → a saved link line between them
//   • the message box (sources only)  → the next question will focus on that source
document.addEventListener("pointerdown", (event) => {
  const handle = event.target.closest("[data-drag-from]");
  if (!handle || event.button !== 0) return;
  event.preventDefault(); // don't start selecting text
  drag = { from: handle.dataset.dragFrom, to: { x: event.clientX, y: event.clientY } };
  chatState.hover = null;
  document.body.classList.add("is-dragging");
  scheduleLines();
});

document.addEventListener("pointermove", (event) => {
  if (!drag) return;
  drag.to = { x: event.clientX, y: event.clientY };
  document.querySelectorAll(".is-drop-target").forEach((t) => t.classList.remove("is-drop-target"));
  const target = dropTargetAt(event.clientX, event.clientY);
  target?.classList.add("is-drop-target");
  // Over something you can link to, the line snaps onto its anchor point.
  drag.snap = target ? snapPoint(target) : null;
  scheduleLines();
});

document.addEventListener("pointerup", async (event) => {
  if (!drag) return;
  const from = drag.from;
  const target = dropTargetAt(event.clientX, event.clientY);
  drag = null;
  document.body.classList.remove("is-dragging");
  document.querySelectorAll(".is-drop-target").forEach((t) => t.classList.remove("is-drop-target"));
  await finishDrag(from, target);
  scheduleLines();
});

// What's under the pointer that a dot can be dropped on (looking through the lines layer).
function dropTargetAt(x, y) {
  for (const element of document.elementsFromPoint(x, y)) {
    const target = element.closest("[data-link-id], #composer");
    if (target && !target.closest("#lines")) return target;
  }
  return null;
}

// Where a dragged line attaches on a target: a source's diamond, a message's dot,
// or the top of the message box.
function snapPoint(target) {
  if (target === el.composer) {
    const r = target.getBoundingClientRect();
    return { x: Math.round(r.left + 40), y: Math.round(r.top) };
  }
  const anchor = target.querySelector(":scope > .source-handle, :scope > .node");
  return anchor ? centerOf(anchor) : null;
}

async function finishDrag(from, target) {
  if (!target) return;
  if (target === el.composer) {
    if (!from.startsWith("s:")) return; // only sources can be dropped on the message box
    const docId = from.slice(2);
    if (!chatState.conversation.composerRefs.includes(docId)) chatState.conversation.composerRefs.push(docId);
    await saveQuietly();
    renderComposer();
    el.input.focus();
    return;
  }
  const to = target.dataset.linkId;
  const exists = chatState.conversation.links.some((l) => (l.a === from && l.b === to) || (l.a === to && l.b === from));
  if (to === from || exists) return;
  chatState.conversation.links.push({ a: from, b: to });
  await saveQuietly();
  if (chatState.isWaiting) return render({ keepScroll: true }); // busy answering: just keep the link
  await reviewConnection(from, to);
}

// When you link two things, Threadline looks through the material for how they connect.
// A short "You linked A ↔ B" line goes on the thread; the AI gets fuller instructions
// and only the documents involved (or all of them, when you link two messages).
async function reviewConnection(a, b) {
  const A = describeEnd(a);
  const B = describeEnd(b);
  if (!A || !B) return render({ keepScroll: true });

  const docIds = [A, B].flatMap((end) => end.docIds);
  const prompt =
    `I linked ${A.long}\n\nwith ${B.long}.\n\n` +
    "Review the documents for how these two connect: where the material supports, adds to, " +
    "or contradicts one against the other. Be specific and cite the passages you rely on. " +
    "If you find no real connection, say so plainly.";
  chatState.conversation.messages.push({
    role: "user", kind: "link", time: new Date().toISOString(),
    text: `${A.short} ↔ ${B.short}`, prompt, docIds: docIds.length > 0 ? docIds : null,
    query: [A.searchText, B.searchText].join(" "),
  });
  await storage.saveConversation(chatState.conversation);
  await askModel(LINK_REVIEW_MODEL);
}

// How to describe one end of a link: shortly (on screen) and fully (to the AI).
function describeEnd(linkId) {
  if (linkId.startsWith("s:")) {
    const doc = docById(linkId.slice(2));
    if (!doc) return null;
    return { short: doc.name, long: `the document "${doc.name}"`, docIds: [doc.id], searchText: "" };
  }
  const item = threadItems().find((i) => i.linkId === linkId);
  if (!item) return null;
  if (item.role === "event") {
    const names = item.attachments.map((d) => `"${d.name}"`).join(", ");
    return { short: names, long: `the documents ${names}`, docIds: item.attachments.map((d) => d.id), searchText: "" };
  }
  const who = item.kind === "link" ? "my link request" : item.role === "user" ? "my question" : "your earlier answer";
  const text = sanitizeForPrompt(item.text ?? "");
  return {
    short: `“${text.length > 50 ? text.slice(0, 50) + "…" : text}”`,
    long: `${who}:\n"""\n${text}\n"""`,
    docIds: [],
    searchText: stripCitations(text),
  };
}

// Click a link line to remove it.
el.lines.addEventListener("click", async (event) => {
  const hit = event.target.closest(".link-hit");
  if (!hit) return;
  chatState.conversation.links.splice(Number(hit.dataset.linkIndex), 1);
  await saveQuietly();
  render({ keepScroll: true });
});

// The saved links, as lines. Message↔source links start just right of the message
// (so the line stays out of the text); message↔message links bow out to the left.
export function linkLines() {
  const lines = [];
  chatState.conversation.links.forEach((link, index) => {
    const a = linkEnd(link.a, link.b, index);
    const b = linkEnd(link.b, link.a, index);
    if (!a || !b) return; // an end isn't on screen in this layout
    const sourceId = [link.a, link.b].find((id) => id.startsWith("s:"));
    lines.push({
      key: `l${link.a}-${link.b}`, from: a, to: b, index, faded: a.offScreen || b.offScreen,
      style: sourceId && ![link.a, link.b].every((id) => id.startsWith("s:")) ? docStyle(sourceId.slice(2)) : "thread",
    });
  });
  return lines;
}

// If an end is scrolled out of view, the line runs to the edge of that panel instead
// (pointing the way to it), so links stay visible. Ends that aren't shown at all in
// this layout (e.g. Sources while it is hidden) hide the line.
function linkEnd(id, otherId, index) {
  if (id.startsWith("s:")) {
    const handle = el.sourceCards.querySelector(`[data-link-id="${CSS.escape(id)}"] .source-handle`);
    return handle ? keepInView(centerOf(handle), handle) : null;
  }
  const block = el.messages.querySelector(`[data-link-id="${CSS.escape(id)}"]`);
  if (!block) return null;
  // Linked to a source: start at the "↔ source" chip beside the message's name.
  // Linked to another message: start at the message's dot on the thread line.
  const chip = otherId.startsWith("s:") && block.querySelector(`[data-link-port="${index}"]`);
  let p;
  if (chip) {
    const r = chip.getBoundingClientRect();
    p = { x: Math.round(r.right + 3), y: Math.round(r.top + r.height / 2) };
  } else {
    p = centerOf(block.querySelector(".node"));
  }
  const kept = keepInView(p, block);
  // Scrolled out of view: run along the empty margin right of the text, not across it.
  if (kept?.offScreen && otherId.startsWith("s:")) kept.x = Math.round(block.getBoundingClientRect().right + 12);
  return kept;
}

function keepInView(point, element) {
  if (!element.isConnected || element.getClientRects().length === 0) return null;
  const area = element.closest(".scroller, .source-cards, .review-scroll");
  if (!area) return point;
  const box = area.getBoundingClientRect();
  if (box.height === 0) return null;
  const y = Math.min(Math.max(point.y, box.top + 6), box.bottom - 6);
  return { x: point.x, y, offScreen: y !== point.y };
}

export function dragLine() {
  if (!drag) return null;
  const handle = document.querySelector(`[data-drag-from="${CSS.escape(drag.from)}"]`);
  return handle ? { from: centerOf(handle), to: drag.snap ?? drag.to } : null;
}
