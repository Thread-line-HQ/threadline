# Brief 2: Thread lifecycle (closing the loop)

Paste everything below the line into a new Copilot task.

---

## The task

A Thread today goes Inferred → Flagged → Under review → Validated pattern | Not confirmed →
Decision recorded → Outcome review due → Closed (`src/threads.js`). It ends when a manager writes
what happened. Nothing shows whether the decision worked, Threads can sit untouched, and two
Threads about the same pattern can't be joined. Write a spec, then build it.

Branch: `thread-lifecycle`, from the latest `main`.

### Part A: the spec, first

Write `docs/specs/2026-11-29-thread-lifecycle.md` before changing code. Cover the three features
below: what a person sees, what the code does, what's stored, and what never happens
automatically. Where there's a real choice, list the options, pick the safest, and put it under
"Decisions for the founder". Then build it (Part B) without waiting for me.

### Part B: build it

1. **Did the decision work?**
   - After "Decision recorded", each new occasion of the same pattern (same trigger, domain,
     pattern type and location) is recorded on the Thread as "seen since the decision", with its
     date and records.
   - The Thread shows how often the pattern was seen before and after the decision, and the
     outcome review shows this too.
   - Today, new evidence on a decided Thread re-runs the model steps (the Thread is still open;
     see `src/monitor.js`). Recommended: after a decision, record new occasions in code only,
     with no model call, and keep the drafts the decision was based on unchanged. Say in the spec
     what you chose and why.
   - After "Closed", a new occasion still makes a new Thread, as today, but it says "Seen again
     after Thread X was closed (date)" and links to it. A closed Thread is never reopened
     automatically.
   - A new occasion after a decision may notify (through `src/notify.js`, within the daily flag
     cap), but never changes the status. The pipeline may only ever set Inferred or Flagged.
2. **Waiting too long.**
   - For each Thread: how many days it has waited for the role that acts next.
   - A setting in `src/config.js` (for example 7 days) sets when it counts as waiting too long.
   - Shown on the Overview and in the digest. No status change and no automatic action.
3. **Same pattern as another Thread.**
   - A manager can mark Thread B as the same pattern as Thread A. B points to A, and A lists B's
     records and occasions.
   - Choose the simplest design that keeps every existing status rule. Any new move between
     statuses needs its own tests, and it must be undoable (for example through Reopen).
   - Only the manager permission kind may do it, checked the way `src/threads.js` checks the
     other actions.
4. **Pin the status rules down.** Add a new test file that tries every status × every action ×
   every permission kind and checks what's allowed and what's refused.

### What must stay true

- People decide. Threadline never applies anything and never moves a status beyond Inferred or
  Flagged.
- Threads saved before this change (without the new fields) load and show as they do today.
  Test this with copies of the Threads in `docs/eval/*/runs/*.json`.
- The web build's sample data still shows correctly (`npm run build`, then `npm run preview`).
- Screens keep showing confidence and recurrence as given, flags and the safety-relevant label,
  removed or replaced items, and which role may act (AGENTS.md, rules for allowed files).
- New screen wording: no people's names, no labels for individual behaviour. Use roles only.

## Files you may change

My approval as founder, for this branch only:

- `src/threads.js`, `src/monitor.js`, `src/notify.js`, `src/recurrence.js`
- `src/config.js` (new settings only)
- `src/storage.js` (only if needed to load older Threads)
- Screen files from AGENTS.md's Allowed list (`src/signalsData.js`, `src/signalsOverview.js`,
  `src/signalsFormat.js`, `src/evidenceView.js`, `src/signals-parts.js`, `src/styles.css`).
  Put new screen code in a **new file** (for example `src/signalsLifecycle.js`) and keep edits
  to `src/signals-ui.js` to a few lines, because another branch is splitting that file.
- `docs/guide-signals.md` (the Help text) for the new features
- `AGENTS.md`: only to add rows for new files you create (engine logic under Protected, screen
  code under Allowed)
- `docs/specs/2026-11-29-thread-lifecycle.md` (new)
- New test files in `tests/` (never edit existing ones)

Not these: `src/pipeline.js`, `src/llm.js`, `src/verify.js`, `src/prompts/`, `src/schemas/`,
`vite.config.js`.

## Done means

- The spec, and all four parts built, with tests.
- `npm test`, `npm run build` and `npm run build:desktop` pass.
- At the end of the spec: what was built, "Decisions for the founder", what to look at in the Mac
  app to see each feature, and anything you're not sure about.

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
