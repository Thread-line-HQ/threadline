# A smaller, more dependable Signals pipeline

**Summary:** Keep Command R on the Mac, and keep code in charge of checking its
answers. First try building the short review card in code instead of asking the
model to write it. That removes one model call without changing the pattern,
analysis or options. Next, consider a small, bounded checker for the pattern.
Do not start with a free-running agent or three copies of every step: both add
cost before we know whether they improve the answers.

This is a design, not a claim of better model results. No model was run for this
document. The proposed first build must stay **off by default** until the founder
chooses to score it.

## What happens today

The starting point is `main` at `ebcf573`, fetched on 2026-11-29. The confidence
prompt change described as unmerged in [STATUS](../STATUS.md) is now on main.
Issue numbers below mean the numbered entries in that file, not GitHub issues.

Code first finds a trigger in the records. It then runs a fixed chain:

```mermaid
flowchart LR
  R["Local records and code trigger"] --> P["Pattern: model"]
  P --> A["System analysis: model"]
  A --> E["Library evidence: code"]
  E --> O["Options: model"]
  O --> C["Review card: model"]
  C --> H["People review and decide"]
```

Every model box includes code checks and at most one retry. All model calls go
to local Ollama. The diagram does not grant the model permission to take action.

| Step | What it receives and does |
| --- | --- |
| Pattern | Flow rows from the triggered windows, nearby incident/complaint records within two hours, and trigger/safety thresholds. It drafts a possible pattern, findings, records that do not fit, and confidence. |
| System analysis | The checked pattern and relevant policies. It drafts possible contributing conditions, a policy gap, questions, alternatives and a small map. It is not independently sent every raw record. |
| Evidence selection | Code matches the analysis to same-domain library items using shared words, keeping at most four. This is not a model call. |
| Options | The analysis, selected library evidence and checked pattern confidence. It drafts two or three options, including "Learn more", and suggests a leading one. |
| Review card | The checked pattern, analysis and options. It writes a card of at most 80 words. Code supplies the actual evidence badge and pattern confidence. |

The model is asked for a fixed JSON answer shape; code checks that shape again.
Code also guards source IDs, checks for people's names and individual-behaviour
labels, checks quotes and figures, and enforces the step's other rules.
Most problems get one whole-answer rewrite, with the problems listed.
A second structural or guardrail failure stops the step. Remaining verification
problems are handled explicitly: a finding may be removed, wording replaced, or
an unresolved coverage problem retained and logged under the existing rules.
Some wording concerns are flagged and kept for people, not silently repaired.

Four model calls are normal; four retries can make eight. An overlong answer
gets a fresh retry without its runaway text. Other connection failures stop.
An update rebuilds the windows and runs the whole chain again; it does not reuse
the previous analysis or options.

Sources: [pipeline](../../src/pipeline.js), [step runner](../../src/llm.js),
[monitor](../../src/monitor.js), [local model connection](../../src/model.js),
[settings](../../src/config.js), and all five files in
[the prompts folder](../../src/prompts/).

## What the saved scorecards actually show

These are small samples, usually three repeats. A hard pass means the saved
answer-key checks passed, not that every sentence or recommendation was right.

| Problem | Saved evidence and its limits |
| --- | --- |
| **Low on the first answer: issue 14** | In [2026-11-25](../eval/2026-11-25/scorecard.md), energy run 1 began and ended Low although its citations supported Medium: 1 of 3 runs, and only 2 of 3 hard passes. The same happened in update run 3 of [2026-11-27-2](../eval/2026-11-27-2/scorecard.md): 1 of 3, confidence agreement 67%, hard passes 2 of 3. Their saved `verification.confidence` fields show that the retry did not cause those two Low answers. |
| **The latest confidence change helped, but is not settled** | [2026-11-28](../eval/2026-11-28/scorecard.md) and [2026-11-28-2](../eval/2026-11-28-2/scorecard.md) each passed all three healthcare first runs and all three updates. All 12 first pattern answers were Medium; none ended below the supported level. That includes only six updates and no new energy scoring. Older cases without a saved first answer cannot establish what the retry changed. |
| **The leading option changes: issue 5** | [2026-11-05-3](../eval/2026-11-05-3/scorecard.md) reports 67% agreement for healthcare and 33% for updates. In `2026-11-27-2`, all three stages were 67%. In `2026-11-28-2`, healthcare was 67% and update 33%, despite 100% confidence agreement. It is not always poor: `2026-11-28` updates reached 100%. |
| **The compliment becomes support: issue 3** | Update run 1 in `2026-11-27-2` and update run 3 in `2026-11-28-2` each still cited HC-CMP-4475 after the retry for a wait over 60 minutes, although its quote says about 15 minutes. The code removed that finding in each case: one final removal in each three-update scoring. Both scorecards record two first-answer wording contradictions and one removal/replacement; those tallies are not themselves counts of distinct compliment records. |
| **Shorter update citation lists** | `2026-11-27-2` updates each cited nine distinct supporting record IDs: 100% citation agreement. In `2026-11-28` the counts were **4, 9, 9**; in `2026-11-28-2` they were **9, 4, 9**. Each scoring reports **63%**, even though all six time windows per scoring had a citation. Covering each window does not mean retaining comparable evidence. |
| **Retries can create another failure: issue 15** | Update run 2 of [2026-11-24-4](../eval/2026-11-24-4/scorecard.md) stopped because neither options answer had "Learn more": 2 of 3 hard passes, one step error. [2026-11-24-6](../eval/2026-11-24-6/scorecard.md) saved another such failure, already missing "Learn more" on its first answer. It is not safe to assume the retry always introduced the problem. |
| **Long waits, including a runaway: issue 16** | [2026-11-25-2](../eval/2026-11-25-2/scorecard.md) energy had one step error; its slowest run was 5,342 seconds, about 89 minutes. STATUS records the analysis running past 54,000 tokens before being stopped. In [2026-11-27](../eval/2026-11-27/scorecard.md), the length cap stopped a repeat and the retry finished; the slowest update was 1,412 seconds, about 24 minutes. The later map/list limits remain necessary even if the chain changes. |

The citation counts above come from `stages[].citedIds` in each folder's
`runs/healthcare-1.json`, `healthcare-2.json` and `healthcare-3.json`. The two
first-answer Low examples also appear in `runs/energy-1.json` under `2026-11-25`
and `runs/healthcare-3.json` under `2026-11-27-2`.

Two important measurement limits:

- **"Leading option agreement" measures the option's type**, such as "Learn
  more", not agreement on its actual proposal. Matching types can conceal
  different advice. Citation agreement measures the average overlap of distinct
  supporting record IDs across pairs of runs, not finding text or citation count
  alone. The definitions are in [score.js](../../scripts/eval/score.js).
- The update answer key leaves required citations, unrelated decoys and
  counter-evidence support checks as **n/a** on these scorecards. A passing update
  is therefore not proof that the compliment was handled correctly. Inspect the
  saved findings and removals too. Do not change the answer key to make a design
  look better.

### Where the minutes go

The 12-to-22-minute description in STATUS reflects the earlier scorings, not a
fixed speed of today's code. For example, `2026-11-05-2` energy averaged 938
seconds (15.6 minutes), with a slowest run of 1,340 seconds (22.3 minutes).
`2026-11-05-3` healthcare updates averaged 1,148 seconds (19.1 minutes).
Some runs in those same folders were quicker than 12 minutes.

| Saved scoring | Healthcare / update / energy retries per run | Average minutes per run, same order |
| --- | --- | --- |
| `2026-11-12` and `2026-11-12-2` | 1.3 / 3.0 / 2.0 | About 11 / 13 / 15 |
| `2026-11-24-6` and `2026-11-25`, after retry savings | 1.0 / 1.0 / 1.3 | 10.6 / 12.6 / 12.4 |
| `2026-11-26` | 0.7 / 0.7 / 1.0 | 9.8 / 8.1 / 11.8 |
| `2026-11-27-2` | 0.7 / 1.3 / 1.0 | 8.9 / 10.4 / 11.1 |
| `2026-11-28` | 0.3 / 0.3 / not scored | 15.0 / 16.6 / not scored |
| `2026-11-28-2` | 0.7 / 1.7 / not scored | 18.3 / 17.3 / not scored |

Folders in that table are all under `docs/eval/`; each contains `scorecard.md`,
`settings.json` and the full run files. Retries and most quality rows describe
completed runs; failed runs can lack their earlier retry history. Elapsed time
includes failures. Do not use an average retry count as a complete cost ledger.

The two November 28 scorings **shared the model at the same time**. Their
[notes](../eval/2026-11-28/NOTE.md) also explain that `settings.json` says
`a932e98`, but the confidence prompt change was uncommitted during scoring and
later committed as `4ee65b6`. These are not clean speed comparisons with
November 27, or untouched `a932e98` baselines.

STATUS's comparison of saved runs estimates 7 to 10 minutes without retries,
with a retry adding roughly 1.5 minutes for pattern, 3.4 for analysis, 2.2 for
options or 1.8 for the card. **Not sure:** there is no saved per-step duration,
and input length, loading and competition for the Mac affect those estimates.
The existing 8,192-token cap limits a runaway answer, not total elapsed run time;
it can still cost roughly 12 minutes per overlong answer.

## Rules for every candidate

The code checks still run on the **final answer**, including anything selected
by voting, reused from a prior run or written by code. Passing a model checker
never overrides a failed code check. Keep source checks, quote/figure checks,
confidence ceilings, safety coverage, "Learn more", map/list limits, the answer
length cap, and visible records of removals, replacements and unresolved issues.

Automatic lifecycle decisions stay limited to **Inferred or Flagged**. They
never validate, approve, implement or close a Thread, or overwrite a person's
decision on an existing Thread. These are lifecycle states, not a ban on existing
claim labels such as Observed or Suggested.

**People decide; nothing is applied automatically.** No people's names or labels
for individual behaviour. No new record may be invented to complete an answer.
The answer key, decoys, packs and saved scorecards stay unchanged. Every model
call uses local Command R through Ollama; there is no cloud model, hosted
retrieval service or remote fallback in any design.

Each experiment needs a separate default-off switch. When off, the current
prompts, model request options, order, retry messages, outputs and logs remain
unchanged. An evaluation flag may enable one experiment and must record that
choice in `settings.json`. No experiment starts another evaluation automatically.

## Five candidates

The call and minute estimates below are **changes to one pipeline run**, not a
whole scorecard. A healthcare repeat includes both a first run and an update.
Ordinary calls and retries run sequentially on the Mac; adding parallel requests
is not a speed plan. Minutes are estimates, not measurements of these designs.

### 1. Ask three times and vote

Run the pattern **or** options step three times with the same inputs. Check every
candidate, then keep one complete checked answer in the majority group. Never
splice together findings, confidence or recommendations from different drafts.

For pattern, compare checked confidence and the supporting record-ID set; keep
the earliest candidate from a group of at least two. For options, use the leading
proposal's type, wording and evidence IDs, not its local ID such as O1. Exact
matches are conservative: agreeing in type alone is not enough. If no pair
agrees, stop with an explicit disagreement rather than manufacture a winner.
A step error stops the experiment; it does not quietly shrink a three-way vote.

| Question | Answer |
| --- | --- |
| Should improve | Pattern voting may reduce Low outliers and improve citation agreement above 63%. Options voting may improve the 33-67% leading-type agreement; inspect the actual proposal too. Neither gain is assured. |
| Calls and time | Two extra ordinary calls; up to four extra if each added sample needs its retry. About **2-6 extra minutes** for pattern or **3-9** for options. Not sure. Four other retries plus the added samples can make 12 calls in total. Voting on both steps is deliberately not the first trial. |
| Risks | The same model can repeat the same mistake three times. Exact grouping may produce many disagreements; loose grouping can claim false agreement. More cost and more opportunities for runaway answers. A majority is not evidence of truth. |
| Files | `src/pipeline.js`, `src/config.js`, `scripts/evaluate.js`, new tests. `src/llm.js` only if candidate logs need a small shared change. Existing prompts and schemas can stay unchanged. |
| Switch off | A proposed `votePattern` or `voteOptions` switch, each false by default, returns to one checked draft. Choose only one for an initial trial. |

### 2. A short checker after the pattern

Give a second local call the checked pattern and its actual input records.
It returns a short, bounded list of concerns, each naming a record and the words
or values behind the concern. Ask whether a finding is supported, a record
contradicts it, a window was missed, or confidence follows the stated rule.
It does not write a new pattern, raise confidence or make the human decision.

Code validates the checker's answer and its cited material. Specific concerns
can join the drafter's one retry **only if that retry has not been spent**.
Otherwise keep the unresolved concern visible for review; never run a repair
loop or silently certify it. Malformed checker output gets at most its own one
retry, then a clear step error. The final draft still faces the usual code checks.

| Question | Answer |
| --- | --- |
| Should improve | Fewer wrong support claims and fewer missed safety records; watch HC-CMP-4475 and the "Wording contradicts its record" row. Possibly fewer Low outliers. It need not improve option agreement. |
| Calls and time | One extra ordinary call, two if the checker needs its retry; the drafter still gets only its existing retry. About **1-3 extra minutes**, perhaps **2-6** with checker retry. Not sure: a short answer still requires reading the records. |
| Risks | Self-checking is not independent review. False concerns can remove useful material or waste the only retry. The model can agree with its own earlier mistake. No automatic promotion of confidence is proposed. |
| Files | `src/pipeline.js`, `src/llm.js` if needed for shared checking, `src/config.js`, a new switch-only `src/prompts/patternCheck.js`, `scripts/evaluate.js`, new tests. A small bounded checker answer shape can live with the new code; existing schema files stay untouched. |
| Switch off | Proposed `patternChecker: false`; do not build its prompt or make its call when off. |

### 3. Let the model request records

Start with a local list of available record IDs and a mandatory core, rather
than all optional detail. The model may request IDs, and code supplies only
records in the current domain, location and time-window snapshot. No paths,
shell commands, arbitrary tools or internet access. Allow at most two request
rounds before asking for the normal final draft.

Keep the triggered-window coverage and all nearby safety-relevant and qualitative
records mandatory; do not let the model hide contradicting records. Requests for
unknown or out-of-scope IDs are errors, not an invitation to search elsewhere.
The production selector must never read the evaluation answer key.

| Question | Answer |
| --- | --- |
| Should improve | Potentially lower reading cost on much larger inputs, and better focus on relevant findings. Watch seconds, required citations, safety coverage and counter-evidence, not just smaller prompts. Current small packs may gain nothing. |
| Calls and time | One or two request calls before the draft, up to four including their retries. Roughly **1-4 extra minutes of request work**; shorter drafting might recover **0-3 minutes** on large inputs. Net saving is not sure and may be negative. |
| Risks | The model may never ask for the record that disproves its story. A mandatory core limits that risk but also limits savings. Too much retrieved text can still exceed the local context size. |
| Files | `src/pipeline.js`, `src/config.js`, new request prompt under `src/prompts/`, `src/llm.js` if needed, `scripts/evaluate.js`, new tests. A first prototype can use the records already passed to the pipeline. Changes to `src/records.js` or storage would need separate approval. |
| Switch off | Proposed `requestRecords: false` restores today's complete step inputs. Do not persist a smaller input set as the new default. |

### 4. A planner for updates

Compare the new inputs with the saved inputs before deciding what to rerun.
Start with a **code planner**, not another model judging whether a record matters.
Reuse a step only when its full inputs and settings are identical. Changes to
windows, records, policy, library evidence, prompts, schemas, model or checks
invalidate that step and every dependent step.

A new nearby incident, complaint or time window therefore reruns pattern and
all following steps. A genuinely unchanged input can reuse the checked drafts,
but recheck them under current code and keep the reuse visible. Reuse must not
reset a human decision or create another Thread.

| Question | Answer |
| --- | --- |
| Should improve | Lower update minutes when inputs are truly unchanged; stable citations for unchanged evidence. Watch same-Thread updates, both-window coverage, citation agreement and seconds. The supplied second-flow-file scenario may save **nothing**, correctly. |
| Calls and time | Code planner: **zero extra calls**; saves zero to four draft calls, perhaps **0-10 minutes** without retries. A model planner instead adds one call, roughly **0.5-2 minutes**, without proving safe reuse. Not sure; not recommended first. |
| Risks | A missed dependency can preserve stale advice. "Only a few new records" is not a safe skip rule: one record can reverse the interpretation. The monitor already avoids many duplicate-file runs. |
| Files | `src/pipeline.js`, `src/config.js`, new tests and `scripts/evaluate.js`; also `src/monitor.js` to pass the previous run/input identity, and possibly `src/threads.js` for saved reuse information. Those last two are **outside this task's Part B approval**. Do not build this now. |
| Switch off | Proposed `planUpdates: false` ignores any reuse data and reruns today's chain. Retained history remains readable. |

### 5. More of the draft built in code

Start only with the review card, not with confidence or an invented option.
Code already knows the trigger, location, checked confidence, evidence badge
and checked option titles. Assemble those into a short, tentative card with the
existing review question. Keep its wording factual and direct people to the
full findings, including records that do not fit.

Do not invent a cause or paraphrase a finding into a stronger claim. Preserve
the actual options and the full detail elsewhere. Run the assembled card through
the shared answer-shape, guardrail and card checks. If required content cannot
fit safely in 80 words, stop clearly rather than silently omit it or call the
model anyway.

| Question | Answer |
| --- | --- |
| Should improve | Fewer model calls, card retries and card-only wording errors; lower seconds per run. Upstream confidence, citation lists and leading options should be unchanged with the same stand-in answers. It does **not** solve issues 3, 5 or 14. |
| Calls and time | **One fewer ordinary call**, two fewer when the old card would need a retry. Rough saving **0.5-2 minutes normally**, perhaps **1-4** with the avoided retry. Not sure; first-card timings were not recorded separately. Three model calls remain, at most six including their retries. |
| Risks | Less fluent and less tailored wording. Long titles or unusual trigger/location text can fail the card limit. A perfectly tidy card cannot repair a wrong pattern. Inspect the card beside the full detail before accepting the tradeoff. |
| Files | `src/pipeline.js`, `src/config.js`, `src/llm.js` only for a small shared validation entry if necessary, `scripts/evaluate.js`, new test files, and this spec's Built section. No new prompt or schema is needed. |
| Switch off | Proposed `codeReviewCard: false`; preserve the current fourth prompt, all request settings, retries and results exactly. A scorecard can opt in with `--code-review-card`. |

This has useful prior art: code now extends an exact short policy quote and
shortens an overlong rationale, rather than paying for a rewrite. Those changes
helped reduce retries, although the before/after scorings changed other things
too. A future code-built evidence outline could address coverage, but that is
not part of the proposed card build and must not automatically raise confidence.

## What to build first, and how to judge it

**First: candidate 5, the code-built review card.** It is a small experiment
inside the approved file list, removes rather than adds model work, and does not
change what evidence the earlier steps select. It tests whether a presentation
step needs the model at all. This is a cost/risk choice, not a claim that the most
serious quality issue is the card.

**Second, after that result: candidate 2, a bounded pattern checker.** It directly
targets the distinction between a real quote and a supported claim, illustrated
by the compliment. Start with pattern only. Keep the cost explicit; a second
model opinion is a candidate improvement, not a substitute for the checks.
Leave voting and record-request loops until there is evidence that the simpler
changes are insufficient. Do not implement update reuse without wider approval.

For the optional first build, new stand-in-model tests must establish:

- Default, explicit-off and omitted-switch runs match a **pre-change baseline**:
  every sent message, model option, schema, call order, retry and returned result.
  Fix the test clock, or exclude only clock values, not meaningful log fields.
  Include healthcare, energy, updates and a retry/error case.
- On uses three model steps, not a hidden fourth call. The final card meets its
  existing shape, name/wording/number checks and 80-word limit; confidence, badge,
  options and upstream removals remain honest. Invalid assembled content stops
  explicitly. Earlier step failures still stop the run.
- The evaluation flag reaches the actual pipeline and records
  `code_review_card: true` in `settings.json`; default/off records false.
  Exercise evaluation only with a stand-in ask, a stand-in Ollama availability
  check, and temporary output outside `docs/eval/`. No model is needed.

Before each push: `npm test`, `npm run build` and `npm run build:desktop`.
Existing tests, prompts and schemas are not edited.

Later, **only when the founder chooses**, compare separate three-repeat
scorecards with the switch off and on, on the same code and model. Run them
one after the other, with no competing model job. Keep numbers-by-reference and
other experiments off. Keep each new scoring in its own fresh folder.

The initial acceptance targets are: all three stages pass 3 of 3, zero step
errors, no lost safety or window coverage, no new wrong support, no new removals
caused by the card, and all cards fit and remain useful. Card generation makes
zero model calls. Elapsed seconds should fall; **not sure by how much**. Inspect
actual update citations and compliment handling despite the n/a rows.
Unchanged upstream outputs are guaranteed only in stand-in comparisons, not
across fresh stochastic model runs.

For a later checker trial, seek fewer first-answer contradictions and fewer
unresolved wrong findings without trading away useful citations or lowering
hard passes. Keep 100% confidence agreement as a target, not evidence of
correctness. Repeated 3-of-3 results still warrant more runs before a default
change. Nothing here authorizes merging or turning a switch on by default.

## Decisions for the founder

| Decision or uncertainty | Safer choice for this task |
| --- | --- |
| Branch names | The app adds `i-am-m-e-` automatically. The requested spec branch is therefore `i-am-m-e-agentic-design-spec`; an optional `agentic-code-card` branch receives the same prefix. Both start from the latest fetched main, never from each other. |
| Timing uncertainty | Do not claim a speed win from November 28's concurrent scorings. Use the estimates only to decide what is worth testing. No evaluation is run here. |
| Confidence | Leave today's upper cap and lower-than-supported warning alone. Do not set a higher confidence in code. |
| Broader file changes | Update reuse needs at least `src/monitor.js` approval. Scoring new quality measures would need separate approval beyond a switch-only evaluation change. Neither is changed here. |
| Two independent PRs | Keep the spec PR documentation-only. If the build starts before the spec is merged, copy this spec unchanged into the build branch and append only a Built section there; do not stack the engine work on the spec branch. |
| Release choice | Open drafts only. The founder decides when to score, whether a simpler card is useful, whether to fund a checker trial, and whether to merge. |

## Built

**Part B: candidate 5, a review card built in code, off by default.** The founder
asked to proceed and consolidate the work on November 29. This section supersedes
the historical branch, independent-PR and draft-only release decisions above:
Part A is already merged, Part B uses the existing `i-am-m-e-agentic-code-card`
branch, and merging is now requested. Turning the experiment on by default is
still a separate decision. No other candidate was built.

### What changed

| Part | What it does |
| --- | --- |
| `src/config.js` | Adds `codeReviewCard: false`. Leaving it out or setting it to false keeps the original model-written card. |
| `src/pipeline.js` | With the switch on, makes the card from the trigger, location, full checked option titles, actual evidence badge and pattern confidence. Keeps the fixed review question and directs readers to the full findings, including records that do not fit. |
| `src/llm.js` | Gives code-built answers access to the same schema, source guard, names/wording and step-specific checks. Any card failure stops clearly, with its attempted content saved; no retry, silent shortening or fallback model call. |
| `scripts/evaluate.js`, `scripts/eval/report.js` | Adds `--code-review-card`, records `code_review_card` in `settings.json` as true or false, and labels the scorecard. No scoring or answer-key rule changes. |
| `scripts/eval/replay.js` | Restores that switch from saved settings, so an on-mode recording can replay without asking for a nonexistent fourth answer. |
| New tests | `tests/codeReviewCard.test.js` and `tests/codeReviewCardEval.test.js`. Existing tests, prompts and schemas are untouched. |

The first three model steps and their retries are unchanged. The code card uses
no model call: three ordinary calls remain, up to six with retries. Full findings,
removals, confidence, safety information and human decision rules remain intact.
No screen, Thread lifecycle or status rule was changed.

The final card must fit the existing 80-word limit across **all** its text fields.
Checked titles are kept whole. A card of 80 words passes; 81 stops with an error.
If numbers-by-reference is also enabled, the displayed card is checked again
after references are filled in. A failure is not recorded as a successful card.
Code-built failures have an attempted card and problems, but no model prompt.

### What the stand-in checks establish

Before changing the engine, complete request/result fingerprints were captured
at `ebcf573`: healthcare, energy, an update, a successful retry, an unverified
finding removed after retry, and a failed options step. These include every
conversation, model setting, schema, progress event, log detail and returned
result or error. Only the test clock is fixed. The new tests compare all six with
default, explicit-off and omitted-switch runs; they are not just two versions of
the new code compared against each other.

On-mode tests compare the actual first-three-step requests and results against
off mode, including retries and removals. They also cover the card's schema and
guardrails, unsupported numbers, low confidence, no library evidence, the exact
word boundary, reference expansion, saved failures and updates to the same
Thread. Temporary stand-in scorecards test the command-line switch, its saved
settings, and exact replay with it on, off or absent from older settings.

Validation on November 29: `npm test` passed all 604 tests;
`npm run build` and `npm run build:desktop` both passed.
No local model or real evaluation was run. These checks do not establish improved
model quality or elapsed minutes; **not sure** how much time this saves in practice.

### How to score it later

Only when the founder chooses, with no competing model job, use the same code
and local model for both commands, one after the other:

```sh
npm run eval -- --runs 3
npm run eval -- --runs 3 --code-review-card
```

Leave `codeReviewCard`, numbers-by-reference and other experiments off in
`src/config.js`; only the second command opts into this experiment. Each command
creates its own fresh output folder. Confirm `code_review_card` is false then
true in the two `settings.json` files. Compare the acceptance targets above and
read every card beside its full findings. The saved `exchanges` list should have
no review-card model request in the on run. Use the
[scorecard tools reference](2026-11-29-scorecard-tools.md) for history and replay.

### Remaining work

| Work | Owner and boundary |
| --- | --- |
| Consolidate Part B | Coordinator reviews and merges the Part B PR, then removes its finished branch. The switch stays off. Part A and the scorecard tools are already merged. |
| Coordinate the pipeline split | [Architecture PR #18](https://github.com/Thread-line-HQ/threadline/pull/18) moves review-card code into `src/pipeline/reviewCard.js`. Land this experiment first; the architecture owner then rebases and preserves the new checks. That new path is outside Part B's approved edit list. Use the architecture PR's own document for its follow-up work once available. |
| Run and inspect off/on scorecards | Founder, later: all three stages pass 3 of 3, no step errors, no lost safety/window coverage, no new wrong support or card removals, useful cards within 80 words, and fewer elapsed seconds. Inspect update citations and compliment handling too. Stand-in results are not evidence of a live-model speed win. |
| Replay the first real off/on recordings | After those scorecards, run `node scripts/eval/replay.js <off-folder> <on-folder>` using their actual saved folders, on the same code. Confirm exact replay reports no differences. This uses saved exchanges, not the model; only synthetic stand-in recordings have been replayed for Part B so far. |
| Decide whether to enable the card by default | Founder, after reviewing real results. Until then it remains an opt-in experiment. |
| Decide on a bounded pattern checker | Founder, after this comparison. Candidate 2 is not built; its cost and benefit remain unmeasured. |
| Decide on update reuse | Deferred. It needs separate approval for `src/monitor.js` and any other additional files before implementation. |

Safer decisions: retain whole titles rather than truncate them; stop on an
unusable card rather than quietly call the model; keep the pre-change fingerprints
pinned (a future intentional prompt/check change needs an explicit decision, not
automatic baseline regeneration); keep these follow-ups here rather than create
another notes file or edit `docs/STATUS.md`.
