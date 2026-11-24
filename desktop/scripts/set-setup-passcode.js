// set-setup-passcode.js — the seller sets the Roles setup passcode before shipping.
//
//   cd desktop && npm run set-passcode     (or: node desktop/scripts/set-setup-passcode.js)
//
// Asks for the passcode twice (it isn't shown, and isn't kept in your shell history), then
// writes only its salted hash into data/roles.json. A passcode set here is newer than the one
// on a customer's computer, so shipping it also resets a forgotten one. The roles themselves
// are left as they are. See docs/specs/2026-11-23-roles-per-customer.md.
import { readFileSync, writeFileSync } from "node:fs";
import { setPasscode, readRoleSetup } from "../../src/roles.js";

const FILE = new URL("../../data/roles.json", import.meta.url);

/** Read one line from the terminal without showing what's typed. */
function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error("Run this in a terminal, so the passcode can be typed without showing it."));
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let typed = "";
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\u0003") { // Ctrl-C
          stdin.setRawMode(false);
          stdout.write("\n");
          process.exit(1);
        } else if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          return resolve(typed);
        } else if (ch === "\u007f" || ch === "\b") {
          typed = typed.slice(0, -1);
        } else {
          typed += ch;
        }
      }
    };
    stdin.on("data", onData);
  });
}

if (!process.stdin.isTTY) {
  console.error("Run this in a terminal, so the passcode can be typed without showing it. Nothing was changed.");
  process.exit(1);
}
const raw = JSON.parse(readFileSync(FILE, "utf8"));
const { problems } = readRoleSetup(raw);
if (problems.length) console.log(`Note, data/roles.json has problems the app will report:\n  ${problems.join("\n  ")}`);

const first = await askHidden("New setup passcode (at least 8 characters): ");
const second = await askHidden("Type it again: ");
if (first !== second) {
  console.error("The two didn't match. Nothing was changed.");
  process.exit(1);
}
try {
  // Only the passcode and the change log change; the roles in the file stay exactly as written.
  const next = await setPasscode({ changes: Array.isArray(raw.changes) ? raw.changes : [] }, first);
  writeFileSync(FILE, `${JSON.stringify({ ...raw, passcode: next.passcode, changes: next.changes }, null, 2)}\n`);
  console.log("Saved the passcode's hash in data/roles.json. Ship the setup for it to take effect.");
} catch (err) {
  console.error(`${err.message} Nothing was changed.`);
  process.exit(1);
}
