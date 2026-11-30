// settings.js — Remembered view preferences (the place, whether Sources is open, the folded list), kept in the browser's local storage.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

// Two places, Chat and Signals, under one bar. The chat has no modes: it adapts instead.
// (Before, Standard / Focus / Review / Signals were four modes; an old saved mode maps across.)
export const oldMode = readSetting("mode", "standard");

// Remembered view preferences (like the place, or whether Sources is open). Stored in
// the browser's local storage, which can be unavailable, so failures are ignored.
export function readSetting(name, fallback) {
  try {
    const value = localStorage.getItem(name);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}
export function saveSetting(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch {
    // Not important enough to bother you about.
  }
}
