// format.js — Small helpers the chat files share: a span, plurals, times and short names.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

// ---------- Small helpers ----------
export function textSpan(text, className) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const clock = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// "MedRec_Policy_v3.pdf" → "MedRec_Policy_v3" (shortened if very long), for Focus notes.
export function shortName(name) {
  const base = name.replace(/\.[a-z0-9]+$/i, "");
  return base.length > 26 ? base.slice(0, 25) + "…" : base;
}

// "09:13" if it was today, otherwise "Sep 25".
export function shortWhen(iso) {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? clock(iso)
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
}
