// signals-setup.js — Start-up of the Signals screen: the roles, the toolbar buttons, and "Check now".
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import * as storage from "./storage.js";
import { checkForSignals, startMonitorTimer } from "./monitor.js";
import { permissionOf, setRoleSetup } from "./threads.js";
import { SIGNALS_CONFIG } from "./config.js";
import { routeAlerts, sendLocalNotification } from "./notify.js";
import { readRoleSetup, pickableRoles, DEFAULT_ROLES } from "./roles.js";
import { openRolesSetup } from "./roles-setup-ui.js";
import { initQuickSearch, addSearchSource } from "./quickSearch.js";
import { sigState } from "./signals-state.js";
import { $, plural, saveSetting } from "./signals-helpers.js";
import { signalsSearchItems, searchHint } from "./signals-nav.js";
import { renderSignals, updateBadge } from "./signals-page.js";
import { markOutline } from "./signals-thread.js";

let schemas, evidenceLibrary;

// ---------- Roles (set up per customer: docs/specs/2026-11-23-roles-per-customer.md) ----------
let roleSetup = readRoleSetup({ default: DEFAULT_ROLES }).setup; // the roles in use
let roleProblems = []; // problems found reading them (shown on the setup screen)

/** The picked role's permission kind for this Thread ("manager", "front-line"), or null. */
export const kindHere = (thread) => permissionOf(sigState.role, thread.domain);

async function loadRoles() {
  try {
    const { raw, problems } = await storage.loadRoleSetup();
    const read = readRoleSetup(raw);
    useRoles(read.setup, [...problems, ...read.problems]);
  } catch (err) {
    useRoles(readRoleSetup({ default: DEFAULT_ROLES }).setup, [`The roles couldn't be loaded (${err?.message ?? err}), so Threadline uses today's two roles.`]);
  }
  if (roleProblems.length) sigState.toast(`The role setup has ${plural(roleProblems.length, "problem")}. Open "Set up roles…" to see them.`);
}

/** Use these roles from now on. A picked role that's no longer set up goes back to "Choose a role…". */
function useRoles(setup, problems) {
  roleSetup = setup;
  roleProblems = problems;
  setRoleSetup(setup);
  if (sigState.role && !pickableRoles(setup).some((g) => g.names.includes(sigState.role))) {
    sigState.role = "";
    saveSetting("signalsRole", "");
    sigState.form = null;
    sigState.editMode = false;
    sigState.causeFormOpen = false;
  }
  const select = $("signals-role");
  select.innerHTML = "";
  select.add(new Option("Choose a role…", ""));
  const groups = pickableRoles(setup);
  for (const group of groups) {
    // One list: plain options. Several (per domain): one group each.
    const parent = groups.length > 1 ? Object.assign(document.createElement("optgroup"), { label: group.label }) : select;
    for (const name of group.names) parent.append(new Option(name, name));
    if (parent !== select) select.append(parent);
  }
  select.value = sigState.role;
}

// ---------- Setup ----------
export async function initSignals({ domainRules, showToast, discuss, openTrace }) {
  sigState.rules = domainRules;
  sigState.toast = showToast;
  sigState.discussInThread = discuss;
  sigState.openTraceIn = openTrace ?? null;
  // The Thread page's outline marks the step being read (the page itself scrolls on a phone).
  for (const el of [$("signals-detail"), $("signals")]) el.addEventListener("scroll", () => requestAnimationFrame(markOutline), { passive: true });
  try {
    evidenceLibrary = await storage.loadEvidenceLibrary();
  } catch {
    evidenceLibrary = []; // no library found: options will say "No library evidence"
  }
  sigState.threads = await storage.listSignalThreads();
  sigState.records = await loadRecords();
  // On a phone-sized window, start on the list rather than inside the first Thread.
  sigState.selectedId = matchMedia("(max-width: 760px)").matches ? null : sigState.threads[0]?.id ?? null;
  sigState.alertState = await storage.loadSignalsState();
  $("signals-digest").onclick = async () => {
    sigState.showingDigest = !sigState.showingDigest;
    renderSignals();
    if (sigState.showingDigest) {
      sigState.alertState.lastDigestAt = new Date().toISOString(); // next digest shows what's new after this
      await storage.saveSignalsState(sigState.alertState);
    }
  };

  // The roles this customer set up (roles.js); the picker reads them.
  await loadRoles();
  $("signals-roles-setup").onclick = () => openRolesSetup({
    setup: roleSetup, problems: roleProblems, domains: Object.keys(sigState.rules ?? {}), showToast: sigState.toast,
    onSave: (next) => {
      useRoles(next, []);
      renderSignals();
    },
  });
  const roleSelect = $("signals-role");
  roleSelect.onchange = () => {
    sigState.role = roleSelect.value;
    saveSetting("signalsRole", sigState.role);
    sigState.form = null;
    sigState.editMode = false;
    sigState.causeFormOpen = false;
    renderSignals();
  };
  $("signals-check").onclick = () => checkNow();
  // Folder buttons. Any failure shows as a message instead of failing silently.
  const safely = (action) => async () => {
    try {
      await action();
    } catch (err) {
      showProgress(`Couldn't do that: ${err?.message ?? err}`, true);
    }
  };
  $("signals-show-incoming").onclick = safely(async () => window.__TAURI__.opener.revealItemInDir(await storage.incomingFolderPath()));
  $("signals-benchmarks").onclick = safely(async () => {
    const files = [
      ...(await storage.copyPackagedToIncoming("data/benchmarks/healthcare")),
      ...(await storage.copyPackagedToIncoming("data/benchmarks/energy")),
    ];
    sigState.toast(`Copied ${files.length} benchmark files to the incoming folder`);
    checkNow();
  });
  $("signals-test-file").onclick = safely(async () => {
    const files = await storage.copyPackagedToIncoming("data/test_incoming");
    sigState.toast(files.length ? `Copied ${files.join(", ")} to the incoming folder. Press Check now.` : "No test file found in the app's data.");
  });
  // Optional automatic checks (config.js; 0 = manual "Check now" only).
  startMonitorTimer(SIGNALS_CONFIG.monitorIntervalMinutes, () => checkNow({ quiet: true }));
  updateBadge();
  // Quick search (⌘K): the Signals views, the Threads and the records they cite.
  initQuickSearch({ hint: searchHint });
  addSearchSource(signalsSearchItems, ["views", "Threads", "records"]);
}

// The processed records. If they can't be read, the page still opens and says what is missing.
async function loadRecords() {
  try {
    return await storage.monitorIO.loadProcessedRecords();
  } catch {
    return [];
  }
}

// ---------- Check now ----------
export async function checkNow({ quiet = false } = {}) {
  if (sigState.busy) return;
  sigState.busy = true;
  showProgress("Checking the incoming folder…");
  renderSignals();
  try {
    // The step schemas are loaded on the first check, not at start-up: the web build has no
    // engine and no schemas, and never runs a check.
    schemas ??= Object.fromEntries(await Promise.all(
      ["pattern", "analysis", "options", "reviewCard"].map(async (n) => [n, await (await fetch(`schemas/${n}.schema.json`)).json()])
    ));
    const summary = await checkForSignals({
      io: storage.monitorIO, rules: sigState.rules, schemas, config: SIGNALS_CONFIG, evidenceLibrary, onProgress: showProgress,
    });
    sigState.threads = await storage.listSignalThreads();
    sigState.records = await loadRecords(); // new records may have arrived
    // Seen again since a decision: listed, then analysed again, so it can be in updated too; it's told once, as seen again.
    const seenAgain = summary.seenAgain ?? [];
    const updated = summary.updated.filter((id) => !seenAgain.includes(id));
    const changed = [...summary.created, ...updated, ...seenAgain];
    const changes = [
      ...summary.created.map((id) => ({ thread: sigState.threads.find((t) => t.id === id), kind: "new" })),
      ...updated.map((id) => ({ thread: sigState.threads.find((t) => t.id === id), kind: "updated" })),
      // Flagged when the new records show a safety-relevant condition (within the daily cap); otherwise the digest.
      ...seenAgain.map((id) => ({ thread: sigState.threads.find((t) => t.id === id), kind: "seen_again", safety: (summary.seenAgainSafety ?? []).includes(id) })),
    ].filter((c) => c.thread);
    const toNotify = routeAlerts(changes, sigState.alertState, SIGNALS_CONFIG.dailyFlagCap);
    for (const c of changes) await storage.saveSignalThread(c.thread); // records flag/digest on the Thread
    await storage.saveSignalsState(sigState.alertState);
    for (const t of toNotify) await sendLocalNotification(t, SIGNALS_CONFIG.recurrenceEvery);
    if (changed.length) sigState.selectedId = changed[0];
    const parts = [];
    if (summary.files.length === 0 && summary.errors.length === 0) parts.push("No new files in the incoming folder");
    else parts.push(`${plural(summary.files.length, "file")} read`, `${plural(summary.created.length, "new Thread")}`, `${updated.length} updated`, ...(seenAgain.length ? [`${seenAgain.length} seen again since a decision`] : []));
    if (!quiet || changed.length) sigState.toast(parts.join(" · "));
    if (summary.errors.length) showProgress(`Couldn't finish everything: ${summary.errors.join("; ")}`, true);
    else showProgress(null);
  } catch (err) {
    showProgress(`Check failed: ${err.message}`, true);
  } finally {
    sigState.busy = false;
    updateBadge();
    renderSignals();
  }
}

function showProgress(message, isError = false) {
  const box = $("signals-progress");
  box.hidden = !message;
  box.textContent = message ?? "";
  box.classList.toggle("is-error", isError);
}
