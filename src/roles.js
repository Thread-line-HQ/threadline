// roles.js — the roles each customer sets up (docs/specs/2026-11-23-roles-per-customer.md).
//
// A role is a name ("Charge nurse") and exactly one permission kind:
//   manager     sends Threads for validation, decides, asks for information, sets aside,
//               reviews outcomes, reopens, and adds, changes or removes the triggers Signals
//               watches ("Watch in Signals", founder 2026-12-05; the check is in threads.js)
//   front-line  confirms or rejects a pattern, adds context
// (Both kinds can add and undo corrections.) The code checks the kind, never the role's name.
//
// The list is setup data, per domain with a default for the rest:
//   { default: [ {name, permission} ], domains: { Healthcare: [ … ] },
//     passcode: { salt, hash, set }, changes: [ { time, by: "Setup", change } ] }
// It ships as data/roles.json and is changed only on the Roles setup screen, behind the setup
// passcode. Saved Threads are never rewritten: they keep the word they were signed with.
// Role names only, never people's names.
//
// No screen code here: reading, checking, saving and the passcode, all testable in Node.

import { peoplesNamesIn } from "./names.js";

export const PERMISSION_KINDS = ["manager", "front-line"];
export const PERMISSION_HELP = {
  manager: "Sends Threads for front-line validation, decides, asks for more information, sets aside, reviews outcomes and reopens. Adds, changes or removes what Signals watches.",
  "front-line": "Confirms a pattern or says it doesn't match, and adds context.",
};
export const DEFAULT_ROLES = [
  { name: "Manager", permission: "manager" },
  { name: "Front-line lead", permission: "front-line" },
];
export const MAX_ROLE_NAME = 40;
const MAX_CHANGES = 500; // the change log keeps the most recent ones

const builtIn = () => DEFAULT_ROLES.map((r) => ({ ...r }));
const labelOf = (scope) => (scope === "default" ? "All domains" : scope);
const isObject = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const MISSING = {
  manager: "Add a role with manager permission. Without one, no one can send Threads on or decide.",
  "front-line": "Add a role with front-line permission. Without one, Threads can't move past Under review.",
};
const MISSING_ON_READ = {
  manager: "no role has manager permission, so no one can send Threads here on or decide.",
  "front-line": "no role has front-line permission, so Threads here can't move past Under review.",
};

/** What's wrong with one entry on its own (not counting repeats), or null. */
function entryProblem(entry) {
  if (!isObject(entry)) return "an entry isn't a role: each role needs a name and a permission.";
  const name = typeof entry.name === "string" ? entry.name.trim() : "";
  if (!name) return "A role needs a name.";
  if (name.length > MAX_ROLE_NAME) return `"${name.slice(0, MAX_ROLE_NAME)}…" is longer than ${MAX_ROLE_NAME} characters.`;
  if (peoplesNamesIn(name).length) return `"${name}" looks like a person's name. Use role names only.`;
  if (!PERMISSION_KINDS.includes(entry.permission)) return `"${name}" needs manager or front-line permission.`;
  return null;
}

/** Check each entry and the list as a whole. Returns the good roles (cleaned) and the problems. */
function sortList(list) {
  const good = [];
  const rows = [];
  const seen = new Set();
  (Array.isArray(list) ? list : []).forEach((entry, row) => {
    let problem = entryProblem(entry);
    const name = problem ? "" : entry.name.trim();
    if (!problem && seen.has(name.toLowerCase())) problem = `"${name}" is in the list more than once.`;
    if (problem) return rows.push({ row, problem });
    seen.add(name.toLowerCase());
    good.push({ name, permission: entry.permission });
  });
  const missing = PERMISSION_KINDS.filter((kind) => !good.some((r) => r.permission === kind));
  return { good, rows, missing };
}

/**
 * Check a list from the setup screen: one problem per bad row ({row, problem}), then the
 * problems with the list as a whole (strings). An empty array means it can be saved.
 */
export function checkRoleList(list) {
  const { rows, missing } = sortList(list);
  return [...rows, ...missing.map((kind) => MISSING[kind])];
}

/**
 * Read a role setup (an object, or the file's text). Bad entries are left out with a reason;
 * nothing is guessed. If no default list can be read, today's two roles are used.
 * @returns {{ setup: object, problems: string[] }}
 */
export function readRoleSetup(raw) {
  let data = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }
  const problems = [];
  if (!isObject(data)) {
    return { setup: { default: builtIn(), domains: {}, changes: [] }, problems: ["The role setup couldn't be read, so Threadline uses today's two roles (Manager, Front-line lead)."] };
  }
  const readList = (list, scope) => {
    const label = labelOf(scope);
    if (!Array.isArray(list)) {
      problems.push(`${label}: the roles aren't a list.`);
      return [];
    }
    const { good, rows, missing } = sortList(list);
    for (const { problem } of rows) problems.push(`${label}: ${problem}`);
    if (good.length) for (const kind of missing) problems.push(`${label}: ${MISSING_ON_READ[kind]}`);
    return good;
  };

  let defaults = readList(data.default ?? [], "default");
  if (!defaults.length) {
    problems.push("No usable default roles, so Threadline uses today's two roles (Manager, Front-line lead).");
    defaults = builtIn();
  }
  const domains = {};
  for (const [domain, list] of Object.entries(isObject(data.domains) ? data.domains : {})) {
    const good = readList(list, domain);
    if (good.length) domains[domain] = good;
    else problems.push(`${domain}: no usable roles, so it uses the default list.`);
  }
  const setup = { default: defaults, domains, changes: Array.isArray(data.changes) ? data.changes.filter(isObject).slice(-MAX_CHANGES) : [] };
  const p = data.passcode;
  if (isObject(p) && typeof p.salt === "string" && typeof p.hash === "string") setup.passcode = { salt: p.salt, hash: p.hash, set: typeof p.set === "string" ? p.set : "" };
  return { setup, problems };
}

/**
 * The setup in use: the copy saved from the setup screen wins over the shipped one, except
 * for the passcode, where the newer one wins (so the seller can reset a forgotten passcode by
 * shipping a new one). Works on the raw files, before readRoleSetup.
 */
export function mergeRoleSetups(saved, shipped) {
  if (!isObject(saved)) return shipped;
  const setAt = (p) => (isObject(p) && typeof p.set === "string" ? p.set : "");
  const passcode = isObject(shipped) && setAt(shipped.passcode) > setAt(saved.passcode) ? shipped.passcode : saved.passcode ?? shipped?.passcode;
  const merged = { ...saved };
  if (passcode) merged.passcode = passcode;
  return merged;
}

/** The roles for a Thread's domain: its own list, or the default one. */
export function rolesFor(setup, domain) {
  return domain && Object.hasOwn(setup.domains ?? {}, domain) ? setup.domains[domain] : setup.default;
}

/** A role's permission kind for a domain, or null if that role isn't set up there. */
export function permissionIn(setup, role, domain) {
  if (!role) return null;
  return rolesFor(setup, domain).find((r) => r.name === role)?.permission ?? null;
}

/** For the role picker: every role once, grouped by where it applies. */
export function pickableRoles(setup) {
  const seen = new Set();
  const group = (label, list) => {
    const names = list.map((r) => r.name).filter((n) => !seen.has(n) && seen.add(n));
    return names.length ? [{ label, names }] : [];
  };
  return [
    ...group("All domains", setup.default),
    ...Object.entries(setup.domains ?? {}).flatMap(([domain, list]) => group(domain, list)),
  ];
}

/**
 * Save one list from the setup screen. `scope` is "default" or a domain; `rows` is the new
 * list (each row may carry `was`, its name before editing, so a rename is logged as one), or
 * null to make a domain use the default list again. Nothing is saved if any check fails.
 * Returns a new setup; the one passed in isn't changed.
 * @returns {{ setup: object|null, problems: Array<string|{row, problem}> }}
 */
export function saveRoleList(setup, scope, rows, now = new Date()) {
  const label = labelOf(scope);
  const log = (change) => ({ time: now.toISOString(), by: "Setup", change: `${label}: ${change}` });
  if (rows === null) {
    if (scope === "default") return { setup: null, problems: ["The default list can't be removed."] };
    if (!Object.hasOwn(setup.domains ?? {}, scope)) return { setup, problems: [] };
    const domains = { ...setup.domains };
    delete domains[scope];
    return { setup: { ...setup, domains, changes: [...setup.changes, log("uses the default roles again")].slice(-MAX_CHANGES) }, problems: [] };
  }
  const problems = checkRoleList(rows);
  if (problems.length) return { setup: null, problems };

  const list = rows.map((r) => ({ name: r.name.trim(), permission: r.permission }));
  const before = scope === "default" ? setup.default : setup.domains?.[scope];
  const lines = [];
  if (!before) {
    lines.push(log(`has its own roles now: ${list.map((r) => r.name).join(", ")}`));
  } else {
    const kept = new Set();
    rows.forEach((row, i) => {
      const was = before.find((r) => r.name === row.was);
      const { name, permission } = list[i];
      if (!was) return lines.push(log(`added "${name}" (${permission} permission)`));
      kept.add(was.name);
      if (was.name !== name) lines.push(log(`renamed "${was.name}" to "${name}"`));
      if (was.permission !== permission) lines.push(log(`"${name}" now has ${permission} permission`));
    });
    for (const r of before) if (!kept.has(r.name)) lines.push(log(`removed "${r.name}"`));
  }
  const next = { ...setup, domains: { ...setup.domains }, changes: [...setup.changes, ...lines].slice(-MAX_CHANGES) };
  if (scope === "default") next.default = list;
  else next.domains[scope] = list;
  return { setup: next, problems: [] };
}

// ---------- The setup passcode ----------
// Only a salted hash is kept (PBKDF2 with SHA-256, from Web Crypto: in the app's webview and in Node).

const ITERATIONS = 210000;
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

async function derive(passcode, salt) {
  const { subtle } = globalThis.crypto;
  const key = await subtle.importKey("raw", new TextEncoder().encode(passcode), "PBKDF2", false, ["deriveBits"]);
  return hex(await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, key, 256));
}

/** @returns {Promise<{salt: string, hash: string, set: string}>} */
export async function hashPasscode(passcode, now = new Date()) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return { salt: hex(salt), hash: await derive(String(passcode), salt), set: now.toISOString() };
}

/** True only if the passcode matches the stored hash. */
export async function checkPasscode(passcode, stored) {
  if (!passcode || !isObject(stored) || typeof stored.salt !== "string" || typeof stored.hash !== "string") return false;
  const hash = await derive(String(passcode), unhex(stored.salt));
  if (hash.length !== stored.hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ stored.hash.charCodeAt(i);
  return diff === 0;
}

/** A new setup with a new passcode, logged without the passcode itself. */
export async function setPasscode(setup, passcode, now = new Date()) {
  if (String(passcode ?? "").length < 8) throw new Error("The setup passcode needs at least 8 characters.");
  return {
    ...setup,
    passcode: await hashPasscode(passcode, now),
    changes: [...(setup.changes ?? []), { time: now.toISOString(), by: "Setup", change: "Setup passcode changed" }].slice(-MAX_CHANGES),
  };
}
