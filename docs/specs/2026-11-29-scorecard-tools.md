# Scorecard tools: history report, saved exchanges, replay without the model

Status: **merged into main** through pull request #17, at the founder's request. It was built on
the branch `scorecard-tools`, cut from main at `ebcf573`. Nothing here calls the local model, and
nothing under `src/`, `data/`, `docs/eval/`, `vite.config.js` or the existing tests was changed.

## What was built

| | Tool | What it does |
| --- | --- | --- |
| A | `scripts/eval/history.js` | Reads all 27 scorecard folders and writes one report and one spreadsheet file. |
| B | the `ask` wrapper in `scripts/evaluate.js` (code in `scripts/eval/exchanges.js`) | From the next scorecard on, each run file also keeps the whole exchange with the model. |
| C | `scripts/eval/replay.js` | Runs the code side of the pipeline again on saved answers, with no model, and says what differs. |

## How to run each tool

All three read the saved scorecards and never change them. None needs Ollama.

**A. History report**

```
node scripts/eval/history.js
```

Writes `docs/eval-history/report.md` and `docs/eval-history/rows.csv` (opens in a spreadsheet). Run
it again after every new scorecard; it takes about a second. Don't edit the two files by hand.

**B. Save the whole exchange** (nothing to run: it happens in the normal scorecard run)

`npm run eval` now adds a top-level `exchanges` list to each `runs/<pack>-<n>.json`. One entry per
call to the model:

| Field | What it holds |
| --- | --- |
| `stage` | Which stage of the run (for example `healthcare` or `healthcare_update`). I added this: a healthcare run file holds two stages, and replay needs to know which call belongs to which. |
| `step` | `pattern`, `analysis`, `options` or `reviewCard`. |
| `attempt` | 1, or 2 when the step was asked again. |
| `messages` | Exactly what was sent (a copy, taken at that moment). |
| `answer` | The model's raw answer, before any check or adjustment. |
| `settings` | Model, temperature and the answer format used. |
| `error` | Only when the call failed (including "ran on past 8,192 tokens"): what kind, and the message. The failure is passed on exactly as before. |

It sits at the top of the run file, not in `threads`. The web build publishes only `threads`
(`vite.config.js`, the transform for `docs/eval/*.json`), so `exchanges` is never published.
`tests/evalExchanges.test.js` shows this two ways: a check of the transform's text, and (where vite
is installed) the real transform run on a file with `exchanges`.

What the model is sent and how answers are checked did not change. `evaluate.js` now passes the
same model function the code used before (`getModelResponse`) through a recorder that writes down
each call and hands the answer back untouched.

**C. Replay**

```
node scripts/eval/replay.js 2026-11-28                 # one folder (a name under docs/eval/, or a path)
node scripts/eval/replay.js 2026-11-27 2026-11-28      # several
node scripts/eval/replay.js --all                      # all 27 (about a quarter of a second)
```

It prints a short summary per folder and writes `docs/eval-history/replay-<folder>.md`.
Add `--out <folder>` to write somewhere else (for a scratch try-out).

- **Exact replay** (runs saved with `exchanges`, so any scorecard run after this branch is merged):
  the raw answers are fed back in order, including the "problems" retry. It also says if the
  messages or model settings the code sends now differ from the saved ones, or if the code now asks
  the model more often than the run did. Any difference is an effect of the code.
- **Approximate replay** (all 27 existing scorecards): only each step's final answer was saved, after
  the code had already adjusted it, so those are fed back. First answers, retries and the
  adjustments made at the time can't be reproduced. It is labelled "approximate" in the heading,
  in the table and in each run's section.

Each run is "same result" or lists what differs: the final answers, hard and soft checks, confidence,
the leading option, cited records and the wording check's findings. A check that only the saved run
has, or only the replay has (because the scoring changed since, or the replay stopped early), is
listed under that run as a difference, with whether it passed. A stage that stopped with an
error in an old run is **not replayed**, not guessed.

**Trying a change to a check**

1. Replay once and keep the result: `node scripts/eval/replay.js --all --out /tmp/before`
2. Change the check (in a scratch copy of the project, or on a branch).
3. `node scripts/eval/replay.js --all --compare /tmp/before` lists only the runs whose replay changed,
   with "before" and "now" lines. Add `--out <folder>` to keep it as `replay-changes.md`.

Compare one approximate replay with another approximate replay. Don't compare an approximate replay
with what the run really did: see "Not sure" below.

## Worked example: the wording check turned off

I copied the project to a scratch folder outside it, replayed all 27 scorecards (the "before"),
changed `src/wording.js` in the copy so none of its six checks finds anything, and replayed again
with `--compare`. The project's own `src/` was not touched; the scratch copy is deleted. The full
output is in `docs/eval-history/example-wording-check-off.md`.

**34 of the 90 runs change, in 12 scorecards. The other 56 do not.**

| Where | Runs that change | What changes |
| --- | --- | --- |
| 2026-11-04-3 to 2026-11-09 (6 scorecards) | 9 | With the check on, a role in the pressure map that its cited records don't mention is relabelled "Inferred" instead of "Observed" (the saved runs say "Observed"). With the check off, 7 of these 9 runs match what was saved at the time again. In 2026-11-04-3 energy run 1 the only difference left is a check today's scoring has and that scorecard didn't ("counter-evidence cited as support"; it passes). In 2026-11-04-3 healthcare run 1 (update) the relabelling goes away but other differences stay. That rule is newer than these scorecards. |
| 2026-11-25-2 to 2026-11-28-2 (6 scorecards) | 25 | The "states a cause as fact" and "one record written up as many" flags drop to 0 in every one of them (for example 4 flags to 0 in 2026-11-25-2 healthcare run 1). The answers themselves don't change: these flags are shown, not removed. |

One of the 9 is the compliment: in 2026-11-04-4 healthcare run 3 (update), today's code removes
`HC-CMP-4475` from the supporting evidence (its figure disagrees with its quote). With the check off,
the replay matches the saved run, and the compliment is cited again.

How long it took: about a quarter of a second per full replay, so the whole try-out was a few
seconds. (With a real run, that is the point: you see this without waiting hours for the model.)

## Main findings from the history report

Full tables, with the folders each count came from, are in `docs/eval-history/report.md`. There
are 27 scorecard folders, 90 run files, 141 stages and 53 rows (a row is one scorecard and one pack
stage). Where an older scorecard didn't save a value, the report says "not recorded".

1. **Confidence Low (issue 14).** 4 stages ended Low, out of 136 stages that finished (3%). All 4 also
   failed the "acceptable pattern confidence" check. That matches your hand count of 4. It does
   **not** match "on the first answer": the first answer was only saved from 2026-11-24-4, and in the
   60 stages that have it, 2 began Low. For the other 76 finished stages it is not recorded. I could
   **not** reproduce the 124: the folders hold 141 stages (136 finished), and 124 isn't a folder
   boundary. I don't know which stages the hand count covered.
2. **The compliment HC-CMP-4475.** Not caught once: 2026-11-04-4 (update run 3) cites it as support in
   its final answer, and the scorecard shows no failure because that stage doesn't have the
   "counter-evidence cited as support" check. That check exists in 51 stages and never failed.
   Caught 6 times, all from 2026-11-27 on: the wording check saw the threshold in the finding ("over
   60 minutes") against the quote ("about 15 minutes") and asked again. 4 were fixed by the retry, 2
   were removed. None of the 6 is still cited in a final answer.
3. **No "Learn more" option (issue 15).** 3 stages stopped with it (all update stages, in
   2026-11-04-4, 2026-11-24-4 and 2026-11-24-6). In 2 more stages the first options answer lacked it
   and the retry fixed it. The files don't say when the fix went in, so I did not split before and after.
4. **Answer ran on and was stopped (issue 16).** One stage saved the length cap's own message
   (2026-11-27, update run 1, "ran on past 8,192 tokens"); the retry finished it. One stage stopped
   with "unexpected EOF" after 5342 seconds instead of the usual 857 (2026-11-25-2, energy run 2). The
   file doesn't say that one was a run-on; I'm treating it as one only because `docs/STATUS.md` does.
5. **Causes stated as fact.** The wording check flagged 86 sentences in 32 of the 44 stages that
   have the check (6 scorecards, 2026-11-25-2 on). The most common words: "leading to" (45) and
   "led to" (11). The other 21 folders didn't save the check: their count is "not recorded", not 0.
6. **One flow record per window.** Two update runs cited just one flow record per time window:
   2026-11-28 run 1 and 2026-11-28-2 run 2. In each folder the other two update runs agree 100%, so that
   one run accounts for the 63% citation agreement. Earlier dips (68% in 2026-11-04-6, 78% in 2026-11-05,
   75% in 2026-11-12) had a different cause: a run cited only the first window's records. Why the
   model cited fewer records in those two runs is not recorded. Both folders have a NOTE.md about
   the code version.

## Decisions for the founder

Choices I made for you. Each is easy to change.

1. **The "4 in 124".** I report three counts side by side (first answer, model's final, kept at the end)
   instead of choosing one, and say plainly that 124 can't be reproduced.
2. **"Caught" for the compliment** means: the saved log shows the wording check found a problem with
   `HC-CMP-4475`. "Not caught" means it is in a final answer. A stage without the "counter-evidence
   cited as support" check can't show a failure, and the report says so.
3. **Issue 16** includes the "unexpected EOF" stage as a probable run-on, marked as such.
4. **"One flow record per window"** means: the run cited flow records from both days (the date in the
   record's id) but only one from each day.
5. **Old runs get an approximate replay, labelled as such everywhere.** Stages that stopped with an
   error in an old run are "not replayed", never guessed.
6. **Approximate replay only compares what the final answers decide.** Not the log, the retries or
   the adjustments, because those can't be reproduced from final answers. Where an old scorecard
   didn't save the wording check's results, that is a folder note ("not recorded"), not a
   difference. In an exact replay, wording-check results that only the replay has are a difference.
   A check that only one side has is always a difference of that run, in both kinds of replay,
   listed with whether it passed. That is why 2026-11-04-4 energy runs 1 and 2 "differ": today's
   scoring has the "counter-evidence cited as support" check, that scorecard didn't, and it passes.
7. **Extras beyond the brief**, all inside the files you allowed: `--out`, `--compare` and
   `replay-changes.md` (needed to try a change in minutes); `stage` and `error` in each exchange;
   `docs/eval-history/example-wording-check-off.md`.
8. **The exchanges keep the whole prompt**, records and all. That is what an exact replay needs.
   Run files will be larger. I haven't measured by how much.
9. **Replay uses the scorecard's own model and numbers-by-reference setting** from `settings.json`,
   and today's `src/` and `data/`. That is the point (what would today's code do), but it means an
   old scorecard can differ from its saved result for reasons that have nothing to do with a change
   you are trying.
10. **The web-build test** runs the real vite transform when vite is installed and skips that part
    otherwise (GitHub Actions runs `npm test` without installing packages). The text check of the
    transform always runs.
11. **Branch and commits.** The work was built on `scorecard-tools` and merged into main through
    pull request #17 when the founder asked; the branch was then deleted. A first push had gone to
    GitHub under the app's local name (`i-am-m-e-scorecard-tools`), with draft pull request #16; I
    closed #16 without merging and deleted that copy. Commits use the same name and email as
    `a932e98`. `docs/STATUS.md` is untouched: this file replaces it for this work.

## Not sure

- **Exact replay has not been tried on a real run.** No saved run has `exchanges` yet, so the exact
  path is tested only on runs made with the model stood in for. The first real scorecard after this
  is merged will be the first true test; expect to look at the first exact replay by hand. Likewise,
  saving the exchanges has only been run with a stand-in model, not with Ollama.
- **Approximate replay is not the same as what happened.** Of the 134 stages it can replay, 101
  give the same result and 33 differ (61 of 90 runs the same, 27 differ, 2 not replayed). For 10
  of the 27 I can show the cause: 8 are wording-check rules added after those scorecards (the
  worked example), and 2 differ only by a check today's scoring has that the scorecard didn't (it
  passes). For the rest I haven't checked: assume "today's code differs from the code at the
  time", not "something is broken".
- **5 stages turn into errors in an approximate replay** (2026-11-04-6 healthcare run 2 update,
  2026-11-05-3 healthcare run 2, 2026-11-10 healthcare run 1 update, 2026-11-24-2 healthcare run 3,
  2026-11-24-6 healthcare run 3 update). The saved answers were already trimmed by the code, which
  leaves them short of what the schema asks for (for example "needs at least 6 items"), and with the
  same answer again there is no retry. They are marked, but they are not real failures.
- **The "unexpected EOF" stage** may or may not be the issue-16 run-on.
- **Why the 63% happened** is not provable from the files, only that those two runs are the cause of
  the drop.
- Files I would have needed but did not change: none.
