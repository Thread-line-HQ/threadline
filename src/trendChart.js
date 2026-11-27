// trendChart.js: the trend charts, one Thread's leading trigger measure, hour by hour, one
// stretch per occasion, with the trigger as a labelled line. Two sizes:
//   "full"     the Thread page, under "What Threadline noticed": axes, a tooltip, keys
//   "compact"  the Overview cards: no axes, the lowest and highest value at the left edge
// Every number drawn comes from the Thread's own data (signalsData.js chartData): the points, the
// trigger, the occasion dates and hours. The y axis starts at 0; the curve never overshoots a point.
// A screen file: no engine imports (AGENTS.md), and no people's names.

const SVG = "http://www.w3.org/2000/svg";
export const EMPTY_TEXT = "No flow records found";

/**
 * The chart's input, from chartData's result (null when there is nothing to chart).
 * @returns {{measure: string, unit: string, source: string, trigger: number, op: string,
 *            occasions: Array<{day: string, date: string, hours: Array<{label: string, value: number}>}>}|null}
 */
export function trendFromChart(chart) {
  if (!chart || chart.trigger == null) return null;
  return {
    measure: chart.measure ?? "",
    unit: chart.unit ?? "",
    source: chart.source ?? "",
    trigger: typeof chart.trigger === "object" ? chart.trigger.value : chart.trigger,
    op: chart.op ?? ">",
    occasions: [...(chart.occasions ?? [])]
      .map((o) => ({ day: o.day, date: o.date ?? "", hours: (o.hours ?? []).map((h) => ({ label: h.label, value: h.value })) }))
      .filter((o) => o.hours.length)
      .sort((a, b) => String(a.date).localeCompare(String(b.date))),
  };
}

/** What the chart counts and where from, e.g. "Room to physician, minutes, by hour, from the EMR flow export". */
export function trendTitle(trend) {
  const what = `${trend.measure}${trend.unit === "min" ? ", minutes" : trend.unit === "%" ? ", percent" : ""}`;
  return `${what}, by hour${trend.source ? `, from the ${trend.source}` : ""}`;
}

/** A value in the data's own unit: "45 min", "92%", "9". */
export function unitText(value, unit) {
  const n = Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
  return unit === "min" ? `${n} min` : unit === "%" ? `${n}%` : n;
}
// "3pm" (chartData's label) written as "3 pm"
const hourText = (label) => String(label).replace(/^(\d+(?::\d+)?)\s*(am|pm)$/i, "$1 $2");

// Past the trigger on the side that counts (most triggers are "above"; a few are "below").
function crosses(value, trigger, op) {
  return op === ">=" ? value >= trigger : op === "<" ? value < trigger : op === "<=" ? value <= trigger : value > trigger;
}
const sideText = (value, trigger) => (value > trigger ? "above trigger" : value < trigger ? "below trigger" : "at trigger");

// Round gridlines: the smallest round step that reaches the top value in at most three steps,
// so the chart has three or four gridlines counting the one at 0.
function gridFor(max) {
  if (!(max > 0)) return { step: 1, top: 1 };
  for (let p = -2; p <= 9; p++) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = m * 10 ** p;
      if (Math.ceil(max / step) <= 3) return { step, top: Math.max(2, Math.ceil(max / step)) * step };
    }
  }
  return { step: max, top: max };
}

const LAYOUT = {
  full: { height: 200, left: 56, right: 96, top: 30, bottom: 30, gap: 28, yLabels: true, hours: true, days: true },
  narrow: { height: 160, left: 50, right: 12, top: 30, bottom: 10, gap: 18, yLabels: true, hours: false, days: true },
  compact: { height: 72, left: 34, right: 84, top: 20, bottom: 6, gap: 10, yLabels: false, hours: false, days: false },
};

/**
 * Where everything goes, worked out without a page (so it can be tested).
 * @param {ReturnType<typeof trendFromChart>} trend
 * @param {{size?: "full"|"compact", width?: number}} options  A full chart under 600px wide drops
 *   to the narrow layout (no hour labels; the y labels stay).
 */
export function trendModel(trend, { size = "full", width } = {}) {
  const points = (trend?.occasions ?? []).flatMap((o) => o.hours);
  if (!trend || points.length === 0) return { empty: true, message: EMPTY_TEXT };
  const layoutName = size === "compact" ? "compact" : (width ?? 640) < 600 ? "narrow" : "full";
  const L = LAYOUT[layoutName];
  const W = Math.max(160, width ?? (size === "compact" ? 260 : 640));
  const H = L.height;
  const plot = { left: L.left, right: W - L.right, top: L.top, bottom: H - L.bottom };
  const values = points.map((p) => p.value);
  const grid = gridFor(Math.max(...values, trend.trigger));
  const y = (v) => plot.top + (1 - v / grid.top) * (plot.bottom - plot.top);
  const ticks = [];
  for (let v = 0; v <= grid.top + grid.step / 1000; v += grid.step) ticks.push({ value: Math.round(v * 1000) / 1000, y: y(v), label: unitText(Math.round(v * 1000) / 1000, trend.unit) });

  // Occasions side by side, each as wide as its share of the hours, with a clear gap between.
  const total = points.length;
  const avail = plot.right - plot.left - L.gap * (trend.occasions.length - 1);
  let x = plot.left;
  const bands = [], marks = [], paths = [], areas = [];
  trend.occasions.forEach((o, oi) => {
    const w = avail * (o.hours.length / total);
    const step = w / o.hours.length;
    bands.push({ day: o.day, x, width: w, y: plot.top - (L.days ? 4 : 2), height: plot.bottom - plot.top + (L.days ? 4 : 2) });
    const coords = o.hours.map((h, j) => [x + step * (j + 0.5), y(h.value)]);
    o.hours.forEach((h, j) => {
      const hour = hourText(h.label);
      const side = sideText(h.value, trend.trigger);
      marks.push({
        occasion: oi, day: o.day, hour, value: h.value, x: coords[j][0], y: coords[j][1],
        marked: crosses(h.value, trend.trigger, trend.op), side,
        text: `${o.day}, ${hour}: ${unitText(h.value, trend.unit)}, ${side}`,
      });
    });
    const d = coords.length > 1 ? smoothPath(coords) : `M${fx(coords[0][0] - 0.5)},${fx(coords[0][1])}L${fx(coords[0][0] + 0.5)},${fx(coords[0][1])}`;
    paths.push(d);
    areas.push(coords.length > 1 ? `${d}L${fx(coords.at(-1)[0])},${fx(plot.bottom)}L${fx(coords[0][0])},${fx(plot.bottom)}Z` : "");
    x += w + L.gap;
  });
  const low = Math.min(...values), high = Math.max(...values);
  return {
    empty: false, size: layoutName, op: trend.op, width: W, height: H, plot, ticks, top: grid.top,
    trigger: { value: trend.trigger, y: y(trend.trigger), label: `Trigger ${unitText(trend.trigger, "")}` },
    bands, points: marks, paths, areas,
    min: { value: low, y: y(low), label: unitText(low, trend.unit) },
    max: { value: high, y: y(high), label: unitText(high, trend.unit) },
    latest: marks.at(-1),
    layout: L,
  };
}

/** The same numbers as a table, for screen readers: one row per point. */
export function trendTable(trend) {
  const model = trendModel(trend);
  if (model.empty) return [];
  return model.points.map((p) => ({ day: p.day, hour: p.hour, value: unitText(p.value, trend.unit), side: p.side }));
}

const fx = (n) => (Math.round(n * 10) / 10).toString();

/**
 * A smooth line through the points that never overshoots them (monotone cubic, Fritsch–Carlson):
 * between two hours the curve stays between their values, so it never shows a value that wasn't
 * recorded, never dips below 0 and never rises past the top gridline.
 */
export function smoothPath(p) {
  const n = p.length;
  if (n < 2) return `M${fx(p[0][0])},${fx(p[0][1])}`;
  const m = [];
  for (let i = 0; i < n - 1; i++) m.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  const t = p.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (!m[i]) { t[i] = t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${fx(p[0][0])},${fx(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (p[i + 1][0] - p[i][0]) / 3;
    d += `C${fx(p[i][0] + dx)},${fx(p[i][1] + t[i] * dx)} ${fx(p[i + 1][0] - dx)},${fx(p[i + 1][1] - t[i + 1] * dx)} ${fx(p[i + 1][0])},${fx(p[i + 1][1])}`;
  }
  return d;
}

// ---------- Drawing (needs a page) ----------
const drawn = new Set(); // charts that have already drawn in once (by key), so a redraw doesn't replay it
let ids = 0;
const reduced = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * The chart as an element. Full: a title, the chart (focusable: left and right arrows move between
 * hours, read out politely), a tooltip on hover or focus, and a hidden table with the same numbers.
 * Compact: the chart and the hidden table.
 * @param {ReturnType<typeof trendFromChart>} trend
 * @param {{size?: "full"|"compact", key?: string, title?: boolean}} options  key: draw in only once per key.
 */
export function trendChart(trend, { size = "full", key = "", title = true } = {}) {
  const box = document.createElement("figure");
  box.className = `tl-trend tl-trend-${size}`;
  const model0 = trendModel(trend, { size });
  if (model0.empty) {
    const none = document.createElement("p");
    none.className = "tl-trend-none";
    none.textContent = model0.message;
    box.append(none);
    return box;
  }
  const name = trendTitle(trend);
  if (title && size === "full") {
    const cap = document.createElement("figcaption");
    cap.className = "tl-trend-title";
    cap.textContent = name;
    box.append(cap);
  }
  const area = document.createElement("div");
  area.className = "tl-trend-area";
  const live = document.createElement("p");
  live.className = "tl-visually-hidden";
  live.setAttribute("aria-live", "polite");
  const tip = document.createElement("div");
  tip.className = "tl-trend-tip";
  tip.hidden = true;
  tip.setAttribute("aria-hidden", "true");
  area.append(tip);
  box.append(area, live, tableFor(trend, name));

  const id = `tl-trend-${++ids}`;
  const animateKey = `${key}:${size}`;
  let model = model0, svg = null, at = -1, lastWidth = 0;
  const draw = (width) => {
    lastWidth = width;
    model = trendModel(trend, { size, width });
    const animate = key && !drawn.has(animateKey) && !reduced();
    area.querySelector("svg")?.remove();
    area.insertAdjacentHTML("afterbegin", svgFor(model, id, animate));
    svg = area.querySelector("svg");
    if (animate) whenSeen(box, () => {
      drawn.add(animateKey);
      for (const p of svg?.querySelectorAll(".tl-trend-line.is-waiting") ?? []) p.classList.replace("is-waiting", "is-drawing");
    });
    if (at >= 0) point(at, false);
  };
  if (size === "full") {
    area.tabIndex = 0;
    area.setAttribute("role", "img");
    area.setAttribute("aria-roledescription", "chart");
    area.setAttribute("aria-label", `${name}. Trigger ${unitText(trend.trigger, trend.unit)}. Use the left and right arrow keys to read each hour.`);
    area.addEventListener("pointermove", (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * model.width;
      let best = 0;
      model.points.forEach((p, i) => { if (Math.abs(p.x - px) < Math.abs(model.points[best].x - px)) best = i; });
      point(best, false);
    });
    area.addEventListener("pointerleave", () => { if (document.activeElement !== area) hide(); });
    area.addEventListener("focus", () => point(at >= 0 ? at : model.points.length - 1, true));
    area.addEventListener("blur", hide);
    area.addEventListener("keydown", (e) => {
      const n = model.points.length;
      const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: n - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      point(Math.max(0, Math.min(n - 1, next)), true);
    });
  } else {
    area.setAttribute("role", "img");
    area.setAttribute("aria-label", `${name}. Lowest ${model.min.label}, highest ${model.max.label}, latest ${unitText(model.latest.value, trend.unit)}. Trigger ${unitText(trend.trigger, trend.unit)}.`);
  }
  // Drawn at the width it gets; redrawn if the column changes width.
  const fit = () => {
    const width = Math.round(area.clientWidth || (size === "compact" ? 260 : 640));
    if (width !== lastWidth) draw(size === "compact" ? Math.min(width, 340) : width);
  };
  draw(size === "compact" ? 260 : 640);
  if (globalThis.ResizeObserver) new ResizeObserver(fit).observe(area);
  else queueMicrotask(fit);
  return box;

  function point(i, speak) {
    at = i;
    const p = model.points[i];
    const cross = svg.querySelector(".tl-trend-cross");
    const dot = svg.querySelector(".tl-trend-focus");
    cross?.setAttribute("x1", p.x); cross?.setAttribute("x2", p.x); cross?.removeAttribute("visibility");
    dot?.setAttribute("cx", p.x); dot?.setAttribute("cy", p.y); dot?.removeAttribute("visibility");
    tip.hidden = false;
    tip.innerHTML = `<strong>${esc(`${p.day}, ${p.hour}`)}</strong><span>${esc(unitText(p.value, trend.unit))}, ${esc(p.side)}</span>`;
    const scale = svg.getBoundingClientRect().width / model.width || 1;
    const left = p.x * scale;
    tip.style.left = `${Math.round(Math.min(Math.max(left, 70), area.clientWidth - 70))}px`;
    tip.style.top = `${Math.round(Math.max(0, p.y * scale - 54))}px`;
    if (speak) live.textContent = p.text;
  }
  function hide() {
    tip.hidden = true;
    svg?.querySelector(".tl-trend-cross")?.setAttribute("visibility", "hidden");
    svg?.querySelector(".tl-trend-focus")?.setAttribute("visibility", "hidden");
  }
}

// Calls `then` the first time the chart is on screen (at once where that can't be told).
function whenSeen(el, then) {
  if (!globalThis.IntersectionObserver) return then();
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); then(); }
  });
  io.observe(el);
}

function svgFor(m, id, animate) {
  const L = m.layout;
  const fill = `${id}-fill`, clip = `${id}-above`;
  const t = m.trigger;
  const above = (yy) => (["<", "<="].includes(m.op) ? [yy, m.plot.bottom - yy + 2] : [m.plot.top - 10, yy - m.plot.top + 10]);
  const [cy, ch] = above(t.y);
  let s = `<svg class="tl-trend-svg" width="${m.width}" height="${m.height}" viewBox="0 0 ${m.width} ${m.height}" aria-hidden="true" focusable="false">`;
  s += `<defs><linearGradient id="${fill}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--thread)" stop-opacity="0.24"/><stop offset="1" stop-color="var(--thread)" stop-opacity="0"/></linearGradient>`;
  s += `<clipPath id="${clip}"><rect x="0" y="${fx(cy)}" width="${m.width}" height="${fx(Math.max(0, ch))}"/></clipPath></defs>`;
  for (const b of m.bands) s += `<rect class="tl-trend-band" x="${fx(b.x)}" y="${fx(b.y)}" width="${fx(b.width)}" height="${fx(b.height)}" rx="8"/>`;
  if (L.yLabels) {
    for (const k of m.ticks) {
      s += `<line class="tl-trend-grid" x1="${m.plot.left}" x2="${m.plot.right}" y1="${fx(k.y)}" y2="${fx(k.y)}"/>`;
      s += `<text class="tl-trend-label" x="${m.plot.left - 8}" y="${fx(k.y + 4)}" text-anchor="end">${esc(k.label)}</text>`;
    }
  } else {
    s += `<line class="tl-trend-grid" x1="${m.plot.left}" x2="${m.plot.right}" y1="${fx(m.plot.bottom)}" y2="${fx(m.plot.bottom)}"/>`;
    s += `<text class="tl-trend-label" x="${m.plot.left - 6}" y="${fx(m.max.y + 4)}" text-anchor="end">${esc(String(m.max.value))}</text>`;
    if (m.min.value !== m.max.value) s += `<text class="tl-trend-label" x="${m.plot.left - 6}" y="${fx(Math.min(m.min.y + 4, m.plot.bottom))}" text-anchor="end">${esc(String(m.min.value))}</text>`;
  }
  if (L.days) for (const b of m.bands) s += `<text class="tl-trend-day" x="${fx(b.x + 8)}" y="${fx(b.y - 8)}">${esc(b.day)}</text>`;
  if (L.hours) for (const p of m.points) s += `<text class="tl-trend-label" x="${fx(p.x)}" y="${fx(m.plot.bottom + 19)}" text-anchor="middle">${esc(p.hour)}</text>`;
  for (const d of m.areas) if (d) s += `<path class="tl-trend-area-fill" d="${d}" fill="url(#${fill})"/>`;
  // The trigger, labelled on the line itself.
  s += `<line class="tl-trend-trigger" x1="${m.plot.left}" x2="${m.plot.right}" y1="${fx(t.y)}" y2="${fx(t.y)}"/>`;
  // Full and compact: at the right end of the line; narrow: just above it, inside the chart.
  if (m.size === "narrow") s += `<text class="tl-trend-trigger-label tl-trend-halo" x="${m.plot.right - 4}" y="${fx(t.y - 6)}" text-anchor="end">${esc(t.label)}</text>`;
  else s += `<text class="tl-trend-trigger-label" x="${m.plot.right + 8}" y="${fx(t.y + 4)}">${esc(t.label)}</text>`;
  // The line: quiet below the trigger, the stronger colour past it.
  const draw = animate ? ' pathLength="1"' : "";
  const wait = animate ? " is-waiting" : "";
  for (const d of m.paths) s += `<path class="tl-trend-line tl-trend-quiet${wait}"${draw} d="${d}"/>`;
  for (const d of m.paths) s += `<path class="tl-trend-line tl-trend-strong${wait}"${draw} d="${d}" clip-path="url(#${clip})"/>`;
  for (const p of m.points) {
    s += p.marked ? `<circle class="tl-trend-mark" cx="${fx(p.x)}" cy="${fx(p.y)}" r="3.5"/>` : `<circle class="tl-trend-dot" cx="${fx(p.x)}" cy="${fx(p.y)}" r="2"/>`;
  }
  const last = m.latest;
  s += `<circle class="tl-trend-latest-halo" cx="${fx(last.x)}" cy="${fx(last.y)}" r="7"/><circle class="tl-trend-latest" cx="${fx(last.x)}" cy="${fx(last.y)}" r="4"/>`;
  if (m.size === "compact") s += `<text class="tl-trend-value tl-trend-halo" x="${fx(last.x)}" y="${fx(last.y - 10)}" text-anchor="middle">${esc(String(last.value))}</text>`;
  s += `<line class="tl-trend-cross" x1="0" x2="0" y1="${m.plot.top - 4}" y2="${m.plot.bottom}" visibility="hidden"/>`;
  s += `<circle class="tl-trend-focus" cx="0" cy="0" r="6" visibility="hidden"/>`;
  return s + "</svg>";
}

function tableFor(trend, name) {
  const table = document.createElement("table");
  table.className = "tl-visually-hidden";
  const caption = document.createElement("caption");
  caption.textContent = `${name}. Trigger ${unitText(trend.trigger, trend.unit)}.`;
  const head = document.createElement("tr");
  for (const h of ["Date", "Hour", "Value", "Against the trigger"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = h;
    head.append(th);
  }
  table.append(caption, head);
  for (const r of trendTable(trend)) {
    const tr = document.createElement("tr");
    for (const v of [r.day, r.hour, r.value, r.side]) {
      const td = document.createElement("td");
      td.textContent = v;
      tr.append(td);
    }
    table.append(tr);
  }
  return table;
}
