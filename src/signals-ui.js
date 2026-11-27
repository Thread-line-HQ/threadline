// signals-ui.js — the Signals mode screen (system signals / operational patterns).
//
// Layout: a toolbar (role, Check now, Digest, alert volume), the Thread list on the left,
// and the selected Thread on the right: a header (what it is, and what this role can do),
// then tabs: Summary · Evidence · Map · Options · Detail
// (docs/specs/2026-11-12-signals-redesign.md). Numbers, charts and dates come from
// signalsData.js and signalsFormat.js, worked out by code from the records.
//
// Guardrails in the interface:
//  • Every button records the ROLE that pressed it (never a name). Roles are set up per
//    customer (roles.js); what a role may do follows its permission kind, never its name.
//  • Buttons are only active in the statuses and roles the spec allows; otherwise they're
//    greyed out with a line saying why. The status rules themselves live in threads.js.
//  • Model text is always shown as plain text (textContent), never as HTML.

import * as storage from "./storage.js";
import { checkForSignals, startMonitorTimer } from "./monitor.js";
import {
  current, rejectionCounts, isOpen, permissionOf, setRoleSetup, RELEVANCE_WORDS,
  addCause, markRelevance, undoCorrection, activeCorrections, reopenThread,
  confirmPattern, addContext, doesNotMatch,
  sendForValidation, notARealPattern, requestMoreInformation, recordDecision, startOutcomeReview, closeWithOutcome,
} from "./threads.js";
import { SIGNALS_CONFIG } from "./config.js";
import { routeAlerts, alertVolume, buildDigest, sendLocalNotification } from "./notify.js";
import { confidenceText, byPriority } from "./recurrence.js";
import { whenText, plainTimes, statusLabel } from "./signalsFormat.js";
import { evidenceLines, verificationSummary, removedLines, policyWording, gapLabels, checkRows, meaningRows, flaggedLines, checkSequence } from "./evidenceView.js";
import { contextLine, titleLine, whenTag, updatedNote, statusPill, confidenceMeter, occasionMarks, trustTag, reference, measure, actionButton } from "./signals-parts.js";
import { overviewData } from "./signalsOverview.js";
import { timelineData, driversData, recordDetails } from "./signalsMap.js";
import { markOf, dayOfAction } from "./signalsData.js";
import { readRoleSetup, pickableRoles, DEFAULT_ROLES } from "./roles.js";
import { openRolesSetup } from "./roles-setup-ui.js";
import { icons } from "./icons.js";
import { initQuickSearch, addSearchSource } from "./quickSearch.js";
import { numberTiles, chartData, keyQuotes, recordsThatDontFit, headerActions, historySummary } from "./signalsData.js";
import guideText from "../docs/guide-signals.md?raw"; // the Help view shows the guide as written, so it can't drift

const $ = (id) => document.getElementById(id);
let threads = [];          // all Signals Threads, newest first
let selectedId = null;     // the Thread shown on the right
let role = readSetting("signalsRole", "");
let busy = false;          // a check is running
let form = null;           // an inline form that's open: { threadId, kind }
let showingDigest = false; // the digest panel is open
let alertState = {};       // flags and digest items (signals/state.json)
let mapView = readSetting("signalsMapView", "timeline"); // the Map tab: "timeline" or "drivers" (remembered)
let mapSelected = null;    // the box on the map whose records are shown beside it ("view:key")
let editMode = false;      // the Map tab's Edit mode (stage 5); off whenever the page opens
let causeFormOpen = false; // the "+ Add a cause" form is open
let showOriginal = readSetting("signalsShowOriginal", "false") === "true"; // hide corrections, for this person only
const toggledOccasions = new Set(); // timeline occasions opened or closed by hand (the first starts open)
let records = [];          // processed records: the tiles, chart, quotes and side panel are worked out from these
let view = readSetting("signalsView", "overview"); // "overview" or "threads" (remembered)
// The Thread page is one page, in the order a person decides (THREAD_STEPS); no tabs.
const openOptions = new Set(); // options whose full reasoning is open
let ovFilter = { domain: "", status: "", safety: false, recurring: false, ...readJsonSetting("signalsOverviewFilter") }; // Overview list filters (remembered)
let activityWho = ""; // the Activity view: "" (everyone), "people" or "threadline"
let rules, schemas, evidenceLibrary, toast, discussInThread;

// ---------- Roles (set up per customer: docs/specs/2026-11-23-roles-per-customer.md) ----------
let roleSetup = readRoleSetup({ default: DEFAULT_ROLES }).setup; // the roles in use
let roleProblems = []; // problems found reading them (shown on the setup screen)

/** The picked role's permission kind for this Thread ("manager", "front-line"), or null. */
const kindHere = (thread) => permissionOf(role, thread.domain);

async function loadRoles() {
  try {
    const { raw, problems } = await storage.loadRoleSetup();
    const read = readRoleSetup(raw);
    useRoles(read.setup, [...problems, ...read.problems]);
  } catch (err) {
    useRoles(readRoleSetup({ default: DEFAULT_ROLES }).setup, [`The roles couldn't be loaded (${err?.message ?? err}), so Threadline uses today's two roles.`]);
  }
  if (roleProblems.length) toast(`The role setup has ${plural(roleProblems.length, "problem")}. Open "Set up roles…" to see them.`);
}

/** Use these roles from now on. A picked role that's no longer set up goes back to "Choose a role…". */
function useRoles(setup, problems) {
  roleSetup = setup;
  roleProblems = problems;
  setRoleSetup(setup);
  if (role && !pickableRoles(setup).some((g) => g.names.includes(role))) {
    role = "";
    saveSetting("signalsRole", "");
    form = null;
    editMode = false;
    causeFormOpen = false;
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
  select.value = role;
}

// ---------- Setup ----------
export async function initSignals({ domainRules, showToast, discuss, openTrace }) {
  rules = domainRules;
  toast = showToast;
  discussInThread = discuss;
  openTraceIn = openTrace ?? null;
  // The Thread page's outline marks the step being read (the page itself scrolls on a phone).
  for (const el of [$("signals-detail"), $("signals")]) el.addEventListener("scroll", () => requestAnimationFrame(markOutline), { passive: true });
  try {
    evidenceLibrary = await storage.loadEvidenceLibrary();
  } catch {
    evidenceLibrary = []; // no library found: options will say "No library evidence"
  }
  threads = await storage.listSignalThreads();
  records = await loadRecords();
  // On a phone-sized window, start on the list rather than inside the first Thread.
  selectedId = matchMedia("(max-width: 760px)").matches ? null : threads[0]?.id ?? null;
  alertState = await storage.loadSignalsState();
  $("signals-digest").onclick = async () => {
    showingDigest = !showingDigest;
    renderSignals();
    if (showingDigest) {
      alertState.lastDigestAt = new Date().toISOString(); // next digest shows what's new after this
      await storage.saveSignalsState(alertState);
    }
  };

  // The roles this customer set up (roles.js); the picker reads them.
  await loadRoles();
  $("signals-roles-setup").onclick = () => openRolesSetup({
    setup: roleSetup, problems: roleProblems, domains: Object.keys(rules ?? {}), showToast: toast,
    onSave: (next) => {
      useRoles(next, []);
      renderSignals();
    },
  });
  const roleSelect = $("signals-role");
  roleSelect.onchange = () => {
    role = roleSelect.value;
    saveSetting("signalsRole", role);
    form = null;
    editMode = false;
    causeFormOpen = false;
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
    toast(`Copied ${files.length} benchmark files to the incoming folder`);
    checkNow();
  });
  $("signals-test-file").onclick = safely(async () => {
    const files = await storage.copyPackagedToIncoming("data/test_incoming");
    toast(files.length ? `Copied ${files.join(", ")} to the incoming folder. Press Check now.` : "No test file found in the app's data.");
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
async function checkNow({ quiet = false } = {}) {
  if (busy) return;
  busy = true;
  showProgress("Checking the incoming folder…");
  renderSignals();
  try {
    // The step schemas are loaded on the first check, not at start-up: the web build has no
    // engine and no schemas, and never runs a check.
    schemas ??= Object.fromEntries(await Promise.all(
      ["pattern", "analysis", "options", "reviewCard"].map(async (n) => [n, await (await fetch(`schemas/${n}.schema.json`)).json()])
    ));
    const summary = await checkForSignals({
      io: storage.monitorIO, rules, schemas, config: SIGNALS_CONFIG, evidenceLibrary, onProgress: showProgress,
    });
    threads = await storage.listSignalThreads();
    records = await loadRecords(); // new records may have arrived
    const changed = [...summary.created, ...summary.updated];
    const changes = [
      ...summary.created.map((id) => ({ thread: threads.find((t) => t.id === id), kind: "new" })),
      ...summary.updated.map((id) => ({ thread: threads.find((t) => t.id === id), kind: "updated" })),
    ].filter((c) => c.thread);
    const toNotify = routeAlerts(changes, alertState, SIGNALS_CONFIG.dailyFlagCap);
    for (const c of changes) await storage.saveSignalThread(c.thread); // records flag/digest on the Thread
    await storage.saveSignalsState(alertState);
    for (const t of toNotify) await sendLocalNotification(t, SIGNALS_CONFIG.recurrenceEvery);
    if (changed.length) selectedId = changed[0];
    const parts = [];
    if (summary.files.length === 0 && summary.errors.length === 0) parts.push("No new files in the incoming folder");
    else parts.push(`${plural(summary.files.length, "file")} read`, `${plural(summary.created.length, "new Thread")}`, `${summary.updated.length} updated`);
    if (!quiet || changed.length) toast(parts.join(" · "));
    if (summary.errors.length) showProgress(`Couldn't finish everything: ${summary.errors.join("; ")}`, true);
    else showProgress(null);
  } catch (err) {
    showProgress(`Check failed: ${err.message}`, true);
  } finally {
    busy = false;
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

// ---------- Drawing ----------
export function renderSignals() {
  hideTip(); // the "i" it belonged to is about to be redrawn
  if (tourAt >= 0) queueMicrotask(placeTour); // keep the tour's outline on the redrawn part
  $("signals-check").disabled = busy;
  $("signals-check").textContent = busy ? "Checking…" : "Check now";
  const volume = alertVolume(alertState);
  $("signals-volume").textContent = `This week: ${plural(volume.flags, "flag")} · ${plural(volume.digest, "digest item")}`;
  $("signals-volume").title = "Alert volume: flags raised and digest items in the last 7 days";
  $("signals-digest").classList.toggle("is-active", showingDigest);
  renderViewSwitch();
  renderSideNav();
  // Overview, Activity and Help fill the page; Threads is the list beside the Thread page.
  const fullPage = ["overview", "activity", "help"].includes(view) && !showingDigest;
  $("signals-overview").hidden = !fullPage;
  document.querySelector(".signals-body").hidden = fullPage;
  if (fullPage) {
    ({ overview: renderOverview, activity: renderActivity, help: renderHelp })[view]();
    settleIn($("signals-overview"));
    return;
  }
  // On a phone-sized window the list and the Thread page take turns (styles.css): this says which.
  document.querySelector(".signals-body").classList.toggle("has-selection", showingDigest || threads.some((t) => t.id === selectedId));
  renderList();
  renderTuning();
  renderDetail();
  markOutline();
  settleIn($("signals-detail"));
}

// A light fade, and the content rising in one part after another, when what you're looking at
// changes (another view or another Thread), not on every redraw. styles.css turns it off under
// reduced motion.
let shownKey = null;
function settleIn(box) {
  keepSearchFocus();
  const key = showingDigest ? "digest" : view === "threads" ? `threads:${selectedId ?? ""}` : view;
  if (key === shownKey) return;
  shownKey = key;
  box.classList.remove("tl-view-in");
  void box.offsetWidth; // restart the fade
  box.classList.add("tl-view-in");
  [...box.children].filter((c) => !c.classList.contains("tp-outline")).slice(0, 8).forEach((c, i) => {
    c.style.setProperty("--tl-i", i);
    c.classList.add("tl-rise");
    c.addEventListener("animationend", () => c.classList.remove("tl-rise"), { once: true });
  });
}

function renderList() {
  const list = $("signals-threads");
  list.innerHTML = "";
  if (threads.length === 0) {
    list.append(text("p", "signals-empty",
      "No Threads yet. Add record files to the incoming folder and press Check now, or run the benchmark packs."));
    return;
  }
  // Threads seen on more occasions (10+, 50+, 70+) come first; otherwise newest first.
  for (const t of byPriority(threads, SIGNALS_CONFIG.recurrenceEvery)) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "signals-row" + (t.id === selectedId ? " is-selected" : "");
    const facts = document.createElement("span");
    facts.className = "signals-row-facts";
    facts.append(statusPill(t.status), confidenceMeter(current(t).steps.pattern.confidence), occasionMarks(t.windows.length));
    const yours = yourMove(t);
    if (yours) facts.append(yours);
    const traced = tracedTag(t);
    if (traced) facts.append(traced);
    row.append(contextLine(t.domain, t.location), titleLine(t.pattern_type, "span"), facts, updatedNote(t.updated_at));
    row.onclick = () => openThread(t.id);
    list.append(row);
  }
}

// "Not confirmed" reasons per pattern type, for tuning trigger thresholds later.
function renderTuning() {
  const box = $("signals-tuning");
  box.innerHTML = "";
  const counts = rejectionCounts(threads);
  const types = Object.keys(counts);
  if (types.length === 0) return;
  box.append(text("div", "signals-tuning-title", "Not confirmed, by pattern type"));
  for (const type of types) {
    const c = counts[type];
    const row = text("div", "signals-tuning-row", `${type}: ${c["Doesn't match what I see"]} doesn't match · ${c["Not a real pattern"]} not a real pattern`);
    row.title = c.reasons.join("\n");
    box.append(row);
  }
}

function renderDetail() {
  const detail = $("signals-detail");
  detail.innerHTML = "";
  if (showingDigest) detail.append(renderDigest());
  const thread = threads.find((t) => t.id === selectedId);
  if (!thread) {
    detail.append(text("p", "signals-empty", "Select a Thread to see its summary, evidence, map and options."));
    return;
  }
  // Back to the list: only shown on a phone-sized window, where the list is hidden (styles.css).
  const back = text("button", "text-button tp-back", "‹ All Threads");
  back.type = "button";
  back.onclick = () => {
    selectedId = null;
    form = null;
    mapSelected = null;
    editMode = false;
    causeFormOpen = false;
    renderSignals();
    $("signals").scrollTop = 0;
    $("signals-threads").querySelector(".signals-row")?.focus();
  };
  detail.append(back, renderHeader(thread), renderStepper(thread), renderOutline(), originKey());
  // Each part is labelled with where it comes from (ORIGINS): the AI's draft, the records, code's
  // checks, or people. Nothing appears twice on the page.
  const frontLine = kindHere(thread) === "front-line";
  const parts = {
    happened: [frontLine ? from("draft", renderCard(thread)) : null, from("draft", noticedSection(thread)), from("people", contextNotes(thread)), from("records", tilesSection(thread))],
    real: [from("records", chartAndQuotes(thread)), from("checks", checksSection(thread)), from("draft", policySection(thread)), from("draft", dontFitSection(thread)), traceSection(thread)],
    why: [renderMapSection(thread)],
    options: [from("draft", optionsSection(thread))],
    decide: [actionsPanel(thread, "end")],
    detail: [detailSection(thread)],
  };
  for (const step of THREAD_STEPS) detail.append(stepGroup(step, parts[step.id].filter(Boolean)));
  // While the checking plays (checkingLine), the parts wait; they appear when it finishes.
  if (checking?.threadId === thread.id) for (const el of detail.querySelectorAll(".tp-group, .origin-key")) el.classList.add("tl-pending");
}

// ---------- The Thread page, in the order a person decides ----------
// What happened → Is it real? → Why → What could be done → Decide, then the full detail, folded.
// A slim outline at the top jumps between them and shows where you are.
const THREAD_STEPS = [
  { id: "happened", n: 1, title: "What happened", short: "What happened", about: "The pattern in a sentence, and the key numbers." },
  { id: "real", n: 2, title: "Is it real?", short: "Is it real?", about: "The records behind it, what code checked, the policy, and what doesn't fit." },
  { id: "why", n: 3, title: "Why it happens", short: "Why", about: "When it happened, and what drives it." },
  { id: "options", n: 4, title: "What could be done", short: "Options", about: "Possible approaches, drafted for a person to judge." },
  { id: "decide", n: 5, title: "Decide", short: "Decide", about: "What your role can do now, and who acts next." },
  { id: "detail", n: null, title: "Full detail", short: "Detail", about: "All findings, the system analysis and the history, when you want them." },
];
function stepGroup(step, children) {
  const box = document.createElement("section");
  box.className = `tp-group tp-group-${step.id}`;
  box.id = `tp-step-${step.id}`;
  box.setAttribute("aria-labelledby", `tp-step-${step.id}-title`);
  const head = document.createElement("div");
  head.className = "tp-group-head";
  if (step.n) head.append(text("span", "tp-group-n", String(step.n)));
  const words = document.createElement("div");
  const title = text("h2", "tp-group-title", step.title);
  title.id = `tp-step-${step.id}-title`;
  words.append(title, text("p", "tp-group-about", step.about));
  head.append(words);
  box.append(head, ...children);
  return box;
}
function renderOutline() {
  const nav = document.createElement("nav");
  nav.className = "tp-outline";
  nav.setAttribute("aria-label", "On this page");
  for (const step of THREAD_STEPS) {
    const a = text("a", "tp-outline-link", step.n ? `${step.n} ${step.short}` : step.short);
    a.href = `#tp-step-${step.id}`;
    a.dataset.step = step.id;
    a.onclick = (e) => {
      e.preventDefault();
      showStep(step.id);
    };
    nav.append(a);
  }
  return nav;
}
// Brings one step of the Thread page into view (under the outline) and moves focus to its title.
function showStep(id, smooth = true) {
  const group = document.getElementById(`tp-step-${id}`);
  if (!group) return;
  // Going straight to a later step finishes the checking (it would play out of sight).
  if (checking && id !== THREAD_STEPS[0].id) finishChecking(false);
  group.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  const title = group.querySelector(".tp-group-title");
  title?.setAttribute("tabindex", "-1");
  title?.focus({ preventScroll: true });
}
// The outline marks the step you are reading: the last one whose top has passed the outline.
function markOutline() {
  const nav = document.querySelector(".tp-outline");
  if (!nav) return;
  const line = nav.getBoundingClientRect().bottom + 64; // a group counts once its title is under the outline
  let at = THREAD_STEPS[0].id;
  for (const step of THREAD_STEPS) {
    const g = document.getElementById(`tp-step-${step.id}`);
    if (g && g.getBoundingClientRect().top <= line) at = step.id;
  }
  // At the very bottom, the last step counts as reached even if it is short.
  const scroller = $("signals-detail");
  if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 4 && scroller.scrollTop > 0) at = THREAD_STEPS.at(-1).id;
  for (const a of nav.querySelectorAll(".tp-outline-link")) {
    if (a.dataset.step === at) {
      a.setAttribute("aria-current", "true");
      // On a narrow window the outline scrolls sideways: keep the current step in it.
      if (a.offsetLeft < nav.scrollLeft || a.offsetLeft + a.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = a.offsetLeft - 16;
    } else a.removeAttribute("aria-current");
  }
}
// Where a Thread opens: the step that matters for its stage and this role (a front-line lead
// starts at the top, with the review card; a manager goes to Options once it's validated).
function openingStep(thread) {
  if (kindHere(thread) !== "manager") return null;
  if (thread.status === "Validated pattern") return "options";
  if (["Decision recorded", "Outcome review due"].includes(thread.status)) return "decide";
  return null;
}
// For the Chat's "Open the Thread in Signals" (app.js): the Threads view, on that Thread.
export function showSignalThread(id) {
  if (!threads.some((t) => t.id === id)) return toast("That Thread is no longer in Signals.");
  view = "threads";
  saveSetting("signalsView", view);
  openThread(id);
}
// Opens a Thread from the list or the Overview at the step that matters for it.
function openThread(id) {
  selectedId = id;
  form = null;
  mapSelected = null;
  editMode = false;
  causeFormOpen = false;
  showingDigest = false;
  renderSignals();
  $("signals-detail").scrollTop = 0;
  $("signals").scrollTop = 0; // on a phone-sized window the whole page scrolls
  const thread = threads.find((t) => t.id === id);
  const step = thread && openingStep(thread);
  if (step) showStep(step, false);
  else {
    const title = $("signals-detail").querySelector(".meta-title");
    title?.setAttribute("tabindex", "-1");
    title?.focus({ preventScroll: true });
  }
  markOutline();
}

// ---------- Links with Trace (the conversations; app.js) ----------
// app.js hands over a short summary of each Trace conversation: { id, title, createdAt,
// updatedAt, questions, fromThread, files }. A conversation is about a Thread when it was opened
// from it ("Discuss in a conversation"), and related to one when it uses the same record files
// (matched by name, so only ever a suggestion).
let traces = [];
let openTraceIn = null;
export function setTraces(list) {
  traces = list ?? [];
}
const baseName = (name) => String(name).toLowerCase().replace(/\.[a-z0-9]+$/, "");
function tracesOf(thread) {
  const mine = new Set((thread.files ?? []).map(baseName));
  const started = traces.filter((c) => c.fromThread === thread.id);
  const related = traces.filter((c) => c.fromThread !== thread.id && (c.files ?? []).some((f) => mine.has(baseName(f))));
  return { started, related };
}
/** For Trace: the Signals Threads whose record files a conversation also uses (a suggestion). */
export function relatedThreads(files) {
  const names = new Set((files ?? []).map(baseName));
  return threads.filter((t) => (t.files ?? []).some((f) => names.has(baseName(f))))
    .map((t) => ({ id: t.id, title: `${t.pattern_type} (${t.location})` }));
}
/** For Trace: the role a finding would be saved with (the role chosen in Signals). */
export const signalsRole = () => role;
/**
 * For Trace: "Add a finding to the Thread". The person's own words are saved on the Thread as
 * context from staff (Experiential, with their role), marked with the conversation they came
 * from. Nothing the AI wrote is copied in. threads.js checks the role, as for any context.
 */
export async function addTraceFinding(threadId, words, trace) {
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) throw new Error("That Thread is no longer in Signals.");
  addContext(thread, role, words);
  const from = { id: trace.id, title: trace.title };
  thread.context_notes.at(-1).from_trace = from;
  thread.history.at(-1).from_trace = from;
  await storage.saveSignalThread(thread);
  threads = await storage.listSignalThreads();
  updateBadge();
}
function traceTitle(c) {
  return c.title || "Untitled conversation";
}
// A small "Traced" tag on a Thread someone has looked into in Trace.
function tracedTag(thread) {
  const n = tracesOf(thread).started.length;
  if (!n) return null;
  const tag = text("span", "tag traced-tag", "Traced");
  tag.title = `Looked into in ${plural(n, "Trace conversation")}`;
  return tag;
}
// On the Thread page, at the end of "Is it real?": the conversations about this Thread, ones
// using the same records, and the way to start one.
function traceSection(thread) {
  const { started, related } = tracesOf(thread);
  if (!discussInThread && !started.length && !related.length) return null;
  const row = (c, why) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "trace-row";
    b.append(text("span", "trace-title", traceTitle(c)),
      text("span", "trace-meta", `${why}${plural(c.questions, "question")} asked · last used ${dayOfAction(c.updatedAt) || "—"}`));
    b.onclick = () => openTraceIn?.(c.id);
    b.title = "Open this conversation in Trace";
    return b;
  };
  const parts = [];
  if (started.length) parts.push(...started.map((c) => row(c, "")));
  if (related.length) {
    parts.push(text("div", "card-label", "Using the same records (a suggestion, matched by file name)"));
    parts.push(...related.map((c) => row(c, "")));
  }
  if (!started.length && !related.length) parts.push(text("p", "brief-small", "No conversations about this Thread yet."));
  if (discussInThread) {
    const go = actionButton("Start a conversation in Trace", { onClick: () => discussSignal(thread) });
    go.title = "Open these records in a Trace conversation, with citations and Find gaps";
    const foot = document.createElement("div");
    foot.className = "card-actions";
    foot.append(go);
    parts.push(foot);
  }
  return section("tp-traces", "Looked into in Trace",
    "Conversations in Trace about this Thread's records. Their answers cite the exact passages. What you find there, you can bring back here as context, in your own words.",
    ...parts);
}

// "Needs your review": a small blue tag on a Thread this role can act on now (signalsData.js decides).
function yourMove(thread) {
  // Only the main move counts (send, confirm, choose…); adding context is always open, so it doesn't.
  if (!thread || !headerActions(thread, role).actions.some((a) => a.primary)) return null;
  const tag = text("span", "tag your-move-tag", "Needs your review");
  tag.title = `Someone with the ${role} role can act on this Thread now.`;
  return tag;
}

// ---------- Showing the checking (design update, phase 4) ----------
// The first time a Thread's latest run is opened, the checks code ran on it play as up to three
// short steps over about 1.5 seconds, then the page's parts appear. Afterwards a one-line summary
// stays under the title. Every number comes from checkSequence (evidenceView.js), the saved run's
// own check results. Skip finishes it; a redraw resumes it; under reduced motion it never plays.
const CHECK_STEP_MS = 480;
let checking = null; // { key, threadId, step, steps, timers } while it plays
const checksShown = new Set(readJsonList("signalsChecksShown"));
const checkKey = (thread) => `${thread.id}@${current(thread)?.time ?? ""}`;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function markChecksShown(key) {
  checksShown.add(key);
  saveSetting("signalsChecksShown", JSON.stringify([...checksShown].slice(-200)));
}
// For the Thread being drawn: starts the sequence the first time, or keeps it where it was.
function checkingFor(thread) {
  if (checking && checking.threadId !== thread.id) stopChecking();
  const plan = checkSequence(current(thread).meta?.verification);
  const key = checkKey(thread);
  if (!checking && plan && !checksShown.has(key)) {
    if (reducedMotion()) markChecksShown(key);
    else {
      checking = { key, threadId: thread.id, step: 0, steps: plan.steps, timers: [] };
      plan.steps.forEach((_, i) => { if (i) checking.timers.push(setTimeout(() => advanceChecking(i), i * CHECK_STEP_MS)); });
      checking.timers.push(setTimeout(() => finishChecking(false), plan.steps.length * CHECK_STEP_MS + 120));
      announce(plan.steps[0].doing);
    }
  }
  return plan;
}
function stopChecking() {
  checking?.timers.forEach(clearTimeout);
  checking = null;
}
function advanceChecking(i) {
  if (!checking) return;
  checking.step = i;
  const box = document.querySelector(".tl-checking");
  box?.querySelectorAll(".tl-checking-step").forEach((li, n) => paintCheckStep(li, n));
  announce(`${checking.steps[i - 1].done}. ${checking.steps[i].doing}`);
}
// Ends it: the steps give way to the summary and the page's parts appear. Counts as shown only if
// the Thread was on screen to see it (it plays again if you'd already gone to another view).
function finishChecking(focus) {
  if (!checking) return;
  const { key } = checking;
  stopChecking();
  const box = document.querySelector(".tl-checking");
  if (!box?.getClientRects().length) return;
  markChecksShown(key);
  box.remove();
  const summary = document.querySelector(".tl-check-summary");
  summary.hidden = false;
  announce(summary.querySelector(".tl-check-summary-words").textContent);
  [...document.querySelectorAll("#signals-detail .tl-pending")].forEach((el, i) => {
    el.classList.remove("tl-pending");
    el.style.setProperty("--tl-i", Math.min(i, 6));
    el.classList.add("tl-rise");
    el.addEventListener("animationend", () => el.classList.remove("tl-rise"), { once: true });
  });
  if (focus) summary.focus({ preventScroll: true });
}
function paintCheckStep(li, i) {
  const state = i < checking.step ? "done" : i === checking.step ? "on" : "next";
  li.className = `tl-checking-step is-${state}`;
  li.querySelector(".tl-checking-mark").innerHTML = state === "done" ? icons.circleCheck(18) : ""; // our own SVG
  li.querySelector(".tl-checking-words").textContent = state === "done" ? checking.steps[i].done : checking.steps[i].doing;
}
// Steps and results are read out politely, from one live region that redraws never replace.
function announce(words) {
  let live = document.getElementById("tl-checking-live");
  if (!live) {
    live = text("span", "tl-visually-hidden", "");
    live.id = "tl-checking-live";
    live.setAttribute("aria-live", "polite");
    document.body.append(live);
  }
  live.textContent = words;
}
// Under the title: the steps while they play, then (and every time after) the one-line summary.
function checkingLine(thread) {
  const plan = checkingFor(thread);
  const summary = document.createElement("p");
  summary.className = "tl-check-summary";
  summary.tabIndex = -1;
  if (!plan) {
    summary.append(text("span", "tl-check-summary-words", verificationSummary(undefined)));
    return [summary];
  }
  const mark = document.createElement("span");
  mark.className = "tl-check-summary-mark";
  mark.innerHTML = icons.circleCheck(16); // our own SVG
  const more = text("button", "text-button tl-check-summary-more", "What was checked ›");
  more.type = "button";
  more.onclick = () => {
    showStep("real");
    requestAnimationFrame(() => $("signals-detail").querySelector(".tp-checks")?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" }));
  };
  summary.append(mark, text("span", "tl-check-summary-words", `${plan.summary}.`), more);
  if (checking?.threadId !== thread.id) return [summary];
  summary.hidden = true;
  const box = document.createElement("div");
  box.className = "tl-checking";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Checking this Thread against its records");
  const ol = document.createElement("ol");
  ol.className = "tl-checking-steps";
  checking.steps.forEach((_, i) => {
    const li = document.createElement("li");
    const stepMark = document.createElement("span");
    stepMark.className = "tl-checking-mark";
    stepMark.setAttribute("aria-hidden", "true");
    li.append(stepMark, text("span", "tl-checking-words", ""));
    paintCheckStep(li, i);
    ol.append(li);
  });
  const skip = actionButton("Skip", { onClick: () => finishChecking(true) });
  skip.classList.add("tl-quiet", "tl-checking-skip");
  box.append(ol, skip);
  return [box, summary];
}

// ---------- Thread header: what it is on the left, what this role can do on the right ----------
function renderHeader(thread) {
  const run = current(thread);
  const head = document.createElement("header");
  head.className = "signals-detail-head";
  const about = document.createElement("div");
  about.className = "tp-about";
  const facts = document.createElement("div");
  facts.className = "signals-facts";
  const status = statusPill(thread.status);
  status.title = ["Inferred", "Flagged"].includes(thread.status) ? "Threadline drafted this; a manager decides what happens next." : "Set by a person, with their role. Threadline never moves a Thread past Flagged.";
  facts.append(
    status,
    withHelp(confidenceMeter(run.steps.pattern.confidence), "How sure Threadline is that the pattern is real. Medium: two kinds of records agree on one occasion. High needs agreement on more than one."),
    withHelp(occasionMarks(thread.windows.length), "How many times the pattern has happened. Raises priority; never changes confidence."),
  );
  if (thread.outcome_review_due && ["Decision recorded", "Outcome review due"].includes(thread.status)) facts.append(text("span", "tag needs-soon-tag", `Outcome review due ${whenText(thread.outcome_review_due)}`));
  const foot = document.createElement("div");
  foot.className = "signals-facts";
  foot.append(updatedNote(thread.updated_at), reference(thread.id));
  about.append(contextLine(thread.domain, thread.location), titleLine(thread.pattern_type), ...checkingLine(thread), whenTags(thread.windows), facts, foot);

  head.append(about, actionsPanel(thread, "top"));

  if (thread.decision) {
    head.append(text("div", "brief-decision", `Decision recorded: ${thread.decision.option_title}${thread.decision.was_recommended ? " (the recommendation)" : ""} · ${thread.decision.role} · ${whenText(thread.decision.date.slice(0, 10))}. Nothing is applied by Threadline; carrying it out is up to the team.`));
    if (["Decision recorded", "Outcome review due"].includes(thread.status)) head.append(text("p", "brief-small", `Revisit or stop if: ${thread.decision.revisit_or_stop_if || "not stated"}`));
  }
  for (const e of thread.earlier_decisions ?? []) {
    head.append(text("p", "brief-small", `Before it was reopened (${e.reopened.role}, ${dayOfAction(e.reopened.time)}): ${e.decision ? `decision ${e.decision.option_title}` : "no decision"}${e.outcome ? `; outcome ${e.outcome.helped}` : ""}. Why reopened: ${e.reopened.reason}`));
  }
  if (thread.outcome) head.append(text("div", "brief-decision", `Outcome: ${thread.outcome.helped}. ${thread.outcome.what_happened} (${thread.outcome.role}, ${whenText(thread.outcome.date.slice(0, 10))})`));
  return head;
}

// The current role's actions (signalsData.js decides which; threads.js still checks each press).
// Shown twice on the page: under the title ("top") and as the Decide step ("end"). A form opens
// inside the panel whose button opened it, right under that button.
function actionsPanel(thread, at) {
  const side = document.createElement("div");
  side.className = `tp-actions tp-actions-${at}`;
  const { actions, note } = headerActions(thread, role);
  const opts = current(thread).steps.options;
  const press = {
    send: () => act(thread, () => sendForValidation(thread, role), "Sent for front-line validation"),
    accept: () => act(thread, () => recordDecision(thread, role, opts.recommendation.leading_option_id), "Decision recorded (nothing is applied automatically)"),
    review: () => act(thread, () => startOutcomeReview(thread, role), "Outcome review started"),
    confirm: () => act(thread, () => confirmPattern(thread, role), "Pattern confirmed"),
    choose: () => openForm(thread, "choose", at),
    outcome: () => openForm(thread, "outcome", at),
    info: () => openForm(thread, "info", at),
    notreal: () => openForm(thread, "notreal", at),
    context: () => openForm(thread, "context", at),
    mismatch: () => openForm(thread, "mismatch", at),
    reopen: () => openForm(thread, "reopen", at),
  };
  // The people's part of the page, kept apart from the Thread's facts. Tinted blue only when
  // this role can act now ("needs your review"); plain, with the reason, when it's another role's turn.
  if (actions.length || note) {
    const mine = actions.some((a) => a.primary);
    side.classList.add(mine ? "is-your-move" : "is-waiting");
    // A closed or not-confirmed Thread is nobody's turn: say what it is, not "not your turn yet".
    const waiting = isOpen(thread) ? "Not your turn yet" : thread.status;
    side.append(text("div", "tp-actions-label", mine ? `Needs your review, as ${role}`
      : actions.length ? `${waiting}. As ${role}, you can still:` : `${waiting}, as ${role}`));
  }
  if (actions.length) {
    const row = document.createElement("div");
    row.className = "card-actions";
    for (const a of actions) row.append(actionButton(a.label, { primary: a.primary, onClick: press[a.id] }));
    side.append(row);
  }
  if (note) side.append(text("p", "card-why-disabled", note));
  if (!actions.length && !note) side.append(text("p", "card-why-disabled", nextStep(thread)));
  if (form?.threadId === thread.id && (form.at ?? "top") === at) {
    const box = renderOpenForm(thread);
    if (box) side.append(box);
  }
  return side;
}

// ---------- Where the Thread is in its life, and who acts next ----------
// Display only: the order of the statuses and who usually acts. threads.js still decides which
// moves are allowed and checks each button press. "Not confirmed" is a side exit, not a step.
const STEPS = ["Flagged", "Under review", "Validated pattern", "Decision recorded", "Outcome review due", "Closed"];
function nextStep(thread) {
  const due = thread.outcome_review_due ? ` (review date ${whenText(thread.outcome_review_due)})` : "";
  return {
    "Inferred": "Next: someone with manager permission sends this for front-line validation, or sets it aside.",
    "Flagged": "Next: someone with manager permission sends this for front-line validation, or sets it aside.",
    "Under review": "Next: a front-line lead confirms the pattern, or says it doesn't match what they see.",
    "Validated pattern": "Next: someone with manager permission chooses an approach. Nothing is applied automatically.",
    "Decision recorded": `Next: someone with manager permission starts the outcome review${due}.`,
    "Outcome review due": "Next: someone with manager permission records what happened and whether it helped.",
    "Closed": "Closed with its outcome recorded. Someone with manager permission can reopen it.",
    "Not confirmed": "Set aside as not confirmed. Someone with manager permission can reopen it.",
  }[thread.status] ?? "";
}
function renderStepper(thread) {
  const box = document.createElement("section");
  box.className = "tp-stepper";
  box.setAttribute("aria-label", "Where this Thread is");
  const steps = STEPS.map((s, i) => (i === 0 && thread.status === "Inferred" ? "Inferred" : s));
  const at = steps.indexOf(thread.status);
  const off = thread.status === "Not confirmed";
  const ol = document.createElement("ol");
  ol.className = "tp-steps";
  steps.forEach((name, i) => {
    const li = document.createElement("li");
    li.className = `tp-step${i < at ? " is-done" : ""}${i === at ? " is-current" : ""}`;
    if (i === at) li.setAttribute("aria-current", "step");
    li.append(text("span", "tp-step-mark", i < at ? "✓" : String(i + 1)), text("span", "tp-step-name", name));
    ol.append(li);
  });
  const foot = document.createElement("div");
  foot.className = "tp-stepper-foot";
  const exit = text("span", `tp-step-exit${off ? " is-current" : ""}`, "Side exit: Not confirmed");
  if (off) exit.setAttribute("aria-current", "step");
  foot.append(text("p", "tp-next", nextStep(thread)), exit);
  box.append(ol, foot);
  return box;
}

// The form a header button opened, shown in place under the tabs (no pop-up windows).
function renderOpenForm(thread) {
  if (form?.threadId !== thread.id) return null;
  const forms = {
    context: () => inlineForm({
      label: "What context should reviewers know? (It will be saved as Experiential, with your role.)", multiline: true, submit: "Save context",
      onSubmit: (value) => act(thread, () => addContext(thread, role, value), "Context added"),
    }),
    mismatch: () => inlineForm({
      label: "In one line: what doesn't match what you see on shift?", submit: "Submit",
      onSubmit: (value) => act(thread, () => doesNotMatch(thread, role, value), "Marked as not confirmed"),
    }),
    info: () => inlineForm({ label: "What information would help?", submit: "Add request",
      onSubmit: (v) => act(thread, () => requestMoreInformation(thread, role, v), "Request added") }),
    notreal: () => inlineForm({ label: "Why isn't this a real pattern? (Saved to help tune the trigger.)", submit: "Mark not confirmed",
      onSubmit: (v) => act(thread, () => notARealPattern(thread, role, v), "Marked as not a real pattern") }),
    reopen: () => inlineForm({ label: "Why reopen this Thread? It goes back to Under review for a front-line lead to look at again. The earlier decision and outcome are kept.", submit: "Reopen Thread",
      onSubmit: (v) => act(thread, () => reopenThread(thread, role, v), "Thread reopened: back to Under review") }),
    choose: () => chooseOptionForm(thread),
    outcome: () => outcomeForm(thread),
  };
  const box = forms[form.kind]?.();
  if (box) box.classList.add("tp-form");
  return box ?? null;
}

// ---------- The pieces of the Thread page ----------
// A small "i" button with a one-line explanation. Tap or click opens it (and again closes it);
// with a mouse, resting on it opens it too. Escape, a tap elsewhere, or scrolling closes it.
// The explanation sits in one pop-over on the page, kept inside the window, so it is never cut
// off at the edge of a card or the screen.
let tipFor = null; // the "i" whose explanation is open
let tipPinned = false; // opened by a click or tap (stays open), not just by resting the mouse on it
function helpDot(words) {
  const dot = text("button", "help", "i");
  dot.type = "button";
  dot.dataset.tip = words;
  dot.setAttribute("aria-label", `About this: ${words}`);
  dot.setAttribute("aria-expanded", "false");
  dot.onclick = (e) => {
    e.stopPropagation(); // a tap on the "i" never also opens the card it sits on
    if (tipFor === dot && tipPinned) hideTip();
    else showTip(dot, true);
  };
  dot.onpointerenter = (e) => { if (!tipPinned && e.pointerType === "mouse") showTip(dot, false); };
  dot.onpointerleave = (e) => { if (!tipPinned && tipFor === dot && e.pointerType === "mouse") hideTip(); };
  return dot;
}
function tipBox() {
  let box = document.getElementById("signals-tip");
  if (!box) {
    box = Object.assign(document.createElement("div"), { id: "signals-tip", className: "help-pop", hidden: true });
    box.setAttribute("role", "tooltip");
    document.body.append(box);
    document.addEventListener("click", (e) => { if (tipFor && !box.contains(e.target)) hideTip(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && tipFor) { const dot = tipFor; hideTip(); dot.focus(); } });
    addEventListener("resize", () => hideTip());
    document.addEventListener("scroll", () => { if (!tipPinned) hideTip(); else placeTip(); }, true);
  }
  return box;
}
function showTip(dot, pinned) {
  const box = tipBox();
  if (tipFor && tipFor !== dot) tipFor.setAttribute("aria-expanded", "false");
  tipFor = dot;
  tipPinned = pinned;
  box.textContent = dot.dataset.tip;
  box.hidden = false;
  dot.setAttribute("aria-expanded", "true");
  dot.setAttribute("aria-describedby", "signals-tip");
  placeTip();
}
function placeTip() {
  const box = document.getElementById("signals-tip");
  if (!box || !tipFor) return;
  if (!tipFor.isConnected) return hideTip();
  const r = tipFor.getBoundingClientRect();
  const margin = 8;
  const width = Math.min(280, innerWidth - margin * 2);
  box.style.width = `${width}px`;
  const left = Math.min(Math.max(margin, r.left + r.width / 2 - width / 2), innerWidth - width - margin);
  const below = r.bottom + 8;
  const top = below + box.offsetHeight > innerHeight - margin ? Math.max(margin, r.top - 8 - box.offsetHeight) : below;
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
}
function hideTip() {
  const box = document.getElementById("signals-tip");
  if (box) box.hidden = true;
  if (tipFor) {
    tipFor.setAttribute("aria-expanded", "false");
    tipFor.removeAttribute("aria-describedby");
  }
  tipFor = null;
  tipPinned = false;
}
function withHelp(node, words) {
  const wrap = document.createElement("span");
  wrap.className = "tp-with-help";
  wrap.append(node, helpDot(words));
  return wrap;
}
// Where a part of the screen comes from, so a reader can tell the AI's wording from the records
// and from what people did. Shown as a small label beside the heading and a coloured edge.
const ORIGINS = {
  draft: ["Threadline's draft", "Worded by Threadline's AI and checked by code against the records. A person judges it."],
  records: ["From the records", "Counted or quoted by code, straight from the record files. No AI wording."],
  checks: ["Checked by code", "Code compared what the AI wrote with the records. No AI judgement."],
  people: ["From people", "Added or decided by a person, shown by their role."],
};
function originLabel(kind) {
  const [label, about] = ORIGINS[kind];
  const chip = text("span", `origin origin-${kind}`, label);
  chip.title = about;
  return chip;
}
// Marks a part with where it comes from: a label after its first heading (or above it, for the
// number tiles), and data-origin for the coloured edge.
function from(kind, box) {
  if (!box) return box;
  const inner = box.matches(".tp-section, .tp-tiles, .review-card") ? box : box.querySelector(".tp-section");
  if (!inner) return box;
  inner.dataset.origin = kind;
  // The last heading: in the chart-and-quotes card that is the quotes' heading, at the top right.
  const head = [...inner.querySelectorAll(".tp-heading, .card-kicker")].pop();
  if (inner.matches(".tp-tiles")) inner.prepend(Object.assign(document.createElement("div"), { className: "origin-row" }));
  (inner.querySelector(":scope > .origin-row") ?? head ?? inner).append(originLabel(kind));
  return box;
}
// A one-line key under the Thread tabs.
function originKey() {
  const key = document.createElement("p");
  key.className = "origin-key";
  key.append(text("span", "", "Each part says where it comes from:"), ...Object.keys(ORIGINS).map(originLabel));
  return key;
}
function section(className, heading, help, ...children) {
  const box = document.createElement("section");
  box.className = `tp-section ${className}`;
  if (heading) {
    const h = text("h3", "tp-heading", heading);
    if (help) h.append(helpDot(help));
    box.append(h);
  }
  box.append(...children.filter(Boolean));
  return box;
}

// The tappable part of a tile: the whole tile responds (styles.css stretches the button over
// it), while its "i" stays a separate button on top. A short line says where it goes.
function tileButton(content, words, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tile-go";
  b.append(content, text("span", "tile-go-words", `${words} ›`));
  b.onclick = onClick;
  return b;
}
// Brings one part of the Thread page into view (a CSS selector, or the title of one of the
// Full detail rows, which is opened).
function goToPart(target) {
  const detail = $("signals-detail");
  let el = null;
  if (target?.startsWith(".")) el = detail.querySelector(target);
  else if (target) {
    el = [...detail.querySelectorAll("details.tp-row")].find((d) => d.querySelector("summary")?.firstChild?.textContent === target);
    if (el) el.open = true;
  }
  if (!el) return;
  el.scrollIntoView({ block: "start", behavior: "smooth" });
  el.querySelector("summary")?.focus({ preventScroll: true });
}

// "What Threadline noticed": the checked pattern statement, labelled as a draft.
function noticedSection(thread) {
  const run = current(thread);
  return section("tp-noticed", "What Threadline noticed", "A draft summary for you to judge. It only uses facts from the cited records.",
    text("p", "tp-statement", plainTimes(run.steps.pattern.pattern_statement)),
    text("p", "brief-small", `A draft for you to judge. ${verificationSummary(run.meta?.verification)}`));
}

// Four number tiles, each worked out by code from the records (signalsData.js).
function tilesSection(thread) {
  const grid = document.createElement("section");
  grid.className = "tp-tiles";
  for (const t of numberTiles(thread, records, rules)) {
    const tile = document.createElement("div");
    tile.className = "tp-tile";
    const label = text("div", "meta-context", t.label);
    label.append(helpDot(t.help));
    // Each tile opens where its number comes from: the hourly chart, the map, or the findings.
    const go = t.label === "Occasions" ? { words: "See when on the map", run: () => goToPart(".tm") }
      : t.label === "Evidence" ? { words: "See every finding", run: () => goToPart("All findings") }
      : { words: "See it hour by hour", run: () => goToPart(".tp-chart") };
    tile.append(label, tileButton(measure(t.value, t.unit, t.under), go.words, go.run));
    grid.append(tile);
  }
  return grid;
}

const BAR_HEIGHT = 124; // pixels for the tallest bar

// The chart (bars by hour, trigger line, darker where every trigger was crossed) and the key quotes.
function chartAndQuotes(thread) {
  const chart = chartData(thread, records, rules);
  const box = document.createElement("section");
  box.className = "tp-section tp-evidence";

  const left = document.createElement("div");
  left.className = "tp-chart";
  if (chart.occasions.length === 0) {
    left.append(text("h3", "tp-heading", "Flow data by hour"), text("p", "brief-small", "The flow records for this chart weren't found in the processed folder."));
  } else {
    const head = document.createElement("div");
    head.className = "tp-chart-head";
    const h = text("h3", "tp-heading", chart.title);
    h.append(helpDot("Each bar is one hour of flow data. Darker bars crossed every trigger."));
    head.append(h, text("span", "tp-chart-key", chart.trigger.text));
    const groups = document.createElement("div");
    groups.className = "tp-chart-groups";
    for (const o of chart.occasions) {
      const group = document.createElement("div");
      group.className = "tp-chart-group";
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", `${o.day}: ${o.hours.map((x) => `${x.label} ${x.value}${x.crossed ? " (crossed)" : ""}`).join(", ")}`);
      const plot = document.createElement("div");
      plot.className = "tp-chart-plot";
      const line = document.createElement("div");
      line.className = "tp-chart-line";
      line.style.bottom = `${Math.round((chart.trigger.value / chart.max) * BAR_HEIGHT)}px`;
      plot.append(line);
      const axis = document.createElement("div");
      axis.className = "tp-chart-axis";
      for (const x of o.hours) {
        // Each bar opens that hour's record underneath the chart (works by tap as well as mouse).
        const col = document.createElement("button");
        col.type = "button";
        col.className = "tp-chart-col";
        col.setAttribute("aria-label", `${o.day}, ${x.label}: ${x.value}${x.crossed ? ", crossed every trigger" : ""}. Show the record.`);
        col.setAttribute("aria-pressed", "false");
        const bar = document.createElement("div");
        bar.className = `tp-chart-bar${x.crossed ? " is-crossed" : ""}`;
        bar.style.height = `${Math.max(2, Math.round((x.value / chart.max) * BAR_HEIGHT))}px`;
        col.append(text("span", "tp-chart-value", String(x.value)), bar);
        col.onclick = () => showHour(left, col, thread, o.day, x, chart);
        plot.append(col);
        const tick = document.createElement("div");
        tick.className = "tp-chart-tick";
        tick.append(text("span", "tp-chart-hour", x.label), ...x.others.map((v) => text("span", "tp-chart-other", v)));
        axis.append(tick);
      }
      group.append(text("div", "tp-chart-day", o.day), plot, axis);
      groups.append(group);
    }
    const pick = document.createElement("div");
    pick.className = "tp-chart-pick";
    pick.setAttribute("aria-live", "polite");
    pick.append(text("p", "brief-small", "Tap or click a bar to see that hour's record."));
    left.append(head, groups, pick, text("p", "brief-small", chart.note));
  }

  const right = document.createElement("div");
  right.className = "tp-quotes";
  const qh = text("h3", "tp-heading", "In the records' own words");
  qh.append(helpDot("Exact quotes. Code checked that each appears word for word in its record."));
  right.append(qh);
  const quotes = keyQuotes(thread, records, rules);
  if (quotes.length === 0) right.append(text("p", "brief-small", "No verified quotes from incident or complaint records."));
  for (const q of quotes) {
    const card = document.createElement("div");
    card.className = "tp-quote";
    const top = document.createElement("div");
    top.className = "tp-quote-top";
    top.append(text("span", "tp-quote-kind", q.kind), text("span", "tp-quote-when", q.when));
    // Both tags: Safety-relevant says what kind of record it is, the trust label how it is known.
    // (Showing only the first made the incident read "Observed" here but not elsewhere.)
    if (q.safety) {
      const tag = text("span", "tag tag-inferred", "Safety-relevant");
      tag.title = "The kind of record: it matches a safety condition in the domain rules, checked by code. The tag beside it is how the finding is known.";
      top.append(tag);
    }
    top.append(trustTag(q.trust_label));
    // The card opens the whole record the quote came from (the button is the same action, for the keyboard).
    const more = text("button", "text-button tp-quote-more", "Show the full record ›");
    more.type = "button";
    more.setAttribute("aria-expanded", "false");
    const full = document.createElement("div");
    full.className = "tp-quote-full";
    full.hidden = true;
    const toggle = () => {
      if (!full.childElementCount) {
        const [r] = recordDetails([q.source_id], thread, records, rules);
        if (r?.title) full.append(text("div", "tp-card-title", r.title));
        full.append(text("p", "", r?.text || "The record has no other words."));
      }
      full.hidden = !full.hidden;
      more.setAttribute("aria-expanded", String(!full.hidden));
      more.textContent = full.hidden ? "Show the full record ›" : "Hide the full record";
    };
    more.onclick = toggle;
    card.classList.add("is-openable");
    card.onclick = (e) => { if (!e.target.closest("button, a") && !getSelection()?.toString()) toggle(); };
    card.append(top, text("p", "tp-quote-words", `“${q.quote}”`), reference(`${q.source_id} · quote verified`), full, more);
    right.append(card);
  }
  box.append(left, right);
  return box;
}

// One hour of the chart, opened: the record's own values under the chart.
function showHour(left, col, thread, day, x, chart) {
  for (const other of left.querySelectorAll(".tp-chart-col[aria-pressed=\"true\"]")) other.setAttribute("aria-pressed", "false");
  col.setAttribute("aria-pressed", "true");
  const pick = left.querySelector(".tp-chart-pick");
  pick.innerHTML = "";
  const [r] = recordDetails([x.source_id], thread, records, rules);
  pick.append(text("div", "tp-chart-pick-title", `${day}, ${x.label}: ${x.crossed ? "crossed every trigger" : "didn't cross every trigger"}`));
  const list = document.createElement("dl");
  list.className = "tp-chart-pick-values";
  for (const v of r?.values ?? []) list.append(text("dt", "", v.label), text("dd", "", v.text));
  pick.append(list, reference(x.source_id));
}

// What the code checked, at a glance: one row per kind of check (evidenceView.js), the full
// summary sentence, and everything removed or replaced, always open (never folded away).
function checksSection(thread) {
  const meta = current(thread).meta;
  const v = meta?.verification;
  const checked = checkRows(v);
  const rows = checked && [...checked, ...meaningRows(meta?.meaning)];
  const removed = removedLines(v);
  const flagged = flaggedLines(meta?.meaning);
  const box = section("tp-checks", "What was checked", "Code checked what the AI wrote against the records before anyone saw it. Anything that failed was removed or replaced; wording that may claim more than the records show was flagged. Both are listed here.");
  if (rows) {
    const table = document.createElement("dl");
    table.className = "tp-check-rows";
    for (const r of rows) {
      const value = document.createElement("dd");
      if (!r.plain) value.append(text("span", r.complete ? "tp-check-ok" : "tp-check-short", r.complete ? "✓" : "●"));
      value.append(text("span", "tp-check-value", r.value));
      if (!r.complete && r.missing) value.append(text("span", "tp-check-note", `${r.missing} removed or replaced, listed below`));
      else if (!r.complete) value.append(text("span", "tp-check-note", "listed below"));
      table.append(text("dt", "", r.label), value);
    }
    box.append(table);
  }
  box.append(text("p", "brief-small", verificationSummary(v)));
  if (flagged.length) {
    const flags = document.createElement("div");
    flags.className = "tp-removed tp-flagged";
    flags.append(text("div", "card-label", "Flagged, kept as written (people decide)"), list(flagged));
    box.append(flags);
  }
  const gone = document.createElement("div");
  gone.className = "tp-removed";
  gone.append(text("div", "card-label", "Removed or replaced as unverified"));
  gone.append(removed.length ? list(removed) : text("p", "brief-small", v ? "Nothing was removed or replaced." : "Recorded before findings were checked, so nothing is listed."));
  box.append(gone);
  return box;
}

// Policy and practice, side by side.
function policySection(thread) {
  const run = current(thread);
  const gap = run.steps.analysis.policy_practice_gap;
  const trust = gapLabels(gap, run.meta?.verification);
  const side = (label, words, ...rest) => {
    const card = document.createElement("div");
    card.className = "tp-card";
    const top = document.createElement("div");
    top.append(trustTag(label));
    card.append(top, text("p", "", words), ...rest.filter(Boolean));
    return card;
  };
  const wording = policyWording(gap);
  const verified = run.meta?.verification?.policy_quote === "verified";
  const row = document.createElement("div");
  row.className = "tp-pair";
  row.append(
    side(trust.expects, gap.what_policy_expects, wording ? text("p", "brief-proof", wording) : null,
      gap.policy_source_id ? reference(`${gap.policy_source_id}${wording && verified ? " · wording verified" : ""}`) : null),
    side(trust.suggests, gap.what_records_suggest),
  );
  return section("", "Policy and practice", "What the policy expects, beside what the records show happened.", row, trust.note ? text("p", "brief-small", trust.note) : null);
}

// Records the draft listed as not fitting: the record's own title, words and time, never a bare ID.
function dontFitSection(thread) {
  const rows = recordsThatDontFit(thread, records);
  const grid = document.createElement("div");
  grid.className = "tp-pair";
  for (const r of rows) {
    const card = document.createElement("div");
    card.className = "tp-card";
    const top = document.createElement("div");
    top.className = "tp-quote-top";
    const tag = text("span", r.mark ? "tag tag-experiential" : "tag", r.tag);
    tag.title = r.mark ? "A person's mark (staff input), not Threadline's." : "Threadline's draft listed this record as not fitting the pattern. Code can't tell which way a record points, so it doesn't say.";
    top.append(tag);
    if (r.source_id) top.append(reference(r.source_id));
    card.append(top);
    if (r.title) card.append(text("div", "tp-card-title", r.title));
    if (r.text) card.append(text("p", "", r.text));
    if (r.kind || r.when) card.append(text("p", "brief-small", [r.kind, r.when].filter(Boolean).join(" · ")));
    if (r.note) card.append(text("p", "brief-small", `Draft note: ${r.note}`));
    if (r.mark) card.append(text("p", "brief-small", `${r.mark.by}. Why: ${r.mark.reason}`));
    grid.append(card);
  }
  return section("", "Records that don't fit, or may not matter", "Records Threadline saw but did not count as support.",
    rows.length ? grid : text("p", "brief-small", "The draft listed no records as not fitting."));
}

// Options: cards in a row on a light purple panel; the recommended one outlined in purple.
function optionsSection(thread) {
  const { evidence, options } = current(thread).steps;
  const rec = options.recommendation;
  const leading = options.options.find((o) => o.option_id === rec.leading_option_id);
  const ordered = [...(leading ? [leading] : []), ...options.options.filter((o) => o !== leading)];
  const row = document.createElement("div");
  row.className = "tp-options";
  for (const o of ordered) {
    const card = document.createElement("div");
    card.className = `tp-option${o === leading ? " is-suggested" : ""}`;
    const top = document.createElement("div");
    top.append(text("span", `tag ${o === leading ? "tag-suggested" : ""}`, o === leading ? "Threadline's suggestion" : o.type === "Learn more" ? "Learn more first" : o.type));
    const facts = document.createElement("div");
    facts.className = "tp-option-facts";
    facts.append(labelled("Trade-off", o.local_fit), labelled("Review", `after ${o.revisit_after_days} days`));
    const more = actionButton(openOptions.has(o.option_id) ? "Hide full reasoning" : "See full reasoning", {
      onClick: () => {
        if (!openOptions.delete(o.option_id)) openOptions.add(o.option_id);
        renderSignals();
      },
    });
    more.setAttribute("aria-expanded", String(openOptions.has(o.option_id)));
    card.append(top, text("div", "tp-option-title", o.title), text("p", "tp-option-about", o.description), facts, more);
    // The whole card opens and closes its reasoning (the button is the same action, for the keyboard).
    card.classList.add("is-openable");
    card.onclick = (e) => { if (!e.target.closest("button, a, summary") && !getSelection()?.toString()) more.click(); };
    if (openOptions.has(o.option_id)) {
      if (o === leading) card.append(labelled("Why this one", rec.rationale), labelled("What would change it", rec.would_change_if), text("p", "brief-small", `Recommendation confidence: ${rec.confidence}`));
      card.append(optionDetails(o, evidence));
    }
    row.append(card);
  }
  const strength = text("span", "brief-small", `Evidence strength: ${leading?.evidence_strength ?? "None"}.${current(thread).meta.placeholder_evidence ? " The evidence library still holds placeholders." : ""}`);
  const cited = [...new Set(options.options.flatMap((o) => o.evidence_ids))].map((id) => evidence.find((e) => e.evidence_id === id)).filter(Boolean);
  const library = document.createElement("details");
  library.className = "tp-row";
  library.append(text("summary", "", `Library evidence (${cited.length})`));
  if (cited.length === 0) library.append(text("p", "brief-small", "No library evidence. Options rely on the records and local judgment."));
  for (const e of cited) {
    const item = text("div", "brief-evidence", `${e.evidence_id} · ${e.title} `);
    item.append(text("span", "brief-small", `(${e.source_type}, strength ${e.strength}). ${e.citation}`));
    if (e.synthetic_placeholder) item.append(placeholderTag());
    library.append(item);
  }
  const note = kindHere(thread) === "manager" ? headerActions(thread, role).note : "";
  return section("tp-approaches", "Possible approaches", "Drafts for a person to decide on. Nothing is applied automatically.",
    strength, row, note ? text("p", "brief-small", note) : null, library);
}

// Detail: the full findings, analysis, checks and history, each in a row that opens.
function detailSection(thread) {
  const run = current(thread);
  const { pattern, analysis, options } = run.steps;
  const row = (title, summary, ...children) => {
    const d = document.createElement("details");
    d.className = "tp-row";
    const s = text("summary", "", title);
    if (summary) s.append(text("span", "tp-row-summary", summary));
    d.append(s, ...children.filter(Boolean));
    return d;
  };

  const lines = evidenceLines(pattern);
  const findings = document.createElement("ul");
  findings.className = "brief-evidence";
  for (const e of lines) {
    const li = text("li", "", `${e.finding} `);
    li.append(trustChip(e.trust_label), sourceIds([e.source_id]));
    if (e.proof) li.append(text("div", "brief-proof", e.proof));
    findings.append(li);
  }

  const vignette = document.createElement("dl");
  vignette.className = "brief-vignette";
  for (const [label, value] of [
    ["Situation", pattern.possible_vignette.situation],
    ["What appears to happen", pattern.possible_vignette.what_appears_to_happen],
    ["Observed effects", pattern.possible_vignette.observed_effects],
  ]) vignette.append(text("dt", "", label), text("dd", "", plainTimes(value)));
  const factors = document.createElement("ul");
  for (const c of analysis.contributing_conditions) {
    const li = text("li", "", `${c.condition} `);
    li.append(trustChip(c.trust_label), sourceIds(c.source_ids));
    factors.append(li);
  }
  const pressure = document.createElement("ul");
  for (const p of analysis.pressure_map) {
    const li = text("li", "", `${p.role}: ${p.pressure_carried}${p.shifting_to ? ` (appears to shift to ${p.shifting_to})` : ""} `);
    li.append(trustChip(p.trust_label));
    pressure.append(li);
  }
  const analysisParts = [
    text("div", "card-label", "The draft, in more detail"), vignette,
    text("div", "card-label", "Possible contributing factors"), factors,
    analysis.compounding_factors.length ? text("div", "card-label", "Where small variations combine") : null,
    analysis.compounding_factors.length ? list(analysis.compounding_factors) : null,
    analysis.pressure_map.length ? text("div", "card-label", "Pressure map") : null,
    analysis.pressure_map.length ? pressure : null,
    text("div", "card-label", "Other explanations to rule out"), list(analysis.alternative_explanations),
    text("div", "card-label", "Questions a reviewer would need answered"), list(analysis.open_questions),
    text("p", "brief-small", `Pattern confidence: ${pattern.confidence} (${pattern.confidence_reason}) · Front-line validation: ${validationStatus(thread)}`),
    options.suggested_reviewers.length ? text("div", "card-label", "Suggested reviewers (roles)") : null,
    options.suggested_reviewers.length ? list(options.suggested_reviewers.map((r) => `${r.role}: ${r.why}`)) : null,
  ];

  const history = [...thread.history].reverse().map((h) => {
    const item = text("div", "history-row", h.note);
    item.prepend(text("span", "history-when", `${shortWhen(h.time)} · ${h.by} · ${h.status}`));
    return item;
  });

  // Each row says where it comes from (History mixes Threadline's steps and people's, so it has no label).
  // What was checked isn't repeated here (it is in "Is it real?"); the code's step-by-step log is.
  const rowFrom = (kind, d) => { d.querySelector("summary").append(originLabel(kind)); return d; };
  const rows = [
    rowFrom("draft", row("All findings", `${lines.length} verified, each with its record`, findings)),
    rowFrom("draft", row("System analysis", "contributing factors, other explanations, reviewer questions", ...analysisParts)),
    row("History", historySummary(thread), ...history),
  ];
  if (run.log.length) rows.splice(2, 0, rowFrom("checks", row("Code checks on the latest run", plural(run.log.length, "check"),
    ...run.log.map((l) => text("div", "history-row history-log", `${l.step}: ${l.detail}`)))));
  if (kindHere(thread) !== "front-line") rows.push(rowFrom("draft", row("Front-line review card", "what a front-line lead is asked", renderCard(thread))));
  if (thread.information_requests.length) {
    rows.push(rowFrom("people", row("Information requested", String(thread.information_requests.length), list(thread.information_requests.map((r) => `${r.text} (${r.role}, ${shortWhen(r.time)})`)))));
  }
  return section("tp-full-detail", "", "", ...rows);
}

// ---------- Digest (the default way Threads are shared) ----------
function renderDigest() {
  const box = document.createElement("section");
  box.className = "digest";
  box.append(text("div", "card-kicker", "Digest"));
  const groups = buildDigest(threads, alertState);
  if (groups.length === 0) {
    box.append(text("p", "brief-small", "Nothing new since the last digest."));
    return box;
  }
  for (const { domain, items } of groups) {
    box.append(text("h4", "", domain));
    for (const { thread, kinds, over_cap } of items) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "digest-row";
      row.append(
        text("span", "", `${thread.pattern_type} · ${thread.location}`),
        text("span", "brief-small", ` ${kinds.join(" and ")} · ${confidenceText(thread, SIGNALS_CONFIG.recurrenceEvery)} · ${thread.status}${over_cap ? " · over today's flag limit" : ""}`),
      );
      row.onclick = () => {
        selectedId = thread.id;
        showingDigest = false;
        renderSignals();
      };
      box.append(row);
    }
  }
  return box;
}

// ---------- Front-line review card (Prompt 4) ----------
function renderCard(thread) {
  const run = current(thread);
  const card = run.steps.card;
  const box = document.createElement("section");
  box.className = "review-card";
  box.append(text("div", "card-kicker", "Front-line review"), text("h3", "", card.card_title), text("p", "", card.noticed));
  const why = text("p", "", ` ${card.why_it_may_matter}`);
  why.prepend(text("strong", "", "Why it may matter:"));
  box.append(why, text("div", "card-label", "Possible options:"));
  const ul = document.createElement("ul");
  for (const o of card.possible_options) ul.append(text("li", "", o));
  box.append(ul);
  box.append(text("div", "card-badge", card.evidence_badge), text("div", "card-confidence", `Confidence: ${confidenceText(thread, SIGNALS_CONFIG.recurrenceEvery)}`));
  if (run.meta.placeholder_evidence) box.append(placeholderTag());
  box.append(text("p", "card-question", card.question));

  return box;
}

// Context added by people (staff input, Experiential): shown to every role, in amber.
function contextNotes(thread) {
  if (!thread.context_notes.length) return null;
  const notes = document.createElement("section");
  notes.className = "tp-section context-notes";
  notes.append(text("h3", "tp-heading", "Context from staff"));
  for (const n of thread.context_notes) {
    const note = text("div", "context-note", n.text);
    const meta = text("span", "context-meta", `${n.role} · ${shortWhen(n.time)} `);
    meta.append(trustTag("Experiential"));
    // Brought back from a Trace conversation: say which, and open it.
    if (n.from_trace) {
      const back = text("button", "text-button context-trace", `From Trace: “${n.from_trace.title}” ›`);
      back.type = "button";
      back.title = "Open this conversation in Trace";
      back.onclick = () => openTraceIn?.(n.from_trace.id);
      meta.append(back);
    }
    note.append(meta);
    notes.append(note);
  }
  return notes;
}

// ---------- Overview (spec section 2; every number is counted in signalsOverview.js) ----------
const WORDS_UI = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const SIGNALS_VIEWS = [["overview", "Overview"], ["threads", "Threads"], ["activity", "Activity"], ["help", "Help"]];

// The Overview | Threads switch in the toolbar. They navigate, so they are flat.
function renderViewSwitch() {
  const box = $("signals-views");
  box.innerHTML = "";
  for (const [id, label] of SIGNALS_VIEWS) {
    const b = text("button", "mode-option", label);
    b.type = "button";
    b.dataset.focus = `signals-view-${id}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(view === id));
    b.onclick = () => {
      const changed = view !== id;
      view = id;
      saveSetting("signalsView", id);
      renderSignals();
      // A different view starts at its top, not where the last one was scrolled to.
      if (changed) for (const el of [$("signals-overview"), $("signals-detail"), $("signals")]) el.scrollTop = 0;
      box.querySelector(`[data-focus="signals-view-${id}"]`)?.focus();
    };
    box.append(b);
  }
}

// ---------- Quick search (quickSearch.js): what Signals offers it ----------
// The four views, every Thread, and the records the Threads cite. Each result opens in place and
// puts focus on the heading of what it opened. Nothing here changes a Thread.
function signalsSearchItems() {
  const out = SIGNALS_VIEWS.map(([id, label]) => ({
    key: `view:${id}`, kind: "View", label, sub: "Signals",
    run: () => openFromSearch(() => showView(id), id === "threads" ? "#signals-detail .meta-title, .signals-row" : "#signals-overview :is(h1, h2, h3)"),
  }));
  for (const t of threads) {
    out.push({
      key: `thread:${t.id}`, kind: "Thread", label: t.pattern_type, sub: [t.domain, t.location, statusLabel(t.status)].filter(Boolean).join(" · "),
      run: () => openFromSearch(() => openThreadFor(t.id), "#signals-detail .meta-title"),
    });
  }
  for (const t of threads) {
    for (const r of recordDetails(citedRecords(t), t, records, rules)) {
      if (!r.found) continue;
      out.push({
        key: `record:${r.source_id}`, kind: "Record", label: `${r.source_id} · ${r.kind}`,
        sub: [r.when, r.title || r.text.slice(0, 90), `in ${t.pattern_type}`].filter(Boolean).join(" · "),
        // A record opens its Thread at "Is it real?", where the records behind the pattern are.
        run: () => openFromSearch(() => { openThreadFor(t.id); showStep("real", false); }, "#tp-step-real-title"),
      });
    }
  }
  return out;
}
// Every record id a Thread cites: its time windows, and its findings at every step.
function citedRecords(thread) {
  const ids = new Set();
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== "object") return;
    for (const [k, v] of Object.entries(x)) {
      if (k === "source_id" && typeof v === "string") ids.add(v);
      else if (k === "source_ids" && Array.isArray(v)) v.forEach((s) => typeof s === "string" && ids.add(s));
      else walk(v);
    }
  };
  walk(thread.windows);
  walk(current(thread)?.steps);
  return [...ids];
}
function searchHint() {
  // A record people would look up by number (a complaint or an incident, say), not an hourly flow row.
  const found = threads.flatMap((t) => recordDetails(citedRecords(t), t, records, rules)).filter((r) => r.found);
  const example = (found.find((r) => r.kind !== "Flow record") ?? found[0])?.source_id;
  return `No matches. Try a view name such as Activity, part of a Thread's title${example ? `, or a record number such as ${example}` : ""}.`;
}
function openThreadFor(id) {
  view = "threads";
  saveSetting("signalsView", view);
  openThread(id);
}
// From Trace, the bar's own Signals button switches places (app.js), then the result opens.
// Signals may redraw once more just after (app.js refreshes it on arrival), so the heading's
// focus is put back for a moment after the result opens.
let searchFocus = null; // { selector, until }
function openFromSearch(open, selector) {
  if (document.body.dataset.place === "chat") document.querySelector('.place-switch [data-mode="signals"]')?.click();
  open();
  searchFocus = { selector, until: performance.now() + 1500 };
  keepSearchFocus();
}
function keepSearchFocus() {
  if (!searchFocus) return;
  if (performance.now() > searchFocus.until) {
    searchFocus = null;
    return;
  }
  const heading = [...document.querySelectorAll(searchFocus.selector)].find((el) => el.getClientRects().length);
  if (heading && document.activeElement !== heading) {
    if (!heading.matches("button, a, input, select, textarea")) heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
}

// ---------- The Signals sidebar (1100px and wider; styles.css hides the view switch there) ----------
// The same four views as the switch, plus Roles setup pinned to the bottom. Folding follows
// Trace's list (app.js: data-sidebar), so the sidebar folds into a rail of icons.
const SIDE_ICONS = { overview: "layoutDashboard", threads: "fileText", activity: "activity", help: "circleHelp" };
// Threads this role can act on now: the ones that show "Needs your review" (yourMove).
const actionableThreads = () => threads.filter((t) => yourMove(t)).length;
function renderSideNav() {
  const nav = $("signals-nav");
  if (!nav) return;
  nav.innerHTML = "";
  const item = (id, label, iconName, onClick, extra) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tl-side-item";
    b.dataset.focus = `signals-nav-${id}`;
    b.title = label;
    const glyph = document.createElement("span");
    glyph.className = "tl-side-icon";
    glyph.innerHTML = icons[iconName](17); // our own SVG
    b.append(glyph, text("span", "tl-side-label", label));
    if (extra) b.append(extra);
    b.onclick = onClick;
    return b;
  };
  const here = showingDigest ? null : view;
  for (const [id, label] of SIGNALS_VIEWS) {
    let badge = null;
    if (id === "threads") {
      const n = actionableThreads();
      if (n) {
        badge = text("span", "tl-side-badge", String(n));
        badge.setAttribute("aria-label", `${plural(n, "Thread")} you can act on now`);
        badge.title = `${plural(n, "Thread")} you can act on now, as ${role}`;
      }
    }
    const b = item(id, label, SIDE_ICONS[id], () => {
      const changed = view !== id || showingDigest;
      showingDigest = false;
      view = id;
      saveSetting("signalsView", id);
      renderSignals();
      if (changed) for (const el of [$("signals-overview"), $("signals-detail"), $("signals")]) el.scrollTop = 0;
      nav.querySelector(`[data-focus="signals-nav-${id}"]`)?.focus();
    }, badge);
    if (here === id) b.setAttribute("aria-current", "page");
    nav.append(b);
  }
  nav.append(text("div", "tl-side-fill", ""));
  // Roles setup: the same button as "Set up roles…" (it asks for the setup passcode).
  const setup = item("roles", "Roles setup", "users", () => $("signals-roles-setup").click());
  setup.classList.add("tl-side-roles");
  nav.append(setup);
}

function openThreadFromOverview(id) {
  view = "threads";
  saveSetting("signalsView", view);
  openThread(id);
}

function renderOverview() {
  const box = $("signals-overview");
  box.innerHTML = "";
  const data = overviewData(threads, records, rules, alertState, SIGNALS_CONFIG);

  const head = document.createElement("div");
  head.className = "ov-head";
  const titles = document.createElement("div");
  titles.append(text("div", "meta-context", "Overview"), titleLine(data.headline, "h2"));
  // "Nothing needs your review" counts only newly flagged Threads; say so when others are open.
  const flaggedNow = data.attention.filter((a) => a.status === "Flagged").length;
  const furtherAlong = data.attention.length - flaggedNow;
  if (flaggedNow === 0 && furtherAlong > 0) {
    titles.append(text("p", "ov-subline", `Nothing new is flagged. ${furtherAlong === 1 ? "One open Thread is" : `${WORDS_UI[furtherAlong] ?? furtherAlong} open Threads are`} further along, listed below.`));
  }
  head.append(titles);
  const headSide = document.createElement("div");
  headSide.className = "ov-head-side";
  if (data.strip.range) headSide.append(dayTag(data.strip.range));
  headSide.append(tourButton("Take the tour"));
  head.append(headSide);
  box.append(head);

  // The four counts
  const counts = document.createElement("section");
  counts.className = "ov-counts";
  counts.setAttribute("aria-label", "Counts");
  // Each count opens the Threads it counts: a filter on the list below, or the digest.
  const countGo = {
    review: ["Show them", { status: "Flagged" }],
    safety: ["Show them", { safety: true }],
    recurring: ["Show them", { recurring: true }],
    flags: ["Open the digest", null],
  };
  for (const c of data.counts) {
    const tile = document.createElement("div");
    tile.className = `tp-tile ov-count ov-count-${c.id}`;
    // Shading says what a part is for: warm when something waits on a person soon.
    if (c.id === "review" && c.value !== "0") tile.classList.add("needs-soon");
    const label = text("div", "meta-context", c.label);
    label.append(helpDot(c.help));
    const [words, filter] = countGo[c.id] ?? [];
    tile.append(label, words ? tileButton(measure(c.value, "", c.under), words, () => {
      if (!filter) {
        showingDigest = true;
        renderSignals();
        $("signals-detail").scrollIntoView({ block: "start" });
        return;
      }
      ovFilter = { domain: "", status: "", safety: false, recurring: false, ...filter };
      saveSetting("signalsOverviewFilter", JSON.stringify(ovFilter));
      renderSignals();
      $("signals-overview").querySelector(".ov-attention")?.scrollIntoView({ block: "start", behavior: "smooth" });
    }) : measure(c.value, "", c.under));
    counts.append(tile);
  }
  box.append(counts);

  // Needs your attention: one row per open Thread, one button that opens it
  const list = document.createElement("div");
  list.className = "ov-rows";
  const shown = data.attention.filter((r) =>
    (!ovFilter.domain || r.domain === ovFilter.domain) && (!ovFilter.status || r.status === ovFilter.status) && (!ovFilter.safety || r.safety) &&
    (!ovFilter.recurring || r.occasions >= 2));
  if (data.attention.length === 0) list.append(text("p", "brief-small", "No open Threads."));
  else if (shown.length === 0) list.append(text("p", "brief-small", "No open Threads match these filters."));
  for (const r of shown) {
    const row = document.createElement("div");
    row.className = `ov-row${r.status === "Flagged" ? " needs-soon" : ""}`;
    const about = document.createElement("div");
    about.className = "ov-about";
    const facts = document.createElement("span");
    facts.className = "signals-facts";
    facts.append(statusPill(r.status), confidenceMeter(r.confidence), occasionMarks(r.occasions));
    if (r.safety) {
      const tag = text("span", "tag tag-inferred", "Safety-relevant");
      tag.title = "Matches a safety condition in the domain rules, checked by code.";
      facts.append(tag);
    }
    const yours = yourMove(threads.find((t) => t.id === r.id));
    if (yours) facts.append(yours);
    const traced = tracedTag(threads.find((t) => t.id === r.id) ?? {});
    if (traced) facts.append(traced);
    about.append(contextLine(r.domain, r.location), titleLine(r.title, "h3"), facts);
    const when = document.createElement("div");
    when.className = "ov-when";
    when.append(dayTag(r.when));
    const trend = document.createElement("div");
    trend.className = "ov-trend";
    trend.append(text("span", "meta-context", r.trend.label || "Trend"), trendLine(r.trend));
    // Every trend says what it counts and where from.
    if (r.trend.trigger != null && r.trend.occasions.length) trend.append(text("p", "tl-spark-caption", `By hour, from the flow records. Dashed: trigger ${r.trend.trigger}.`));
    const act = document.createElement("div");
    act.className = "ov-act";
    act.append(actionButton(r.action, { primary: r.status === "Flagged", onClick: () => openThreadFromOverview(r.id) }));
    row.append(about, when, trend, act);
    // The whole row opens the Thread (the button is the same action, for the keyboard).
    row.classList.add("is-openable");
    row.onclick = (e) => { if (!e.target.closest("button, a, input, select")) openThreadFromOverview(r.id); };
    list.append(row);
  }
  const openAll = text("button", "text-button", "Open all Threads");
  openAll.type = "button";
  openAll.onclick = () => {
    view = "threads";
    saveSetting("signalsView", view);
    renderSignals();
  };
  box.append(section("ov-attention", "Needs your attention", "Every open Thread, flagged ones first. The line shows the trigger measure hour by hour; the dashed line is the trigger.",
    data.attention.length > 1 || shown.length < data.attention.length ? overviewFilters(data.attention, shown.length) : null, list, openAll));

  // When patterns occurred, and decisions and follow-ups, side by side
  const pair = document.createElement("div");
  pair.className = "ov-pair";
  const strip = document.createElement("div");
  strip.className = "ov-strip";
  if (data.strip.days.length) {
    strip.style.setProperty("--days", data.strip.days.length);
    const dayRow = document.createElement("div");
    dayRow.className = "ov-strip-row ov-strip-days";
    dayRow.setAttribute("aria-hidden", "true");
    dayRow.append(text("span", "", ""));
    data.strip.days.forEach((d, i) => {
      // With many days, label every few so the words don't collide.
      const every = data.strip.days.length > 14 ? 7 : data.strip.days.length > 7 ? 2 : 1;
      dayRow.append(text("span", "ov-strip-day", i % every === 0 || i === data.strip.days.length - 1 ? d : ""));
    });
    strip.append(dayRow);
    for (const r of data.strip.rows) {
      const row = document.createElement("div");
      row.className = "ov-strip-row";
      const total = r.dots.reduce((a, b) => a + b, 0);
      row.setAttribute("aria-label", `${r.title}, ${r.location}: ${r.dots.map((n, i) => (n ? `${data.strip.days[i]} (${n})` : "")).filter(Boolean).join(", ") || "no occasions in these days"}`);
      const name = text("button", "ov-strip-name", r.title);
      name.type = "button";
      name.append(text("span", "meta-ref", ` ${r.location}`));
      name.title = `Open: ${r.title}, ${r.location}`;
      name.onclick = () => openThreadFromOverview(r.id);
      row.classList.add("is-openable");
      row.onclick = (e) => { if (e.target !== name && !name.contains(e.target)) openThreadFromOverview(r.id); };
      row.append(name);
      r.dots.forEach((n) => {
        const cell = document.createElement("span");
        cell.className = "ov-strip-cell";
        cell.setAttribute("aria-hidden", "true");
        for (let i = 0; i < n; i++) cell.append(text("span", "meta-dot", ""));
        row.append(cell);
      });
      if (total === 0) row.classList.add("is-empty");
      strip.append(row);
    }
  } else strip.append(text("p", "brief-small", "No occasions yet."));
  const stripNote = [data.strip.note, "One dot per occasion. A pattern seen 10 or more times is flagged for review whatever its confidence."].filter(Boolean).join(" ");
  pair.append(section("ov-when-section", "When patterns occurred", "Each dot is one time a Thread's triggers were crossed, on the day it happened.", strip, text("p", "brief-small", stripNote)));

  const follow = document.createElement("div");
  follow.className = "ov-follow";
  for (const f of data.followUps) {
    const row = document.createElement("div");
    row.className = "ov-follow-row";
    row.append(text("span", "", f.label), text("span", "ov-follow-value", String(f.value)));
    follow.append(row);
  }
  pair.append(section("ov-follow-section", "Decisions and follow-ups", "Where decided Threads stand. Counted from each Thread's status and review date.", follow,
    text("p", "brief-small", "When a decision is made, its review date shows here so nothing is left open.")));
  box.append(pair, text("p", "ov-footnote", data.footnote));
}

// ---------- Activity: everything that happened to every Thread, newest first ----------
// Straight from each Thread's own history (threads.js writes it): who acted (a role, never a
// name, or Threadline), what the status was, and the note. Nothing is summarised or counted.
const ACTIVITY_WHO = [["", "Everyone"], ["people", "People"], ["threadline", "Threadline"]];
function renderActivity() {
  const box = $("signals-overview");
  box.innerHTML = "";
  // Each Thread's own history, plus the Trace conversations started from a Thread ("In Trace").
  const started = traces.filter((c) => c.fromThread).flatMap((c) => {
    const thread = threads.find((t) => t.id === c.fromThread);
    return thread ? [{ time: c.createdAt, by: "Trace", trace: c, thread, note: `Conversation started in Trace: “${traceTitle(c)}”` }] : [];
  });
  const all = [...threads.flatMap((t) => (t.history ?? []).map((h) => ({ ...h, thread: t }))), ...started]
    .sort((a, b) => String(b.time).localeCompare(String(a.time)));
  const shown = all.filter((h) => !activityWho || (activityWho === "threadline") === (h.by === "Threadline"));

  const head = document.createElement("div");
  head.className = "ov-head";
  const titles = document.createElement("div");
  titles.append(text("div", "meta-context", "Activity"), titleLine("What happened, and who did it", "h2"));
  head.append(titles);
  box.append(head, text("p", "brief-small", "Every step on every Thread, newest first, from each Thread's own history, with the Trace conversations started from a Thread. People are shown by their role, never by name."));

  const who = document.createElement("div");
  who.className = "mode-switch ov-who";
  who.setAttribute("role", "tablist");
  who.setAttribute("aria-label", "Whose activity");
  for (const [id, label] of ACTIVITY_WHO) {
    const b = text("button", "mode-option", label);
    b.type = "button";
    b.dataset.focus = `activity-who-${id || "all"}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(activityWho === id));
    b.onclick = () => {
      activityWho = id;
      renderSignals();
      $("signals-overview").querySelector(`[data-focus="${b.dataset.focus}"]`)?.focus();
    };
    who.append(b);
  }

  const list = document.createElement("div");
  list.className = "act-list";
  if (shown.length === 0) list.append(text("p", "brief-small", all.length ? "Nothing here for this filter." : "No activity yet."));
  let day = "";
  for (const h of shown) {
    const d = dayOfAction(h.time);
    if (d !== day) {
      day = d;
      list.append(text("h3", "act-day", d || "Date not recorded"));
    }
    const row = document.createElement("div");
    row.className = `act-row${h.by === "Threadline" ? " is-threadline" : ""}`;
    const top = document.createElement("div");
    top.className = "act-top";
    top.append(text("span", "act-who", h.by === "Threadline" ? "Threadline" : h.by));
    if (h.status) top.append(statusPill(h.status));
    if (h.from_trace) top.append(text("span", "tag traced-tag", "From Trace"));
    top.append(text("span", "act-when", timeOfDay(h.time)));
    const open = text("button", "text-button act-thread", `${h.thread.pattern_type} · ${h.thread.location}`);
    open.type = "button";
    open.title = "Open this Thread";
    open.onclick = () => openThreadFromOverview(h.thread.id);
    const note = h.from_trace ? `${h.note ?? "Added context"}, brought back from Trace: “${h.from_trace.title}”` : h.note ?? "";
    row.append(top, open, text("p", "act-note", plainTimes(note)));
    row.classList.add("is-openable");
    row.onclick = (e) => { if (!e.target.closest("button, a") && !getSelection()?.toString()) openThreadFromOverview(h.thread.id); };
    list.append(row);
  }
  box.append(section("act-section", "", "", who, list));
}

// ---------- Help: the Signals guide (docs/guide-signals.md), shown as written ----------
// A small reader for the guide's own Markdown (headings, paragraphs, lists, tables, **bold**,
// *italic*). Everything is built as text nodes, never as HTML.
function inlineText(line) {
  const frag = document.createDocumentFragment();
  for (const part of line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)) {
    if (!part) continue;
    if (part.startsWith("**")) frag.append(text("strong", "", part.slice(2, -2)));
    else if (part.startsWith("*")) frag.append(text("em", "", part.slice(1, -1)));
    else frag.append(document.createTextNode(part));
  }
  return frag;
}
function renderGuide(markdown) {
  const article = document.createElement("article");
  article.className = "help-guide";
  const lines = markdown.replace(/\r/g, "").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const h = document.createElement(`h${heading[1].length + 1}`);
      h.append(inlineText(heading[2]));
      article.append(h);
      i++;
      continue;
    }
    if (line.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const table = document.createElement("table");
      const thead = table.createTHead().insertRow();
      for (const c of cells(rows[0])) {
        const th = document.createElement("th");
        th.append(inlineText(c));
        thead.append(th);
      }
      const body = table.createTBody();
      for (const r of rows.slice(2)) {
        const tr = body.insertRow();
        for (const c of cells(r)) tr.insertCell().append(inlineText(c));
      }
      const wrap = document.createElement("div");
      wrap.className = "help-table";
      wrap.append(table);
      article.append(wrap);
      continue;
    }
    if (/^- /.test(line)) {
      // Each item may carry on over indented lines; join them first so **bold** can span lines.
      const items = [];
      while (i < lines.length && (/^- /.test(lines[i]) || /^\s{2,}\S/.test(lines[i]))) {
        if (/^- /.test(lines[i])) items.push(lines[i].slice(2).trim());
        else items[items.length - 1] += ` ${lines[i].trim()}`;
        i++;
      }
      const ul = document.createElement("ul");
      for (const item of items) {
        const li = document.createElement("li");
        li.append(inlineText(item));
        ul.append(li);
      }
      article.append(ul);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||- )/.test(lines[i])) para.push(lines[i++].trim());
    const p = document.createElement("p");
    p.append(inlineText(para.join(" ")));
    article.append(p);
  }
  return article;
}
function renderHelp() {
  const box = $("signals-overview");
  box.innerHTML = "";
  const intro = document.createElement("div");
  intro.className = "tour-intro";
  intro.append(text("p", "", "New here? A short tour points to the main parts of the screen, one at a time."), tourButton("Take the tour"));
  box.append(intro, section("help-section", "", "", renderGuide(guideText)));
}

// ---------- The tour: six short steps, started only from "Take the tour" ----------
// One shared tour for every role. Each step opens the right screen, outlines one real part of
// it and says what it is for in a caption beside it. It never hides the "Sample data" label,
// and nothing it shows is saved. Arrow keys move, Escape closes.
const TOUR = [
  { title: "Choose your role", target: ".signals-role", go: () => showView("overview"),
    body: "Start here. What you can do follows your role's permission (manager or front-line), never a name." },
  { title: "What needs attention", target: ".ov-attention .ov-row", go: () => showView("overview"),
    body: "Every open Thread, flagged ones first. Tap a row, or one of the counts above, to open what it shows." },
  { title: "Where a Thread is", target: ".tp-stepper", go: () => showThread(),
    body: "Each Thread moves through these steps. The line underneath says who acts next." },
  { title: "What you can do", target: ".tp-actions-top", go: () => showThread(),
    body: "The buttons for your role at this step. If you can't act yet, a line here says why." },
  { title: "What was checked", target: ".tp-checks", go: () => showThread((t) => current(t).meta?.verification),
    body: "Before anyone sees a draft, code checks it against the records. Anything that failed is removed and listed here." },
  { title: "Explanations and help", target: '[data-focus="signals-nav-help"], [data-focus="signals-view-help"]', go: () => showThread(),
    body: "Tap any \u201ci\u201d for a plain explanation, and Help for the full guide." },
];
// The first match that is on screen (the sidebar and the view switch take turns by width).
const tourTarget = (selector) => [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length) ?? null;
let tourAt = -1; // the step showing, or -1 when the tour is closed
let tourFrom = null; // where focus was when the tour started, to return it after
function tourButton(words) {
  const b = text("button", "text-button tour-start", words);
  b.type = "button";
  b.onclick = () => startTour(b);
  return b;
}
function showView(id) {
  showingDigest = false;
  if (view !== id) {
    view = id;
    saveSetting("signalsView", id);
  }
  renderSignals();
}
// Opens the Thread page. With `prefer`, a Thread that shows the part well is chosen if the
// one open doesn't (for the tour: one whose findings were checked, so the list isn't empty).
function showThread(prefer) {
  showingDigest = false;
  view = "threads";
  saveSetting("signalsView", view);
  if (!threads.some((t) => t.id === selectedId)) selectedId = threads[0]?.id ?? null;
  const open = threads.find((t) => t.id === selectedId);
  if (prefer && open && !prefer(open)) selectedId = threads.find(prefer)?.id ?? selectedId;
  form = null;
  renderSignals();
  finishChecking(false); // the tour points at parts of the page, so they show at once
}
function startTour(from) {
  tourFrom = from;
  hideTip();
  document.body.classList.add("is-touring");
  showTourStep(0);
}
function endTour() {
  tourAt = -1;
  document.body.classList.remove("is-touring");
  $("signals-tour")?.remove();
  const back = tourFrom?.isConnected ? tourFrom : document.querySelector(".tour-start");
  back?.focus();
  tourFrom = null;
}
function showTourStep(i, dir = 1) {
  // Steps whose part isn't on screen (no Threads yet, say) are skipped, in the direction of travel.
  if (i < 0) return showTourStep(0, 1);
  const step = TOUR[i];
  if (!step) return endTour();
  tourAt = i;
  step.go();
  const target = tourTarget(step.target);
  if (!target) return showTourStep(i + dir, dir);
  // A tall part goes to the top of the screen, leaving room for the caption under it.
  const tall = target.getBoundingClientRect().height > innerHeight * 0.35;
  // Below the Thread page's outline, which stays at the top while the page scrolls.
  const outline = target.closest("#signals-detail") && document.querySelector(".tp-outline");
  target.style.scrollMarginTop = `${16 + (outline?.offsetHeight ?? 0)}px`;
  target.scrollIntoView({ block: tall ? "start" : "center" });

  let layer = $("signals-tour");
  if (!layer) {
    layer = Object.assign(document.createElement("div"), { id: "signals-tour", className: "tour-layer" });
    // The ring's shadow dims the rest of the page; the arrow runs from the caption to the ring.
    layer.innerHTML = '<svg class="tour-dim" aria-hidden="true"><path fill-rule="evenodd"/></svg><div class="tour-ring"></div>' +
      '<svg class="tour-arrow" aria-hidden="true"><defs><marker id="tour-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs><path class="tour-arrow-line" marker-end="url(#tour-head)"/></svg>';
    const card = document.createElement("div");
    card.className = "tour-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "false");
    card.setAttribute("aria-labelledby", "tour-title");
    layer.append(card);
    layer.onkeydown = (e) => {
      if (e.key === "Escape") endTour();
      else if (e.key === "ArrowRight") showTourStep(tourAt + 1);
      else if (e.key === "ArrowLeft" && tourAt > 0) showTourStep(tourAt - 1, -1);
    };
    document.body.append(layer);
  }
  const card = layer.querySelector(".tour-card");
  card.innerHTML = "";
  const title = text("h2", "tour-title", step.title);
  title.id = "tour-title";
  const nav = document.createElement("div");
  nav.className = "tour-nav";
  const last = i === TOUR.length - 1;
  const skip = text("button", "text-button", last ? "" : "Skip the tour");
  skip.type = "button";
  skip.onclick = endTour;
  const back = actionButton("Back", { disabled: i === 0, onClick: () => showTourStep(i - 1, -1) });
  const next = actionButton(last ? "Done" : "Next", { primary: true, onClick: () => (last ? endTour() : showTourStep(i + 1)) });
  if (!last) nav.append(skip);
  nav.append(back, next);
  card.append(text("div", "tour-count", `Step ${i + 1} of ${TOUR.length}`), title, text("p", "tour-body", step.body), nav);
  placeTour();
  next.focus({ preventScroll: true });
}
// Outline the step's part and put the caption beside it, inside the window and clear of the
// "Sample data" note.
function placeTour() {
  const layer = $("signals-tour");
  const step = TOUR[tourAt];
  const target = step && tourTarget(step.target);
  if (!layer || !target) return;
  const r = target.getBoundingClientRect();
  const pad = 6;
  Object.assign(layer.querySelector(".tour-ring").style, {
    left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px`,
  });
  // Dim everything except the part being shown and the "Sample data" note (two holes).
  const holes = [[r.left - pad, r.top - pad, r.width + pad * 2, r.height + pad * 2]];
  const noteBox = document.querySelector(".sample-data-note")?.getBoundingClientRect();
  if (noteBox?.height) holes.push([noteBox.left, noteBox.top, noteBox.width, noteBox.height]);
  const pill = document.querySelector(".sample-data-pill")?.getBoundingClientRect();
  if (pill?.height) holes.push([pill.left - 2, pill.top - 2, pill.width + 4, pill.height + 4]);
  layer.querySelector(".tour-dim path").setAttribute("d",
    `M0 0H${innerWidth}V${innerHeight}H0Z ` + holes.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join(" "));
  const card = layer.querySelector(".tour-card");
  const margin = 12;
  const width = Math.min(340, innerWidth - margin * 2);
  card.style.width = `${width}px`;
  const h = card.offsetHeight;
  const left = Math.min(Math.max(margin, r.left), innerWidth - width - margin);
  const note = document.querySelector(".sample-data-note")?.getBoundingClientRect();
  const clear = (top) => !note || top >= note.bottom + 4 || top + h <= note.top - 4;
  const gap = 44; // room for the arrow
  const fits = (t) => t >= margin && t + h <= innerHeight - margin && clear(t);
  // Below or above the part; then beside it, if the window is wide enough; then wherever it fits.
  const sideTop = Math.min(Math.max(margin, r.top), innerHeight - h - margin);
  const places = [
    [left, r.bottom + pad + gap],
    [left, r.top - pad - gap - h],
    [left, r.bottom + pad + 22], // a shorter arrow, when the room is tight
    [left, r.top - pad - 22 - h],
    r.left - pad - gap - width >= margin ? [r.left - pad - gap - width, sideTop] : null,
    r.right + pad + gap + width <= innerWidth - margin ? [r.right + pad + gap, sideTop] : null,
  ].filter(Boolean);
  // Last resorts, which may cover part of what is outlined: under the note, or at the bottom.
  const overlapping = [[left, note ? note.bottom + gap : margin], [left, innerHeight - h - margin]];
  let found = places.find(([, t]) => fits(t));
  let cardWidth = width;
  if (!found) {
    // A part too tall for the caption above or below it, with no room beside it at full width
    // (What was checked, on a laptop screen): try a narrower caption beside it, with a short arrow.
    const narrow = Math.min(260, width);
    card.style.width = `${narrow}px`;
    card.classList.add("is-narrow");
    const nh = card.offsetHeight;
    const nTop = Math.min(Math.max(margin, r.top), innerHeight - nh - margin);
    const nFits = (t) => t >= margin && t + nh <= innerHeight - margin && (!note || t >= note.bottom + 4 || t + nh <= note.top - 4);
    const beside = [
      r.left - pad - 22 - narrow >= margin ? [r.left - pad - 22 - narrow, nTop] : null,
      r.right + pad + 22 + narrow <= innerWidth - margin ? [r.right + pad + 22, nTop] : null,
    ].filter(Boolean).find(([, t]) => nFits(t));
    if (beside) {
      found = beside;
      cardWidth = narrow;
    } else {
      card.style.width = `${width}px`;
      found = overlapping.find(([, t]) => fits(t));
    }
  }
  const [cardLeft, top] = found ?? [left, Math.max(margin, innerHeight - h - margin)];
  card.classList.toggle("is-narrow", cardWidth < width);
  const cardH = card.offsetHeight;
  card.style.left = `${cardLeft}px`;
  card.style.top = `${top}px`;

  // The arrow: from the caption's edge that faces the part, to the ring's facing edge.
  const c = { left: cardLeft, right: cardLeft + cardWidth, top, bottom: top + cardH };
  const ring = { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad };
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const line = layer.querySelector(".tour-arrow-line");
  let from;
  let to;
  if (c.top >= ring.bottom) { // caption below the part
    from = [clamp((ring.left + ring.right) / 2, c.left + 28, c.right - 28), c.top];
    to = [clamp(from[0], ring.left + 16, ring.right - 16), ring.bottom + 3];
  } else if (c.bottom <= ring.top) { // caption above
    from = [clamp((ring.left + ring.right) / 2, c.left + 28, c.right - 28), c.bottom];
    to = [clamp(from[0], ring.left + 16, ring.right - 16), ring.top - 3];
  } else if (c.left >= ring.right) { // caption to the right
    from = [c.left, clamp((ring.top + ring.bottom) / 2, c.top + 24, c.bottom - 24)];
    to = [ring.right + 3, clamp(from[1], ring.top + 12, ring.bottom - 12)];
  } else if (c.right <= ring.left) { // caption to the left
    from = [c.right, clamp((ring.top + ring.bottom) / 2, c.top + 24, c.bottom - 24)];
    to = [ring.left - 3, clamp(from[1], ring.top + 12, ring.bottom - 12)];
  }
  const long = from && Math.hypot(to[0] - from[0], to[1] - from[1]) > 18;
  line.setAttribute("d", long ? `M ${from[0]} ${from[1]} Q ${(from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.15} ${(from[1] + to[1]) / 2} ${to[0]} ${to[1]}` : "");
}
addEventListener("resize", () => { if (tourAt >= 0) placeTour(); });
document.addEventListener("scroll", () => { if (tourAt >= 0) placeTour(); }, true);

// Filters for "Needs your attention": they only narrow what's listed here; the counts above
// always cover every open Thread. Remembered for this person only.
function overviewFilters(rows, shownCount) {
  const bar = document.createElement("div");
  bar.className = "ov-filters";
  const pick = (key, label, values, statusWords) => {
    const select = document.createElement("select");
    select.className = "model-select";
    select.dataset.focus = `ov-filter-${key}`;
    select.setAttribute("aria-label", label);
    select.add(new Option(label, ""));
    for (const v of values) select.add(new Option(statusWords ? statusLabel(v) : v, v));
    select.value = values.includes(ovFilter[key]) ? ovFilter[key] : "";
    select.onchange = () => setOvFilter(key, select.value, select.dataset.focus);
    return select;
  };
  const unique = (key) => [...new Set(rows.map((r) => r[key]))];
  const check = (key, words) => {
    const label = document.createElement("label");
    label.className = "ov-filter-check";
    const box = Object.assign(document.createElement("input"), { type: "checkbox", checked: Boolean(ovFilter[key]) });
    box.dataset.focus = `ov-filter-${key}`;
    box.onchange = () => setOvFilter(key, box.checked, box.dataset.focus);
    label.append(box, document.createTextNode(` ${words}`));
    return label;
  };
  bar.append(pick("domain", "All domains", unique("domain")), pick("status", "All statuses", unique("status"), true),
    check("safety", "Safety-relevant only"), check("recurring", "Recurring only"));
  if (shownCount < rows.length) {
    bar.append(text("span", "brief-small", `Showing ${shownCount} of ${rows.length} open Threads`));
    const clear = text("button", "text-button", "Show all");
    clear.type = "button";
    clear.dataset.focus = "ov-filter-clear";
    clear.onclick = () => {
      ovFilter = { domain: "", status: "", safety: false, recurring: false };
      saveSetting("signalsOverviewFilter", JSON.stringify(ovFilter));
      renderSignals();
      $("signals-overview").querySelector('[data-focus="ov-filter-domain"]')?.focus();
    };
    bar.append(clear);
  }
  return bar;
}
function setOvFilter(key, value, focusKey) {
  ovFilter = { ...ovFilter, [key]: value };
  saveSetting("signalsOverviewFilter", JSON.stringify(ovFilter));
  renderSignals();
  $("signals-overview").querySelector(`[data-focus="${focusKey}"]`)?.focus();
}

// A blue "when" tag for words already worked out ("Sep 20 and 22", "Sep 16 to 22").
function dayTag(words) {
  const tag = whenTag("2000-01-01");
  tag.lastChild.textContent = words;
  return tag;
}

// The small trend line: the trigger measure hour by hour, one stretch per occasion, with the
// trigger as a dashed line and the hours that crossed every trigger as darker points.
function trendLine(trend) {
  const SVG = "http://www.w3.org/2000/svg";
  const W = 180, H = 44, PAD = 4, GAP = 10;
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W);
  svg.setAttribute("height", H);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", trend.text);
  svg.classList.add("tl-spark");
  const title = document.createElementNS(SVG, "title");
  title.textContent = trend.text;
  svg.append(title);
  const points = trend.occasions.reduce((n, o) => n + o.length, 0);
  if (points === 0 || !trend.max) {
    const t = document.createElementNS(SVG, "text");
    t.setAttribute("x", 0);
    t.setAttribute("y", H / 2 + 4);
    t.setAttribute("class", "tl-spark-none");
    t.textContent = "No flow records found";
    svg.append(t);
    return svg;
  }
  // Zero-based, so the height of the line reads as the value; the trigger is dashed.
  const y = (v) => H - PAD - (v / trend.max) * (H - 2 * PAD);
  const step = (W - 2 * PAD - GAP * (trend.occasions.length - 1)) / Math.max(1, points - trend.occasions.length);
  const el = (tag, attrs) => {
    const node = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const fill = `tl-spark-fill-${++sparkId}`;
  const defs = el("defs", {});
  const grad = el("linearGradient", { id: fill, x1: 0, y1: 0, x2: 0, y2: 1 });
  grad.append(el("stop", { offset: 0, "stop-color": "var(--thread)", "stop-opacity": 0.22 }), el("stop", { offset: 1, "stop-color": "var(--thread)", "stop-opacity": 0 }));
  defs.append(grad);
  svg.append(defs);
  // One stretch per occasion, each on a faint band, so separate occasions never join up.
  const stretches = [];
  let x = PAD;
  for (const o of trend.occasions) {
    const coords = o.map((p, i) => [x + i * step, y(p.value)]);
    stretches.push({ o, coords });
    const x0 = coords[0][0] - PAD / 2, x1 = coords.at(-1)[0] + PAD / 2;
    if (trend.occasions.length > 1) svg.append(el("rect", { class: "tl-spark-band", x: x0.toFixed(1), y: 0, width: (x1 - x0).toFixed(1), height: H, rx: 4 }));
    x += (o.length - 1) * step + GAP;
  }
  svg.append(el("line", { x1: 0, x2: W, y1: y(trend.trigger), y2: y(trend.trigger), class: "tl-spark-trigger" }));
  for (const { o, coords } of stretches) {
    const d = smoothPath(coords);
    if (coords.length > 1) svg.append(el("path", { class: "tl-spark-area", fill: `url(#${fill})`, d: `${d}L${coords.at(-1)[0].toFixed(1)},${H}L${coords[0][0].toFixed(1)},${H}Z` }));
    svg.append(el("path", { class: "tl-spark-line", d: coords.length > 1 ? d : `M${coords[0][0]},${coords[0][1]}h0.01` }));
    o.forEach((p, i) => {
      if (p.crossed) svg.append(el("circle", { cx: coords[i][0].toFixed(1), cy: coords[i][1].toFixed(1), r: 2.5, class: "tl-spark-crossed" }));
    });
  }
  // The latest hour, highlighted, with its value.
  const last = stretches.at(-1);
  const [lx, ly] = last.coords.at(-1);
  svg.append(el("circle", { cx: lx.toFixed(1), cy: ly.toFixed(1), r: 7, class: "tl-spark-halo" }), el("circle", { cx: lx.toFixed(1), cy: ly.toFixed(1), r: 3.5, class: "tl-spark-latest" }));
  const value = el("text", { x: (lx + 9).toFixed(1), y: (ly + 4).toFixed(1), class: "tl-spark-value" });
  value.textContent = String(last.o.at(-1).value);
  svg.append(value);
  return svg;
}
let sparkId = 0;

// A smooth line through the points that never overshoots them (monotone cubic, Fritsch–Carlson),
// so a curve between two hours never shows a value that wasn't recorded.
function smoothPath(p) {
  const n = p.length;
  if (n < 2) return `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  const m = [];
  for (let i = 0; i < n - 1; i++) m.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  const t = p.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (!m[i]) { t[i] = t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (p[i + 1][0] - p[i][0]) / 3;
    d += `C${(p[i][0] + dx).toFixed(1)},${(p[i][1] + t[i] * dx).toFixed(1)} ${(p[i + 1][0] - dx).toFixed(1)},${(p[i + 1][1] - t[i + 1] * dx).toFixed(1)} ${p[i + 1][0].toFixed(1)},${p[i + 1][1].toFixed(1)}`;
  }
  return d;
}

// ---------- Corrections: Edit mode on the Map tab (stage 5; rules in threads.js) ----------
// Staff input saved beside the Thread, signed with the role and the time. It never changes the
// records or Threadline's draft, and it is not sent to the AI.
const CORRECTIONS_USED = [
  "Saved as staff input, signed with your role and the time. The records and Threadline's draft are never changed.",
  "They stay with this Thread and are shown again after every update. Threadline's analysis doesn't use them yet.",
  "Nothing you write here is sent to the AI.",
];
const canCorrect = (thread) => Boolean(kindHere(thread)) && isOpen(thread);

// The row under the map heading: Edit mode, Add a cause, and "Show Threadline's original".
function mapTools(thread) {
  const row = document.createElement("div");
  row.className = "tm-tools";
  const original = document.createElement("label");
  original.className = "tm-original";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = showOriginal;
  box.dataset.focus = "show-original";
  box.onchange = () => {
    showOriginal = box.checked;
    saveSetting("signalsShowOriginal", String(showOriginal));
    rerenderKeepingFocus("show-original");
  };
  original.append(box, " Show Threadline's original");
  original.title = "Hide every correction on the map, for you only. Nothing is deleted.";

  if (canCorrect(thread)) {
    const edit = actionButton(editMode ? "Done editing" : "Edit mode", {
      onClick: () => {
        editMode = !editMode;
        causeFormOpen = false;
        rerenderKeepingFocus("edit-mode");
      },
    });
    edit.dataset.focus = "edit-mode";
    edit.setAttribute("aria-pressed", String(editMode));
    row.append(edit);
    if (editMode) {
      const add = actionButton("+ Add a cause", {
        onClick: () => {
          causeFormOpen = !causeFormOpen;
          renderSignals();
        },
      });
      add.dataset.focus = "add-cause";
      row.append(add);
    }
  } else if (!isOpen(thread)) {
    row.append(text("span", "brief-small", `This Thread is ${thread.status}, so it can't be corrected. ${kindHere(thread) === "manager" ? "Reopen it first (top right)." : "A manager can reopen it."}`));
  } else {
    row.append(text("span", "brief-small", "Choose a role (top right) to correct this map."));
  }
  row.append(original);
  return row;
}

// "+ Add a cause": what it is, when (optional), where it goes on the drivers view, and why.
function causeForm(thread) {
  const box = document.createElement("div");
  box.className = "inline-form tm-cause-form";
  const field = (labelText, input) => {
    const label = text("label", "tm-field", labelText);
    label.append(input);
    return label;
  };
  const what = document.createElement("input");
  what.className = "rules-input";
  what.maxLength = 200;
  what.placeholder = "For example: one physician short";
  const from = document.createElement("input");
  from.type = "datetime-local";
  from.className = "rules-input";
  const to = document.createElement("input");
  to.type = "datetime-local";
  to.className = "rules-input";
  const first = thread.windows[0];
  if (first) {
    from.min = to.min = `${first.start.slice(0, 10)}T00:00`;
  }
  const driver = document.createElement("select");
  driver.className = "model-select";
  driver.add(new Option("Primary driver", "primary"));
  driver.add(new Option("Secondary driver", "secondary"));
  const why = document.createElement("textarea");
  why.className = "rules-input";
  why.maxLength = 1000;
  why.placeholder = "Why: what you saw that the records don't show";
  const save = button("Save cause", "primary", true, () => act(thread, () => {
    addCause(thread, role, {
      text: what.value, timeRange: from.value || to.value ? { start: from.value, end: to.value } : null, driver: driver.value, reason: why.value,
    });
    causeFormOpen = false; // only once it saved; a refused cause keeps the form open
  }, "Cause added as staff input"));
  const check = () => (save.disabled = !what.value.trim() || !why.value.trim());
  what.oninput = why.oninput = check;
  const cancel = button("Cancel", "", false, () => {
    causeFormOpen = false;
    renderSignals();
  });
  const times = document.createElement("div");
  times.className = "tm-field-row";
  times.append(field("From (optional)", from), field("To", to), field("Goes with", driver));
  const actions = document.createElement("div");
  actions.className = "card-actions";
  actions.append(save, cancel);
  box.append(text("div", "tp-heading", "Add a cause the records don't show"), field("What is the cause?", what), times, field("Why (required)", why),
    text("p", "brief-small", `Signed as ${role}, with today's date. Shown in amber as staff input.`), actions);
  setTimeout(() => what.focus());
  return box;
}

// In the panel, for one selected record: its current mark, and in Edit mode the form to mark it.
function markPanel(panel, item, thread) {
  const sourceId = item.source_ids?.length === 1 ? item.source_ids[0] : null;
  if (!sourceId) return;
  const mark = markOf(thread, sourceId, new Date(), { original: showOriginal });
  if (mark) {
    const note = text("div", "tm-correction", "");
    note.append(trustTag("Experiential"), text("p", "", `${mark.by}.`), text("p", "brief-small", `Why: ${mark.reason}`));
    if (editMode && canCorrect(thread)) note.append(button("Undo", "", false, () => act(thread, () => undoCorrection(thread, role, mark.id), `Undid ${mark.id}`)));
    panel.append(note);
  }
  if (!editMode || !canCorrect(thread)) return;
  const form = document.createElement("fieldset");
  form.className = "tm-mark-form";
  form.append(text("legend", "", mark ? "Change how this record relates" : "How does this record relate to the pattern?"));
  let chosen = null;
  const name = `mark-${sourceId}`;
  const why = document.createElement("textarea");
  why.className = "rules-input";
  why.maxLength = 1000;
  why.placeholder = "Why (required)";
  const save = button("Save mark", "primary", true, () => act(thread, () => markRelevance(thread, role, { sourceId, relevance: chosen, reason: why.value }), "Mark saved as staff input"));
  const check = () => (save.disabled = !chosen || !why.value.trim());
  for (const [value, words] of Object.entries(RELEVANCE_WORDS)) {
    const label = document.createElement("label");
    label.className = "tm-radio";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = name;
    radio.value = value;
    radio.onchange = () => {
      chosen = value;
      check();
    };
    label.append(radio, ` ${words.replace(/^./, (c) => c.toUpperCase())}`);
    form.append(label);
  }
  why.oninput = check;
  form.append(why, save);
  panel.append(form);
}

// What a correction says, in a line: "Added a cause: one physician short, Sep 20, 3 to 6 pm".
function correctionWhat(c) {
  if (c.kind === "add_cause") return `Added a cause: ${c.cause.text}${c.cause.time_range ? `, ${whenText(c.cause.time_range)}` : ""} (${c.cause.driver} driver)`;
  const r = records.find((x) => x.source_id === c.record.source_id);
  return `Marked ${r?.title ? `"${r.title}"` : c.record.source_id} as ${RELEVANCE_WORDS[c.record.relevance]}`;
}

// Under the map: every correction on this Thread, newest first, with Undo in Edit mode.
function correctionsSection(thread) {
  const all = [...(thread.corrections ?? [])].reverse();
  if (!all.length && !editMode) return null;
  const active = activeCorrections(thread).length;
  const list = document.createElement("div");
  list.className = "tm-corrections";
  if (!all.length) list.append(text("p", "brief-small", "No corrections yet."));
  for (const c of all) {
    const row = document.createElement("div");
    row.className = `tm-correction-row${c.undone ? " is-undone" : ""}`;
    const top = document.createElement("div");
    top.className = "signals-facts";
    top.append(trustTag("Experiential"), text("span", "tp-card-title", c.role), text("span", "meta-updated", shortWhen(c.time)), reference(c.id));
    row.append(top, text("p", "", correctionWhat(c)), text("p", "brief-small", `Why: ${c.reason}`));
    if (c.undone) row.append(text("p", "brief-small", `Undone by ${c.undone.role}, ${shortWhen(c.undone.time)}`));
    else if (editMode && canCorrect(thread)) {
      const undo = button("Undo", "", false, () => act(thread, () => undoCorrection(thread, role, c.id), `Undid ${c.id}`));
      undo.setAttribute("aria-label", `Undo ${c.id}: ${correctionWhat(c)}`);
      row.append(undo);
    }
    list.append(row);
  }
  const heading = `Corrections (${active})`;
  const help = "Staff input on this map, signed with a role and a time. Undo keeps a correction in this list, marked as undone.";
  const parts = [list];
  if (showOriginal && active) parts.unshift(text("p", "brief-small", "Hidden on the map while \"Show Threadline's original\" is on."));
  if (editMode) {
    const used = document.createElement("ul");
    used.className = "tm-used";
    for (const line of CORRECTIONS_USED) used.append(text("li", "", line));
    parts.push(text("div", "meta-context", "How corrections are used"), used);
  }
  return section("tm-corrections-section", heading, help, ...parts);
}

// ---------- Map: Timeline | Drivers (spec section 4; the data is worked out in signalsMap.js) ----------
const MAP_VIEWS = [
  ["timeline", "Timeline", "What happened when", "Drawn by code from the records' own timestamps and values. Each lane is a kind of record."],
  ["drivers", "Drivers", "What drives it", "Read left to right: what is happening, what drives it, and what could change it. The wording is Threadline's draft; the counts are from the records."],
];

function renderMapSection(thread) {
  const [, , heading, help] = MAP_VIEWS.find(([id]) => id === mapView) ?? MAP_VIEWS[0];
  const box = document.createElement("section");
  box.className = "tp-section tm";
  const head = document.createElement("div");
  head.className = "tm-head";
  const h = text("h3", "tp-heading", heading);
  h.append(helpDot(help));
  const views = document.createElement("div");
  views.className = "mode-switch tm-switch";
  views.setAttribute("role", "tablist");
  views.setAttribute("aria-label", "Map view");
  for (const [id, label, about] of MAP_VIEWS) {
    const b = text("button", "mode-option", label);
    b.type = "button";
    b.title = about;
    b.dataset.focus = `view-${id}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(mapView === id));
    b.onclick = () => {
      mapView = id;
      mapSelected = null;
      saveSetting("signalsMapView", id);
      rerenderKeepingFocus(b.dataset.focus);
    };
    views.append(b);
  }
  head.append(h, views);
  const tools = mapTools(thread);
  const form_ = editMode && causeFormOpen && canCorrect(thread) ? causeForm(thread) : null;

  const body = document.createElement("div");
  body.className = "tm-body";
  const main = document.createElement("div");
  main.className = "tm-main";
  const panel = document.createElement("aside");
  panel.className = "tm-panel";
  panel.setAttribute("aria-live", "polite");
  body.append(main, panel);

  // Selecting a box fills the panel beside the map, without redrawing (so keyboard focus stays put).
  const select = (item, button) => {
    mapSelected = `${mapView}:${item.key ?? item.id}`;
    for (const other of main.querySelectorAll(".tm-item.is-selected")) {
      other.classList.remove("is-selected");
      other.setAttribute("aria-pressed", "false");
    }
    button.classList.add("is-selected");
    button.setAttribute("aria-pressed", "true");
    fillMapPanel(panel, item, thread);
    panel.scrollIntoView({ block: "nearest", behavior: "smooth" }); // on a narrow window the panel sits under the map
  };
  const found = mapView === "drivers" ? drawDrivers(main, thread, select) : drawTimeline(main, thread, select);
  if (found) fillMapPanel(panel, found, thread);
  else panel.append(text("div", "meta-context", "Selected"), text("p", "brief-small", "Select any box to see the records behind it."));

  box.append(head, tools, form_ ?? "", body, mapLegend());
  if (editMode) box.classList.add("is-editing");
  // The timeline is drawn by code from the records; the drivers' wording is Threadline's draft.
  from(mapView === "drivers" ? "draft" : "records", box);
  const list_ = from("people", correctionsSection(thread));
  if (!list_) return box;
  const both = document.createElement("div");
  both.className = "tm-stack";
  both.append(box, list_);
  return both;
}

// One box on the map. It selects (it doesn't act), so it is flat, with a visible focus ring.
function mapItem(item, className, select, ...children) {
  const b = document.createElement("button");
  b.type = "button";
  const selected = mapSelected === `${mapView}:${item.key ?? item.id}`;
  b.className = `tm-item ${className}${selected ? " is-selected" : ""}`;
  b.setAttribute("aria-pressed", String(selected));
  b.append(...children.filter(Boolean));
  b.onclick = () => select(item, b);
  return b;
}
const barMark = () => {
  const bar = document.createElement("span");
  bar.className = "tm-bar";
  bar.setAttribute("aria-hidden", "true");
  return bar;
};
const stack = (...children) => {
  const s = document.createElement("span");
  s.className = "tm-words";
  s.append(...children.filter(Boolean));
  return s;
};

// Timeline: lanes by kind of record; the pattern window shaded; the first occasion open, the rest as strips.
function drawTimeline(main, thread, select) {
  const { occasions } = timelineData(thread, records, rules, new Date(), { original: showOriginal });
  let found = null;
  occasions.forEach((o, index) => {
    const key = `${thread.id}:${index}`;
    const open = toggledOccasions.has(key) ? index !== 0 : index === 0;
    const wrap = document.createElement("div");
    wrap.className = "tm-occasion";
    const strip = document.createElement("button");
    strip.type = "button";
    strip.className = "tm-strip";
    strip.dataset.focus = `occasion-${index}`;
    strip.setAttribute("aria-expanded", String(open));
    strip.append(whenTag(thread.windows[index]), text("span", "tm-strip-words", `${occasions.length > 1 ? `Occasion ${index + 1} of ${occasions.length}. ` : ""}${o.summary}`), text("span", "tm-strip-more", open ? "Hide" : "Show"));
    strip.onclick = () => {
      toggledOccasions.has(key) ? toggledOccasions.delete(key) : toggledOccasions.add(key);
      rerenderKeepingFocus(strip.dataset.focus);
    };
    wrap.append(strip);
    if (!open) {
      main.append(wrap);
      return;
    }

    const scroll = document.createElement("div");
    scroll.className = "tm-scroll";
    const track = document.createElement("div");
    track.className = "tm-track";
    track.style.setProperty("--hours", o.hours);
    const shade = document.createElement("div");
    shade.className = "tm-window";
    shade.style.setProperty("--from", o.window.from);
    shade.style.setProperty("--to", o.window.to);
    shade.append(text("span", "tm-window-label", o.window.label));
    track.append(shade);

    for (const lane of o.lanes) {
      const row = document.createElement("div");
      row.className = `tm-lane tm-lane-${lane.id}`;
      row.style.setProperty("--rows", lane.rows);
      const area = document.createElement("div");
      area.className = "tm-lane-area";
      if (lane.items.length === 0) area.append(text("span", "tm-none", `None in these hours`));
      for (const item of lane.items) {
        const b = lane.id === "flow"
          ? mapItem(item, `tm-flow${item.crossed ? " is-crossed" : ""}`, select,
            text("b", "tm-big", item.value), ...item.others.map((v) => text("span", "tm-sub", v)))
          : mapItem(item, `tm-event tm-${item.relation}${item.mark ? " is-edited" : ""}`, select, barMark(),
            stack(text("span", "tm-title", item.title), item.text ? text("span", "tm-sub", item.text) : null,
              item.mark ? text("span", "tm-edited", `Edited: ${item.mark.by}`) : null,
              reference([item.time, item.mark ? "" : item.note, item.safety ? "safety-relevant" : ""].filter(Boolean).join(" · "))));
        if (item.span) b.style.setProperty("--span", item.span);
        b.style.setProperty("--at", item.at);
        b.style.setProperty("--row", item.row);
        b.title = [item.time, item.title, item.text].filter(Boolean).join("\n");
        b.setAttribute("aria-label", `${lane.label}: ${[item.time, item.title, ...(item.others ?? []), item.crossed ? "crossed the triggers" : "", item.note, item.mark ? `edited: ${item.mark.by}` : ""].filter(Boolean).join(", ")}`);
        area.append(b);
        if (b.classList.contains("is-selected")) found = item;
      }
      const name = text("div", "tm-lane-label", lane.label);
      // The flow cards show only figures; the lane says which measure the big number is.
      if (lane.id === "flow" && lane.items.length) name.append(text("span", "tm-lane-note", `Big number: ${lane.items[0].label}`));
      row.append(name, area);
      track.append(row);
    }

    const axis = document.createElement("div");
    axis.className = "tm-lane tm-axis";
    const ticks = document.createElement("div");
    ticks.className = "tm-lane-area";
    ticks.setAttribute("aria-hidden", "true");
    o.ticks.forEach((label, i) => {
      const tick = text("span", "tm-tick", label);
      tick.style.setProperty("--at", i);
      ticks.append(tick);
    });
    axis.append(text("div", "tm-lane-label", ""), ticks);
    track.append(axis);
    scroll.append(track);
    wrap.append(scroll);
    main.append(wrap);
  });
  if (occasions.length === 0) main.append(text("p", "brief-small", "This Thread has no time windows to draw."));
  return found;
}

// Drivers: four columns built from the analysis the Thread already holds. Dashed = no record behind it yet.
function drawDrivers(main, thread, select) {
  const { columns } = driversData(thread, records, rules, new Date(), { original: showOriginal });
  let found = null;
  const scroll = document.createElement("div");
  scroll.className = "tm-scroll";
  const grid = document.createElement("div");
  grid.className = "tm-drivers";
  for (const column of columns) {
    const col = document.createElement("div");
    col.className = `tm-column tm-column-${column.id}`;
    col.append(text("div", "meta-context", column.label));
    if (column.items.length === 0) col.append(text("p", "brief-small", "None in the draft."));
    for (const item of column.items) {
      const kind = item.trust_label.toLowerCase();
      const b = mapItem(item, `tm-driver tm-${kind}${item.dashed ? " is-dashed" : ""}${item.recommended ? " is-recommended" : ""}${column.id === "outcome" ? " is-outcome" : ""}`, select,
        barMark(), stack(text("span", "tm-title", plainTimes(item.title)), reference(item.sub)));
      b.setAttribute("aria-label", `${column.label}: ${item.title}. ${item.sub}. ${item.trust_label}`);
      col.append(b);
      if (b.classList.contains("is-selected")) found = item;
    }
    grid.append(col);
  }
  scroll.append(grid);
  main.append(scroll);
  return found;
}

function mapLegend() {
  const box = document.createElement("div");
  box.className = "tm-legend";
  const entries = mapView === "drivers"
    ? [["tm-observed", "From the records"], ["tm-authoritative", "From policy"], ["tm-suggested is-dashed", "Suggested, needs a decision"], ["tm-inferred is-dashed", "Proposed, no record behind it yet"]]
    : [["tm-cited", "Cited in the draft"], ["tm-policy", "Policy"], ["tm-not-cited", "Seen nearby, not counted as support"], ["tm-flow is-crossed", "Hour that crossed every trigger"]];
  entries.push(["tm-experiential", "Staff input (a person's correction)"]);
  for (const [className, label] of entries) {
    const item = text("span", "tm-legend-item", label);
    const swatch = document.createElement("span");
    swatch.className = `tm-swatch ${className}`;
    swatch.setAttribute("aria-hidden", "true");
    item.prepend(swatch);
    box.append(item);
  }
  return box;
}

// Beside the map: the records (or, for an option, the evidence items) behind the selected box.
function fillMapPanel(panel, item, thread) {
  panel.innerHTML = "";
  const facts = document.createElement("div");
  facts.className = "signals-facts";
  const trust = item.trust_label ?? (item.relation === "policy" ? "Authoritative" : ["flow", "cited"].includes(item.relation) ? "Observed" : null);
  facts.append(trust ? trustTag(trust) : text("span", "tag", item.note));
  if (item.source_ids?.length) facts.append(text("span", "brief-small", plural(new Set(item.source_ids).size, "record")));
  panel.append(text("div", "meta-context", "Selected"), text("div", "tm-panel-title", plainTimes(item.title)), facts);

  if (item.correction_id) {
    const c = (thread.corrections ?? []).find((x) => x.id === item.correction_id);
    panel.append(text("p", "", item.sub ?? item.note), text("p", "brief-small", `Why: ${c?.reason ?? ""}`));
    if (c?.cause.time_range) panel.append(text("p", "brief-small", `When: ${whenText(c.cause.time_range)}`));
    panel.append(text("p", "brief-small", "Staff input: not in the records, and not sent to the AI."));
    if (editMode && canCorrect(thread)) panel.append(button("Undo", "", false, () => act(thread, () => undoCorrection(thread, role, item.correction_id), `Undid ${item.correction_id}`)));
    return;
  }

  if (item.option_id) {
    const run = current(thread);
    const option = run.steps.options.options.find((o) => o.option_id === item.option_id);
    if (option) panel.append(text("p", "", option.description));
    const items = (item.evidence_ids ?? []).map((id) => run.steps.evidence?.find((e) => e.evidence_id === id)).filter(Boolean);
    if (items.length === 0) panel.append(text("p", "brief-small", "No library evidence."));
    for (const e of items) {
      const card = text("div", "tm-record", "");
      card.append(text("div", "tp-card-title", e.title), text("p", "brief-small", `${e.source_type}, strength ${e.strength}. ${e.citation}`), reference(e.evidence_id));
      if (e.synthetic_placeholder) card.append(placeholderTag());
      panel.append(card);
    }
    panel.append(text("p", "brief-small", "A suggestion from Threadline. It needs a decision by a person; nothing is applied automatically."));
    return;
  }
  if (!item.source_ids?.length) {
    panel.append(text("p", "brief-small", "No record is cited for this: it is proposed by Threadline and unconfirmed."));
    return;
  }
  for (const r of recordDetails(item.source_ids, thread, records, rules)) {
    const card = text("div", "tm-record", "");
    if (r.title) card.append(text("div", "tp-card-title", r.title));
    if (r.text) card.append(text("p", "", r.text));
    if (r.values.length) {
      const values = document.createElement("p");
      r.values.forEach((v, i) => values.append(i ? " · " : "", `${v.label}: `, text("b", "", v.text)));
      card.append(values);
    }
    card.append(reference([r.source_id, r.kind.toLowerCase(), r.when].filter(Boolean).join(" · ")));
    panel.append(card);
  }
  markPanel(panel, item, thread);
}

// Redraw, then put keyboard focus back on the control that was pressed.
function rerenderKeepingFocus(focusKey) {
  renderSignals();
  $("signals-detail").querySelector(`[data-focus="${focusKey}"]`)?.focus();
}

// ---------- Forms opened from the header ----------
function chooseOptionForm(thread) {
  const { options, recommendation } = current(thread).steps.options;
  const box = document.createElement("div");
  box.className = "inline-form";
  box.append(text("label", "", "Which option? (This records a decision only; nothing is applied.)"));
  let chosen = null;
  const choices = [...options.filter((o) => o.option_id !== recommendation.leading_option_id), { option_id: "none", title: "None of these for now" }];
  for (const o of choices) {
    const row = document.createElement("label");
    row.className = "inline-choice";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "signals-option";
    radio.onchange = () => {
      chosen = o.option_id;
      record.disabled = false;
    };
    row.append(radio, ` ${o.title}`);
    box.append(row);
  }
  const record = button("Record decision", "primary", true, () => act(thread, () => recordDecision(thread, role, chosen), "Decision recorded (nothing is applied automatically)"));
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(record, button("Cancel", "", false, () => { form = null; renderSignals(); }));
  box.append(row);
  return box;
}

function outcomeForm(thread) {
  const box = document.createElement("div");
  box.className = "inline-form";
  box.append(text("label", "", "What happened, and did it help?"));
  const input = document.createElement("textarea");
  input.className = "rules-input";
  const helped = document.createElement("select");
  helped.className = "model-select";
  for (const h of ["Yes", "Partly", "No", "Too early to tell"]) helped.add(new Option(h, h));
  const close = button("Close Thread", "primary", true, () => act(thread, () => closeWithOutcome(thread, role, { whatHappened: input.value, helped: helped.value }), "Thread closed"));
  input.oninput = () => (close.disabled = !input.value.trim());
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(helped, close, button("Cancel", "", false, () => { form = null; renderSignals(); }));
  box.append(input, row);
  return box;
}

// Details for one option: trade-off, pressure transfer, roles, how we'd know, when to revisit.
function optionDetails(o, evidence) {
  const d = document.createElement("div");
  d.className = "brief-option-details";
  d.append(
    labelled("Local fit / trade-off", o.local_fit),
    labelled("Possible pressure transfer", o.possible_pressure_transfer),
    labelled("Roles to involve", o.roles_to_involve.join(", ") || "—"),
    labelled("How we would know", o.how_we_would_know),
    labelled("Revisit or stop if", `${o.revisit_or_stop_if} (review after ${o.revisit_after_days} days)`),
  );
  const ev = o.evidence_ids.map((id) => evidence.find((e) => e.evidence_id === id)).filter(Boolean);
  d.append(text("p", "brief-small", `Evidence: ${ev.length ? ev.map((e) => e.evidence_id).join(", ") : "No library evidence"} (strength ${o.evidence_strength})`));
  if (ev.some((e) => e.synthetic_placeholder)) d.append(placeholderTag());
  return d;
}

function validationStatus(thread) {
  if (thread.status === "Validated pattern" || thread.decision) return "confirmed by a front-line lead";
  if (thread.status === "Under review") return "waiting for a front-line lead";
  if (thread.status === "Not confirmed") return "not confirmed";
  return "not yet sent";
}

// "Discuss in a conversation": the records behind this Thread, opened in a Chat conversation.
async function discussSignal(thread) {
  try {
    const files = [];
    for (const name of thread.files) {
      const raw = await storage.readProcessedFile(name);
      files.push({ name, raw });
    }
    await discussInThread({ title: `Signal: ${thread.pattern_type} (${thread.location})`, domain: thread.domain, files,
      threadId: thread.id, threadTitle: `${thread.pattern_type} (${thread.location})` });
  } catch (err) {
    toast(`Couldn't open the records: ${err.message}`);
  }
}

// ---------- Acting on a Thread ----------
function openForm(thread, kind, at = "top") {
  form = form?.threadId === thread.id && form.kind === kind && form.at === at ? null : { threadId: thread.id, kind, at };
  renderSignals();
  // Keep the panel whose button was pressed in view, with its form under it.
  document.querySelector(`.tp-actions-${at}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// Run a human action (from threads.js), save, and redraw. Refusals show as a message.
async function act(thread, action, done) {
  try {
    action();
  } catch (err) {
    toast(err.message);
    return;
  }
  form = null;
  await storage.saveSignalThread(thread);
  threads = await storage.listSignalThreads();
  toast(done);
  updateBadge();
  renderSignals();
}

// A text box that appears in place (no pop-up windows), with Submit and Cancel.
function inlineForm({ label, multiline = false, submit, onSubmit }) {
  const box = document.createElement("div");
  box.className = "inline-form";
  box.append(text("label", "", label));
  const input = document.createElement(multiline ? "textarea" : "input");
  input.className = "rules-input";
  input.maxLength = 1000;
  const send = button(submit, "primary", true, () => onSubmit(input.value));
  if (multiline) input.rows = 2;
  // A text box grows with what's typed (up to a limit set in styles.css, then it scrolls).
  const grow = () => {
    if (!multiline) return;
    input.style.height = "auto";
    input.style.height = `${input.scrollHeight + 2}px`;
  };
  input.oninput = () => {
    send.disabled = !input.value.trim();
    grow();
  };
  const cancel = button("Cancel", "", false, () => {
    form = null;
    renderSignals();
  });
  const row = document.createElement("div");
  row.className = "card-actions";
  row.append(send, cancel);
  box.append(input, row);
  setTimeout(() => input.focus());
  return box;
}

// ---------- Badge on the Signals mode button ----------
// app.js calls this each time it redraws the mode switch.
export function updateBadge() {
  const waiting = threads.filter((t) => t.status === "Flagged").length;
  for (const badge of document.querySelectorAll('.mode-option[data-mode="signals"] .mode-badge')) {
    badge.hidden = waiting === 0;
    badge.textContent = String(waiting);
    badge.title = `${plural(waiting, "flagged Thread")} waiting for review`;
  }
}

// ---------- Small helpers ----------
// When it happened: one tag per time window (the first three; the rest as a count, listed on hover).
const WHEN_TAGS = 3;
function whenTags(windows) {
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

function text(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = content;
  return node;
}

function button(label, kind, disabled, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `signals-button${kind ? ` is-${kind}` : ""}`;
  b.textContent = label;
  b.disabled = disabled;
  b.onclick = onClick;
  return b;
}

function list(items) {
  const ul = document.createElement("ul");
  for (const item of items) ul.append(text("li", "", item));
  return ul;
}

// Source of a claim: the shared tag (signals-parts.js).
const trustChip = trustTag;

function sourceIds(ids) {
  return text("span", "brief-sources", ids.length ? ` ${ids.join(", ")}` : " no source (unconfirmed)");
}

function labelled(label, value, trust) {
  const p = document.createElement("p");
  p.className = "brief-labelled";
  p.append(text("strong", "", `${label}: `), value ?? "");
  if (trust) p.append(" ", trustChip(trust));
  return p;
}

function placeholderTag() {
  const tag = text("span", "placeholder-tag", "Placeholder evidence");
  tag.title = "This recommendation relies on placeholder evidence items that the founder will replace with curated summaries.";
  return tag;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function timeOfDay(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
function shortWhen(iso) {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function readSetting(name, fallback) {
  try {
    return localStorage.getItem(name) ?? fallback;
  } catch {
    return fallback;
  }
}
function readJsonList(name) {
  try {
    const value = JSON.parse(readSetting(name, "[]"));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
function readJsonSetting(name) {
  try {
    const value = JSON.parse(readSetting(name, "{}"));
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}
function saveSetting(name, value) {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Not important enough to bother you about.
  }
}

