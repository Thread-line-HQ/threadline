// signals-tour.js — The tour of the Signals screen: its steps, the outline around each part and where the box sits.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { actionButton } from "./signals-parts.js";
import { sigState } from "./signals-state.js";
import { finishChecking } from "./signals-checking.js";
import { $, text, saveSetting } from "./signals-helpers.js";
import { renderSignals } from "./signals-page.js";
import { hideTip } from "./signals-tips.js";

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
let tourFrom = null; // where focus was when the tour started, to return it after
export function tourButton(words) {
  const b = text("button", "text-button tour-start", words);
  b.type = "button";
  b.onclick = () => startTour(b);
  return b;
}
export function showView(id) {
  sigState.showingDigest = false;
  if (sigState.view !== id) {
    sigState.view = id;
    saveSetting("signalsView", id);
  }
  renderSignals();
}
// Opens the Thread page. With `prefer`, a Thread that shows the part well is chosen if the
// one open doesn't (for the tour: one whose findings were checked, so the list isn't empty).
function showThread(prefer) {
  sigState.showingDigest = false;
  sigState.view = "threads";
  saveSetting("signalsView", sigState.view);
  if (!sigState.threads.some((t) => t.id === sigState.selectedId)) sigState.selectedId = sigState.threads[0]?.id ?? null;
  const open = sigState.threads.find((t) => t.id === sigState.selectedId);
  if (prefer && open && !prefer(open)) sigState.selectedId = sigState.threads.find(prefer)?.id ?? sigState.selectedId;
  sigState.form = null;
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
  sigState.tourAt = -1;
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
  sigState.tourAt = i;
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
      else if (e.key === "ArrowRight") showTourStep(sigState.tourAt + 1);
      else if (e.key === "ArrowLeft" && sigState.tourAt > 0) showTourStep(sigState.tourAt - 1, -1);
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
export function placeTour() {
  const layer = $("signals-tour");
  const step = TOUR[sigState.tourAt];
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
addEventListener("resize", () => { if (sigState.tourAt >= 0) placeTour(); });
document.addEventListener("scroll", () => { if (sigState.tourAt >= 0) placeTour(); }, true);
