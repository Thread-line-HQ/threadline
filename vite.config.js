// One build path for both ways Threadline runs. Both write to dist/.
//
//   npm run dev / npm run build                     the web build (web/): the Signals screens
//                                                   with saved sample results, and no engine
//   npm run dev:desktop / npm run build:desktop     the Mac app's page (src/index.html), engine
//                                                   included. desktop/ runs these for Tauri.
//
// In the web build, src/storage.js and src/monitor.js are swapped for web/sample-storage.js
// and web/no-engine.js; src/verify.js for the quote check's answers, worked out at build time
// (web/quote-answers.js); and src/names.js for web/no-names-check.js. The build stops if any
// engine file is still pulled in.
import { defineConfig } from "vite";
import { cpSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { labelThread } from "./web/retry-labels.js";
import { quoteAnswers, quoteCheckStandIn } from "./web/quote-answers.js";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "src");
const web = resolve(here, "web");
const at = (path) => resolve(here, path);

// Engine files: they call the model, hold the prompts and schemas, or check the model's output.
// They must never reach the web build.
const ENGINE = [
  "src/model.js", "src/llm.js", "src/pipeline.js", "src/monitor.js", "src/storage.js",
  "src/passages.js", "src/extract.js", "src/verify.js", "src/names.js", "src/prompts/", "src/schemas/",
].map(at).concat(
  // at() drops a trailing slash, and isEngine() needs it to tell a folder from a file: these keep theirs.
  ["src/pipeline", "src/chat"].map((dir) => at(dir) + "/"),
);
// The quote check's stand-in is generated, so it has no file of its own.
const QUOTE_CHECK = "\0threadline-quote-check";
const SWAPPED = {
  [at("src/storage.js")]: at("web/sample-storage.js"),
  [at("src/monitor.js")]: at("web/no-engine.js"),
  [at("src/verify.js")]: QUOTE_CHECK,
  [at("src/names.js")]: at("web/no-names-check.js"),
};
const isEngine = (id) => ENGINE.some((p) => (p.endsWith("/") ? id.startsWith(p) : id === p));

/** Web build: swap four engine files for stand-ins; refuse any other engine file. */
function webWithoutEngine() {
  return {
    name: "threadline-web-without-engine",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer || source.startsWith("\0")) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      const id = resolved?.id.split("?")[0];
      if (!id) return null;
      if (SWAPPED[id]) return SWAPPED[id];
      if (isEngine(id)) {
        this.error(`The web build must not include engine code: ${relative(here, id)} (imported by ${relative(here, importer)})`);
      }
      return null;
    },
    load(id) {
      // Worked out now, from the sample data this build ships; nothing else gets the answers.
      if (id === QUOTE_CHECK) return quoteCheckStandIn(quoteAnswers(here));
      return null;
    },
    transform(code, id) {
      const file = id.split("?")[0];
      // The shipped roles file may one day hold the setup passcode's hash; never publish it.
      if (file === at("data/roles.json")) {
        const { passcode, ...roles } = JSON.parse(code);
        return { code: JSON.stringify(roles), map: null };
      }
      // A saved scorecard run also holds its grading against the answer key (stages); the
      // screens read only its Threads, so publish nothing else. Retry messages in the Threads'
      // run logs become short labels (web/retry-labels.js).
      if (file.startsWith(at("docs/eval/")) && file.endsWith(".json")) {
        return { code: JSON.stringify({ threads: (JSON.parse(code).threads ?? []).map(labelThread) }), map: null };
      }
      return null;
    },
  };
}

/** Desktop build: files the page loads by URL at run time, which the bundler can't see. */
function copyRuntimeFiles() {
  const files = [
    "schemas", "vendor/pdf.worker.min.mjs", "vendor/mammoth.browser.min.js",
    "vendor/dagre.min.js", "vendor/cytoscape-dagre.js",
  ];
  return {
    name: "threadline-copy-runtime-files",
    apply: "build",
    closeBundle() {
      for (const f of files) cpSync(resolve(src, f), resolve(here, "dist", f), { recursive: true });
    },
  };
}

export default defineConfig(({ mode }) => {
  const desktop = mode === "desktop";
  return {
    root: desktop ? src : web,
    base: "./",
    publicDir: false,
    clearScreen: false,
    plugins: desktop ? [copyRuntimeFiles()] : [webWithoutEngine()],
    build: { outDir: at("dist"), emptyOutDir: true, target: "es2022" },
    // Tauri's devUrl (desktop/src-tauri/tauri.conf.json) expects port 1420 in desktop mode.
    server: desktop ? { port: 1420, strictPort: true } : { port: 5173, fs: { allow: [here] } },
  };
});
