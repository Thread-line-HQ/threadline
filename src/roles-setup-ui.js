// roles-setup-ui.js — the Roles setup screen (docs/specs/2026-11-23-roles-per-customer.md).
//
// Opened from "Set up roles…" beside the role picker in Signals mode. Only whoever sets
// Threadline up for this customer should use it, so it's locked behind the setup passcode and
// locks again when it closes. It changes the role list only: saved Threads keep the role they
// were signed with. Role names only, never people's names (roles.js checks every save).
//
// The checks and the saving rules live in roles.js; this file only draws the screen.

import * as storage from "./storage.js";
import { icons } from "./icons.js";
import {
  PERMISSION_KINDS, PERMISSION_HELP, MAX_ROLE_NAME, rolesFor, saveRoleList, setPasscode, checkPasscode,
} from "./roles.js";

const $ = (id) => document.getElementById(id);
const KIND_WORDS = { manager: "Manager permission", "front-line": "Front-line permission" };

let setup = null;        // the role setup being edited (a copy; saved only on Save)
let problems = [];       // problems found when the roles were read
let domains = [];        // every domain the screen offers, besides "All domains"
let onSaved = null;      // called with the new setup after every save
let toast = () => {};
let unlocked = false;    // the passcode was given since the screen opened
let scope = "default";   // "default" (All domains) or a domain
let rows = null;         // the list being edited: [{ name, permission, was, removed }], or null if unchanged
let rowProblems = [];    // problems from the last Save that didn't pass
let message = "";        // one line under the buttons: "Wrong passcode", "Saved", …

/**
 * Open the screen. `setup` is the role setup in use; `onSave(next)` is called after each save.
 * @param {{ setup: object, problems: string[], domains: string[], onSave: Function, showToast: Function }} info
 */
export function openRolesSetup(info) {
  setup = info.setup;
  problems = info.problems ?? [];
  domains = [...new Set([...(info.domains ?? []), ...Object.keys(info.setup.domains ?? {})])].sort();
  onSaved = info.onSave;
  toast = info.showToast ?? toast;
  unlocked = false;
  scope = "default";
  rows = null;
  rowProblems = [];
  message = "";
  const dialog = $("roles-dialog");
  $("roles-close").innerHTML = icons.x(18);
  $("roles-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    unlocked = false; // locks again every time it closes
    rows = null;
  };
  render();
  dialog.showModal();
  dialog.querySelector("input")?.focus();
}

function render() {
  const body = $("roles-body");
  body.innerHTML = "";
  if (!setup.passcode) body.append(...createPasscodeView());
  else if (!unlocked) body.append(...lockedView());
  else body.append(...editView());
  if (message) body.append(el("p", "roles-message", message));
}

// ---------- Locked: ask for the setup passcode ----------

function lockedView() {
  const input = passcodeInput("roles-passcode", "Setup passcode");
  const open = el("button", "gaps-button", "Open");
  open.type = "button";
  const tryOpen = async () => {
    open.disabled = true;
    if (await checkPasscode(input.value, setup.passcode)) {
      unlocked = true;
      message = "";
    } else {
      message = "That passcode isn't right.";
    }
    render();
    if (!unlocked) $("roles-passcode")?.focus();
  };
  open.onclick = tryOpen;
  onEnter(input, tryOpen);
  return [
    el("p", "roles-note", "Only whoever sets Threadline up for this site can change the roles. Enter the setup passcode to continue."),
    row(input, open),
  ];
}

// ---------- No passcode yet: create one ----------

function createPasscodeView() {
  const first = passcodeInput("roles-new-passcode", "New setup passcode (at least 8 characters)");
  const second = passcodeInput("roles-new-passcode-2", "Type it again");
  const create = el("button", "gaps-button", "Create passcode");
  create.type = "button";
  create.onclick = async () => {
    if (first.value !== second.value) {
      message = "The two passcodes don't match.";
      return render();
    }
    try {
      await save(await setPasscode(setup, first.value));
      unlocked = true;
      message = "Passcode created. Keep it somewhere safe: it can't be recovered in the app.";
    } catch (err) {
      message = err.message;
    }
    render();
  };
  return [
    el("p", "roles-warning", "No setup passcode has been set yet. Whoever creates it controls the roles for this site. If you aren't the person setting Threadline up here, close this window."),
    row(first), row(second), row(create),
  ];
}

// ---------- Open: edit the roles ----------

function editView() {
  const parts = [];
  if (problems.length) {
    const box = el("div", "roles-warning");
    box.append(el("strong", "", "Problems found when the roles were read (those entries are left out):"), list(problems));
    parts.push(box);
  }

  // Which list: All domains, or one domain.
  const select = document.createElement("select");
  select.className = "model-select";
  select.id = "roles-scope";
  select.add(new Option("All domains (default)", "default"));
  for (const d of domains) select.add(new Option(d, d));
  select.value = scope;
  select.disabled = Boolean(rows);
  select.onchange = () => {
    scope = select.value;
    rowProblems = [];
    message = "";
    render();
  };
  const scopeLabel = el("label", "", "Roles for ");
  scopeLabel.append(select);
  parts.push(row(scopeLabel, rows ? el("span", "roles-small", "Save or cancel your changes first.") : null));

  const own = scope === "default" || Object.hasOwn(setup.domains ?? {}, scope);
  if (!own && !rows) {
    const names = setup.default.map((r) => r.name).join(", ");
    const give = el("button", "text-button", `Give ${scope} its own roles`);
    give.type = "button";
    give.onclick = () => {
      // Starts from a copy of the default list; nothing is saved until Save.
      rows = setup.default.map((r) => ({ name: r.name, permission: r.permission }));
      render();
    };
    parts.push(el("p", "roles-note", `${scope} uses the default roles (${names}).`), row(give));
  } else {
    parts.push(...listEditor());
  }
  parts.push(...passcodeSection(), ...recentChanges());
  return parts;
}

/** The rows of the list being edited, the Add row, and Save / Cancel. */
function listEditor() {
  const saved = rolesFor(setup, scope === "default" ? undefined : scope);
  const editing = rows ?? saved.map((r) => ({ name: r.name, permission: r.permission, was: r.name }));
  const startEditing = () => {
    if (!rows) rows = editing;
  };
  const parts = [];
  const listBox = el("div", "rules-list roles-list");
  editing.forEach((r, i) => {
    const line = el("div", "rules-item roles-item");
    if (r.removed) {
      const undo = el("button", "text-button", "Undo");
      undo.type = "button";
      undo.onclick = () => {
        delete r.removed;
        render();
      };
      line.append(el("span", "roles-small", `"${r.was ?? r.name}" will be removed. Old Threads keep this role's name; it just can't be picked any more.`), undo);
    } else {
      const name = document.createElement("input");
      name.className = "rules-input";
      name.value = r.name;
      name.maxLength = MAX_ROLE_NAME;
      name.setAttribute("aria-label", "Role name");
      name.oninput = () => {
        startEditing();
        r.name = name.value;
        markChanged();
      };
      const kind = permissionSelect(r.permission, (value) => {
        startEditing();
        r.permission = value;
        markChanged();
      });
      const remove = el("button", "text-button", "Remove");
      remove.type = "button";
      remove.onclick = () => {
        startEditing();
        r.removed = true;
        render();
      };
      line.append(name, kind, remove);
    }
    listBox.append(line);
    const problem = rowProblems.find((p) => typeof p === "object" && p.row === visibleIndex(editing, i));
    if (problem && !r.removed) listBox.append(el("p", "roles-problem", problem.problem));
  });
  parts.push(listBox);

  // Add a role.
  const newName = document.createElement("input");
  newName.className = "rules-input";
  newName.id = "roles-new-name";
  newName.placeholder = "New role, e.g. Charge nurse";
  newName.maxLength = MAX_ROLE_NAME;
  let newKind = "front-line";
  const kind = permissionSelect(newKind, (value) => (newKind = value));
  const add = el("button", "text-button", "Add role");
  add.type = "button";
  add.onclick = () => {
    if (!newName.value.trim()) return newName.focus();
    startEditing();
    rows.push({ name: newName.value, permission: newKind });
    render();
    $("roles-new-name")?.focus();
  };
  onEnter(newName, () => add.onclick());
  parts.push(row(newName, kind, add), el("p", "roles-small", "Role names only, never people's names."));
  parts.push(list(PERMISSION_KINDS.map((k) => `${KIND_WORDS[k]}: ${PERMISSION_HELP[k]}`), "roles-help"));

  // The problems with the list as a whole, then Save / Cancel.
  for (const p of rowProblems) if (typeof p === "string") parts.push(el("p", "roles-problem", p));
  const save_ = el("button", "gaps-button", "Save roles");
  save_.type = "button";
  save_.id = "roles-save";
  save_.disabled = !rows;
  save_.onclick = saveList;
  const cancel = el("button", "text-button", "Cancel changes");
  cancel.type = "button";
  cancel.disabled = !rows;
  cancel.onclick = () => {
    rows = null;
    rowProblems = [];
    message = "";
    render();
  };
  const buttons = [save_, cancel];
  if (scope !== "default" && Object.hasOwn(setup.domains ?? {}, scope) && !rows) {
    const useDefault = el("button", "text-button", "Use the default roles instead");
    useDefault.type = "button";
    useDefault.onclick = async () => {
      const result = saveRoleList(setup, scope, null);
      await save(result.setup);
      message = `${scope} uses the default roles again.`;
      render();
    };
    buttons.push(useDefault);
  }
  parts.push(row(...buttons));
  return parts;

  function markChanged() {
    $("roles-save").disabled = false;
    $("roles-scope").disabled = true;
    cancel.disabled = false;
  }
}

/** A row's number among the rows that aren't being removed (the problems use those numbers). */
const visibleIndex = (editing, i) => editing.slice(0, i).filter((r) => !r.removed).length;

async function saveList() {
  const kept = rows.filter((r) => !r.removed);
  const result = saveRoleList(setup, scope, kept);
  if (result.problems.length) {
    rowProblems = result.problems;
    message = "Nothing was saved. Fix the problems above, then save again.";
    return render();
  }
  await save(result.setup);
  rows = null;
  rowProblems = [];
  message = "Roles saved. Threads already signed keep the role they were signed with.";
  render();
}

/** Write the setup, and tell Signals mode (the picker updates at once). */
async function save(next) {
  await storage.saveRoleSetup(next);
  setup = next;
  onSaved?.(next);
  toast("Roles saved");
}

// ---------- Passcode and the change log ----------

function passcodeSection() {
  const details = document.createElement("details");
  details.className = "roles-details";
  details.append(el("summary", "", "Change the setup passcode"));
  const first = passcodeInput("roles-change-passcode", "New passcode (at least 8 characters)");
  const second = passcodeInput("roles-change-passcode-2", "Type it again");
  const change = el("button", "text-button", "Change passcode");
  change.type = "button";
  change.onclick = async () => {
    if (first.value !== second.value) {
      message = "The two passcodes don't match.";
      return render();
    }
    try {
      await save(await setPasscode(setup, first.value));
      message = "Passcode changed.";
    } catch (err) {
      message = err.message;
    }
    render();
  };
  details.append(row(first), row(second), row(change));
  return [details];
}

function recentChanges() {
  const changes = (setup.changes ?? []).slice(-10).reverse();
  if (!changes.length) return [];
  return [
    el("h3", "", "Recent changes"),
    list(changes.map((c) => `${new Date(c.time).toLocaleDateString([], { month: "short", day: "numeric" })} · ${c.change}`), "roles-changes"),
  ];
}

// ---------- Small helpers ----------

/**
 * Run `action` when Enter is pressed in `input`. (Not `input.onkeydown = (e) => e.key === "Enter"
 * && …`: an on-handler that returns false cancels the key, so nothing else could be typed.)
 */
function onEnter(input, action) {
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") action();
  });
}

function permissionSelect(value, onChange) {
  const select = document.createElement("select");
  select.className = "model-select";
  select.setAttribute("aria-label", "Permission");
  for (const k of PERMISSION_KINDS) select.add(new Option(KIND_WORDS[k], k));
  select.value = PERMISSION_KINDS.includes(value) ? value : "front-line";
  select.onchange = () => onChange(select.value);
  return select;
}

function passcodeInput(id, placeholder) {
  const input = document.createElement("input");
  input.type = "password";
  input.id = id;
  input.className = "rules-input";
  input.placeholder = placeholder;
  input.autocomplete = "off";
  return input;
}

function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function row(...children) {
  const r = el("div", "rules-row");
  r.append(...children.filter(Boolean));
  return r;
}

function list(items, className = "") {
  const ul = el("ul", className);
  for (const item of items) ul.append(el("li", "", item));
  return ul;
}
