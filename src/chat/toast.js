// toast.js — The short message at the bottom of the window.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { el } from "./elements.js";

// A short message at the bottom of the window that fades away.
let toastTimer = 0;
export function showToast(text) {
  el.toast.textContent = text;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.toast.hidden = true), 3000);
}
