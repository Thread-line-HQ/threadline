// The chat screen is split into several files under src/chat/ (docs/specs/2026-11-29-architecture-tidy.md).
// Some of them do their work as soon as they load (they attach the buttons and the keyboard handling).
// A file that src/app.js never loads would quietly leave that work out, so every one must be reached.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { ROOT } from "./helpers.js";

const SRC = resolve(ROOT, "src");
const CHAT = resolve(SRC, "chat");

const importsOf = (text) => [
  ...text.matchAll(/^(?:import|export|\})[^\n]*?\bfrom\s+"([^"]+)"/gm),
  ...text.matchAll(/^import\s+"([^"]+)"/gm),
].map((m) => m[1]);

/** Every file under src/chat/ that `file` loads, directly or through another chat file. */
function chatFilesLoadedFrom(file, loaded = new Set()) {
  for (const source of importsOf(readFileSync(file, "utf8"))) {
    if (!source.startsWith(".")) continue;
    const target = resolve(dirname(file), source);
    if (target.startsWith(CHAT + sep) && !loaded.has(target)) {
      loaded.add(target);
      chatFilesLoadedFrom(target, loaded);
    }
  }
  return loaded;
}

test("src/app.js loads every file in src/chat/, directly or through another", () => {
  const files = readdirSync(CHAT).filter((f) => f.endsWith(".js"));
  assert.ok(files.includes("state.js") && files.includes("start.js"), "the chat files were not found");
  const loaded = chatFilesLoadedFrom(resolve(SRC, "app.js"));
  for (const f of files) assert.ok(loaded.has(resolve(CHAT, f)), `src/chat/${f} is never loaded from src/app.js`);
});

test("the import reader sees a multi-line import in a real chat file", () => {
  assert.ok(importsOf(readFileSync(resolve(CHAT, "ask.js"), "utf8")).includes("../passages.js"));
});
