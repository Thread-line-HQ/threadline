// signals-thread.js — The Thread page frame: the header, the outline, the six steps in order, opening a Thread,
// and the origin labels and section frame every part uses.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { icons } from "./icons.js";
import { whenText } from "./signalsFormat.js";
import {
  contextLine, titleLine, updatedNote, statusPill, confidenceMeter, occasionMarks, reference,
} from "./signals-parts.js";
import { dayOfAction } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { finishChecking, checkingLine } from "./signals-checking.js";
import { $, whenTags, text, saveSetting } from "./signals-helpers.js";
import { renderSignals, renderDigest } from "./signals-page.js";
import { kindHere } from "./signals-setup.js";
import { actionsPanel, renderStepper } from "./signals-step-decide.js";
import { detailSection } from "./signals-step-detail.js";
import {
  trendSection, noticedSection, tilesSection, renderCard, contextNotes,
} from "./signals-step-happened.js";
import { optionsSection } from "./signals-step-options.js";
import { chartAndQuotes, checksSection, policySection, dontFitSection } from "./signals-step-real.js";
import { renderMapSection } from "./signals-step-why.js";
import { helpDot, withHelp } from "./signals-tips.js";
import { traceSection } from "./signals-trace.js";
import { lifecycleNotes, sinceDecisionSection } from "./signals-lifecycle.js";

export function renderDetail() {
  const detail = $("signals-detail");
  detail.innerHTML = "";
  if (sigState.showingDigest) detail.append(renderDigest());
  const thread = sigState.threads.find((t) => t.id === sigState.selectedId);
  if (!thread) {
    detail.append(text("p", "signals-empty", "Select a Thread to see its summary, evidence, map and options."));
    return;
  }
  // Back to the list: only shown on a phone-sized window, where the list is hidden (styles.css).
  const back = text("button", "text-button tp-back", "‹ All Threads");
  back.type = "button";
  back.onclick = () => {
    sigState.selectedId = null;
    sigState.form = null;
    sigState.mapSelected = null;
    sigState.editMode = false;
    sigState.causeFormOpen = false;
    renderSignals();
    $("signals").scrollTop = 0;
    $("signals-threads").querySelector(".signals-row")?.focus();
  };
  detail.append(back, renderHeader(thread), renderStepper(thread), renderOutline(), originKey());
  // Each part is labelled with where it comes from (ORIGINS): the AI's draft, the records, code's
  // checks, or people. Nothing appears twice on the page.
  const frontLine = kindHere(thread) === "front-line";
  const parts = {
    happened: [frontLine ? from("draft", renderCard(thread)) : null, from("draft", noticedSection(thread)), from("records", trendSection(thread)), from("people", contextNotes(thread)), from("records", tilesSection(thread))],
    real: [from("records", chartAndQuotes(thread)), from("checks", checksSection(thread)), from("draft", policySection(thread)), from("draft", dontFitSection(thread)), traceSection(thread)],
    why: [renderMapSection(thread)],
    options: [from("draft", optionsSection(thread))],
    decide: [from("checks", sinceDecisionSection(thread)), actionsPanel(thread, "end")],
    detail: [detailSection(thread)],
  };
  for (const step of THREAD_STEPS) detail.append(stepGroup(step, parts[step.id].filter(Boolean)));
  // While the checking plays (checkingLine), the parts wait; they appear when it finishes.
  if (sigState.checking?.threadId === thread.id) for (const el of detail.querySelectorAll(".tp-group, .origin-key")) el.classList.add("tl-pending");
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
export function showStep(id, smooth = true) {
  const group = document.getElementById(`tp-step-${id}`);
  if (!group) return;
  // Going straight to a later step finishes the checking (it would play out of sight).
  if (sigState.checking && id !== THREAD_STEPS[0].id) finishChecking(false);
  group.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  const title = group.querySelector(".tp-group-title");
  title?.setAttribute("tabindex", "-1");
  title?.focus({ preventScroll: true });
}
// The outline marks the step you are reading: the last one whose top has passed the outline.
export function markOutline() {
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
  if (!sigState.threads.some((t) => t.id === id)) return sigState.toast("That Thread is no longer in Signals.");
  sigState.view = "threads";
  saveSetting("signalsView", sigState.view);
  openThread(id);
}
// Opens a Thread from the list or the Overview at the step that matters for it.
export function openThread(id) {
  sigState.selectedId = id;
  sigState.form = null;
  sigState.mapSelected = null;
  sigState.editMode = false;
  sigState.causeFormOpen = false;
  sigState.showingDigest = false;
  renderSignals();
  $("signals-detail").scrollTop = 0;
  $("signals").scrollTop = 0; // on a phone-sized window the whole page scrolls
  const thread = sigState.threads.find((t) => t.id === id);
  const step = thread && openingStep(thread);
  if (step) showStep(step, false);
  else {
    const title = $("signals-detail").querySelector(".meta-title");
    title?.setAttribute("tabindex", "-1");
    title?.focus({ preventScroll: true });
  }
  markOutline();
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
  const id = reference(thread.id);
  id.classList.add("tl-thread-id"); // the system font with tabular figures, like the date beside it
  foot.append(updatedNote(thread.updated_at), id);
  about.append(contextLine(thread.domain, thread.location), titleLine(thread.pattern_type), ...checkingLine(thread), whenTags(thread.windows), facts, foot);

  head.append(about, actionsPanel(thread, "top"));

  if (thread.decision) {
    head.append(text("div", "brief-decision", `Decision recorded: ${thread.decision.option_title}${thread.decision.was_recommended ? " (the recommendation)" : ""} · ${thread.decision.role} · ${whenText(thread.decision.date.slice(0, 10))}.`));
    if (["Decision recorded", "Outcome review due"].includes(thread.status)) head.append(text("p", "brief-small", `Revisit or stop if: ${thread.decision.revisit_or_stop_if || "not stated"}`));
  }
  for (const e of thread.earlier_decisions ?? []) {
    head.append(text("p", "brief-small", `Before it was reopened (${e.reopened.role}, ${dayOfAction(e.reopened.time)}): ${e.decision ? `decision ${e.decision.option_title}` : "no decision"}${e.outcome ? `; outcome ${e.outcome.helped}` : ""}. Why reopened: ${e.reopened.reason}`));
  }
  if (thread.outcome) head.append(text("div", "brief-decision", `Outcome: ${thread.outcome.helped}. ${thread.outcome.what_happened} (${thread.outcome.role}, ${whenText(thread.outcome.date.slice(0, 10))})`));
  head.append(...lifecycleNotes(thread)); // earlier and joined Threads, waiting too long (signals-lifecycle.js)
  return head;
}
// Where a part of the screen comes from, so a reader can tell the AI's wording from the records
// and from what people did. Shown as a small label beside the heading and a coloured edge.
const ORIGINS = {
  draft: ["Threadline's draft", "Worded by Threadline's AI and checked by code against the records. A person judges it."],
  records: ["From the records", "Counted or quoted by code, straight from the record files. No AI wording."],
  checks: ["Checked by code", "Code compared what the AI wrote with the records. No AI judgement."],
  people: ["From people", "Added or decided by a person, shown by their role."],
};
export function originLabel(kind) {
  const [label, about] = ORIGINS[kind];
  const chip = text("span", `origin origin-${kind}`, label);
  chip.title = about;
  return chip;
}
// Marks a part with where it comes from: a label after its first heading (or above it, for the
// number tiles), and data-origin for the coloured edge.
export function from(kind, box) {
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
export function section(className, heading, help, ...children) {
  const box = document.createElement("section");
  box.className = `tp-section ${className}`;
  if (heading) {
    const h = text("h3", "tp-heading", heading);
    if (help) h.append(helpDot(help, heading));
    box.append(h);
  }
  box.append(...children.filter(Boolean));
  return box;
}
// A panel that can fold up (the Overview's "When patterns occurred" and "Decisions and follow-ups").
// The toggle is a real button holding the heading words (the "i" help sits beside it, not inside it).
// Folded, the body is hidden and one line of `summary` stays, so nothing important disappears.
// `onToggle(collapsed)` saves the choice and redraws; `id` makes the focus key and the body's id.
export function collapsibleSection(className, heading, help, { id, collapsed, summary, onToggle }, ...children) {
  const box = document.createElement("section");
  box.className = `tp-section ${className}${collapsed ? " is-collapsed" : ""}`;
  const bodyId = `panel-body-${id}`;
  const h = document.createElement("h3");
  h.className = "tp-heading";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "tp-collapse";
  toggle.dataset.focus = `panel-toggle-${id}`;
  toggle.setAttribute("aria-expanded", String(!collapsed));
  toggle.setAttribute("aria-controls", bodyId);
  const chevron = document.createElement("span");
  chevron.className = "tp-collapse-chevron";
  chevron.setAttribute("aria-hidden", "true");
  chevron.innerHTML = icons.chevronDown(14); // our own SVG
  toggle.append(chevron, document.createTextNode(heading));
  toggle.onclick = () => onToggle(!collapsed);
  h.append(toggle);
  if (help) h.append(helpDot(help, heading));
  box.append(h);
  if (collapsed && summary) box.append(text("p", "tp-collapsed-summary", summary));
  const body = document.createElement("div");
  body.className = "tp-section-body";
  body.id = bodyId;
  body.hidden = collapsed;
  body.append(...children.filter(Boolean));
  box.append(body);
  return box;
}
