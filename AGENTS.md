# Rules for AI tools working in this repository

This file is for every AI tool that changes this repository: Base44 (Base Code), Claude Code,
and any other. GitHub (`Thread-line-HQ/threadline`) is the single source of truth. `CLAUDE.md`
points here.

## The short version

- **Other AI tools (Base44 and the rest) may change only screens, styles and how the sample data
  is displayed:** the files under "Allowed" below.
- **Everything under "Protected" needs the founder's explicit approval before it changes**, from
  any tool, including Claude Code. Approval means the founder asked for that change, in so many
  words, for that file. A request to "improve the screen" doesn't cover a protected file.
- **A file on neither list needs approval too.** When in doubt, treat a file as protected.
- **Only synthetic data may be committed.** Never real records, real names, or real policies,
  and never keys, tokens or passwords.
- `npm test` (the saved tests, no AI needed) must pass before anything is merged. GitHub Actions
  runs it on every push and pull request.

## Protected

### The engine (under `src/`)

| Path | What it does |
| --- | --- |
| `src/model.js` | Talks to the local model (Ollama) |
| `src/llm.js` | Runs each Signals step: schema check, source guard, people's-names and behaviour scan, checks against the records, one retry |
| `src/pipeline.js` | The four Signals steps and the code checks after each |
| `src/pipeline/` (all files) | The same steps, one file per step, run by one loop (`steps.js`, `run.js`). `src/pipeline.js` only keeps the names other files import |
| `src/verify.js` | Checks each finding against the record it cites (quotes, field values, numbers) |
| `src/names.js` | The people's-names check |
| `src/records.js` | Reads record files; triggers, time windows, safety-relevant conditions |
| `src/monitor.js` | "Check now": new files, triggers, de-duplication into open Threads |
| `src/threads.js` | Thread lifecycle: status rules, and which role may take which action |
| `src/lifecycle.js` | After a decision: new occasions and records nearby listed in code (the Thread is then analysed again), links to an earlier closed Thread, occasions of a joined Thread (used by "Check now") |
| `src/roles.js` | Roles per customer, permission kinds, the setup passcode |
| `src/recurrence.js` | Occasions seen, recurrence bands and recurrence flags |
| `src/notify.js` | Flags, the daily flag cap, the digest |
| `src/config.js` | Model, temperatures, caps, intervals |
| `src/passages.js` | Chat: passages, citations, the chat prompt, house rules matched in code |
| `src/app.js` | The chat screen and its logic (calls the model, builds the prompt). Not in the web build |
| `src/chat/` (all files) | The chat screen, one file per part (sending, thread, sources, sidebar and so on). `src/app.js` only loads them and starts the screen. Not in the web build |
| `src/storage.js` | File access in the Mac app |
| `src/extract.js` | Reads PDF, Word and Excel files |
| `src/export.js` | Exports a chat thread as Markdown |

### Prompts and schemas

- `src/prompts/` (all files)
- `src/schemas/` (all files)

### Tests

- `tests/` (all files, including `tests/fixtures/`). Tests are never edited to make a change
  pass; a failing test means the change is wrong, or needs the founder's decision.

### Eval packs, answer key and scorecards

- `data/eval/answer-key.json` (the answer key)
- `data/eval/` (the answer key and the decoy records)
- `data/benchmarks/` (the benchmark packs)
- `data/test_incoming/`, `data/evidence/`, `data/domain_rules.json`, `data/roles.json`,
  `data/README.md` (in short: all of `data/`)
- `docs/eval/` (saved scorecards and runs)
- `scripts/evaluate.js`, `scripts/eval/`

### The web build's guard and labels

- `web/retry-labels.js` (the retry-label mapping: turns the engine's retry messages into short
  labels for the web build)
- `web/no-engine.js` (stands in for the engine in the web build)
- `web/quote-answers.js` (works out the quote check's answers at build time, so the web build
  ships only the answers, not the check)
- `web/no-names-check.js` (stands in for the names check in the web build, where Roles setup
  is hidden)
- `vite.config.js` (holds the check that keeps engine code out of the web build)

### Setup and these rules

- `desktop/` (the Mac app: Tauri, Rust, the passcode script)
- `package.json`, `package-lock.json`
- `.github/`
- `.gitignore`
- `AGENTS.md`, `CLAUDE.md`
- `src/vendor/` (third-party libraries, copied in as they are)

## Allowed for other AI tools: screens, styles, sample-data display

| Path | What it is |
| --- | --- |
| `src/styles.css` | All styles |
| `src/index.html` | The page markup (keep the element ids the code uses) |
| `src/signals-ui.js` | The Signals screen |
| `src/signals-state.js`, `src/signals-helpers.js`, `src/signals-setup.js`, `src/signals-page.js`, `src/signals-nav.js` | The Signals screen, split out of `src/signals-ui.js`: the shared screen state, small helpers, start-up and roles, the page itself, the side navigation |
| `src/signals-view-overview.js`, `src/signals-view-activity.js`, `src/signals-view-help.js` | The three views: Overview, Activity, Help |
| `src/signals-tour.js`, `src/signals-tips.js` | The tour and the "i" tips |
| `src/signals-lifecycle.js`, `src/signals-lifecycle-text.js` | The Thread's life after a decision: before and after, earlier and joined Threads, waiting too long, and the join form; and their wording |
| `src/signals-thread.js`, `src/signals-checking.js`, `src/signals-trace.js`, `src/signals-corrections.js` | The Thread page itself, the "checking" animation, the links to chat conversations, the map corrections |
| `src/signals-step-happened.js`, `src/signals-step-real.js`, `src/signals-step-why.js`, `src/signals-step-options.js`, `src/signals-step-decide.js`, `src/signals-step-detail.js` | The six parts of the Thread page, in order: What happened, Is it real?, Why it happens, What could be done, Decide, Full detail |
| `src/signals-parts.js`, `src/signalsOverview.js`, `src/signalsMap.js` | Parts of the Signals screen: the Overview, the Map tab |
| `src/signalsFormat.js`, `src/signalsData.js`, `src/evidenceView.js` | How Thread data is worded and laid out for the screen |
| `src/roles-setup-ui.js` | The Roles setup screen |
| `src/quickSearch.js` | Quick search: the ⌘K palette |
| `src/trendChart.js` | Trend charts |
| `src/threadMap.js`, `src/lines.js`, `src/icons.js`, `src/theme.js` | Drawing, icons, light and dark |
| `web/index.html`, `web/main.js`, `web/sample.css` | The web build's page and its "Sample data" label |
| `web/sample-storage.js` | Which saved sample results the web build shows (synthetic only, from `docs/eval/` and `data/` as they are) |

Rules for the allowed files:

1. **No new imports of engine files.** A screen file may keep using what it already imports, but
   must not import anything else from the Protected list. The web build (`npm run build`) stops
   with an error if engine code gets pulled in; that error means the change is wrong.
2. **Their tests are protected and must keep passing.** Several of these files have tests in
   `tests/` (for example `signalsData.test.js`, `signalsFormat.test.js`, `signalsMap.test.js`).
3. **Don't hide or soften what the checks found.** The screens must keep showing: confidence and
   recurrence as given; flags and the safety-relevant label; items removed or replaced as
   unverified; which role may act; and, in the web build, the "Sample data" label and note.
4. **No people's names, no labels for individual behaviour,** in any wording added to a screen.

## Where things are

- `src/`: the screens and the engine, together (see the two lists above).
- `web/`: the web build's entry. `npm run dev` / `npm run build` (output: `dist/`). Sample data
  only; no engine, prompts or schemas.
- `desktop/`: the Mac app. `cd desktop && npm run dev` / `npm run build`.
- `tests/`: `npm test`. `scripts/evaluate.js`: `npm run eval` (needs the local model; never in CI).
- `docs/STATUS.md`: where the work stands.
