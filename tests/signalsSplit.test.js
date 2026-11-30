// The Signals screen is split into several files (docs/specs/2026-11-29-architecture-tidy.md).
// AGENTS.md rule 1 for screen files: they may import only what src/signals-ui.js imported before
// the split, plus each other. This is what keeps engine code out of the screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { ROOT } from "./helpers.js";

const SRC = resolve(ROOT, "src");

// Everything src/signals-ui.js imported before the split.
const ALLOWED = new Set([
  "./storage.js", "./monitor.js", "./threads.js", "./config.js", "./notify.js", "./recurrence.js",
  "./signalsFormat.js", "./evidenceView.js", "./signals-parts.js", "./signalsOverview.js",
  "./signalsMap.js", "./signalsData.js", "./roles.js", "./roles-setup-ui.js", "./icons.js",
  "./trendChart.js", "./quickSearch.js", "../docs/guide-signals.md?raw",
]);

const importsOf = (text) => [
  ...text.matchAll(/^(?:import|export|\})[^\n]*?\bfrom\s+"([^"]+)"/gm),
  ...text.matchAll(/^import\s+"([^"]+)"/gm),
].map((m) => m[1]);

test("importsOf finds single-line, multi-line, re-export and side-effect imports", () => {
  const text = [
    'import { a } from "./one.js";',
    "import {",
    "  b, c,",
    '} from "./two.js";',
    'export { d } from "./three.js";',
    'import "./four.js";',
    'const note = "comes from \\"here\\" in the text";',
  ].join("\n");
  assert.deepEqual(importsOf(text).sort(), ["./four.js", "./one.js", "./three.js", "./two.js"]);
});

test("the Signals screen files import only what signals-ui.js imported before the split, and each other", () => {
  const files = readdirSync(SRC).filter((f) => /^signals-[\w-]+\.js$/.test(f));
  assert.ok(files.includes("signals-ui.js") && files.includes("signals-tour.js"), "the screen files were not found");
  for (const file of files) {
    for (const source of importsOf(readFileSync(resolve(SRC, file), "utf8"))) {
      const sibling = /^\.\/signals-[\w-]+\.js$/.test(source);
      assert.ok(sibling || ALLOWED.has(source), `src/${file} imports ${source}, which signals-ui.js did not import before the split`);
    }
  }
});
