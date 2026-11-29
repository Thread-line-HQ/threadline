// signals-helpers.js — Small helpers the Signals screen files share: building elements, plurals, times, and the saved settings.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { whenText } from "./signalsFormat.js";
import { whenTag, trustTag } from "./signals-parts.js";

export const $ = (id) => document.getElementById(id);

// ---------- Small helpers ----------
// When it happened: one tag per time window (the first three; the rest as a count, listed on hover).
const WHEN_TAGS = 3;
export function whenTags(windows) {
  const row = document.createElement("div");
  row.className = "signals-facts";
  for (const w of windows.slice(0, WHEN_TAGS)) row.append(whenTag(w));
  if (windows.length > WHEN_TAGS) {
    const more = text("span", "meta-updated", `and ${windows.length - WHEN_TAGS} more`);
    more.title = windows.slice(WHEN_TAGS).map((w) => whenText(w)).join("; ");
    row.append(more);
  }
  return row;
}

export function text(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = content;
  return node;
}

export function button(label, kind, disabled, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `signals-button${kind ? ` is-${kind}` : ""}`;
  b.textContent = label;
  b.disabled = disabled;
  b.onclick = onClick;
  return b;
}

export function list(items) {
  const ul = document.createElement("ul");
  for (const item of items) ul.append(text("li", "", item));
  return ul;
}

// Source of a claim: the shared tag (signals-parts.js).
export const trustChip = trustTag;

export function sourceIds(ids) {
  return text("span", "brief-sources", ids.length ? ` ${ids.join(", ")}` : " no source (unconfirmed)");
}

export function labelled(label, value, trust) {
  const p = document.createElement("p");
  p.className = "brief-labelled";
  p.append(text("strong", "", `${label}: `), value ?? "");
  if (trust) p.append(" ", trustChip(trust));
  return p;
}

export function placeholderTag() {
  const tag = text("span", "placeholder-tag", "Placeholder evidence");
  tag.title = "This recommendation relies on placeholder evidence items that the founder will replace with curated summaries.";
  return tag;
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function timeOfDay(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
export function shortWhen(iso) {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function readSetting(name, fallback) {
  try {
    return localStorage.getItem(name) ?? fallback;
  } catch {
    return fallback;
  }
}
export function readJsonList(name) {
  try {
    const value = JSON.parse(readSetting(name, "[]"));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
export function readJsonSetting(name) {
  try {
    const value = JSON.parse(readSetting(name, "{}"));
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}
export function saveSetting(name, value) {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Not important enough to bother you about.
  }
}
