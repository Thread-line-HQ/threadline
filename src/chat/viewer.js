// viewer.js — The document pop-up: opening a file's text in a window.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { docs } from "./state.js";
import { $, el } from "./elements.js";
import { textSpan } from "./format.js";
import { showInReview } from "./review.js";
import { documentMeta } from "./sources.js";

// ---------- Opening a document ----------
// Documents open beside the conversation, with the passage (if any) highlighted. The pop-up
// below is kept for a window too narrow to show both side by side.
export function openViewer(doc, passageIndex) {
  if (innerWidth >= 900) {
    return showInReview(doc.id, passageIndex !== undefined ? `${doc.id}#${passageIndex}` : null, null);
  }
  const { text = "", passages = [] } = docs[doc.id] ?? {};
  const highlight = passageIndex !== undefined ? passages[passageIndex] : null;

  $("file-viewer-title").textContent = doc.name;
  let note = documentMeta(doc) + ` · ${text.length.toLocaleString()} characters`;
  $("file-viewer-note").textContent = note;

  const out = $("file-viewer-text");
  out.innerHTML = "";
  let offset = 0;
  text.split("\f").forEach((pageText, i) => {
    if (i > 0) out.append(textSpan(doc.pageUnit === "sheet" ? `Sheet ${i + 1}` : `Page ${i + 1}`, "page-break"));
    appendWithHighlight(out, pageText, offset, highlight);
    offset += pageText.length + 1;
  });
  if (!text) out.append(textSpan("This document's text couldn't be loaded.", "sources-empty"));

  el.viewer.showModal();
  out.querySelector("mark")?.scrollIntoView({ block: "center" });
}

// Add a chunk of text, wrapping the part inside `highlight` (if any) in <mark>.
function appendWithHighlight(parent, chunk, chunkStart, highlight) {
  const chunkEnd = chunkStart + chunk.length;
  if (!highlight || highlight.end <= chunkStart || highlight.start >= chunkEnd) {
    parent.append(chunk);
    return;
  }
  const from = Math.max(highlight.start, chunkStart) - chunkStart;
  const to = Math.min(highlight.end, chunkEnd) - chunkStart;
  const mark = document.createElement("mark");
  mark.textContent = chunk.slice(from, to);
  parent.append(chunk.slice(0, from), mark, chunk.slice(to));
}

$("file-viewer-close").addEventListener("click", () => el.viewer.close());
