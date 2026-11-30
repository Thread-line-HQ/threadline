// composer.js — The message box: attaching files, the files waiting to be sent, and sending.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { resolveModel } from "../model.js";
import { extractText } from "../extract.js";
import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import { icons } from "../icons.js";
import { chatState } from "./state.js";
import { send } from "./ask.js";
import { docById } from "./citations.js";
import { el } from "./elements.js";
import { textSpan, plural } from "./format.js";
import { saveQuietly } from "./start.js";
import { showError } from "./thread.js";

// ---------- Composer (the message box) ----------
async function addFiles(fileList) {
  for (const file of fileList) {
    const item = { key: storage.newId(), file, name: file.name, progress: 0, extracted: null };
    chatState.pending.push(item);
    renderComposer();
    try {
      const extracted = await extractText(file, (fraction) => {
        item.progress = fraction;
        renderComposer();
      });
      if (!extracted.text.trim()) {
        throw new Error(`No text found in "${file.name}". (Scanned PDFs are images, so there's no text to read.)`);
      }
      item.extracted = extracted;
    } catch (err) {
      chatState.pending = chatState.pending.filter((p) => p !== item);
      showError(err.message);
    }
    renderComposer();
  }
}

export function renderComposer() {
  const isEmpty = el.main.classList.contains("is-empty");
  el.input.placeholder =
    isEmpty ? "Ask anything, or drop files here" : chatState.docOpen ? "Ask about these sources" : "Continue the conversation";
  const stillReading = chatState.pending.some((p) => !p.extracted);
  el.hint.textContent = stillReading ? "Sends when all files are read" : "";
  el.send.disabled = chatState.isWaiting || stillReading;
  el.modelSelect.value = resolveModel(chatState.conversation.model);
  el.modelSelect.disabled = chatState.isWaiting; // no switching halfway through an answer
  el.domainSelect.value = chatState.domainRules[chatState.conversation.domain] ? chatState.conversation.domain : "";
  el.domainSelect.disabled = chatState.isWaiting;
  const labels = new Set(documentsIn(chatState.conversation).map((d) => d.trustLabel));
  el.findGaps.hidden = !(labels.has("Authoritative") && labels.has("Observed"));
  el.findGaps.disabled = chatState.isWaiting || stillReading;
  el.composer.classList.toggle("has-pending", chatState.pending.length > 0);

  // Sources dropped on the box: "ask about these".
  el.composerRefs.innerHTML = "";
  for (const docId of chatState.conversation.composerRefs) {
    const chip = textSpan(docById(docId)?.name ?? "Removed document", "ref-chip");
    chip.insertAdjacentHTML("afterbegin", icons.fileText(13));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "chip-remove";
    remove.title = "Remove";
    remove.innerHTML = icons.x(12);
    remove.onclick = async () => {
      chatState.conversation.composerRefs = chatState.conversation.composerRefs.filter((id) => id !== docId);
      await saveQuietly();
      renderComposer();
    };
    chip.append(remove);
    el.composerRefs.append(chip);
  }

  el.pending.innerHTML = "";
  for (const item of chatState.pending) {
    const chip = document.createElement("div");
    chip.className = "pending-chip" + (item.extracted ? "" : " is-reading");
    chip.innerHTML = icons.fileText(16);
    const text = document.createElement("div");
    text.append(textSpan(item.name, "pending-name"), textSpan(pendingStatus(item), "pending-status"));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "chip-remove";
    remove.title = "Remove";
    remove.innerHTML = icons.x(12);
    remove.onclick = () => {
      chatState.pending = chatState.pending.filter((p) => p !== item);
      renderComposer();
    };
    chip.append(text, remove);
    if (!item.extracted) {
      const bar = document.createElement("span");
      bar.className = "progress";
      bar.style.width = `${Math.round(item.progress * 100)}%`;
      chip.append(bar);
    }
    el.pending.append(chip);
  }
}

function pendingStatus(item) {
  if (!item.extracted) return `Reading · ${Math.round(item.progress * 100)}%`;
  const { type, pages, pageUnit, text } = item.extracted;
  const parts = [type];
  if (pages) parts.push(plural(pages, pageUnit === "sheet" ? "sheet" : "page"));
  parts.push("Ready");
  return parts.join(" · ");
}

el.composer.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  send();
});

// Enter sends; Shift+Enter makes a new line.
el.input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    send();
  }
});

el.fileInput.addEventListener("change", () => {
  addFiles([...el.fileInput.files]);
  el.fileInput.value = ""; // lets you pick the same file again later
});

// Drag files from Finder onto the thread to attach them.
el.main.addEventListener("dragover", (event) => {
  if (!event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  el.main.classList.add("is-dropping");
});
el.main.addEventListener("dragleave", (event) => {
  if (!el.main.contains(event.relatedTarget)) el.main.classList.remove("is-dropping");
});
el.main.addEventListener("drop", (event) => {
  event.preventDefault();
  el.main.classList.remove("is-dropping");
  if (event.dataTransfer.files.length) addFiles([...event.dataTransfer.files]);
});
