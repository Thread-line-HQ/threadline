// compare.js — the plain-code parts of the same-behaviour check (see ../same-behaviour.js):
// taking the times out of a log, and finding every difference between two snapshots.
// Snapshots are plain data (objects, lists, text, numbers, true/false, null). No files, no model.

const kind = (x) => (x === null ? "null" : Array.isArray(x) ? "list" : typeof x);
const SHORT = 160;

/**
 * A log without the time of each entry (the only thing in a run that changes from one run to the
 * next). Refuses an entry with no real time, so nothing else is taken out by mistake.
 * @param {Array<{time: string}>} log
 */
export function withoutTimes(log) {
  return log.map(({ time, ...entry }) => {
    if (typeof time !== "string" || Number.isNaN(Date.parse(time))) throw new Error("A log entry has no time to take out.");
    return entry;
  });
}

/** A value on one short line. */
function show(value) {
  const text = JSON.stringify(value);
  return text.length > SHORT ? `${text.slice(0, SHORT)}… (${text.length} characters)` : text;
}

/** Two different texts: where they first differ, with the words around that place. */
function showTexts(before, after) {
  let at = 0;
  while (at < before.length && at < after.length && before[at] === after[at]) at += 1;
  const around = (text) => `…${JSON.stringify(text.slice(Math.max(0, at - 40), at + 60)).slice(1, -1)}…`;
  return { before: `first difference at character ${at}: ${around(before)}`, after: around(after) };
}

const child = (path, key) => (path ? `${path}.${key}` : key);

/**
 * Every difference between two snapshots: values, items, keys, and the order of keys.
 * @returns {Array<{path: string, before: string, after: string}>}  Empty if they are the same.
 */
export function differences(before, after, path = "", found = []) {
  if (Object.is(before, after)) return found;
  const [a, b] = [kind(before), kind(after)];
  if (a !== b) {
    found.push({ path, before: show(before), after: show(after) });
  } else if (a === "list") {
    const shared = Math.min(before.length, after.length);
    if (before.length !== after.length) found.push({ path: `${path} (number of items)`, before: String(before.length), after: String(after.length) });
    for (let i = 0; i < shared; i += 1) differences(before[i], after[i], `${path}[${i}]`, found);
    for (let i = shared; i < before.length; i += 1) found.push({ path: `${path}[${i}]`, before: show(before[i]), after: "(not there)" });
    for (let i = shared; i < after.length; i += 1) found.push({ path: `${path}[${i}]`, before: "(not there)", after: show(after[i]) });
  } else if (a === "object") {
    const [keysBefore, keysAfter] = [Object.keys(before), Object.keys(after)];
    for (const k of keysBefore) if (!(k in after)) found.push({ path: child(path, k), before: show(before[k]), after: "(not there)" });
    for (const k of keysAfter) if (!(k in before)) found.push({ path: child(path, k), before: "(not there)", after: show(after[k]) });
    for (const k of keysBefore) if (k in after) differences(before[k], after[k], child(path, k), found);
    const [orderBefore, orderAfter] = [keysBefore.filter((k) => k in after), keysAfter.filter((k) => k in before)];
    if (orderBefore.join("\n") !== orderAfter.join("\n")) {
      found.push({ path: `${path} (order of keys)`, before: orderBefore.join(", "), after: orderAfter.join(", ") });
    }
  } else if (a === "string") {
    found.push({ path, ...showTexts(before, after) });
  } else {
    found.push({ path, before: show(before), after: show(after) });
  }
  return found;
}
