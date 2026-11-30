// signals-view-overview.js — The Overview view: the tiles, the Thread list with its filters and the occasion timeline.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { SIGNALS_CONFIG } from "./config.js";
import { statusLabel } from "./signalsFormat.js";
import {
  contextLine, titleLine, whenTag, statusPill, confidenceMeter, occasionMarks, measure,
  actionButton,
} from "./signals-parts.js";
import { overviewData } from "./signalsOverview.js";
import { lifecycleOverview } from "./signals-lifecycle-text.js";
import { trendChart, trendFromChart } from "./trendChart.js";
import { sigState } from "./signals-state.js";
import { $, text, readJsonSetting, saveSetting } from "./signals-helpers.js";
import { WORDS_UI } from "./signals-nav.js";
import { renderSignals, yourMove } from "./signals-page.js";
import { tileButton } from "./signals-step-happened.js";
import { openThread, section } from "./signals-thread.js";
import { helpDot } from "./signals-tips.js";
import { tourButton } from "./signals-tour.js";
import { tracedTag } from "./signals-trace.js";

let ovFilter = { domain: "", status: "", safety: false, recurring: false, ...readJsonSetting("signalsOverviewFilter") }; // Overview list filters (remembered)

export function openThreadFromOverview(id) {
  sigState.view = "threads";
  saveSetting("signalsView", sigState.view);
  openThread(id);
}

export function renderOverview() {
  const box = $("signals-overview");
  box.innerHTML = "";
  const data = overviewData(sigState.threads, sigState.records, sigState.rules, sigState.alertState, SIGNALS_CONFIG);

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
        sigState.showingDigest = true;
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
    const yours = yourMove(sigState.threads.find((t) => t.id === r.id));
    if (yours) facts.append(yours);
    const traced = tracedTag(sigState.threads.find((t) => t.id === r.id) ?? {});
    if (traced) facts.append(traced);
    about.append(contextLine(r.domain, r.location), titleLine(r.title, "h3"), facts);
    const when = document.createElement("div");
    when.className = "ov-when";
    when.append(dayTag(r.when));
    const trend = document.createElement("div");
    trend.className = "ov-trend";
    // What the line counts and where from, then the chart (trendChart.js), with the trigger on it.
    const series = trendFromChart(r.trend.chart);
    trend.append(text("span", "meta-context", series ? `${r.trend.label}${series.source ? ` · ${series.source}` : ""}` : r.trend.label || "Trend"),
      trendChart(series, { size: "compact", key: `ov:${r.id}` }));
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
    sigState.view = "threads";
    saveSetting("signalsView", sigState.view);
    renderSignals();
  };
  box.append(section("ov-attention", "Needs your attention", "Every open Thread, flagged ones first. The line shows the trigger measure hour by hour; the dashed line is the trigger.",
    data.attention.length > 1 || shown.length < data.attention.length ? overviewFilters(data.attention, shown.length) : null, list, openAll));

  // When patterns occurred, and decisions and follow-ups, side by side
  const pair = document.createElement("div");
  pair.className = "ov-pair";
  const strip = occasionTimeline(data.strip);
  const stripNote = [data.strip.note, "One mark per occasion, as long as it lasted. A pattern seen 10 or more times is flagged for review whatever its confidence."].filter(Boolean).join(" ");
  pair.append(section("ov-when-section", "When patterns occurred", "Each mark is one time a Thread's triggers were crossed, placed when it happened and as wide as it lasted. Its colour is the Thread's status.", strip, text("p", "brief-small", stripNote)));

  const follow = document.createElement("div");
  follow.className = "ov-follow";
  for (const f of data.followUps) {
    const row = document.createElement("div");
    row.className = "ov-follow-row";
    row.append(text("span", "", f.label), text("span", "ov-follow-value", String(f.value)));
    follow.append(row);
  }
  // After decisions: seen again, and waiting too long (signals-lifecycle-text.js). Counted by code.
  for (const f of lifecycleOverview(sigState.threads, new Date(), SIGNALS_CONFIG.waitingTooLongDays ?? 7).rows) {
    const row = document.createElement("div");
    row.className = "ov-follow-row";
    const label = text("span", "", f.label);
    if (f.ids.length) label.title = f.ids.join(", ");
    row.append(label, text("span", "ov-follow-value", String(f.value)));
    follow.append(row);
  }
  pair.append(section("ov-follow-section", "Decisions and follow-ups", "Where decided Threads stand. Counted from each Thread's status and review date.", follow,
    text("p", "brief-small", "When a decision is made, its review date shows here so nothing is left open.")));
  box.append(pair, text("p", "ov-footnote", data.footnote));
}

// When patterns occurred: one row per Thread with its full name and status, a hairline track over
// the days shown, and one rounded mark per occasion, placed at its start and as wide as its hours.
// Colour follows the Thread's status; each mark also says the status in words (its accessible name).
const statusSlug = (status) => String(status).toLowerCase().replace(/[^a-z]+/g, "-");
function occasionTimeline(strip) {
  const box = document.createElement("div");
  box.className = "tl-tline";
  if (!strip.days.length) {
    box.append(text("p", "brief-small", "No occasions yet."));
    return box;
  }
  const at = (hours) => `${(100 * hours) / strip.hours}%`;
  const ruler = document.createElement("div");
  ruler.className = "tl-tline-row tl-tline-ruler";
  ruler.setAttribute("aria-hidden", "true");
  const scale = document.createElement("div");
  scale.className = "tl-tline-scale";
  const every = strip.days.length > 14 ? 7 : strip.days.length > 7 ? 2 : 1;
  strip.days.forEach((day, i) => {
    const key = strip.dayKeys?.[i] ?? "";
    const [month, date] = day.split(" ");
    // Months as quiet ticks at the start and wherever a new month begins; days under them.
    if (i === 0 || key.endsWith("-01")) {
      const m = text("span", "tl-tline-month", month);
      m.style.left = at(i * 24);
      scale.append(m);
    }
    const tick = text("span", "tl-tline-day", i % every === 0 || i === strip.days.length - 1 ? (date ?? day) : "");
    tick.style.left = at(i * 24 + 12);
    scale.append(tick);
  });
  ruler.append(text("span", "", ""), scale);
  box.append(ruler);
  for (const r of strip.rows) {
    const row = document.createElement("div");
    row.className = "tl-tline-row is-openable";
    const name = document.createElement("div");
    name.className = "tl-tline-name";
    const open = text("button", "tl-tline-title", r.title);
    open.type = "button";
    open.title = `Open: ${r.title}, ${r.location}`;
    open.onclick = () => openThreadFromOverview(r.id);
    const status = text("span", `tl-tline-status tl-tline-${statusSlug(r.status)}`, `${r.location} · ${statusLabel(r.status)}`);
    name.append(open, status);
    const track = document.createElement("div");
    track.className = "tl-tline-track";
    track.setAttribute("role", "list");
    track.setAttribute("aria-label", `Occasions of ${r.title}`);
    for (const o of r.occasions ?? []) {
      const mark = document.createElement("span");
      mark.className = `tl-tline-mark tl-tline-${statusSlug(r.status)}`;
      mark.setAttribute("role", "listitem");
      mark.setAttribute("aria-label", `${o.when}, ${o.hours === 1 ? "1 hour" : `${Math.round(o.hours * 10) / 10} hours`}, ${statusLabel(r.status)}`);
      mark.title = mark.getAttribute("aria-label");
      mark.style.left = at(o.from);
      mark.style.width = `max(8px, ${at(o.hours)})`;
      track.append(mark);
    }
    if (!(r.occasions ?? []).length) track.append(text("span", "tl-tline-none", "None in these days"));
    row.onclick = (e) => { if (!open.contains(e.target)) openThreadFromOverview(r.id); };
    row.append(name, track);
    box.append(row);
  }
  return box;
}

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
