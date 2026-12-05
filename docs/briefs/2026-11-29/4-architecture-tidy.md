# Brief 4: Architecture tidy-up (no change in behaviour)

Paste everything below the line into a new Copilot task.

---

## The task

Three files have grown too big to change safely: `src/signals-ui.js` (about 3,000 lines),
`src/app.js` (about 2,200, the chat screen) and `src/pipeline.js` (780, the four Signals steps).
Split them into smaller files **without changing anything Threadline does**: the same prompts, the
same checks, the same screens.

Branch: `architecture-tidy`, from the latest `main`.

### Step 0: a same-behaviour check, before changing anything

Write `scripts/same-behaviour.js`:

- It runs `runPipeline` on each benchmark pack in `data/benchmarks/` with a stand-in `ask` that
  gives fixed answers (take them from a saved run in `docs/eval/`), including at least one case
  with a retry.
- It records every prompt sent, the final result and the log, with times removed, and writes a
  snapshot.
- `--compare <file>` reports any difference.
- Run it on the starting commit and save the snapshot as `scripts/same-behaviour/baseline.json`.
  After every later step, the comparison must show **no difference**.

### Step 1: the pipeline as a list of steps

- Rewrite `src/pipeline.js` so each step is described in one place: its prompt builder, its
  answer format, its code checks, its retry rule and what it hands to the next step. One loop
  runs them.
- Keep every name that other files and tests import from `src/pipeline.js` (re-export if needed).
  No test may change.
- New engine files go in `src/pipeline/`. Add that folder to the `ENGINE` list in
  `vite.config.js`, so the web build keeps refusing them.

### Step 2: split `src/signals-ui.js`

- Split it into screen files by part (for example the Overview, each Thread page tab, the tour,
  the actions panel). `src/signals-ui.js` stays as the entry and wires them together.
- The new files may import only what `src/signals-ui.js` imports today (AGENTS.md rule 1 for
  allowed files).
- Keep the element ids, wording, order and styling exactly as they are.
- Another branch (`thread-lifecycle`) adds a little code to this file at the same time, so this
  branch will be merged last and the split may have to be redone on top. Keep the split
  mechanical, and record **exactly which functions moved to which file** (a move list) in your
  summary.

### Step 3: split `src/app.js`

- Split the chat screen into files under `src/chat/`. Add `src/chat/` to the `ENGINE` list in
  `vite.config.js`.
- Same rules: no behaviour change, same element ids.

### After each step

- `npm test`, `npm run build` and `npm run build:desktop` pass.
- The same-behaviour comparison shows no difference.
- One commit per step, so each can be undone on its own.

The screen splits can't be shown the same by the snapshot. For Steps 2 and 3, list in your
summary what someone should click through in the Mac app and the web build to confirm nothing
changed.

## Files you may change

My approval as founder, for this branch only:

- `src/pipeline.js`, `src/app.js`, `src/signals-ui.js`, and new files split out of them
  (`src/pipeline/`, `src/chat/`, new screen files in `src/`)
- `vite.config.js`: only to add `src/pipeline/` and `src/chat/` to the `ENGINE` list
- `src/index.html`: only if a split needs it; keep every element id
- `AGENTS.md`: only to add the new files to the Protected list (`src/pipeline/`, `src/chat/`) or
  the Allowed list (new screen files)
- `scripts/same-behaviour.js` and `scripts/same-behaviour/` (new)
- `docs/specs/2026-11-29-architecture-tidy.md` (new: your summary)
- New test files in `tests/` (never edit existing ones)

Not these: `src/prompts/`, `src/schemas/`, `src/llm.js`, `src/verify.js`, `src/threads.js`,
`src/monitor.js`. Read them as needed, but don't change them.

## Done means

- All three steps done, or as many as fit. A finished Step 1 is worth more than three half-done
  steps.
- `docs/specs/2026-11-29-architecture-tidy.md`:
  - the new file layout in a table;
  - the move list;
  - the same-behaviour results;
  - what to click through;
  - "Decisions for the founder";
  - anything you're not sure about.

## Rules for this task (from the founder)

- Read `AGENTS.md` first. This brief is my written approval for the files listed above, on this
  branch only. If you need any other file, don't change it; say so in your summary.
- Work only on the branch named above. Push it and open a **draft** pull request. Never merge,
  never push to `main`.
- Don't run `npm run eval` or anything that needs the local model (Ollama). Scorecards run later,
  at a time I choose. Other Copilot tasks are running at the same time.
- Never edit an existing test. New test files are fine. `npm test`, `npm run build` and
  `npm run build:desktop` must pass before each push.
- Don't touch `data/` (answer key, decoys, packs), `docs/eval/` (saved scorecards; read only),
  `docs/test-results/2026-09-28/`, `.github/`, `package.json` or `package-lock.json`. No new
  dependencies.
- Synthetic data only. No people's names, no labels for individual behaviour, no keys, tokens or
  passwords.
- Don't edit `docs/STATUS.md` (other branches run at the same time). Your summary file replaces it.
- Commit author: the same name and email as the existing commits on `main` (see
  `git log -1 --format='%an <%ae>' a932e98`). Set it with `git config` before your first commit.
- Small commits, each with a plain-English message. When unsure, pick the safer option, keep
  going, and list it under "Decisions for the founder". Don't stop to wait for me.
- Write for a non-developer: plain words, short tables, "not sure" where you are.
