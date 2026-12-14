// signals-tips.js — The small "i" help tips: the dot, the box and where it sits.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { text } from "./signals-helpers.js";

// A small "i" button with a one-line explanation. Tap or click opens it (and again closes it);
// with a mouse, resting on it opens it too. Escape, a tap elsewhere, or scrolling closes it.
// The explanation sits in one pop-over on the page, kept inside the window, so it is never cut
// off at the edge of a card or the screen.
let tipFor = null; // the "i" whose explanation is open
let tipPinned = false; // opened by a click or tap (stays open), not just by resting the mouse on it
let tipCount = 0;
// `about` (the heading or label it sits beside) makes the button's name short: "About <about>".
// The tip itself is then its description, read after the name. Without it the name is the whole tip.
export function helpDot(words, about) {
  const dot = text("button", "help", "i");
  dot.type = "button";
  dot.dataset.tip = words;
  if (about) {
    const desc = text("span", "tl-visually-hidden", words);
    desc.id = `tip-desc-${++tipCount}`;
    dot.append(desc);
    dot.dataset.desc = desc.id;
    dot.setAttribute("aria-label", `About ${about}`);
    dot.setAttribute("aria-describedby", desc.id);
  } else {
    dot.setAttribute("aria-label", `About this: ${words}`);
  }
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
  dot.setAttribute("aria-describedby", dot.dataset.desc ? `${dot.dataset.desc} signals-tip` : "signals-tip");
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
export function hideTip() {
  const box = document.getElementById("signals-tip");
  if (box) box.hidden = true;
  if (tipFor) {
    tipFor.setAttribute("aria-expanded", "false");
    // Back to its own description (if it has one), not the pop-over.
    if (tipFor.dataset.desc) tipFor.setAttribute("aria-describedby", tipFor.dataset.desc);
    else tipFor.removeAttribute("aria-describedby");
  }
  tipFor = null;
  tipPinned = false;
}
export function withHelp(node, words) {
  const wrap = document.createElement("span");
  wrap.className = "tp-with-help";
  wrap.append(node, helpDot(words));
  return wrap;
}
