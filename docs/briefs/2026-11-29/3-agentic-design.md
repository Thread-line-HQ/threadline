# Brief 3: Agentic design (spec, then an optional build behind a switch)

Paste everything below the line into a new Copilot task.

---

## The task

Threadline's Signals pipeline is a fixed chain: pattern → system analysis → evidence selection
(code) → options → review card. Each step is one model call forced into a JSON format, checked in
code, with one retry (`src/pipeline.js`, `src/llm.js`). It runs on a local model (Command R
through Ollama) on the founder's Mac, so nothing leaves the machine. Keep it that way: no cloud
models in any design.

Branch: `agentic-design-spec`, from the latest `main`.

### Part A: the spec

Write `docs/specs/2026-11-29-agentic-design.md`. Read `src/pipeline.js`, `src/llm.js`,
`src/prompts/`, the open issues in `docs/STATUS.md` (especially 3, 5, 14, 15, 16) and the
scorecards in `docs/eval/` first.

1. **Today's design, in plain words**, with a simple diagram.
2. **The problems the scorecards show**, with numbers and the folders they come from:
   - confidence sometimes Low on the first answer (issue 14);
   - the leading option agrees in only 33 to 67% of repeated runs;
   - the compliment HC-CMP-4475 cited as support;
   - shorter citation lists on update runs (citation agreement 63% on 2026-11-28);
   - retries and their cost;
   - 12 to 22 minutes per run.
3. **Four to six candidate designs.** At least these:
   - **Ask several times and vote:** run the pattern or options step 3 times; keep the answer
     most runs agree on.
   - **A checker step:** a short second call that only checks the answer against its records.
   - **Let the model ask for records** instead of being sent all of them.
   - **A planner for update runs:** reuse or skip steps when only a few new records came in.
   - **More done in code:** code builds parts of the drafts the model writes today.

   For each design:
   - what it should fix, and which scorecard numbers should move;
   - extra model calls and minutes per run (estimate it, and say "not sure" where you are);
   - risks;
   - which files it touches;
   - how to switch it off.
4. **What must stay true in every design:**
   - the code checks still run on the final answer;
   - the pipeline only ever sets Inferred or Flagged;
   - people decide and nothing is applied automatically;
   - no people's names and no behaviour labels;
   - the answer key is unchanged;
   - everything runs on the local model.
5. **Your recommendation:** one or two designs to build first, and why.

### Part B (only if Part A is done and time remains): build the first recommendation

On a second branch, `agentic-<short name>`, from the latest `main`:

- **Behind a switch in `src/config.js`, off by default.** With the switch off, everything the
  model is sent and every result must be exactly as today. Show this with tests that use a
  stand-in `ask` (as the existing pipeline tests do).
- **Let a scorecard turn the switch on** (for example a flag to `npm run eval`) and record in
  `settings.json` that it was on.
- **Tests** for the new behaviour with a stand-in model.
- **Don't run the model.** I'll run the scorecard later.
- **Add a "Built" section to the spec** listing what was built and how to score it.

## Files you may change

My approval as founder:

- Part A (branch `agentic-design-spec`): `docs/specs/2026-11-29-agentic-design.md` only.
- Part B (branch `agentic-<short name>`): `src/pipeline.js`, `src/llm.js`, `src/config.js`,
  `scripts/evaluate.js` and `scripts/eval/` (the switch only), new test files in `tests/`, and the
  spec file's "Built" section. New prompt text only if the design needs it, and only in a new file
  under `src/prompts/` that is used only when the switch is on. Existing prompts and schemas stay
  as they are.

## Done means

- Part A: the spec, written for a non-developer, with a short summary at the top.
- Part B (if done): `npm test`, `npm run build` and `npm run build:desktop` pass, and the switch
  is off by default.

## Rules for this task (from the founder)

- Read `AGENTS.md` first. This brief is my written approval for the files listed above, on these
  branches only. If you need any other file, don't change it; say so in your summary.
- Work only on the branches named above. Push them and open **draft** pull requests. Never merge,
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
- Don't edit `docs/STATUS.md` (other branches run at the same time). Your spec replaces it.
- Commit author: the same name and email as the existing commits on `main` (see
  `git log -1 --format='%an <%ae>' a932e98`). Set it with `git config` before your first commit.
- Small commits, each with a plain-English message. When unsure, pick the safer option, keep
  going, and list it under "Decisions for the founder". Don't stop to wait for me.
- Write for a non-developer: plain words, short tables, "not sure" where you are.
