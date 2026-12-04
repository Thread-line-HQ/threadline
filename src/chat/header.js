// header.js — The header and the Trace / Signals switch.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { documentsIn } from "../storage.js";
import { renderSignals } from "../signals-ui.js";
import { chatState } from "./state.js";
import { el } from "./elements.js";
import { plural } from "./format.js";
import { applyLayout } from "./layout.js";
import { render } from "./render.js";
import { saveSetting } from "./settings.js";
import { closeDrawer } from "./sidebar.js";
import { pushTraces, renderFromSignal } from "./signals-link.js";
import { toggleSources } from "./sources.js";
import { toggleUsage } from "./usage.js";

// ---------- Header and modes ----------
export function renderHeader() {
  el.title.textContent = chatState.conversation.title;
  const count = documentsIn(chatState.conversation).length;
  el.sourcesPill.hidden = count === 0;
  el.sourcesPill.textContent = plural(count, "source");

  renderFromSignal();

  // The Trace | Signals switch, in the bar across the top.
  const container = document.querySelector(".place-switch");
  container.innerHTML = "";
  for (const [id, name] of [["chat", "Trace"], ["signals", "Signals"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mode-option";
    button.dataset.mode = id;
    button.textContent = name;
    // Signals shows how many Threads are flagged and waiting (set by signals-ui.js).
    if (id === "signals") button.insertAdjacentHTML("beforeend", '<span class="mode-badge" hidden></span>');
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(chatState.place === id));
    button.onclick = () => setPlace(id);
    container.append(button);
  }
}

// Switching places keeps the conversation, its messages, lines and links.
export function setPlace(newPlace) {
  if (newPlace === chatState.place) return;
  chatState.place = newPlace;
  saveSetting("place", chatState.place);
  closeDrawer();
  chatState.findingOpen = false;
  applyLayout();
  render();
  // Signals lists the Trace conversations about each Thread: bring them up to date.
  if (chatState.place === "signals") pushTraces().then(() => renderSignals());
}

el.toggleSources.addEventListener("click", toggleSources);
el.toggleUsage.addEventListener("click", toggleUsage);
