// thread.js — The thread (middle column): the messages, the reply as it streams in, errors, citation buttons and margin notes.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { documentsIn } from "../storage.js";
import { passagePlace, madeUpCitations, madeUpWarning, coverageNote } from "../passages.js";
import { icons } from "../icons.js";
import { chatState, pinned } from "./state.js";
import {
  citationIndex, citedKeys, docIdOf, passageOf, docById, srcColor, existingCitations, madeUpOf,
} from "./citations.js";
import { el } from "./elements.js";
import { textSpan, plural, clock, shortName } from "./format.js";
import { showGapChecks } from "./gaps.js";
import { setHover, refreshLines } from "./hover-lines.js";
import { modelLabel } from "./model-picker.js";
import { showFormatted } from "./reply-format.js";
import { showInReview } from "./review.js";
import { renderSources, shortCount } from "./sources.js";
import { openViewer } from "./viewer.js";

// ---------- The thread (middle column) ----------
// Every item gets a link id ("m3" = the 4th saved message) so links you draw stay attached.
// Chats from before the redesign kept a file on the user's message; that becomes its own
// "documents added" event, like new threads have.
export function threadItems() {
  const items = [];
  chatState.conversation.messages.forEach((msg, i) => {
    if (msg.role === "event" && msg.attachments.length === 0) return; // all its documents were deleted
    if (msg.attachment) {
      items.push({ role: "event", time: msg.attachment.addedAt, attachments: [msg.attachment], linkId: `m${i}d` });
    }
    items.push({ ...msg, linkId: `m${i}` });
  });
  return items;
}

export function renderThread({ keepScroll = false } = {}) {
  const scrollBefore = el.scroller.scrollTop;
  const items = threadItems();
  el.main.classList.toggle("is-empty", items.length === 0 && !chatState.live);
  el.thread.classList.toggle("is-live", Boolean(chatState.live));

  const { numberOf } = citationIndex();
  el.messages.innerHTML = "";
  for (const item of items) el.messages.append(messageRow(item, numberOf));
  if (chatState.live) {
    chatState.live.row = liveRow();
    el.messages.append(chatState.live.row);
  }
  wireCitations();
  el.scroller.scrollTop = keepScroll ? scrollBefore : el.scroller.scrollHeight;
}

// A row is the message itself, plus (when the right side is empty) a connector and its margin notes.
function messageRow(item, numberOf) {
  const row = document.createElement("div");
  row.className = "msg-row";
  row.append(messageBlock(item, numberOf));
  if (item.role === "assistant") addNotes(row, item.text, item.citations, numberOf);
  return row;
}

function messageBlock(item, numberOf) {
  const block = document.createElement("div");
  block.className = `msg msg-${item.role}` + (item.kind ? " msg-link-request" : "");
  if (item.linkId) block.dataset.linkId = item.linkId;
  block.append(node(item.linkId), label(item));

  if (item.role === "event") {
    const chips = document.createElement("div");
    chips.className = "doc-chips";
    for (const doc of item.attachments) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "doc-chip";
      chip.title = "Read this document";
      chip.style.setProperty("--src", srcColor(doc.id));
      chip.innerHTML = icons.fileText(16);
      chip.append(textSpan(doc.name, "doc-chip-name"), textSpan(shortCount(doc), "doc-chip-meta"));
      chip.onclick = () => openViewer(doc);
      chips.append(chip);
    }
    block.append(chips);
    return block;
  }

  if (item.refs?.length) {
    const refs = document.createElement("div");
    refs.className = "msg-refs";
    for (const id of item.refs) {
      const ref = textSpan(docById(id)?.name ?? "Removed document", "ref-chip");
      ref.insertAdjacentHTML("afterbegin", icons.fileText(12));
      refs.append(ref);
    }
    block.append(refs);
  }

  if (item.text) {
    const body = document.createElement("div");
    body.className = "msg-body";
    if (item.role === "assistant") {
      body.classList.add("formatted");
      const madeUp = madeUpOf(item);
      showFormatted(body, item.text, existingCitations(item.citations), numberOf, madeUp);
      if (madeUp.length) block.append(madeUpNote(madeUp.length));
      // Below the reply: how much of the sources it saw, when it wasn't all of them.
      const coverage = coverageNote(item.coverage);
      const coverageLine = coverage ? textSpan(coverage, "msg-coverage") : null;
      if (item.gap) {
        block.append(body);
        showGapChecks(block, body, item);
        if (coverageLine) block.append(coverageLine);
        return block;
      }
      block.append(body);
      if (coverageLine) block.append(coverageLine);
      return block;
    } else {
      body.textContent = item.text; // your own words: always plain text
    }
    block.append(body);
  }
  return block;
}

// Above a reply that cites sources that don't exist.
function madeUpNote(count) {
  const note = textSpan(madeUpWarning(count), "msg-made-up");
  note.setAttribute("role", "note");
  return note;
}

// The dot on the thread line. You can drag it onto something to link them.
function node(linkId) {
  const span = document.createElement("span");
  span.className = "node";
  if (linkId) {
    span.dataset.dragFrom = linkId;
    span.title = "Drag to link";
  }
  return span;
}

function label(item) {
  const div = document.createElement("div");
  div.className = "msg-label";
  if (item.role === "event") {
    const n = item.attachments.length;
    div.textContent = `${n} document${n === 1 ? "" : "s"} added`;
  } else {
    div.textContent = item.role === "user" ? "You" : "Threadline";
  }
  if (item.time) div.append(textSpan(clock(item.time), "msg-time"));
  if (item.model) div.append(textSpan(modelLabel(item.model), "msg-model"));
  if (item.kind === "link") div.firstChild.textContent = "You linked";
  if (item.kind === "gaps") div.firstChild.textContent = "Gap analysis";
  if (item.kind === "intake") div.firstChild.textContent = "New documents";
  // One chip per source this message is linked to: "↔ MedRec_Policy_2024".
  // The link's line starts here, so you can see what it's attached to.
  if (item.linkId) {
    chatState.conversation.links.forEach((link, index) => {
      const other = link.a === item.linkId ? link.b : link.b === item.linkId ? link.a : null;
      if (!other?.startsWith("s:")) return;
      const doc = docById(other.slice(2));
      const chip = textSpan(`↔ ${shortName(doc?.name ?? "removed document")}`, "link-chip");
      chip.dataset.linkPort = String(index);
      chip.style.setProperty("--src", srcColor(other.slice(2)));
      chip.title = "Linked to this source. Click the line to remove the link.";
      div.append(chip);
    });
  }
  return div;
}

// The reply being written right now: a pulsing node, a status, and a blinking caret.
function liveRow() {
  const row = document.createElement("div");
  row.className = "msg-row";
  const block = document.createElement("div");
  block.className = "msg msg-assistant is-live";
  const lastQuestion = chatState.conversation.messages.findLast((m) => m.role === "user");
  const docCount = lastQuestion?.docIds?.length ?? documentsIn(chatState.conversation).length;
  const status = docCount ? `Tracing ${plural(docCount, "source")}…` : "Thinking…";
  const head = label({ role: "assistant" });
  head.append(textSpan(status, "live-status"));
  const body = document.createElement("div");
  body.className = "msg-body formatted";
  body.innerHTML = '<span class="caret"></span>';
  const seg = document.createElement("span");
  seg.className = "live-seg";
  seg.innerHTML = '<svg width="3" height="26"><line x1="1.5" y1="0" x2="1.5" y2="26"/></svg>';
  block.append(seg, node(), head, body);
  row.append(block);
  return row;
}

// Called by getModelResponse each time more of the reply arrives.
// We only show up to the last finished sentence or line, so text appears in
// whole pieces rather than half-words. (Show `live.text` as-is for word-by-word.)
export function updateLiveReply() {
  if (!chatState.live?.row) return;
  const finished = upToLastCompletePiece(chatState.live.text);
  if (!finished || finished === chatState.live.shown) return;
  chatState.live.shown = finished;

  const { numberOf } = citationIndex();
  const body = chatState.live.row.querySelector(".msg-body");
  showFormatted(body, finished, chatState.live.numbers, numberOf, madeUpCitations(finished, chatState.live.numbers));
  // Put the blinking caret at the end of the last paragraph or list item.
  let last = body;
  while (last.lastElementChild && !last.lastElementChild.matches("pre, table, .cite")) last = last.lastElementChild;
  last.insertAdjacentHTML("beforeend", '<span class="caret"></span>');

  addNotes(chatState.live.row, finished, chatState.live.numbers, numberOf);
  wireCitations();
  renderSources(); // newly cited passages appear in the Sources panel as they're cited
  el.scroller.scrollTop = el.scroller.scrollHeight;
  refreshLines();
}

// A piece is complete when it ends in . ! or ? followed by a space, or at a line break
// (which also covers list items). "3.14" doesn't count because no space follows the dot.
function upToLastCompletePiece(text) {
  const endings = [...text.matchAll(/[.!?]["')\]]*\s|\n/g)];
  if (endings.length === 0) return "";
  const last = endings[endings.length - 1];
  return text.slice(0, last.index + last[0].length).trimEnd();
}

export function showError(message) {
  const row = document.createElement("div");
  row.className = "msg-row";
  const block = document.createElement("div");
  block.className = "msg msg-error";
  block.append(node(), textSpan(message, "msg-body"));
  row.append(block);
  el.main.classList.remove("is-empty");
  el.messages.append(row);
  el.scroller.scrollTop = el.scroller.scrollHeight;
}

// Give each citation an id (so a pinned one stays pinned after redrawing),
// and hook up hovering and clicking.
export function wireCitations() {
  el.messages.querySelectorAll(".cite[data-key]").forEach((cite, i) => {
    const anchor = `c${i}`;
    const key = cite.dataset.key;
    cite.dataset.anchor = anchor;
    cite.classList.toggle("is-pinned", pinned.has(anchor) || chatState.review.anchor === anchor);
    cite.style.setProperty("--src", srcColor(docIdOf(key)));
    cite.title = "Hover to trace · click to open the passage beside the conversation";
    cite.onmouseenter = () => setHover({ type: "cite", anchor });
    cite.onmouseleave = () => setHover(null);
    // A click opens the cited passage beside the conversation, with a line to it.
    cite.onclick = () => showInReview(docIdOf(key), key, anchor);
  });
}

// Links in replies open in your normal browser instead of inside this window.
el.messages.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;
  event.preventDefault();
  if (/^(https?|mailto):/i.test(link.href)) window.__TAURI__.opener.openUrl(link.href);
});

// ---------- Margin notes ----------
// Beside each answer: one note per passage it cites, with a quote from the passage.
// (styles.css shows them when the right side is empty and the window is wide enough.)
function addNotes(row, text, citations, numberOf) {
  row.querySelectorAll(".msg-gutter, .msg-notes").forEach((n) => n.remove());
  const keys = citedKeys(text, citations);
  if (keys.length === 0) return;

  const gutter = document.createElement("div");
  gutter.className = "msg-gutter";
  gutter.innerHTML =
    '<svg width="64" height="36" viewBox="0 0 64 36" fill="none" aria-hidden="true">' +
    '<path d="M4 8 C 22 8, 24 26, 34 26 S 48 12, 60 12"/></svg>';

  const notes = document.createElement("div");
  notes.className = "msg-notes";
  for (const key of keys) {
    const doc = docById(docIdOf(key));
    const passage = passageOf(key);
    if (!doc || !passage) continue;
    const note = document.createElement("button");
    note.type = "button";
    note.className = "note";
    note.dataset.noteKey = key;
    note.style.setProperty("--src", srcColor(doc.id));
    note.title = "Read this passage";

    const head = document.createElement("div");
    head.className = "note-head";
    const marker = textSpan(String(numberOf.get(key) ?? "?"), "cite cite-static");
    const place = passagePlace(passage, doc.pageUnit);
    head.append(marker, textSpan(shortName(doc.name) + (place ? ` · ${place}` : ""), "note-source"));
    const quote = passage.text.replace(/\s+/g, " ");
    note.append(head, textSpan(`“${quote.length > 150 ? quote.slice(0, 150) + "…" : quote}”`, "note-quote"));

    note.onmouseenter = () => setHover({ type: "note", key, row });
    note.onmouseleave = () => setHover(null);
    note.onclick = () => openViewer(doc, Number(key.split("#")[1]));
    notes.append(note);
  }
  row.append(gutter, notes);
}
