// sources.js — The Sources panel (the right side, unless a document is open): the cards, their trust labels and opening or closing it.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { documentsIn } from "../storage.js";
import { passageLabel, TRUST_LABELS } from "../passages.js";
import { swatch, colorOf } from "../lines.js";
import { icons } from "../icons.js";
import { chatState, selectedSources } from "./state.js";
import { citationIndex, docIdOf, passageOf, docStyle } from "./citations.js";
import { el } from "./elements.js";
import { textSpan, plural, shortWhen } from "./format.js";
import { hoverSource, scheduleLines } from "./hover-lines.js";
import { applyLayout } from "./layout.js";
import { render } from "./render.js";
import { toggleIn, checkMark, removeSources } from "./select.js";
import { saveSetting } from "./settings.js";
import { actionButton } from "./sidebar.js";
import { saveQuietly } from "./start.js";
import { wireCitations } from "./thread.js";
import { openViewer } from "./viewer.js";
import { canWatch, openWatchForm } from "./watch.js";

// ---------- Sources panel (the right side, unless a document is open) ----------
let trustPicker = null;
export function renderSources() {
  el.sources.classList.toggle("is-closed", !chatState.sourcesOpen);
  el.toggleSources.setAttribute("aria-pressed", String(chatState.sourcesOpen));

  const list = documentsIn(chatState.conversation);
  const { numberOf, uses } = citationIndex();
  if (list.length === 0) chatState.selectingSources = false;
  el.selectSources.hidden = list.length === 0 || chatState.selectingSources;
  el.sourceSelectBar.hidden = !chatState.selectingSources;
  el.helpBox.hidden = chatState.selectingSources;
  el.sourceSelectCount.textContent = `${selectedSources.size} selected`;
  el.sourcesSummary.textContent = list.length ? `${plural(list.length, "document")} · ${plural(uses, "citation")}` : "";

  el.sourceCards.innerHTML = "";
  if (list.length === 0) {
    el.sourceCards.append(textSpan("Attached documents appear here, with the passages each answer cites.", "sources-empty"));
    return;
  }

  for (const doc of list) {
    const style = docStyle(doc.id);
    const card = document.createElement("div");
    card.className = "source-card";
    card.dataset.linkId = `s:${doc.id}`;
    card.style.setProperty("--src", colorOf(style));
    card.onmouseenter = () => hoverSource({ type: "source", docId: doc.id });
    card.onmouseleave = () => hoverSource(null);

    // The diamond on the card's edge: drag it onto a message to link them,
    // or onto the message box to ask about this document.
    const handle = document.createElement("span");
    const isLinked = chatState.conversation.links.some((l) => l.a === `s:${doc.id}` || l.b === `s:${doc.id}`);
    handle.className = "source-handle" + (isLinked ? " is-linked" : "");
    handle.dataset.dragFrom = `s:${doc.id}`;
    handle.title = "Drag to link, or drop on the message box to ask about it";

    const head = document.createElement("button");
    head.type = "button";
    head.className = "source-head";
    head.title = "Read this document";
    head.innerHTML = icons.fileText(18);
    const text = document.createElement("div");
    // The small line sample shows this source's line color and pattern, like a map legend.
    const meta = textSpan(documentMeta(doc), "source-meta");
    meta.insertAdjacentHTML("afterbegin", swatch(style, 20));
    text.append(textSpan(doc.name, "source-name"), meta);
    head.append(text);
    trustPicker = makeTrustPicker(doc);
    head.onclick = () => (chatState.selectingSources ? toggleIn(selectedSources, doc.id, renderSources) : openViewer(doc));
    card.append(handle, head, trustPicker);
    if (chatState.selectingSources) {
      card.classList.toggle("is-selected", selectedSources.has(doc.id));
      card.append(checkMark(selectedSources.has(doc.id)));
    } else {
      const remove = actionButton(icons.trash(14), "Delete this source", () => removeSources([doc.id]));
      remove.className = "source-delete";
      card.append(remove);
    }

    // One row per passage of this document that has been cited, in citation order.
    const cited = [...numberOf].filter(([key]) => docIdOf(key) === doc.id);
    if (cited.length > 0) {
      const rows = document.createElement("div");
      rows.className = "source-rows";
      for (const [key, number] of cited) {
        const passage = passageOf(key);
        const row = document.createElement("button");
        row.type = "button";
        row.className = "source-row";
        row.title = "Show this passage";
        const marker = textSpan(String(number), "cite cite-static");
        marker.dataset.rowKey = key;
        row.append(marker, textSpan(passage ? passageLabel(passage, doc.pageUnit) : "Passage unavailable", "source-row-label"));
        row.onmouseenter = () => hoverSource({ type: "passage", key });
        row.onmouseleave = () => hoverSource({ type: "source", docId: doc.id });
        row.onclick = () => openViewer(doc, Number(key.split("#")[1]));
        rows.append(row);
      }
      card.append(rows);
    }

    // A spreadsheet of observations can be handed to Signals, which checks every row in code.
    if (canWatch(doc) && !chatState.selectingSources) {
      const watch = document.createElement("button");
      watch.type = "button";
      watch.className = "text-button source-watch";
      watch.textContent = "Watch in Signals…";
      watch.title = "Choose a number column and a value; Signals checks every row and opens a Thread where rows cross it";
      watch.onclick = () => openWatchForm(doc);
      card.append(watch);
    }

    const linkCount = chatState.conversation.links.filter((l) => l.a === `s:${doc.id}` || l.b === `s:${doc.id}`).length;
    if (linkCount > 0) card.append(textSpan(`Linked to ${plural(linkCount, "item")}`, "source-linked"));
    el.sourceCards.append(card);
  }
}

export function documentMeta(doc) {
  const parts = [doc.type ?? "File"];
  if (doc.pages) parts.push(plural(doc.pages, doc.pageUnit === "sheet" ? "sheet" : "page"));
  if (doc.addedAt) parts.push(`added ${shortWhen(doc.addedAt)}`);
  return parts.join(" · ");
}

// "18 pp", "3 sheets" or just the type, for the small chips.
export function shortCount(doc) {
  if (!doc.pages) return doc.type ?? "";
  return doc.pageUnit === "sheet" ? plural(doc.pages, "sheet") : `${doc.pages} pp`;
}

// The Sources button: shows or hides Sources (and closes an open document, back to Sources).
export function toggleSources() {
  if (chatState.docOpen) {
    chatState.docOpen = false;
    chatState.sourcesOpen = true;
  } else chatState.sourcesOpen = !chatState.sourcesOpen;
  saveSetting("sourcesOpen", chatState.sourcesOpen);
  chatState.review = { docId: chatState.review.docId, key: null, anchor: null };
  applyLayout();
  renderSources();
  wireCitations();
  scheduleLines();
}

// The "Authoritative / Observed / Experiential" picker on a source card.
function makeTrustPicker(doc) {
  const row = document.createElement("label");
  row.className = "trust-row";
  row.append("Source type");
  const select = document.createElement("select");
  select.className = "trust-select";
  select.dataset.label = doc.trustLabel ?? "";
  select.add(new Option("Unlabelled", ""));
  for (const [name, meaning] of Object.entries(TRUST_LABELS)) {
    const option = new Option(name, name);
    option.title = meaning;
    select.add(option);
  }
  select.value = doc.trustLabel ?? "";
  select.title = doc.trustLabel ? TRUST_LABELS[doc.trustLabel] : "Choose what kind of source this is";
  select.onchange = async () => {
    doc.trustLabel = select.value || null; // saved with the thread
    await saveQuietly();
    render({ keepScroll: true }); // gap checks and the Find gaps button depend on labels
  };
  row.append(select);
  return row;
}
