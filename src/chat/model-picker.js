// model-picker.js — The model picker beside the message box.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { MODELS } from "../model.js";
import { chatState } from "./state.js";
import { el } from "./elements.js";
import { saveQuietly } from "./start.js";

// ---------- Model picker ----------
export const modelLabel = (id) => MODELS.find((m) => m.id === id)?.label ?? id;

for (const m of MODELS) el.modelSelect.add(new Option(m.label, m.id));

el.modelSelect.addEventListener("change", async () => {
  chatState.conversation.model = el.modelSelect.value;
  // Save it right away for threads that already exist, so reopening them keeps the choice.
  // (A brand-new thread gets saved with it when you send the first message.)
  await saveQuietly();
  el.input.focus();
});
