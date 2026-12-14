// signals-step-why.js — Thread page, step 3 "Why it happens": the map (timeline and drivers) and the records beside it.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current, undoCorrection } from "./threads.js";
import { whenText, plainTimes } from "./signalsFormat.js";
import { whenTag, trustTag, reference } from "./signals-parts.js";
import { timelineData, driversData, recordDetails } from "./signalsMap.js";
import { numberTiles } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import {
  canCorrect, mapTools, causeForm, markPanel, correctionsSection,
} from "./signals-corrections.js";
import {
  $, text, button, placeholderTag, plural, readSetting, saveSetting,
} from "./signals-helpers.js";
import { renderSignals } from "./signals-page.js";
import { act } from "./signals-step-decide.js";
import { from, originLabel, showStep } from "./signals-thread.js";
import { helpDot } from "./signals-tips.js";

let mapView = readSetting("signalsMapView", "timeline"); // the Map tab: "timeline" or "drivers" (remembered)
const toggledOccasions = new Set(); // timeline occasions opened or closed by hand (the first starts open)

// ---------- Map: Timeline | Drivers (spec section 4; the data is worked out in signalsMap.js) ----------
const MAP_VIEWS = [
  ["timeline", "Timeline", "What happened when", "Drawn by code from the records' own timestamps and values. Each lane is a kind of record."],
  ["drivers", "Drivers", "What drives it", "Read left to right: what is happening, what drives it, and what could change it. The wording is Threadline's draft; the counts are from the records."],
];

export function renderMapSection(thread) {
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
      sigState.mapSelected = null;
      saveSetting("signalsMapView", id);
      rerenderKeepingFocus(b.dataset.focus);
    };
    views.append(b);
  }
  head.append(h, views);
  const tools = mapTools(thread);
  const form_ = sigState.editMode && sigState.causeFormOpen && canCorrect(thread) ? causeForm(thread) : null;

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
    sigState.mapSelected = `${mapView}:${item.key ?? item.id}`;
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
  if (sigState.editMode) box.classList.add("is-editing");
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
  const selected = sigState.mapSelected === `${mapView}:${item.key ?? item.id}`;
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
  const { occasions } = timelineData(thread, sigState.records, sigState.rules, new Date(), { original: sigState.showOriginal });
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
  const { columns } = driversData(thread, sigState.records, sigState.rules, new Date(), { original: sigState.showOriginal });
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
    if (sigState.editMode && canCorrect(thread)) panel.append(button("Undo", "", false, () => act(thread, () => undoCorrection(thread, sigState.role, item.correction_id), `Undid ${item.correction_id}`)));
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
    panel.append(text("p", "brief-small", "A suggestion from Threadline."));
    return;
  }
  if (!item.source_ids?.length) {
    panel.append(text("p", "brief-small", "No record is cited for this: it is proposed by Threadline and unconfirmed."));
    return;
  }
  for (const r of recordDetails(item.source_ids, thread, sigState.records, sigState.rules)) {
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
export function rerenderKeepingFocus(focusKey) {
  renderSignals();
  $("signals-detail").querySelector(`[data-focus="${focusKey}"]`)?.focus();
}

// ---------- The board (design update 2026-12-08): the drivers map at the top of the Thread page ----------
// Read left to right, like the Drivers map below: the outcome measure, what drives it, and
// Threadline's suggestion, joined by lines. Same data as the Drivers map (driversData), so the
// wording, trust labels and dashed "no record behind it yet" items are the same. Selecting a
// driver traces its lines; nothing here changes the Thread.
let boardPick = null; // `${thread.id}:${driver id}` of the traced driver, or null

export function driverBoard(thread) {
  const { columns } = driversData(thread, sigState.records, sigState.rules, new Date(), { original: sigState.showOriginal });
  const items = (id) => columns.find((c) => c.id === id)?.items ?? [];
  const [outcome] = items("outcome");
  const drivers = items("primary");
  const suggestion = items("changes").find((c) => c.recommended);
  const [lead] = numberTiles(thread, sigState.records, sigState.rules);

  const board = document.createElement("div");
  board.className = "tl-board";
  const canvas = document.createElement("div");
  canvas.className = "tl-board-canvas";
  const links = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  links.setAttribute("class", "tl-board-links");
  links.setAttribute("aria-hidden", "true");

  // The outcome measure: the leading trigger measure at its worst hour, from the records.
  const out = document.createElement("div");
  out.className = "tl-board-outcome";
  out.append(text("div", "tl-board-kicker", "Outcome measure"), text("div", "tl-board-title", lead?.label ?? outcome?.title ?? thread.pattern_type));
  if (lead) {
    const value = text("div", "tl-board-value", lead.value);
    value.append(text("span", "tl-board-unit", ` ${lead.unit}`));
    out.append(value, text("div", "tl-board-under", lead.under));
  }
  out.append(text("div", "tl-board-under", plural(thread.windows.length, "occasion")));

  // What drives it: the primary drivers, numbered; each one traces its lines when selected.
  const mid = document.createElement("div");
  mid.className = "tl-board-drivers";
  mid.append(text("div", "tl-board-kicker", "What drives it"));
  if (drivers.length === 0) mid.append(text("p", "brief-small", "No drivers in the draft."));
  const pickedId = boardPick?.startsWith(`${thread.id}:`) ? boardPick.slice(thread.id.length + 1) : null;
  drivers.forEach((d, i) => {
    const b = document.createElement("button");
    b.type = "button";
    const picked = pickedId === d.id;
    b.className = `tl-board-driver tm-${d.trust_label.toLowerCase()}${d.dashed ? " is-dashed" : ""}${picked ? " is-picked" : pickedId ? " is-faded" : ""}`;
    b.dataset.link = d.id;
    b.setAttribute("aria-pressed", String(picked));
    b.setAttribute("aria-label", `Driver ${i + 1}: ${d.title}. ${d.sub}. ${d.trust_label}. ${picked ? "Traced; select again to stop." : "Select to trace it."}`);
    const words = document.createElement("span");
    words.className = "tl-board-words";
    words.append(text("span", "tl-board-driver-title", plainTimes(d.title)), text("span", "tl-board-under", d.sub));
    const tags = document.createElement("span");
    tags.className = "tl-board-tags";
    tags.append(trustTag(d.trust_label));
    if (d.dashed) tags.append(text("span", "tl-board-under", "No record behind it yet"));
    words.append(tags);
    b.append(text("span", "tl-board-n", String(i + 1)), words);
    b.onclick = () => {
      boardPick = picked ? null : `${thread.id}:${d.id}`;
      const fresh = driverBoard(thread);
      board.replaceWith(fresh);
      fresh.querySelector(`[data-link="${d.id}"]`)?.focus();
    };
    mid.append(b);
  });

  // Threadline's suggestion: the leading option, a draft that needs a decision by a person.
  const end = document.createElement("div");
  end.className = `tl-board-change${suggestion ? "" : " is-empty"}`;
  end.append(text("div", "tl-board-kicker", "Threadline's suggestion"));
  if (suggestion) {
    end.append(text("div", "tl-board-change-title", plainTimes(suggestion.title)), text("div", "tl-board-under", `${suggestion.sub.replace(" · recommended", "")} · needs a decision`));
  } else end.append(text("p", "brief-small", "No suggestion in the draft."));
  const go = text("button", "signals-button tl-board-go", "See the options ›");
  go.type = "button";
  go.onclick = () => showStep("options");
  end.append(go);

  canvas.append(links, out, mid, end);
  const foot = document.createElement("div");
  foot.className = "tl-board-foot";
  const why = text("button", "text-button", "Why it happens ›");
  why.type = "button";
  why.onclick = () => showStep("why");
  // Where each part comes from, once for the board: the measure is counted by code; the drivers
  // and the suggestion are Threadline's draft (each driver also shows how it is known).
  const origins = document.createElement("div");
  origins.className = "tl-board-origins";
  origins.append(text("span", "", "Outcome measure:"), originLabel("records"), text("span", "", "Drivers and suggestion:"), originLabel("draft"));
  foot.append(origins, text("span", "", "Select a driver to trace it. Other drivers and the timeline are in "), why);
  board.append(canvas, foot);

  // The lines are drawn once the boxes are laid out, and again when the board changes size.
  const draw = () => drawBoardLinks(canvas, links, pickedId);
  requestAnimationFrame(draw);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(draw).observe(canvas);
  return board;
}

function drawBoardLinks(canvas, svg, pickedId) {
  if (!canvas.isConnected) return;
  const box = canvas.getBoundingClientRect();
  if (!box.width) return;
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  svg.setAttribute("width", box.width);
  svg.setAttribute("height", box.height);
  const out = canvas.querySelector(".tl-board-outcome")?.getBoundingClientRect();
  const end = canvas.querySelector(".tl-board-change")?.getBoundingClientRect();
  const drivers = [...canvas.querySelectorAll(".tl-board-driver")];
  const curve = (x1, y1, x2, y2) => {
    const m = (x1 + x2) / 2;
    return `M ${x1} ${y1} C ${m} ${y1}, ${m} ${y2}, ${x2} ${y2}`;
  };
  const paths = [];
  // Side by side only: when the board stacks on a narrow window, no lines.
  for (const d of drivers) {
    const r = d.getBoundingClientRect();
    const y = r.top + r.height / 2 - box.top;
    const state = !pickedId ? "" : d.dataset.link === pickedId ? " is-picked" : " is-faded";
    if (out && out.right < r.left) paths.push(`<path class="tl-board-in${state}" d="${curve(out.right - box.left, out.top + out.height / 2 - box.top, r.left - box.left, y)}"/>`);
    if (end && r.right < end.left) paths.push(`<path class="tl-board-out${state}" d="${curve(r.right - box.left, y, end.left - box.left, end.top + end.height / 2 - box.top)}"/>`);
  }
  svg.innerHTML = paths.join("");
}
