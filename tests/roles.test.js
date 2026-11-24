// Tests for roles set up per customer: docs/specs/2026-11-23-roles-per-customer.md.
// A role is a name and exactly one permission kind ("manager" or "front-line"). The list is
// setup data: read and checked here, changed only behind the setup passcode, and never used
// to rewrite anything already signed.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ROLES, readRoleSetup, mergeRoleSetups, rolesFor, permissionIn, pickableRoles,
  checkRoleList, saveRoleList, hashPasscode, checkPasscode, setPasscode,
} from "../src/roles.js";

const NOW = new Date("2026-11-24T09:12:00Z");
const healthcare = [
  { name: "Unit manager", permission: "manager" },
  { name: "Charge nurse", permission: "front-line" },
];
const setupWith = (more = {}) => ({ default: DEFAULT_ROLES, domains: { Healthcare: healthcare }, ...more });

// ---------- Reading the list ----------

test("reading: a good file gives the default list and each domain's own list, with no problems", () => {
  const { setup, problems } = readRoleSetup(setupWith());
  assert.deepEqual(problems, []);
  assert.deepEqual(rolesFor(setup, "Healthcare"), healthcare);
  assert.deepEqual(rolesFor(setup, "Energy"), DEFAULT_ROLES); // no list of its own: the default
  assert.deepEqual(rolesFor(setup, undefined), DEFAULT_ROLES);
});

test("reading: nothing readable falls back to today's two roles, and says so", () => {
  for (const raw of [null, undefined, "not json", 42, {}, { default: [] }]) {
    const { setup, problems } = readRoleSetup(raw);
    assert.deepEqual(rolesFor(setup, "Healthcare"), DEFAULT_ROLES, String(raw));
    assert.ok(problems.some((p) => /today's two roles/.test(p)), `${JSON.stringify(raw)}: ${problems}`);
  }
  assert.deepEqual(DEFAULT_ROLES, [{ name: "Manager", permission: "manager" }, { name: "Front-line lead", permission: "front-line" }]);
});

test("reading: each kind of bad entry is left out with a reason, never guessed", () => {
  const { setup, problems } = readRoleSetup(setupWith({
    domains: {
      Healthcare: [
        ...healthcare,
        { name: "Triage nurse", permission: "admin" },          // not a permission kind
        { name: "", permission: "front-line" },                 // no name
        { name: "x".repeat(41), permission: "front-line" },     // too long
        { name: "charge NURSE", permission: "manager" },        // repeated, ignoring case
        { name: "Dr. Patel", permission: "manager" },           // a person's name
        { name: "Bed coordinator", permission: ["manager", "front-line"] }, // two kinds
        "Charge nurse",                                         // not a role at all
      ],
    },
  }));
  assert.deepEqual(rolesFor(setup, "Healthcare"), healthcare);
  assert.equal(problems.length, 7, problems.join("\n"));
  assert.match(problems.join("\n"), /"Triage nurse".*manager or front-line/);
  assert.match(problems.join("\n"), /person's name/);
  assert.match(problems.join("\n"), /more than once/);
  assert.match(problems.join("\n"), /40 characters/);
  for (const p of problems) assert.match(p, /^Healthcare:/);
});

test("reading: a list with no manager or no front-line role is kept, with a warning", () => {
  const { setup, problems } = readRoleSetup(setupWith({ domains: { Energy: [{ name: "Shift supervisor", permission: "manager" }] } }));
  assert.deepEqual(rolesFor(setup, "Energy"), [{ name: "Shift supervisor", permission: "manager" }]);
  assert.deepEqual(problems, ["Energy: no role has front-line permission, so Threads here can't move past Under review."]);
});

test("reading: a domain whose entries are all bad uses the default list, and says so", () => {
  const { setup, problems } = readRoleSetup(setupWith({ domains: { Energy: [{ name: "Ms Chen", permission: "manager" }] } }));
  assert.deepEqual(rolesFor(setup, "Energy"), DEFAULT_ROLES);
  assert.ok(problems.some((p) => /Energy: no usable roles, so it uses the default list/.test(p)), problems.join("\n"));
});

test("reading: the copy saved from the setup screen wins over the shipped one; the newer passcode wins", () => {
  const shipped = setupWith({ passcode: { salt: "s1", hash: "h1", set: "2026-11-20T00:00:00Z" } });
  const saved = { default: [{ name: "Supervisor", permission: "manager" }, { name: "Operator", permission: "front-line" }], domains: {}, passcode: { salt: "s2", hash: "h2", set: "2026-11-22T00:00:00Z" }, changes: [] };
  const merged = mergeRoleSetups(saved, shipped);
  assert.deepEqual(merged.default, saved.default);
  assert.deepEqual(merged.domains, {});
  assert.equal(merged.passcode.hash, "h2");
  // The seller resets a forgotten passcode by shipping a newer one.
  const reset = mergeRoleSetups(saved, { ...shipped, passcode: { salt: "s3", hash: "h3", set: "2026-11-23T00:00:00Z" } });
  assert.equal(reset.passcode.hash, "h3");
  assert.deepEqual(reset.default, saved.default); // the roles saved on the screen are kept
  // Nothing saved yet: the shipped setup is used as it is.
  assert.deepEqual(mergeRoleSetups(null, shipped), shipped);
});

// ---------- Permission kinds ----------

test("permissionIn: a role's kind comes from the list for the Thread's domain", () => {
  const { setup } = readRoleSetup(setupWith());
  assert.equal(permissionIn(setup, "Charge nurse", "Healthcare"), "front-line");
  assert.equal(permissionIn(setup, "Unit manager", "Healthcare"), "manager");
  assert.equal(permissionIn(setup, "Charge nurse", "Energy"), null); // only set up for Healthcare
  assert.equal(permissionIn(setup, "Manager", "Energy"), "manager");
  assert.equal(permissionIn(setup, "Manager", "Healthcare"), null);  // Healthcare has its own list
  assert.equal(permissionIn(setup, "", "Healthcare"), null);
  assert.equal(permissionIn(setup, "Nobody", "Energy"), null);
});

test("pickableRoles: every role once, grouped by where it applies, for the role picker", () => {
  const { setup } = readRoleSetup(setupWith());
  assert.deepEqual(pickableRoles(setup), [
    { label: "All domains", names: ["Manager", "Front-line lead"] },
    { label: "Healthcare", names: ["Unit manager", "Charge nurse"] },
  ]);
  const { setup: shared } = readRoleSetup(setupWith({ domains: { Energy: [{ name: "Manager", permission: "manager" }, { name: "Operator", permission: "front-line" }] } }));
  assert.deepEqual(pickableRoles(shared), [
    { label: "All domains", names: ["Manager", "Front-line lead"] },
    { label: "Energy", names: ["Operator"] },
  ]);
});

// ---------- Saving from the setup screen ----------

test("saving: refused without a manager and a front-line role, with repeats, or with a person's name", () => {
  const { setup } = readRoleSetup(setupWith());
  const only = [{ name: "Unit manager", permission: "manager" }];
  assert.deepEqual(saveRoleList(setup, "Healthcare", only, NOW).problems, ["Add a role with front-line permission. Without one, Threads can't move past Under review."]);
  const twice = [...healthcare, { name: "Unit Manager", permission: "manager" }];
  assert.deepEqual(saveRoleList(setup, "Healthcare", twice, NOW).problems, [{ row: 2, problem: '"Unit Manager" is in the list more than once.' }]);
  const named = [...healthcare, { name: "J. Miller", permission: "front-line" }];
  assert.match(saveRoleList(setup, "Healthcare", named, NOW).problems[0].problem, /person's name/);
  assert.equal(saveRoleList(setup, "Healthcare", named, NOW).setup, null);
});

test("saving: a good save changes only that list and logs each change, signed Setup, never a name", () => {
  const { setup } = readRoleSetup(setupWith());
  const rows = [
    { name: "Unit manager", permission: "manager", was: "Unit manager" },
    { name: "Charge RN", permission: "front-line", was: "Charge nurse" },   // renamed
    { name: "Bed coordinator", permission: "manager" },                    // added
  ];
  const { setup: next, problems } = saveRoleList(setup, "Healthcare", rows, NOW);
  assert.deepEqual(problems, []);
  assert.deepEqual(rolesFor(next, "Healthcare"), [
    { name: "Unit manager", permission: "manager" }, { name: "Charge RN", permission: "front-line" }, { name: "Bed coordinator", permission: "manager" },
  ]);
  assert.deepEqual(next.default, DEFAULT_ROLES);
  assert.deepEqual(next.changes, [
    { time: NOW.toISOString(), by: "Setup", change: 'Healthcare: renamed "Charge nurse" to "Charge RN"' },
    { time: NOW.toISOString(), by: "Setup", change: 'Healthcare: added "Bed coordinator" (manager permission)' },
  ]);
  assert.deepEqual(rolesFor(setup, "Healthcare"), healthcare); // the earlier setup isn't changed in place

  const removed = saveRoleList(next, "Healthcare", [{ name: "Unit manager", permission: "front-line", was: "Unit manager" }, { name: "Charge RN", permission: "manager", was: "Charge RN" }], NOW).setup;
  assert.deepEqual(removed.changes.slice(2).map((c) => c.change), [
    'Healthcare: "Unit manager" now has front-line permission',
    'Healthcare: "Charge RN" now has manager permission',
    'Healthcare: removed "Bed coordinator"',
  ]);
});

test("saving: a domain can get its own list, or go back to the default one", () => {
  const { setup } = readRoleSetup(setupWith());
  const own = saveRoleList(setup, "Energy", [{ name: "Shift supervisor", permission: "manager" }, { name: "Operator", permission: "front-line" }], NOW).setup;
  assert.equal(own.changes[0].change, "Energy: has its own roles now: Shift supervisor, Operator");
  const back = saveRoleList(own, "Energy", null, NOW).setup;
  assert.equal(back.domains.Energy, undefined);
  assert.equal(back.changes.at(-1).change, "Energy: uses the default roles again");
  assert.deepEqual(rolesFor(back, "Energy"), DEFAULT_ROLES);
});

test("saving: the default list is saved under \"default\" and logged as All domains", () => {
  const { setup } = readRoleSetup(setupWith());
  const next = saveRoleList(setup, "default", [{ name: "Manager", permission: "manager", was: "Manager" }, { name: "Team lead", permission: "front-line", was: "Front-line lead" }], NOW).setup;
  assert.deepEqual(next.default, [{ name: "Manager", permission: "manager" }, { name: "Team lead", permission: "front-line" }]);
  assert.equal(next.changes[0].change, 'All domains: renamed "Front-line lead" to "Team lead"');
});

test("checkRoleList: one problem per row, and the list-wide ones after", () => {
  assert.deepEqual(checkRoleList([{ name: " ", permission: "manager" }, { name: "Operator", permission: "boss" }]), [
    { row: 0, problem: "A role needs a name." },
    { row: 1, problem: '"Operator" needs manager or front-line permission.' },
    "Add a role with manager permission. Without one, no one can send Threads on or decide.",
    "Add a role with front-line permission. Without one, Threads can't move past Under review.",
  ]);
  assert.deepEqual(checkRoleList([{ name: "Operator", permission: "front-line" }, { name: "Supervisor", permission: "manager" }]), []);
});

// ---------- The setup passcode ----------

test("passcode: the right one opens, a wrong one doesn't, and only a salted hash is kept", async () => {
  const stored = await hashPasscode("harbour-light-42", NOW);
  assert.deepEqual(Object.keys(stored).sort(), ["hash", "salt", "set"]);
  assert.equal(stored.set, NOW.toISOString());
  assert.ok(!JSON.stringify(stored).includes("harbour-light-42"));
  assert.equal(await checkPasscode("harbour-light-42", stored), true);
  assert.equal(await checkPasscode("harbour-light-43", stored), false);
  assert.equal(await checkPasscode("", stored), false);
  assert.equal(await checkPasscode("anything", null), false);
  const again = await hashPasscode("harbour-light-42", NOW);
  assert.notEqual(again.salt, stored.salt); // a new salt each time
});

test("passcode: setting one needs at least 8 characters, and is logged without the passcode", async () => {
  const { setup } = readRoleSetup(setupWith());
  await assert.rejects(() => setPasscode(setup, "short", NOW), /at least 8 characters/);
  const next = await setPasscode(setup, "harbour-light-42", NOW);
  assert.equal(await checkPasscode("harbour-light-42", next.passcode), true);
  assert.deepEqual(next.changes, [{ time: NOW.toISOString(), by: "Setup", change: "Setup passcode changed" }]);
  assert.equal(setup.passcode, undefined); // the earlier setup isn't changed in place
});
