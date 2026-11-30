// A decided Thread seen again, with a safety-relevant condition in the new records, is flagged
// (src/notify.js; founder, 2026-11-29): at most once per Thread per day, within the daily flag cap,
// and listed in the digest too, since its status doesn't show the flag.
import { test } from "node:test";
import assert from "node:assert/strict";
import { routeAlerts, buildDigest, notificationBody, flagsToday } from "../src/notify.js";

const NOW = new Date("2026-11-29T12:00:00");
const thread = (id, status = "Decision recorded") => ({
  id, status, domain: "Healthcare", pattern_type: "Rooming during slow physician pace", location: "Synthetic UCC A",
  history: [], runs: [{ steps: { pattern: { confidence: "Medium" } } }], windows: [{}],
});

test("seen again with a safety-relevant condition: flagged, told once, and listed in the digest", () => {
  const state = {};
  const t = thread("THR-1");
  const out = routeAlerts([{ thread: t, kind: "seen_again", safety: true }], state, 3, NOW);
  assert.deepEqual(out, [t]);
  assert.equal(t.notification, "flag_seen_again");
  assert.equal(state.flags[0].kind, "seen_again");
  const [group] = buildDigest([t], state, NOW);
  assert.equal(group.items[0].safety, true);
  assert.equal(group.items[0].flagged, true);
  assert.deepEqual(group.items[0].kinds, ["seen_again"]);
  assert.equal(notificationBody(t, 3), "Rooming during slow physician pace at Synthetic UCC A: seen again since the decision, with a safety-relevant condition. Review it in Signals.");
  // Again the same day: digest only.
  assert.deepEqual(routeAlerts([{ thread: t, kind: "seen_again", safety: true }], state, 3, NOW), []);
  // The next day: flagged again.
  assert.deepEqual(routeAlerts([{ thread: t, kind: "seen_again", safety: true }], state, 3, new Date("2026-11-30T12:00:00")), [t]);
});

test("seen again without a safety-relevant condition: digest only", () => {
  const state = {};
  const t = thread("THR-1");
  assert.deepEqual(routeAlerts([{ thread: t, kind: "seen_again", safety: false }], state, 3, NOW), []);
  assert.equal(t.notification, "digest");
  assert.equal(state.flags.length, 0);
});

test("it counts toward the daily flag cap; past the cap it goes to the digest, marked", () => {
  const state = { flags: [1, 2, 3].map((n) => ({ thread_id: `THR-X${n}`, time: NOW.toISOString() })) };
  const t = thread("THR-1");
  assert.equal(flagsToday(state, NOW), 3);
  assert.deepEqual(routeAlerts([{ thread: t, kind: "seen_again", safety: true }], state, 3, NOW), []);
  const [group] = buildDigest([t], state, NOW);
  assert.equal(group.items[0].over_cap, true);
  assert.equal(group.items[0].safety, true);
  assert.equal(group.items[0].flagged, false);
});

test("a Thread flagged when it was first noticed can still be flagged when seen again; its first flag stays once only", () => {
  const state = { flags: [{ thread_id: "THR-1", time: "2026-11-01T12:00:00" }] };
  const t = thread("THR-1");
  assert.deepEqual(routeAlerts([{ thread: t, kind: "seen_again", safety: true }], state, 3, NOW), [t]);
  const flagged = thread("THR-1", "Flagged");
  assert.deepEqual(routeAlerts([{ thread: flagged, kind: "updated" }], state, 3, NOW), [], "the first flag isn't repeated");
});
