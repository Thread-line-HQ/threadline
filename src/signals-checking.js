// signals-checking.js — Showing the checking: the short steps played the first time a Thread's latest run is opened.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { verificationSummary, checkSequence } from "./evidenceView.js";
import { actionButton } from "./signals-parts.js";
import { icons } from "./icons.js";
import { sigState } from "./signals-state.js";
import { $, text, readJsonList, saveSetting } from "./signals-helpers.js";
import { showStep } from "./signals-thread.js";

// ---------- Showing the checking (design update, phase 4) ----------
// The first time a Thread's latest run is opened, the checks code ran on it play as up to three
// short steps over about 1.5 seconds, then the page's parts appear. Afterwards a one-line summary
// stays under the title. Every number comes from checkSequence (evidenceView.js), the saved run's
// own check results. Skip finishes it; a redraw resumes it; under reduced motion it never plays.
const CHECK_STEP_MS = 480;
const checksShown = new Set(readJsonList("signalsChecksShown"));
const checkKey = (thread) => `${thread.id}@${current(thread)?.time ?? ""}`;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function markChecksShown(key) {
  checksShown.add(key);
  saveSetting("signalsChecksShown", JSON.stringify([...checksShown].slice(-200)));
}
// For the Thread being drawn: starts the sequence the first time, or keeps it where it was.
function checkingFor(thread) {
  if (sigState.checking && sigState.checking.threadId !== thread.id) stopChecking();
  const plan = checkSequence(current(thread).meta?.verification);
  const key = checkKey(thread);
  if (!sigState.checking && plan && !checksShown.has(key)) {
    if (reducedMotion()) markChecksShown(key);
    else {
      sigState.checking = { key, threadId: thread.id, step: 0, steps: plan.steps, timers: [] };
      plan.steps.forEach((_, i) => { if (i) sigState.checking.timers.push(setTimeout(() => advanceChecking(i), i * CHECK_STEP_MS)); });
      sigState.checking.timers.push(setTimeout(() => finishChecking(false), plan.steps.length * CHECK_STEP_MS + 120));
      announce(plan.steps[0].doing);
    }
  }
  return plan;
}
function stopChecking() {
  sigState.checking?.timers.forEach(clearTimeout);
  sigState.checking = null;
}
function advanceChecking(i) {
  if (!sigState.checking) return;
  sigState.checking.step = i;
  const box = document.querySelector(".tl-checking");
  box?.querySelectorAll(".tl-checking-step").forEach((li, n) => paintCheckStep(li, n));
  announce(`${sigState.checking.steps[i - 1].done}. ${sigState.checking.steps[i].doing}`);
}
// Ends it: the steps give way to the summary and the page's parts appear. Counts as shown only if
// the Thread was on screen to see it (it plays again if you'd already gone to another view).
export function finishChecking(focus) {
  if (!sigState.checking) return;
  const { key } = sigState.checking;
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
  const state = i < sigState.checking.step ? "done" : i === sigState.checking.step ? "on" : "next";
  li.className = `tl-checking-step is-${state}`;
  li.querySelector(".tl-checking-mark").innerHTML = state === "done" ? icons.circleCheck(18) : ""; // our own SVG
  li.querySelector(".tl-checking-words").textContent = state === "done" ? sigState.checking.steps[i].done : sigState.checking.steps[i].doing;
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
// "What was checked ›": to the checks, under "Is it real?".
function checksLink() {
  const more = text("button", "text-button tl-check-summary-more", "What was checked ›");
  more.type = "button";
  more.onclick = () => {
    showStep("real");
    requestAnimationFrame(() => $("signals-detail").querySelector(".tp-checks")?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" }));
  };
  return more;
}
// The short line in the "What Threadline noticed" card, with the same link when there were checks.
export function checkLine(words, linked) {
  const p = text("p", "brief-small tl-check-short", words);
  if (linked) p.append(" ", checksLink());
  return p;
}
// Under the title: the steps while they play, then (and every time after) the one-line summary.
export function checkingLine(thread) {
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
  summary.append(mark, text("span", "tl-check-summary-words", `${plan.summary}.`), checksLink());
  if (sigState.checking?.threadId !== thread.id) return [summary];
  summary.hidden = true;
  const box = document.createElement("div");
  box.className = "tl-checking";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Checking this Thread against its records");
  const ol = document.createElement("ol");
  ol.className = "tl-checking-steps";
  sigState.checking.steps.forEach((_, i) => {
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
