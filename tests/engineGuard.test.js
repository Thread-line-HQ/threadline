// The web build must never include engine code (vite.config.js). This calls the build's guard
// the way the bundler does, and checks which files it refuses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { register } from "node:module";
import { resolve } from "node:path";
import { ROOT } from "./helpers.js";

// vite.config.js starts with `import { defineConfig } from "vite"`, and the saved tests run with
// no installed packages (.github/workflows/tests.yml). So `vite` is stood in for here, the same
// way on every machine. The config takes only defineConfig from it, which in Vite returns the
// config it is given. If the config ever takes more from "vite", add it to the stand-in.
const VITE_STAND_IN = "data:text/javascript," + encodeURIComponent("export const defineConfig = (config) => config;");
const HOOKS = `export async function resolve(specifier, context, next) {
  if (specifier === "vite") return { url: ${JSON.stringify(VITE_STAND_IN)}, shortCircuit: true };
  return next(specifier, context);
}`;
register("data:text/javascript," + encodeURIComponent(HOOKS));
const { default: makeConfig } = await import("../vite.config.js");

const guard = makeConfig({ mode: "web", command: "build" }).plugins[0];

/** What the web build does when a screen file imports `file`: the error it stops with, or null. */
async function refusal(file) {
  const context = {
    resolve: async () => ({ id: resolve(ROOT, file) }),
    error: (message) => { throw new Error(message); },
  };
  try {
    await guard.resolveId.call(context, "./imported.js", resolve(ROOT, "web/main.js"), {});
  } catch (error) {
    return error.message;
  }
  return null;
}

const refused = /^The web build must not include engine code: /;

test("the web build refuses every file in src/pipeline/ and src/chat/", async () => {
  for (const folder of ["src/pipeline", "src/chat"]) {
    const files = readdirSync(resolve(ROOT, folder)).filter((f) => f.endsWith(".js"));
    assert.ok(files.length > 0, folder);
    for (const f of files) assert.match((await refusal(`${folder}/${f}`)) ?? "", refused, `${folder}/${f}`);
  }
});

test("the web build still refuses the single engine files, and lets screen files through", async () => {
  for (const f of ["src/pipeline.js", "src/llm.js", "src/model.js"]) assert.match((await refusal(f)) ?? "", refused, f);
  for (const f of ["src/signals-ui.js", "src/signalsFormat.js"]) assert.equal(await refusal(f), null, f);
});

test("an engine folder is refused by folder, not by name: a screen file that starts the same way is allowed", async () => {
  assert.equal(await refusal("src/pipelineView.js"), null);
  assert.equal(await refusal("src/chatView.js"), null);
});
