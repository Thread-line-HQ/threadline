// The trend charts (trendChart.js): where everything goes, worked out without a page. Every number
// comes from the Thread's data, the y axis starts at 0, and the smooth line never leaves the chart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { trendFromChart, trendModel, trendTable, smoothPath, EMPTY_TEXT } from "../src/trendChart.js";

// Shaped like chartData's result (signalsData.js), with synthetic numbers. The occasions are
// given out of date order on purpose.
const chart = {
  measure: "Room to physician", unit: "min", source: "EMR flow export", op: ">",
  trigger: { value: 45, text: "dashed line = trigger (45 min)" },
  occasions: [
    { day: "Sep 22", date: "2026-09-22T14:00", hours: [{ label: "1pm", value: 52 }, { label: "2pm", value: 66 }, { label: "3pm", value: 45 }] },
    { day: "Sep 20", date: "2026-09-20T15:00", hours: [{ label: "2pm", value: 30 }, { label: "3pm", value: 76 }, { label: "4pm", value: 96 }, { label: "5pm", value: 44 }] },
  ],
};
const trend = trendFromChart(chart);
const all = [30, 76, 96, 44, 52, 66, 45];

test("trend chart: the y axis starts at 0 and the top gridline is at or above the highest point", () => {
  for (const size of ["full", "compact"]) {
    const m = trendModel(trend, { size });
    assert.equal(m.ticks[0].value, 0);
    assert.equal(m.ticks[0].y, m.plot.bottom); // 0 sits on the baseline
    assert.ok(m.ticks.at(-1).value >= Math.max(...all));
    assert.ok(m.ticks.length >= 3 && m.ticks.length <= 4, `${m.ticks.length} gridlines`);
    assert.deepEqual(m.ticks.map((t) => t.label), ["0 min", "50 min", "100 min"]);
  }
});

test("trend chart: one band per occasion, in date order, with the points in the data's order", () => {
  const m = trendModel(trend);
  assert.deepEqual(m.bands.map((b) => b.day), ["Sep 20", "Sep 22"]);
  assert.ok(m.bands[0].x + m.bands[0].width < m.bands[1].x, "a clear gap between occasions");
  assert.deepEqual(m.points.map((p) => p.value), all);
  assert.deepEqual(m.points.map((p) => p.hour), ["2 pm", "3 pm", "4 pm", "5 pm", "1 pm", "2 pm", "3 pm"]);
  assert.equal(m.trigger.label, "Trigger 45");
  assert.equal(m.latest.value, 45);
});

test("trend chart: points above the trigger are marked; points at or below it are not", () => {
  const m = trendModel(trend);
  assert.deepEqual(m.points.map((p) => p.marked), [false, true, true, false, true, true, false]);
  assert.deepEqual(m.points.map((p) => p.side), ["below trigger", "above trigger", "above trigger", "below trigger", "above trigger", "above trigger", "at trigger"]);
  // A trigger for values that are too low marks the other side.
  const low = trendModel({ ...trend, op: "<" });
  assert.deepEqual(low.points.map((p) => p.marked), [true, false, false, true, false, false, false]);
});

test("trend chart: the hidden table has one row per point, with the same values", () => {
  const rows = trendTable(trend);
  assert.equal(rows.length, all.length);
  assert.deepEqual(rows.map((r) => r.value), all.map((v) => `${v} min`));
  assert.deepEqual(rows[1], { day: "Sep 20", hour: "3 pm", value: "76 min", side: "above trigger" });
});

test("trend chart: no data shows the empty state", () => {
  assert.deepEqual(trendModel(null), { empty: true, message: EMPTY_TEXT });
  assert.equal(trendModel(trendFromChart({ ...chart, occasions: [] })).empty, true);
  assert.equal(trendModel(trendFromChart({ ...chart, occasions: [{ day: "Sep 20", hours: [] }] })).empty, true);
  assert.equal(trendFromChart({ occasions: [], trigger: null }), null);
  assert.deepEqual(trendTable(null), []);
  assert.equal(EMPTY_TEXT, "No flow records found");
});

test("trend chart: the smooth line never goes below 0 or above the top gridline", () => {
  // Sharp swings are where a smooth curve could overshoot.
  const spiky = trendFromChart({ ...chart, occasions: [{ day: "Sep 20", date: "2026-09-20", hours: [0, 100, 0, 100, 3, 97, 50, 0].map((value, i) => ({ label: `${i + 1}pm`, value })) }] });
  for (const size of ["full", "compact"]) {
    for (const width of [320, 640, 900]) {
      const m = trendModel(spiky, { size, width });
      const ys = m.paths.join(" ").match(/-?\d+(\.\d+)?,-?\d+(\.\d+)?/g).map((pair) => Number(pair.split(",")[1]));
      const topY = m.ticks.at(-1).y;
      assert.ok(ys.every((y) => y >= topY - 0.05 && y <= m.plot.bottom + 0.05), `${size} ${width}: ${Math.min(...ys)}..${Math.max(...ys)} outside ${topY}..${m.plot.bottom}`);
    }
  }
  assert.match(smoothPath([[0, 10], [10, 20]]), /^M0,10C/);
});

test("trend chart: a full chart under 600px wide drops to the narrow layout and keeps its y labels", () => {
  const narrow = trendModel(trend, { size: "full", width: 390 });
  assert.equal(narrow.size, "narrow");
  assert.equal(narrow.layout.yLabels, true);
  assert.equal(narrow.layout.hours, false);
  assert.equal(trendModel(trend, { size: "full", width: 700 }).size, "full");
});
