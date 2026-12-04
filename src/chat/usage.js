// usage.js — The Usage panel: what clients ask about most, and which sources surface.
// A panel in the chat UI, toggled from the thread header. Computed from every saved
// conversation, so it reflects all threads, not just the open one. Part of the chat screen.

import * as storage from "../storage.js";
import { documentsIn } from "../storage.js";
import { splitIntoPassages } from "../passages.js";
import { icons } from "../icons.js";
import { usageFrom } from "./topics.js";
import { chatState } from "./state.js";
import { el } from "./elements.js";

let open = false;
let view = null; // { topTopics, topSources }

el.toggleUsage.innerHTML = icons.activity(17);

// Document names come from file names: escape them before they go into innerHTML.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function toggleUsage() {
  open = !open;
  el.toggleUsage.setAttribute("aria-pressed", String(open));
  if (!open) { el.usage.hidden = true; return; }
  // Start just below the conversation header, so the header and this toggle stay visible.
  const header = el.toggleUsage.closest("header");
  if (header) el.usage.style.top = `${Math.round(header.getBoundingClientRect().bottom)}px`;
  el.usage.hidden = false;
  el.usage.innerHTML = '<p class="usage-empty">Loading…</p>';
  storage.listConversations().then(async (conversations) => {
    const passageTextOf = await citedPassages(conversations);
    view = usageFrom(conversations, { passageTextOf });
    if (open) paint();
  }).catch(() => { view = null; if (open) paint(); }); // can't read the conversations: show the empty state
}

// Read and split each cited document once, the way the chat screen does (start.js), and give
// usageFrom a lookup for one passage's text. A missing file just has no passages.
async function citedPassages(conversations) {
  const passages = new Map(); // docId -> passages
  for (const convo of conversations) {
    const cited = new Set((convo.messages ?? []).flatMap((m) => Object.values(m.citations ?? {}).map((c) => c.docId)));
    for (const doc of documentsIn(convo)) {
      if (!cited.has(doc.id) || passages.has(doc.id)) continue;
      let text = "";
      try { text = await storage.loadDocumentText(doc.id); } catch { /* removed: no passages */ }
      passages.set(doc.id, splitIntoPassages(text, doc.splitVersion ?? 1));
    }
  }
  return (docId, index) => passages.get(docId)?.find((p) => p.index === index)?.text ?? "";
}

// Called from render(); only toggles visibility — content is computed when the panel opens.
// The panel belongs to the chat screen: it is hidden while Signals is showing.
export function renderUsage() {
  if (!el.usage) return;
  el.usage.hidden = !open || chatState.place !== "chat";
}

function paint() {
  const empty = !view || (view.topTopics.length === 0 && view.topSources.length === 0);
  if (empty) {
    el.usage.innerHTML = `
      <div class="usage-heading"><span>Usage</span><button class="text-button usage-close" type="button">Close</button></div>
      <p class="usage-empty">No questions answered yet. As you and your clients use the assistant, the common topics and most-cited sources appear here.</p>`;
    wireClose();
    return;
  }
  const maxTopic = Math.max(1, ...view.topTopics.map((t) => t.count));
  const maxSource = Math.max(1, ...view.topSources.map((s) => s.count));
  el.usage.innerHTML = `
    <div class="usage-heading"><span>Usage</span><button class="text-button usage-close" type="button">Close</button></div>
    <section class="usage-section">
      <h2>Top search topics</h2>
      ${view.topTopics.map((t) => `
        <div class="usage-row">
          <div class="usage-bar" style="width:${(t.count / maxTopic) * 100}%"></div>
          <span class="usage-label">${esc(t.word)}</span>
          <span class="usage-count">${t.count}</span>
        </div>
        ${t.topSourceName ? `<p class="usage-sub">most from: ${esc(t.topSourceName)}</p>` : ""}`).join("")}
    </section>
    <section class="usage-section">
      <h2>Most-cited sources</h2>
      ${view.topSources.map((s) => `
        <div class="usage-row">
          <div class="usage-bar" style="width:${(s.count / maxSource) * 100}%"></div>
          <span class="usage-label usage-label-src">${esc(s.name)}</span>
          <span class="usage-count">${s.count}</span>
        </div>`).join("")}
    </section>`;
  wireClose();
}

function wireClose() {
  el.usage.querySelector(".usage-close")?.addEventListener("click", toggleUsage);
}
