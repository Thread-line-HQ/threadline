# Brief 1: Scorecard tools (history report, full saving, replay)

Paste everything below the line into a new Copilot task.

---

## The task

Threadline's scorecards (`docs/eval/<date>/`) are the only way we see how the AI steps behave,
and there are 27 of them now. Questions like "how often is confidence Low on the first answer?"
are worked out by hand each time. Build three tools so that this is automatic, and so that a
change to a code check can be tried on every saved run without the local model.

Branch: `scorecard-tools`, from the latest `main`.

### Part A: a history report

`node scripts/eval/history.js` reads every scorecard folder in `docs/eval/` (its `scorecard.md`,
`settings.json`, `NOTE.md` if any, and `runs/*.json`) and writes `docs/eval-history/report.md`.

- One row per scorecard and pack stage (for example healthcare first run, healthcare update,
  energy): date, code version, number of runs, hard checks passed, step errors, confidence
  (first answer, model's final, what the records support), citation agreement, leading option
  agreement, retries per run, seconds per run.
- A section per thing we are watching, across all scorecards, with counts and the folders they
  came from:
  - confidence Low on the first answer (issue 14; my hand count was 4 in 124 stages; reproduce
    it or explain the difference);
  - the compliment HC-CMP-4475 cited as supporting evidence (caught or not);
  - options step stopped with no "Learn more" option (issue 15);
  - an answer that ran on and was stopped (issue 16);
  - sentences that state a cause as fact;
  - update runs citing only one flow record per time window (the drop to 63% citation
    agreement on 2026-11-28).
- Older scorecards have fewer fields. Where something wasn't recorded, write "not recorded".
  Never guess or fill in.
- Also write the same rows as `docs/eval-history/rows.csv`, for a spreadsheet.

### Part B: save the whole exchange from now on

Today a run file keeps each step's final answer (after code adjustments) and a log, but not the
prompt sent or the model's raw answers. In `scripts/evaluate.js`, wrap the `ask` function so
each run file also gets a top-level `exchanges` list: step, attempt, the messages sent, the raw
answer, and the model settings used.

- Put it at the top level of the run file, **not inside `threads`**. The web build publishes
  only `threads` from these files (see the transform in `vite.config.js`); add a test that shows
  `exchanges` is not published.
- Don't change what the model is sent or how answers are checked.

### Part C: replay without the model

`node scripts/eval/replay.js <scorecard folder> [more folders]` runs the code side of the
pipeline again on saved answers, by passing a stand-in `ask` to `runPipeline` (it already takes
one; tests use it).

- Runs saved with `exchanges` (Part B): an exact replay. It feeds back the raw answers in order
  and reports any difference from the saved result.
- Older runs: a best-effort replay that feeds back the saved final step answers. Label it
  "approximate" everywhere.
- Output: a short Markdown summary per run (same result / what differs), written to the
  terminal and to `docs/eval-history/replay-<folder>.md`.
- Purpose: change a check on a branch, replay every saved run, and see in minutes what the
  change would have changed. Show one worked example in your summary, for instance turning the
  wording check off in a scratch copy and listing which runs change.

## Files you may change

My approval as founder, for this branch only:

- `scripts/eval/` (new files, and changes needed for Parts B and C)
- `scripts/evaluate.js` (Part B only: saving the exchange)
- `docs/eval-history/` (new folder: the reports)
- `docs/specs/2026-11-29-scorecard-tools.md` (new: your summary)
- New test files in `tests/` (never edit existing ones)

Everything else stays as it is, including `src/`, prompts, schemas, and `vite.config.js`.

## Done means

- The three commands work on every folder in `docs/eval/`.
- New tests for each tool; `npm test`, `npm run build` and `npm run build:desktop` pass.
- `docs/specs/2026-11-29-scorecard-tools.md`: how to run each tool, the main findings from the
  history report in plain words, "Decisions for the founder" (choices you made for me), and
  anything you're not sure about.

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
