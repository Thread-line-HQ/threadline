# Threadline status (2026-11-29)

A one-page summary for picking the work back up.

**Repository:** <https://github.com/Thread-line-HQ/threadline> (private). It moved on 2026-11-24
from the founder's personal account (`i-am-m-e/threadline`, which GitHub now redirects) to the
holding organization Thread-line-HQ. The local checkout's `origin` points at the new address,
and fetch and push both work there. The organization is on GitHub's Free plan, and on Free a
private repository can't have branch protection or rulesets.

**Merged into `main`:** pull request #1 (`verify-card-map`) on 2026-11-09;
`safety-record-not-fit` on 2026-11-10 (merge commit `693b354`); `numbers-check-false-alarms`
(issue 7) on 2026-11-13 (merge commit `e13b3d6`); and on 2026-11-23, the Signals redesign
(pull request #2), roles per customer (#3) and the tidy-up (#4), described below; and on
2026-11-24, `safety-record-left-out` (issue 12; energy passed 2 of 3, merged anyway by the
founder's decision, see issue 14). All data is synthetic.

Also merged on 2026-11-24: `confidence-rule-check` (issue 14, steps 1 and 2; merge commit
`b997607`), and pull request #5 (merge commit `0a11199`), described below.

`ui-phone-layout` was merged on 2026-11-24 (pull request #6, merge commit `ce1f32b`).

`ui-help-activity-look` was merged on 2026-11-24 (pull request #7, merge commit `5d48808`).

`ui-help-and-clicks` was merged on 2026-11-24 (pull request #8, merge commit `dfa642e`).

`confidence-rule-check` was merged again on 2026-11-24 with option (a) (issue 14), by the
founder's decision after one update step error (issue 15).

**2026-11-29: merged into `main`** (four of them were built by Copilot from briefs in
`docs/briefs/2026-11-29/`, committed 2026-12-05 as a record of how they were specified):

| Pull request | What | Merge commit |
| --- | --- | --- |
| #14 `i-am-m-e-confidence-consistency` | Update prompt: confidence across time windows (issue 14) | `ebcf573` |
| #15 `i-am-m-e-agentic-design-spec` | Design study: a smaller, more dependable Signals pipeline (`docs/specs/2026-11-29-agentic-design.md`). Recommends building the review card in code first | `8ff1da9` |
| #17 `scorecard-tools` | Scorecard history report, full saving of what the model is sent and answers, replay without the model (`docs/specs/2026-11-29-scorecard-tools.md`) | `e3a4288` |
| #19 `i-am-m-e-agentic-code-card` | The review card built in code, behind a switch, **off** (`codeReviewCard`; `npm run eval -- --code-review-card`). Scored 2026-11-29 (`docs/eval/2026-11-29-2`): 9 of 9 pass. **Kept off** (founder, 2026-11-29) | `4bb03ae` |
| #18 `i-am-m-e-architecture-tidy` | `src/pipeline.js`, `src/signals-ui.js` and `src/app.js` split into one file per step or part, nothing changed: same-behaviour check identical, every moved function found word for word, 12 web screens and 22 Mac-app page states identical (`docs/specs/2026-11-29-architecture-tidy.md`). Founder's go-ahead | `a180677` |
| #21 `vite-guard-folders` | The web build's guard now refuses files inside `src/prompts/` and `src/schemas/` (found while checking #18: the paths lost their final "/", so the guard never matched them; nothing had leaked). A planted import of each is now refused. Founder's approval | `1ab3b57` |
| #20 `thread-lifecycle` | Thread lifecycle (`docs/specs/2026-11-29-thread-lifecycle.md`): after a decision, what's found is listed ("found since the decision"), then the Thread is analysed again, keeping the run the decision was made on; flagged when the new records show a safety-relevant condition (within the daily cap of 3); a new Thread about a closed pattern links to it; "waiting too long" (7 days); a manager can join a Thread into another as the same pattern, and undo it; "Doesn't match what I see" only in Under review; a test of every status × action × permission kind. Founder's decisions and go-ahead; not hand-tested in the Mac app | `d69353f` |
| #22 `rules-version-and-safety` | Rules versions and safety: each domain's rules have a version and each run records it; shipped rules always reach the Mac app; the Thread page and Map take the safety mark from the run; a negated sentence is no longer a safety hit, but is shown on Full detail. Founder's approval and go-ahead (described below) | `5307d47` |
| #24 `security-robustness` | Robustness (founder's request, 2026-12-03, file by file): hidden characters (bidi, zero-width, BOM, control) stripped from document text and link-review text sent to the model, and a `"""` in link-review text can no longer close its delimiter; attached files over 60 MB and record files over 10 MB refused with a plain message; an invalid JSON record file names itself; one retry when Ollama can't be reached or returns a 5xx (a 404, other 4xx, broken reply or silence still fail at once); an empty CSV gives no records instead of a crash. Patch 5 (`src/chat/reply-format.js`, citation stripping) held back: it would also remove `[0]`-style text from normal replies; replaced by #25 | `2a14b46` |
| #25 `chat-made-up-citations` | Chat, in place of patch 5 (founder's choice B, 2026-12-03): a source number the model made up (cited, but not sent with the question) shows as "[7: no such source]", never a citation button and never removed, with a warning above the reply ("This answer cites 1 source that doesn't exist…"); saved with the reply (`madeUpCitations`) and in the Markdown export; older replies worked out from their saved citations; code (`rows[0]`) never counted. Founder's go-ahead | `fa4acb9` |
| #26 `worktree-usage-panel` | Chat: a Usage panel (button in the conversation header) with the most common topics in questions and the most-cited sources, worked out from every saved conversation. Roles, never names: a question's word counts as a topic only if the passages its answer cited use it too, and courtesy titles, names after a title or mid-sentence, numbers and filler words never count (founder, 2026-12-04, the first of the two options). Checked with sample questions that name people ("Dr. Patel", "nurse okafor", "mrs smith"): no name shown; seen on screen with sample conversations | `955a656` |
| #28 `good-catch-rule` | A good catch is never support (founder, 2026-12-05): a record that says a safety-relevant condition did not happen, or calls itself a "good catch", cited under supporting_evidence gets one retry; still cited after it, code takes it out of support and logs it (`meta.verification.good_catch`). Energy `work_before_zero_energy` also matches "begin" and "until" (Energy rules version 2026-12-05). On saved runs first: 36 of 36 citations of EN-INC-20260920-06 as support flagged, nothing else in 227 pattern answers. Scorecard `docs/eval/2026-12-05` (Qwen3 8B, 5 runs per pack): energy **4 of 5** (was 0 of 5), the model moved the record itself after the retry in all 4; healthcare 3 of 5, update 1 of 5 (four review cards over 80 words). Founder's go-ahead | `1ac9843` |
| #27 `qwen-default` | Signals defaults (founder, 2026-12-04 and 2026-12-05): **model Qwen3 8B** (the chat screen stays on Command R, `src/model.js`) and **the review card built in code** (`codeReviewCard: true`; plainer card, the Thread page keeps the detail). Scorecard `docs/eval/2026-12-05-2` (5 runs per pack, with #28): **14 of 15 pass** (healthcare 5, update 5, energy 4: run 3 cited the decoy EN-INC-20260920-05 in the pressure map), no step errors, average seconds per run 142 / 197 / 171; with the model-written card (`docs/eval/2026-12-05`) 8 of 15. `npm run eval -- --model command-r` and `--no-code-review-card` compare. Older tests that replay a model-written card keep it; 6 hashes captured again for the model name only. Founder's go-ahead | `5da46b1` |
| `not-fit-citations` | A record listed as not fitting isn't cited by the analysis (founder, 2026-12-05): if the pattern step lists a record under "evidence that does not fit" (and doesn't cite it as support), code takes its ID off each contributing condition, pressure-map line and Thread map node, and removes an item left with no record. No retry. Records code matches to a safety-relevant condition are left alone. Tallied in `meta.verification.not_fit_cited` and a scorecard row. On the 166 saved runs first: 2 failing runs pass (the eyewash decoy EN-INC-20260920-05 on map nodes in 2026-12-05-2 run 3, the forklift alarm in 2026-11-29-5 run 2), no passing run fails. Scorecard `docs/eval/2026-12-05-3` (Qwen3 8B, 5 runs per pack): **15 of 15 pass**; the rule acted once (energy run 1, the eyewash record again; that map kept 4 nodes). Fingerprint tests and the same-behaviour baseline captured again for the new empty tally only (founder's approval). Founder's go-ahead | |

720 tests pass on `main` (after `not-fit-citations`); web build passes; same-behaviour check: no difference (it keeps the model-written card; baseline captured again for the new tally).

Not merged, and their branches deleted on 2026-12-05 (founder): the pattern check and the judge exam. With Qwen3 8B the check raised no concerns in `docs/eval-archive/2026-12-04-4` (one question) and many wrong ones with a second question (`docs/eval-archive/2026-12-04-3`, undone); the good-catch rule (#28) does what it was meant to do. Their results are kept in `docs/eval-archive/` (README there), outside `docs/eval/` so the history, replay and web build show only code on `main`.

**Scorecard on `main` after these merges** (`docs/eval/2026-11-29`, code `41a79f0`, 3 runs per
pack, review card in code off): **all 9 runs pass every hard check**; confidence Medium in all 9
(no Low, issue 14); update citation agreement 85% (63% in both `2026-11-28` scorecards);
healthcare leading-option agreement 33% (67%); retries per run 0.3 / 0.7 / 1.0 (healthcare /
update / energy); average seconds per run 514 / 615 / 782 (`2026-11-28`: about 900–1,100 for
healthcare; energy last scored `2026-11-27-2` at 664). The compliment HC-CMP-4475 was cited in 2
update first answers, caught and fixed on the retry. One healthcare options answer lacked "Learn
more", fixed on the retry (issue 15). Energy: one finding removed as unverified (it said "work
started before zero-energy verification" citing the good-catch record EN-INC-20260920-06), and
that run did not name the record as not fitting (soft check); causes stated as fact 9 sentences
in 3 of 3 energy runs (flagged, kept).

**Second scorecard, review card in code on** (`docs/eval/2026-11-29-2`, `npm run eval --
--code-review-card`, code `bfc0658`: the same engine as `41a79f0`, only the switch differs):
**all 9 runs pass every hard check**; confidence Medium in all 9; review card wording verified in
9 of 9; **no model call for the review card** (0 of 33 model calls, against 9 of 42 with the
switch off). Average seconds per run 436 / 658 / 621 (healthcare / update / energy; switch off:
514 / 615 / 782); update slower because of more retries (1.0 per run, against 0.7). Citation
agreement 100% / 100% / 100% (off: 100 / 85 / 100); leading-option agreement 67% / 33% / 67%
(off: 33 / 67 / 67); causes stated as fact 9 sentences (off: 17). The review card is the last
step, so the differences in the earlier steps are run-to-run variation, not the switch. One
update finding removed as unverified (run 2: the compliment HC-CMP-4475 cited for "waits over 60
minutes", still wrong after the retry). **Founder's decision (2026-11-29): keep the switch off.** The code-built card says much less:
"What was noticed" is only "a possible pattern at <location>", and "Why it may matter" is a
fixed line pointing to the full findings, while the model's card names the pattern and why it
may matter; the model's card passed its wording check in 9 of 9 runs with the switch off. Set
aside for later: fill "What was noticed" in code from wording the checks already verified (the
pattern's name and when it happens), then score again; worth it only if the model's card starts
going wrong or analyses need to be faster. That would change an engine file (needs approval).

**Branch `rules-version-and-safety` (2026-11-29, merged as pull request #22, merge commit `5307d47`; three fixes learned from the Haven review;
founder's approval for each protected file).** One commit per part:
(1) `e6b1de9` each domain in `data/domain_rules.json` has `"version": "2026-11-29"`; the Mac
app now always takes the shipped fields (version, triggers, safety conditions, pattern types,
control actions) from the packaged file, keeping the customer's acronyms and house rules and
any domain added with "Add domain" (`mergePackagedRules` in `src/storage.js`); each run records
`meta.rules_version`; Full detail shows "House rules version 2026-11-29", or "not recorded (run
before versions)" for older Threads. (2) `89f081f` key quotes on the Thread page and the Map take
the safety mark from what the run saved (`meta.safety_conditions`, current run first, then
earlier runs), like the Overview, so the screens agree after a rules change. (3) `64f8651` a
negated sentence ("work was not started before zero-energy verification") is no longer a safety
hit: conditions match within one sentence, and a negation within three words before a matched
word counts unless it is one of the condition's own words ("no monitored"). Negated mentions are
kept on the run (`meta.safety_conditions_negated`) and shown on Full detail ("Mentioned but
negated in the record: ..."); they never count toward the label or a flag. The model's own
wording still treats a negated sentence as a claim (founder's choice, keeping the 2026-11-05
"known limit" tests), so the good-catch record EN-INC-20260920-06 stays out of support. The 5
"switch off" hashes in `tests/codeReviewCard.test.js` were re-captured with the founder's
approval (only the new meta fields changed them). On every record in `data/` and 1,780 saved
findings the only change is the policy excerpt HC-POL-CTAS-ESC, whose words span two sentences
(policies are never checked for safety conditions). 697 tests pass; web build passes.
Scorecards (code `64f8651`, review card in code off): `docs/eval/2026-11-29-3` (1 run per pack):
energy and update pass, healthcare failed one hard check (confidence Low; the first request to
the model was identical to the three passing runs on `main`, so model variation, as in issue
14); `docs/eval/2026-11-29-4` (healthcare, 3 runs): **6 of 6 pass** (healthcare and update),
update citation agreement 58% (85% on `2026-11-29`; one run cited one flow row per window).
`docs/eval/2026-11-29-5` (code `b409305`, the same engine as `5307d47` plus a comment; 3 runs per
pack; run on 2026-11-29 but only merged into `main` on 2026-12-03, from the local branch
`scorecard-and-comment`): **7 of 9 runs pass**. Healthcare run 3: confidence Low (the records
support Medium; issue 14 again, the fourth Low first answer in 96 saved stages). Energy run 2 cited
the decoy EN-NM-20260920-02 (a hard "must not cite anywhere" record in the answer key); **the first
time in the saved scorecards that this record was cited**. Update 3 of 3; citation agreement
100% in all three; average seconds per run 563 / 569 / 681. Not re-run since; the next full
scorecard on `main` will show whether either recurs.
`docs/eval/2026-12-04` (code `542c573`, **model `qwen3:8b`**, the first full scorecard on a model
other than Command R; founder's request, 2026-12-04): **6 of 9 runs pass**. Healthcare 3 of 3 and
update 3 of 3, no step errors, no "states a cause" flags on healthcare; energy **0 of 3**: every run
cited the good-catch record EN-INC-20260920-06 as support (hard "must not cite as support"), and no
run acknowledged a counter-evidence record (soft). About 3 times faster than Command R (average
seconds per run 193 / 202 / 199) and about half as many findings (healthcare 13, against 25).
Before it, a judge exam on the branch `judge-exam` (deleted 2026-12-05; reports in `docs/eval-archive/judge-exam/`; 24 cases plus the 9 real pattern-check prompts
of the pattern-check scorecard): as a judge, Qwen3 8B caught EN-INC-20260920-06 9 times of 9, Command
R 0 of 9. Next: Qwen3 8B with the pattern check on (branch `pattern-checker`, off by default).
Same-behaviour check (`scripts/same-behaviour.js`): its baseline was captured again after the merge
(founder's approval, 2026-11-29). The only differences were the two new meta fields
(`rules_version`, `safety_conditions_negated`) in each of the 16 cases; with them taken out,
nothing else differed.

**Branch `design/update` (2026-11-27), merged 2026-11-27 (founder's go-ahead after review in the
Mac app; merge commit `3c3a5f6`; 546 tests pass, web and Mac builds pass).** The approved concept walkthrough's design, in four commits, one per
phase (each can be reverted on its own): (1) look and feel: the walkthrough's neutrals and
system blue accent (copper stays for Thread lines and the map), nothing below 13px, 20px
windows, a frosted app bar, gentle motion (off under reduced motion), smoother Overview trend
lines; "Your move" is now "Needs your review"; "People decide; nothing is applied automatically"
removed from the screens, AGENTS.md rule 3, README.md and the Help guide (founder's approvals);
(2) light sidebars: Trace's list of conversations, and a new Signals sidebar at 1100px and wider,
folding with Trace's button; (3) quick search (⌘K / Ctrl+K), new screen file
`src/quickSearch.js`: views, Threads, cited records and, in the Mac app, Trace conversation
titles; (4) the checking shown the first time a Thread's run opens, from `checkRows`, then a
one-line summary under the title. `app.js` changed only for the fold button's wording and the
conversation titles for search (founder's approval 5). Two new test files
(`tests/quickSearch.test.js`, `tests/checkSequence.test.js`); 523 tests pass; both builds pass.
Not changed: the engine, prompts, schemas, existing tests and eval data. Handoff:
`HANDOFF.md` in the founder's `threadline-design-handoff` folder.

Second round on the same branch (2026-11-27, two more commits). "design: richer trend charts":
one shared chart, `src/trendChart.js`, full on the Thread page under "What Threadline noticed"
(axes, hour labels, a band per occasion, "Trigger 45" on its line, tooltip and arrow keys, a
hidden table) and compact on the Overview cards; "When patterns occurred" is a proportional
timeline. "design: polish and wording": the founder's answers ("Your move" in the guide and
`docs/TESTING-ON-MAC.md`, the five "nothing is applied automatically" sentences removed, two
rows in AGENTS.md's Allowed table) and the polish list (no "Not your turn yet" with no role,
the check summary said once, quiet source chips, a quiet "Sample data" strip, the Thread ID in
the system font). Two more new test files (`tests/trendChart.test.js`,
`tests/threadCard.test.js`); 533 tests pass; both builds pass.

**App walkthrough done (2026-11-26, issue 10).** The Mac app, built from `main` at `4e8e68c`,
Ollama 0.40.18, Command R; 511 tests pass. The founder's earlier test Threads were moved aside
first (to `backup-before-walkthrough-2026-11-26` in the app's data folder; left there, founder's
decision), so the list started empty. Claude saw and clicked the window; the founder typed and
changed roles.

| Step | Result |
| --- | --- |
| 3.1 Run benchmark packs | Both Threads in about 14 minutes (the guide says 20 to 30). No retries; nothing ran on |
| 3.2 The list | Each: Flagged for review, Medium, 1 occasion, Your move |
| 3.3 Healthcare page | Both quotes exact, "quote verified"; 7 of 7 findings, 4 of 4 claims, 7 of 7 map nodes checked; nothing removed; policy wording verified (its too-short quote extended to the whole sentence); All findings show each quote or flow value |
| 3.4 Test flow file, Check now | 2 occasions (Sep 20 and Sep 22) in about 8 minutes, no retries |
| 3.5 Decision path | All six stages, Flagged to Closed; the right role could act each time, the other saw "Not your turn yet" |
| 3.6 Trace and Signals | Trace opened with the 4 records; the answer matched the complaint and its citation opened the passage; the finding showed under "Context from staff" with "From Trace", the Traced tag and both Activity entries appeared |

The wording check in practice: the first healthcare run had 3 causes stated as fact ("leading
to long waits"), flagged and kept; after the new flow file the model hedged by itself ("may
wait"), 0 flagged; one pressure-map role ("Physician lead") was relabelled Inferred. Seven small
screen points, none broken, are in next step 3.

**Scorecard `docs/eval/2026-11-26` (code `4e8e68c`, Ollama 0.40.18, 3 runs per pack): every run
passed.** Against `2026-11-25-2`: hard passes healthcare 3 of 3 (3 of 3), update 3 of 3 (3 of 3),
energy **3 of 3** (2 of 3). Retries per run 0.7 (0.0), 0.7 (1.3), 1.0 (1.5). Seconds per run 589
(468), 487 (631), energy 707 (802 without the stuck run). No step errors; no answer ran on (the
cap from issue 16 was never needed); no "Learn more" retry failure (issue 15). Wording check:
causes stated as fact 3 sentences in 1 of 3 healthcare runs (11 in 3 of 3 before), 9 in the
update (10), 6 in energy (5); one record written as many once in energy ("crews began", as
before); one role relabelled Inferred (update); nothing contradicted. Soft check: the update's
pattern statement described only the first time window in 3 of 3 runs (the same as before). Started from a separate
copy of `main` while the screen fixes were made on another branch (light work only; the Mac app
wasn't rebuilt until it finished).

**Branch `runaway-answer-cap` (issue 16), merged 2026-11-25 with the founder's approval:** every
Signals answer (one with a JSON format) is capped at 8,192 tokens (`src/model.js`), about twice
the longest normal answer, so a runaway costs at most about 12 minutes on Command R instead of
running forever. An answer that reaches the cap gets one fresh retry, without the runaway text
sent back (`src/llm.js`); its last 300 characters go in the run log, to show what ran on. Two in
a row stop the step. Trace chat has no cap. Web label "Answer ran on and was stopped". 6 new
tests; 511 pass. Not yet seen working with the model: the next scorecard is its first real test.

**Branch `wording-check-design`, merged as pull request #12 (2026-11-25):** a wording check, `src/wording.js`
(`docs/specs/2026-11-26-wording-check.md`). Code now checks what the wording claims, not just its
quotes and numbers. A finding its quote contradicts, a figure on the wrong side of the finding's
threshold, or a time of day used as a wait gets one retry, then is removed or replaced. A cause
stated as fact and one record written up as many are flagged on the Thread page and the
scorecard, kept as written (no retry). A pressure-map role no cited record names is relabelled
Inferred. Shared rule 2 gained an example ("at the same time as", not "leading to"). Replayed on
the 92 saved runs with no clear false alarms: causes stated as fact in 86 runs (239 sentences),
13 roles to relabel, 7 contradicted findings (all the good-catch report), one record written as
many in 2, and one each of the rarer kinds. Results go in `meta.meaning`. 32 new tests; 505 pass.
Also from the saved runs, **where the time goes** (no per-step timing is saved; worked out by
comparing runs): about 7 to 10 minutes for the four steps with no retries; each retry adds
about 1.5 (pattern), 3.4 (analysis), 2.2 (options) or 1.8 (review card) minutes; since
`retry-savings` the median run is about 10 minutes (8 runs), against 14 before. Saving each
step's time in the run log would make this exact (an engine change, for approval).
First full scorecard with it (`docs/eval/2026-11-25-2`, code `9660bb5`, 3 runs per pack),
against the last one on the code before it (`2026-11-24-6` healthcare, `2026-11-25` energy):
hard passes healthcare 3 of 3 (3 of 3 before), healthcare update 3 of 3 (2 of 3), energy 2 of 3
(2 of 3). Retries per run 0.0 (1.0), 1.3 (1.0), 1.5 (1.3). Seconds per run 468 (636), 631
(758), energy 802 without the stuck run (746). Energy run 2 failed because the model got stuck
writing the analysis (about 54,800 tokens over 89 minutes; stopped by hand, recorded as a step
error), not because of the wording check; see issue 16. Wording check: causes
stated as fact in every run (11, 10 and 5 sentences); one record written as many in 1 energy
run ("crews began" from one near-miss report); no contradicted wording and no roles relabelled.
No clear false alarms; two energy sentences hedge ("leading to a potential backlog", "a
potential backlog … due to") and are still flagged.

**Branch `guide-count-and-quote-test` (2026-11-25, founder's OK for both files):** the
walkthrough guide no longer expects a fixed test count (`ℹ fail 0` instead of `pass 464`), and
`tests/webStandIns.test.js` has two more tests: every sample file `web/sample-storage.js` names
is found by `sampleFiles()`, and every quoted finding in the sample runs has its record among the
sample files, so sample quotes can't quietly drop out of the web build. 473 tests pass.

**Branch `web-check-stand-ins` (2026-11-25, founder's OK for both proposals; merged 2026-11-25 with the
founder's approval, and the two new `web/` files added to the Protected list in `AGENTS.md`):**
the web build no longer ships the two check functions. The quote check's answers are worked out
when the build is made (`web/quote-answers.js`, run by `vite.config.js`), and the page gets
only the list of sample quotes that passed: the same 4 quotes show, each "quote verified".
"Set up roles…" is hidden in the web build, and `src/names.js` is swapped for
`web/no-names-check.js`; "Acting as" still works. `src/verify.js` and `src/names.js` are now
on the build's engine list. New saved test `tests/webStandIns.test.js` (7 tests: the stand-in
agrees with the real check on every sample quote; the shipped roles pass the real names check).
471 tests pass. `labelVerifySource` in `web/retry-labels.js` is no longer used by the build
(left in place; that file is protected).

**Branch `learn-more-retry` (issue 15), merged 2026-11-25 with the founder's approval:** with a
full list of options and no "Learn more", the retry asks to replace the lowest-ranked option (not
the leading one) instead of "keep your other options"; a step that stops also saves its prompt.
Checked with a replay: "Learn more" in 10 of 10 retry answers, against 1 of 10 before.

**Branch `retry-savings` (issues 13 and 15), merged 2026-11-25 by the founder's decision:** saves both tries when a step stops; a short
policy quote is extended to its whole sentence and a too-long rationale shortened, both in code
without a retry; update runs' pattern prompt names the time windows. Scored 2026-11-24 to 25:
fewer retries and minutes everywhere, but one update step error (issue 15) and one energy Low
(issue 14). Merged anyway (see the results table below).

`ui-tour` was merged on 2026-11-24 (pull request #9, merge commit `4d62580`).

`ui-fixes-sections` was merged on 2026-11-25 (pull request #10, merge commit `8f8fa4d`): fixes from
trying the Mac app; labels for where each part comes from; shading; the Thread page as one page;
the app as two places under one bar, described below.

**Branch `ui-fixes-sections` (2026-11-24 to 25; brought up to date with `main` after
`retry-savings`):**

- **Trace and Signals, linked both ways.** The chat place is now called **Trace** (Trace |
  Signals in the top bar). On a Signals Thread, "Is it real?" ends with **Looked into in
  Trace**: the conversations started from this Thread, ones using the same record files (a
  suggestion, matched by file name), and "Start a conversation in Trace" (moved there from
  Full detail). Threads looked into get a small "Traced" tag in the list and the Overview. In
  a conversation started from a Thread, **Add a finding to the Thread…** saves what the person
  writes, in their own words, as context from staff (Experiential, with their Signals role and
  the conversation's name, checked by threads.js like any context); the AI's answers are never
  copied in. The note shows "From Trace: … ›", which opens the conversation. Activity also
  lists conversations started from a Thread and marks findings brought back. A conversation
  that only shares record files with a Thread suggests it ("These records are also behind a
  Signals Thread").
- **The whole app: two places under one bar** (`src/app.js` changed with the founder's
  approval, 2026-11-24). A bar across the top, the same everywhere: fold button, logo,
  Trace | Signals (with the flagged count), light/dark. Standard, Focus and Review are no longer
  modes; the chat adapts instead: the list of conversations folds into the rail (old Focus;
  its buttons slide the list out over the page); clicking a citation opens the passage in the
  document beside the conversation with a line to it (old Review), and "Back to Sources" closes
  it; with Sources hidden, each answer's quotes sit beside it on a wide window (old Focus
  notes). An old saved mode maps across (Focus → folded, Signals → Signals). Chat's
  "threads" are now **conversations** in every label (New conversation, Search conversations,
  Rename/Delete/Export conversation…); Signals keeps "Thread". "Discuss in a conversation" on
  a Signals Thread opens a conversation that says where it came from, with "Open the Thread in
  Signals ›". The chat prompt's own wording to the model is unchanged. `docs/guide-signals.md` (the Help
  view) and `README.md` were updated with the founder's approval (2026-11-25): the Thread page
  in decision order, where each part comes from, Trace and its links, and "conversations".
- **The Thread page is one page, in the order a person decides**, instead of five tabs:
  1 What happened (the draft statement, staff context, the key numbers; for a front-line lead
  the review card first) → 2 Is it real? (chart and quotes, What was checked, policy and
  practice, records that don't fit) → 3 Why it happens (the map) → 4 What could be done (the
  approaches) → 5 Decide (the role's buttons again, with forms opening under them) → Full
  detail, folded (findings, analysis, the code's run log, history, the front-line card for
  managers, information requests). Nothing appears twice any more. A slim outline stays at the
  top while you scroll, jumps to each step and marks the one you're reading. A Thread opens at
  the step that matters: a manager goes to Options once it's validated and to Decide once a
  decision is recorded; everyone else starts at the top. Forms open inside the panel whose
  button was pressed (under the title, or in Decide). The number tiles' links now scroll to
  the chart, the map or the findings on the same page. On a phone the outline scrolls
  sideways and the number tiles sit two by two.
- **Shading says what a part is for**: plain white for information; soft blue for "your
  move" (the actions panel when this role's main move is open, the open forms, and a "Your
  move" tag on those Threads in the list and the Overview); soft warm red, sparingly, for what
  needs a person soon (Needs your review above 0, flagged rows in Needs your attention,
  outcome review due). When it's another role's turn the actions panel is plain and says so.
- **Where each part comes from.** Every part of a Thread page carries a small label after its
  heading (the coloured edges were dropped, so colour on large surfaces means purpose): *Threadline's draft* (purple: the AI's wording, checked
  by code), *From the records* (brown: counted or quoted by code), *Checked by code* (teal),
  *From people* (amber: staff context, corrections, information requests). A one-line key sits
  under the outline; rows in Detail are labelled the same way (History mixes Threadline's steps
  and people's, so it has no label). The Map labels follow its view: Timeline is from the
  records, Drivers is Threadline's draft.
- **Toolbar in three groups**, with a thin rule between them: the views; Acting as and Set up
  roles; Check now and Digest. "This week" moved under the heading.
- **What you can do, as [role]**: the action buttons and the "why not yet" line sit in their
  own panel, apart from the Thread's facts.
- Fixes from trying the Mac app: Activity, Help and Overview open at their top instead of
  where the last view was scrolled; the Map's side panel goes under the map whenever the map
  itself is narrow (a container query), which removes the cut-off column and stray scroll bar
  in the Mac window; the logo in the Mac app's top bar is no longer on the window edge; under
  "Nothing needs your review right now" a line says when open Threads are further along; the
  tour's "What was checked" step opens a Thread whose findings were checked, and a caption
  that can't fit above or below a tall part goes, narrower, beside it.
- Checked: `npm test` 445 of 445; web build guard passes; the Mac app's page builds; headless
  Chrome at 1280×800, 1280×900 and phone size, light and dark: tour (all six captions inside
  the window and clear of the sample note), labels, Activity scroll, Overview line.

**Branch `ui-tour` (2026-11-24, merged as pull request #9):**

- **A six-step tour, started only by "Take the tour"** (at the top of Help, and beside the
  Overview heading); it never starts on its own. One shared tour for every role: Acting as →
  Needs your attention → the stepper → the action buttons → What was checked → the "i"
  explanations and Help, ending on "People decide; nothing is applied automatically." Each
  step opens the right screen, dims everything else (the "Sample data" label and note stay
  bright), outlines one real part, and puts a short caption beside it with an arrow pointing
  to the part; captions stay inside the window, clear of the part and of the sample note.
  Taps on the dimmed page do nothing during the tour. Back, Next, Skip; arrow keys move,
  Escape closes and returns focus. Steps whose part isn't there (no Threads yet) are skipped.
- Checked: `npm test` 445 of 445; web build guard passes; the Mac app's page builds; headless
  browser at 1280px (light and dark) and 390px: all six steps, each caption inside the screen,
  clear of its part and of the sample note, with an arrow; Back and Escape work; nothing starts
  on its own; no console errors.

**Branch `ui-help-and-clicks` (2026-11-24, not merged):**

- **The "i" explanations** are now buttons: tap or click opens the explanation and again closes
  it; with a mouse, resting on it opens it too; Escape, a tap elsewhere or a redraw closes it.
  The explanation sits in one pop-over kept inside the window (before, a CSS hover tip that was
  cut off at the screen edge on phones, covered the card, and often didn't open on a tap in
  Safari or the Mac app). Bigger target for fingers.
- **Cards open what they show:** Overview counts filter *Needs your attention* (Needs your
  review → Flagged; Safety-relevant; Recurring, a new filter) or open the digest (Flags today),
  with "Show all" to clear; each *Needs your attention* row and each day-strip row opens its
  Thread; the Thread page's number tiles open the hourly chart, the map or every finding; each
  chart bar shows that hour's record under the chart (works by tap); each quote card shows the
  whole record it came from; each option card opens its reasoning; each Activity row opens its
  Thread. A tap on an "i" never also opens its card.
- Checked: `npm test` 445 of 445; web build guard passes; headless browser at 1280px and 390px:
  every action above, the pop-over inside the screen on a phone, no console errors.

**Branch `ui-help-activity-look` (2026-11-24, not merged):**

- **Help view:** the Signals screen's view switch is now Overview · Threads · Activity · Help.
  Help shows `docs/guide-signals.md` as written (read at build time with `?raw`, drawn as text
  nodes by a small reader in `signals-ui.js`, never as HTML), so the guide and the screen can't
  drift apart. Edit the guide to change the Help page.
- **Activity view:** every entry in every Thread's own history, newest first, grouped by day,
  with who acted (a role, or Threadline), the status, the note and a link to the Thread;
  filter by Everyone, People or Threadline. Nothing is summarised or counted.
- **A calmer look** (one block at the end of `styles.css`): the system typeface first (San
  Francisco on Apple devices; Geist stays as a fallback), sentence-case labels instead of
  uppercase mono in Signals (record ids stay mono), segmented controls for the view switch and
  the Thread tabs, rounder flat surfaces with hairline borders, flat buttons. The font change
  also applies to the chat screens in the Mac app. Colour meanings are unchanged.
- Checked: `npm test` 445 of 445; web build guard passes; the Mac app's page builds
  (`npm run build:desktop`); headless browser at 1280px (light and dark) and 390px: no raw
  Markdown left in Help, Activity shows a step taken in the page, no console errors.

**Signals screens from the Base44 prototype: merged on 2026-11-24 (pull request #5).** A
separate Base44 app (UI only, synthetic sample data, nothing from this repository moved into
it) was used to sketch screens; the ideas worth keeping were then built here, in allowed files
only (`src/signals-ui.js`, `src/evidenceView.js`, `src/styles.css`):

- **Lifecycle stepper** on every Thread page (Flagged → Under review → Validated pattern →
  Decision recorded → Outcome review due → Closed; *Not confirmed* as a side exit), with a
  "Next:" line naming the permission that acts next. Display only: `threads.js` still decides
  which moves are allowed.
- **"What was checked"** at the top of the Evidence tab: one row per check (`checkRows` in
  `evidenceView.js`), rows with anything removed or replaced marked amber, the summary sentence,
  and "Removed or replaced as unverified" always open.
- **Overview filters** (domain, status, safety-relevant only) on *Needs your attention*; the four
  counts still cover every open Thread.
- **Text boxes** grow with what's typed; on touch screens inputs and menus are 16px so iPhones
  don't zoom the page.
- Checked: `npm test` 438 of 438; web build guard passes; headless browser, light and dark.

**Branch `ui-phone-layout` (2026-11-24, not merged):**

- **Phone-sized windows (760px and narrower):** the Thread list and the Thread page take turns,
  with "‹ All Threads" to go back; the Threads view starts on the list; the whole page scrolls,
  so the toolbar and the "Sample data" note scroll away instead of staying pinned. Wider windows
  are unchanged.
- **`?role=` in the web build** now applies on the first load (`web/main.js` loads the Signals
  screen after saving the role; before, it only applied after a reload).
- **Tests:** `tests/checkRows.test.js` (new, 7 tests; added with the founder's OK, since
  `tests/` is protected). `npm test`: 445 of 445.
- Checked in a headless browser at 390px and 1280px: no sideways scrolling at 390px, back
  button only on narrow windows, no console errors.

**Repository restructure for Base44 (Base Code): merged into `main` on 2026-11-24** (branch
`repo-restructure`). The founder chose to merge without a 3-run healthcare pass. Base44 had
rejected the repository because `@tauri-apps/cli` was in the root `package.json`. What changed:

- **Layout:** the root is a plain web project (Vite; no Tauri). The Mac app setup is in
  `desktop/` (`package.json` with `@tauri-apps/cli`, `src-tauri/`, `scripts/set-setup-passcode.js`).
  `src/` (screens and engine), `tests/`, `data/`, `docs/eval` and `scripts/eval` didn't move.
- **One build path:** `vite.config.js` builds `dist/` in two modes. `npm run build` is the web
  build (entry `web/`); `npm run build:desktop` is the Mac app's page (entry `src/index.html`).
  Tauri's `frontendDist` is `../../dist`, and `desktop/`'s `npm run dev` / `npm run build` run the
  root Vite through `beforeDevCommand` / `beforeBuildCommand`.
- **The web build has no engine:** `src/storage.js` and `src/monitor.js` are swapped for
  `web/sample-storage.js` (saved scorecard Threads and the synthetic packs; this replaces
  `scripts/preview/`) and `web/no-engine.js`. The build stops if any of `src/model.js`, `llm.js`,
  `pipeline.js`, `monitor.js`, `storage.js`, `passages.js`, `extract.js`, `prompts/` or
  `schemas/` is pulled in. It also keeps only the Threads from saved runs (no answer-key grading),
  and drops any passcode from `data/roles.json`.
- **Retry messages in the web build** (founder's decision, 2026-11-24): each exact retry
  message in the sample Threads (run logs, and the reasons on removed items) becomes a short
  label at build time, e.g. "Quote too short; retried once" (`web/retry-labels.js`, build time
  only). The same applies to the messages in the web build's copy of the quote check
  (`verify.js`). The Mac app keeps the full messages. All 223 messages in the 44 saved runs get
  a specific label (`tests/retryLabels.test.js`). The review card question stays as is.
- **Step 4, data adapter (done 2026-11-24):** the adapter works at build time. The Mac app's
  build uses `src/storage.js` and the engine as before; the web build swaps in the sample
  stand-ins above. In the browser, a "Sample data" label and a one-line note show at the top
  (`web/main.js`, `web/sample.css`), and "Check now", the incoming folder and the benchmark
  pack buttons are hidden. Checked in the browser, light and dark, 900 px and wider.
- **Step 5, guardrails (done 2026-11-24):**
  - `AGENTS.md` (and `CLAUDE.md`, which points to it) lists by exact path what's protected
    (engine, prompts, schemas, tests, eval packs, answer key, the retry-label mapping, build
    guard and setup) and what other AI tools may change (screens, styles, sample-data display).
    Anything on neither list needs the founder's approval. These rules are advisory only: GitHub
    Free can't enforce them on a private repository.
  - `.github/workflows/tests.yml` runs `npm test` on every push and pull request. These are
    the saved tests only: no AI, no model, no installed packages.
  - `.gitignore` now covers `.env` files, key files, local model files and build output.
  - **History scan** (all 104 commits, all branches, 578 unique file versions): no keys,
    tokens, private keys or credentials found. No file was ever committed and later deleted
    (apart from the 2026-11-24 moves). Two things for the founder:
    (i) person-like names in two sample files: "R. Okafor" and "L. Chen" in
    `samples/pharmacy-audit.xlsx`, and "RN J. Miller" in `samples/HC_Log_Shift_Change_2026-09-12.txt`.
    They look invented, to exercise the names check. **Confirmed invented by the founder
    (2026-11-25).** "RN J. Miller" was already replaced by "Evening charge RN" on 2026-09-28.
    (ii) The founder's personal Gmail address is the author and committer email on most
    commits, and was visible while the repository was public. Not a secret. History not
    rewritten. Since 2026-11-24 this repository's own git settings use the name "Mohamed Elandry"
    and an Outlook address for new commits (global git settings unchanged).
  - **Stand-ins:** `docs/specs/2026-11-24-web-check-stand-ins.md` (the quote check worked out
    at build time; Roles setup hidden in the web build). Both approved by the founder on
    2026-11-25 and built on branch `web-check-stand-ins`.
- **Root dependencies are registry-only (2026-11-24):** the unused `xlsx` package (from
  cdn.sheetjs.com) was removed; `src/extract.js` uses the vendored `src/vendor/xlsx.mjs`. A clean
  `npm ci`, web build and `npm test` in a fresh copy all work.
- **Branch:** `repo-restructure`, merged into `main` on 2026-11-24.
- **Step 6, verify (2026-11-24, on `99a566b`):**
  - Saved tests: 420 of 420 pass, locally and on GitHub Actions.
  - Mac app: `cd desktop && npm run build` makes Threadline.app; it opens, shows Signals with
    the saved Threads, and the chat view (Standard) renders with citations and sources.
    `cd desktop && npm run dev` starts too: the debug app runs and Vite serves its page on
    port 1420 (harmless warnings: two vendored libraries point to source-map files that aren't
    vendored).
  - Web build: `npm run build`, served with `npm run preview`. It shows the "Sample data"
    label, has no console errors, and loads nothing but its own files. `dist/` has no prompt,
    schema or exact retry wording.
  - **One healthcare scorecard pass** (`docs/eval/2026-11-24`, 1 run) against the Nov 12
    baseline (`docs/eval/2026-11-12`, 3 runs):

    | | Nov 12 (3 runs) | Nov 24 (1 run) |
    | --- | --- | --- |
    | Hard pass: pack / update | 3 of 3 / 3 of 3 | **0 of 1** / 1 of 1 |
    | Failed hard check | none | pack: pattern confidence **Low** (answer key: Medium) |
    | HC-INC-99102 cited (pack and update) | 5 of 6 | 2 of 2 |
    | Safety record listed as not fitting, fixed on the retry | 1 / 1 | 1 / 0 |
    | Decoys cited; counter-evidence cited as support | 0; 0 | 0; 0 |
    | Retries per run: pack / update | 1.3 / 3.0 | 3.0 / 2.0 |
    | Time windows with a cited record (update) | 5 of 6 | 2 of 2 |
    | Seconds per run: pack / update | 645 / 775 | 889 / 918 |

    The Low is the first non-Medium first answer in 24 saved healthcare runs. The model gave
    it after the safety-record retry ("…the other incident and complaint records do not fit
    the pattern"); no code check lowered it. The restructure changed no engine file. Since
    Nov 12, the engine changed only in the Nov 23 merges: the names check moved to
    `src/names.js` (same patterns, checked) and `src/threads.js` gained corrections and
    reopening. Neither touches the prompts or what the model is sent. So model variance is
    the likely cause, but one run can't show it. A 3-run healthcare pass (about 75 minutes)
    would compare like for like.

## Layout and commands (since 2026-11-24)

| Folder | What it is |
| --- | --- |
| `/` (root) | A plain web project (Vite). No Tauri. |
| `src/` | The screens and the engine, together. `AGENTS.md` lists which files are which |
| `web/` | The web build's entry: Signals screens with saved sample results, no engine |
| `desktop/` | The Mac app: `package.json` (Tauri tools), `src-tauri/`, `scripts/set-setup-passcode.js` |
| `tests/`, `data/`, `docs/eval/`, `scripts/eval/` | Saved tests, synthetic data and packs, scorecards |

```bash
npm install && (cd desktop && npm install)   # first time only

npm test                       # the saved tests (no AI); also run by GitHub Actions on every push
npm run eval -- --pack healthcare --runs 1   # one scorecard pass (needs Ollama with command-r)
node scripts/eval/history.js   # every saved scorecard in one report: docs/eval-history/report.md
node scripts/eval/replay.js --all   # the code checks again on saved answers, no model
node scripts/same-behaviour.js --compare scripts/same-behaviour/baseline.json   # prompts and results unchanged?

npm run dev                    # web, sample data: http://localhost:5173
npm run build                  # web: dist/ (the build stops if engine code gets in)
npm run preview                # serve the built dist/

cd desktop && npm run dev      # the Mac app, live-reloading src/
cd desktop && npm run build    # Threadline.app in desktop/src-tauri/target/release/bundle/macos/
cd desktop && npm run set-passcode   # the seller sets the Roles setup passcode
```

`dist/` holds whichever build ran last (web or the Mac app's page). It isn't committed.

## What's built

- **Chat (Standard, Focus, Review modes):** ask questions across attached documents; every answer
  cites numbered passages, and citations draw lines back to their source. Gap analysis compares
  policy (Authoritative) with what happened (Observed), with house rules matched in code.
- **Signals mode (v3.2):** watches synthetic flow, incident and complaint records. When a trigger
  fires, four prompts run (pattern → system analysis → options → review card), each forced into a
  JSON format and checked in code. The result is a **Thread** with a front-line review card, a
  manager brief and a Thread map. People decide, by role. Threadline can only mark a Thread
  Inferred or Flagged, and never applies anything.
- **Checks against the records:** findings must quote or match the record they cite; numbers must
  appear in the records; map items and card wording are checked; unverified items are removed and
  listed. Also: no names of people, no behaviour labels, every time window cited, rationales of
  two sentences or fewer, and a finding that claims a safety-relevant condition must cite a record
  that describes it.
- **Recurrence:** counts how often a pattern has been seen, and flags it for review at 10+
  occasions.
- **Tests and scorecard:** 415 saved tests (`npm test`, no AI needed). `npm run eval` runs the
  benchmark packs through the real model and writes a scorecard to `docs/eval/<date>/`.
- **Switches, off by default:** "numbers by reference" (the model writes figures as references and
  code fills in the values) and the stricter "Learn more" check.

## Signals redesign and roles (merged into `main` on 2026-11-23)

- **Signals redesign, all 5 stages:** pull request #2, merge commit `208bbb6`. An Overview
  first; a Thread page with tabs (Summary, Evidence, Map, Options, Detail); the Map tab drawn
  from the records as a timeline and a drivers view, in place of the old graph; corrections
  (add a cause, mark how a record relates) saved as staff input beside the Thread and never sent
  to the AI; and "Reopen Thread" for managers. Design and progress notes:
  `docs/specs/2026-11-12-signals-redesign.md` and `docs/specs/2026-11-23-corrections-storage.md`.
- **Roles set up per customer:** pull request #3. A role list per site, each role with a
  permission kind (manager or front-line), a Roles setup screen locked with a passcode, and
  every check by permission kind instead of role name. Design: `docs/specs/2026-11-23-roles-per-customer.md`.
- 415 saved tests pass on `main` after both merges.

## Latest scorecard results (Command R, 3 runs per pack, numbers by reference off)

| | `2026-11-04-4` (before `2b7fbdf`) | `2026-11-05` and `-2` (after `2b7fbdf`) | `2026-11-05-3` and `-4` (after `f98c201`) |
| --- | --- | --- | --- |
| Healthcare pack: hard pass | 2 of 3 | 3 of 3 | 2 of 3 |
| Healthcare update: hard pass | 2 of 3 (1 step error: no "Learn more" option) | 3 of 3 | 3 of 3 |
| Energy pack: hard pass | 3 of 3 | 3 of 3, but see issue 11 | 3 of 3 |
| HC-INC-99102 cited (pack and update) | 2 of 3 (pack) | 6 of 6 | 5 of 6 |
| Good-catch EN-INC-20260920-06 cited as support | 1 of 3 | 3 of 3 | **0 of 3** |
| Good-catch named as not fitting | 1 of 3 | 0 of 3 | **3 of 3** |
| Time per run | about 12–17 minutes | about 13–22 minutes | about 15–21 minutes |

Commit `2b7fbdf` changed the pattern prompt to say that a record describing a safety-relevant
condition supports the pattern. It made HC-INC-99102 cited far more often (issue 1), but made
issue 11 happen in every energy run. Commit `f98c201` added a code check that fixed issue 11.

From branch `safety-record-not-fit`, now merged (healthcare; energy re-scored once in `2026-11-09-2`, unchanged):

| | `2026-11-09` (not-fit rule, `4c61cab`) | `2026-11-10` (plus the label fix, `43b0bfa`) |
| --- | --- | --- |
| Healthcare pack: hard pass | 1 of 3 | **3 of 3** |
| Healthcare update: hard pass | 3 of 3 | 3 of 3 |
| HC-INC-99102 cited (pack and update) | 4 of 6 | **6 of 6** |
| First answer listed it as not fitting (pack) | 2 of 3 | 3 of 3 |
| Rule asked, model moved it into support | 2 of 2 | 3 of 3 |
| That finding then removed by the numbers check | 2 of 2 | **0 of 3** |
| Retries per run (pack / update) | 2.7 / 2.7 | 2.7 / 2.7 |
| Time per run | about 14–16 minutes | about 13–16 minutes |

On branch `numbers-check-false-alarms` (issue 7, merged 2026-11-13), scored 2026-11-12 (`2026-11-12` healthcare,
`2026-11-12-2` energy), against the last scorecards before it:

| | Before (`2026-11-10`, `2026-11-09-2`) | With the issue 7 change |
| --- | --- | --- |
| Hard pass: healthcare pack / update / energy | 3 / 3 / 3 of 3 | 3 / 3 / 3 of 3 |
| Numbers complaints on a first answer (healthcare / energy) | 5 / 0 | **0** / 0 |
| Map labels removed (healthcare / energy) | 5 / 0 | **0** / 0 |
| Findings removed (healthcare / energy) | 0 / 0 | 0 / 1 (not by the numbers check: see issue 11) |
| Other wording replaced or removed | 0 / 0 | 0 / 0 |
| Retries per run: pack / update / energy | 2.7 / 2.7 / 2.7 | **1.3** / 3.0 / 2.0 |
| Minutes per run: pack / update / energy | 14 / 13 / 16 | **11** / 13 / 15 |
| HC-INC-99102 cited (pack and update) | 6 of 6 | 5 of 6 (left out of one update run: issue 12) |
| Good catch cited as support / named as not fitting | 0 of 3 / 3 of 3 | 0 of 3 / 2 of 3 |

Wording the old check would have refused and the new one kept: 13 pieces in 9 runs. All are
the kinds approved in the design, and none is a wrong figure: 4 map labels ("Flow Record
1500"), 5 full timestamps ("between 2026-09-20T15:00 and 2026-09-20T18:00"), 2 years after a
date ("September 20, 2026") and 2 uses of "CTAS 1 or 2 arrivals" about HC-INC-99102.

On branch `safety-record-left-out` (issue 12), scored 2026-11-24 (`2026-11-24-2` healthcare,
`2026-11-24-3` energy; `2026-11-24` is another session's 1-run check of main, without issue 12):

| | Before (`2026-11-12`, `2026-11-12-2`) | With the issue 12 check |
| --- | --- | --- |
| Hard pass: healthcare pack / update / energy | 3 / 3 / 3 of 3 | 3 / 3 / **2** of 3 (energy run 1: confidence Low) |
| Step errors | 0 | 0 |
| HC-INC-99102 cited (pack and update) | 5 of 6 | **6 of 6** |
| Safety record in neither list: asked on a first answer / left at the end | (no check) | 0 / 0 in all 12 runs |
| Safety record listed as not fitting: asked (healthcare / energy) | 2 / 0 | 0 / 4 (all 4 fixed, energy run 1) |
| Findings removed (healthcare / energy) | 0 / 1 | 0 / 0 |
| Map labels removed; other wording replaced or removed | 0; 0 | 0; 0 |
| Retries per run: pack / update / energy | 1.3 / 3.0 / 2.0 | 1.7 / 2.3 / 2.3 |
| Minutes per run: pack / update / energy | 11 / 13 / 15 | 12 / 14 / 15 |
| Good catch cited as support / named as not fitting | 0 of 3 / 2 of 3 | 0 of 3 / 2 of 3 |

The new check never fired, so it changed nothing in these runs: the differences are the model
varying from run to run. The merge conditions agreed with the founder (3 of 3 everywhere, retries
and minutes no worse) were not met; the founder chose to merge anyway (2026-11-24), since the
check changed no answer, and to look into issue 14 next.

On branch `confidence-rule-check` (issue 14, option (a)), scored 2026-11-24 (`2026-11-24-4`
healthcare, `2026-11-24-5` energy, code `5ecd749`):

| | Issue 7 (`2026-11-12`, `-2`) | Issue 12 (`2026-11-24-2`, `-3`) | With option (a) |
| --- | --- | --- | --- |
| Hard pass: healthcare pack / update / energy | 3 / 3 / 3 of 3 | 3 / 3 / 2 of 3 | 3 / **2** / 3 of 3 |
| Step errors | 0 | 0 | **1** (update run 2: no "Learn more" option, twice) |
| HC-INC-99102 cited (pack and update) | 5 of 6 | 6 of 6 | 5 of 5 completed runs |
| Safety record listed as not fitting: asked (healthcare / energy) | 2 / 0 | 0 / 4 | 0 / 5 (all 5 fixed) |
| Safety record in neither list: asked / left | (no check) | 0 / 0 | 1 / 0 (healthcare pack) |
| Confidence Low in any run | 0 | 1 (energy run 1) | **0** |
| Confidence changed after the first answer | (not saved) | (not saved) | none |
| Confidence below what the cited records support | (no check) | (no check) | none |
| Findings removed (healthcare / energy) | 0 / 1 | 0 / 0 | 0 / 1 (energy run 3: the good catch, issue 11) |
| Retries per run: pack / update / energy | 1.3 / 3.0 / 2.0 | 1.7 / 2.3 / 2.3 | 1.7 / 2.0 / 2.7 |
| Minutes per run: pack / update / energy | 11 / 13 / 15 | 12 / 14 / 15 | 11 / 15 / 16 |

The step error is in the options step, which option (a) doesn't touch; the same error (no "Learn
more" option) stopped an update run once before, in `2026-11-04-4`. Energy's 5 not-fit retries
all kept confidence at Medium (issue 12's run with 4 such retries came out Low). The merge
conditions (3 of 3 everywhere, no step errors, retries and minutes no worse) were not met; the
founder chose to merge anyway (2026-11-24) and to track the step error as issue 15.

The healthcare pack's run 1 was the first scored run where issue 12's "in neither list" check
fired (fixed on the retry). The web build had no label for that message, so a short label,
"Safety record left out of both lists", was added to `web/retry-labels.js` (founder's approval,
2026-11-24).

On branch `retry-savings` (issues 13 and 15), scored 2026-11-24 to 25 (`2026-11-24-6`
healthcare, `2026-11-25` energy, code `06ee1c4`):

| | Issue 12 (`2026-11-24-2`, `-3`) | Option (a) (`2026-11-24-4`, `-5`) | `retry-savings` |
| --- | --- | --- | --- |
| Hard pass: healthcare pack / update / energy | 3 / 3 / 2 of 3 | 3 / 2 / 3 of 3 | 3 / **2** / **2** of 3 |
| Step errors | 0 | 1 (no "Learn more") | **1** (update run 1: no "Learn more"; both tries saved) |
| HC-INC-99102 cited (pack and update) | 6 of 6 | 5 of 5 completed runs | 5 of 5 completed runs |
| Confidence Low in any run | 1 (energy run 1) | 0 | **1** (energy run 1, Low already on the first answer) |
| Policy quote extended in code, no retry (healthcare / energy) | (no rule) | (no rule) | 5 of 5 / 0 of 3 |
| Rationale shortened in code, no retry (pack / update / energy) | (no rule) | (no rule) | 1 of 3 / 2 of 2 / 1 of 3 |
| Second window cited on the first update answer | 0 of 3 | 0 of 3 | **0 of 2** (both fixed on the retry) |
| Retries per run: pack / update / energy | 1.7 / 2.3 / 2.3 | 1.7 / 2.0 / 2.7 | **1.0 / 1.0 / 1.3** |
| Minutes per run: pack / update / energy | 12 / 14 / 15 | 11 / 15 / 16 | **11 / 13 / 12** |

What worked: retries and minutes per run are down everywhere; no healthcare run needed a retry
for the policy quote or the rationale. What didn't: (1) the TIME WINDOWS prompt section didn't
change the first answer (still 0 of 2 citing 22 Sept; the code's retry fixed both). (2) The
update run that stopped wrote three "Process adjustment" options and no "Learn more" on the
**first** try, and the retry's answer, as saved, was the same (5,574 characters). The saved
answers are the model's own (the rationale is cut only after the step; both tries kept the same
three-sentence rationale). So issue 15 isn't about retries, as first thought; for why the retry
came back unchanged, see issue 15. (3) Energy run 1 came out Low on its first answer, with the reason
"the incident reports do not directly relate to the trigger conditions" (not part of rule 5).
The only retry in that step was issue 11's (good catch cited for a safety condition), which
option (a)'s sentence doesn't cover; confidence didn't change on it. Energy's 0 of 3 policy
quote extensions are as designed: two quotes were already long enough, and "work begin" isn't
copied exactly (the policy says "work may begin"), so it got the retry. The merge conditions
(3 of 3 everywhere, no step errors) were not met; the founder chose to merge anyway
(2026-11-25), since neither failure comes from what the branch changed, and to look into issue
15 next.

## Open issues

1. ~~**HC-INC-99102 not cited**~~ **Fixed** (branch `safety-record-not-fit`, merged; cited in 6 of 6
   healthcare runs in `2026-11-10`), in three steps. (i) `2b7fbdf`: the pattern prompt says a
   record describing a safety-relevant condition supports the pattern. (ii) `4c61cab`: when such
   a record is listed under "evidence that does not fit", the model gets one retry; if that
   doesn't fix it, the answer is accepted as the model wrote it and noted in the brief and on
   the scorecard (code never moves a record into support). (iii) `43b0bfa`: a safety-relevant
   condition's label quoted word for word is no longer checked for numbers, because the model
   words the finding as "No monitored bed for a CTAS 1 or 2 arrival" and the record has no "1"
   (in `2026-11-09` that removed the finding in 2 of 3 runs, after the retry had been used).
   Worth knowing: the model's first answer still lists HC-INC-99102 as not fitting often (3 of 3
   pack runs in `2026-11-10`), so the retry in (ii) is doing the work every time. Still open
   from `2b7fbdf`: "evidence that does not fit" entries are bare record IDs with no reason; and
   a reworded label ("CTAS 1 or 2 patient", in map and pressure-map wording) is still refused by
   the numbers check: see issue 7.
2. **"Learn more" options:** the model sometimes leaves one out, even after a retry, and the step
   stops. The file stays in the incoming folder and is retried.
3. **Records that don't fit:** the compliment HC-CMP-4475 is named in every healthcare run, and
   the good catch EN-INC-20260920-06 in every energy run (`2026-11-05-3`, `2026-11-05-4`).
4. **Update runs** usually describe only the first time window in the pattern text, though both
   windows are cited.
5. **The leading option varies between runs** (33–67% agreement), while confidence agrees 100%.
6. **Speed:** about 12–22 minutes per run, slower than the original 7–8 minutes, because of the
   extra checks and retries.
7. **The numbers check was too strict** on times, dates and labels. **Changed on branch
   `numbers-check-false-alarms`, scored on 2026-11-12, merged into `main` on 2026-11-13
   (`e13b3d6`):** no numbers complaint, and nothing
   removed or replaced by the numbers check, in 9 runs (table above). Side effect to judge: full
   timestamps in the model's wording ("between 2026-09-20T15:00 and…") are now kept as written,
   where before they cost a retry or were replaced by a plain line. In the 44 saved runs every
   numbers complaint about wording was a false alarm of one of six kinds, and none was a wrong
   figure. Five are now allowed (design approved by the founder, 2026-11-10):
   (i) a record's own year straight after its own date ("September 20, 2026");
   (ii) a record's own timestamp written in full ("2026-09-20T15:00");
   (iii) a time range ("between 3 and 6 pm" is read as 3 pm and 6 pm, which must still be cited
   records' hours);
   (iv) in map labels only, a label may end with its cited record's own ID numbers, date or time
   ("Flow Record 1500", "Complaint 4471"; "4471 patients" is still refused);
   (v) a safety condition's category phrase, listed in `data/domain_rules.json` ("CTAS 1 or 2"
   only, so far), is skipped only in text about a record that was matched to that same
   condition; for any other record it is still checked.
   Still refused, on purpose: made-up serial numbers ("Permit Data 3"), which the model fixed on
   its retry every time. Replaying the saved runs, all 20 items that were removed or replaced
   for these reasons would have been kept. Known limits: a range with no "am" or "pm" ("between
   3 and 6") is still refused; with numbers by reference on, nothing changes.
   Confirmed by the founder (2026-11-13): wording about the whole Thread (the pattern statement,
   the vignette) may use the category phrase when one of the Thread's records was matched to
   the condition by code.
8. ~~**Duplicate citation**~~ **Not a bug** (checked 2026-11-25): in 61 of the 63 saved healthcare
   runs, HC-FLOW-20260920-1500 is cited twice, but always for two different findings from that
   one row (bed occupancy above 90%, and room-to-physician time above 45 minutes), each with its
   own value. Never the same finding twice, and the records going in have no repeats. The
   screens list each record once where they list records. No change.
9. **Numbers by reference:** not yet clearly better on this model. It stays off.
10. ~~**App walkthrough**~~ **Done** (2026-11-26), on `main` at `4e8e68c`, with the founder at
    the keyboard: steps 3.1 to 3.6 of `docs/TESTING-ON-MAC.md` all worked. Results in the entry
    at the top. Seven small screen points came out of it (none broke anything); they are listed
    there and in next step 3.
11. ~~**Good-catch report cited as support**~~ **Fixed** by `f98c201`. In `2026-11-05-2` the
    model cited EN-INC-20260920-06 in all 3 energy runs for "Work started before zero-energy
    verification"; the record says the crew did not begin work until sign-off was complete. The
    quote check couldn't see it (the quote was copied exactly). Now a finding that claims a
    word-based safety-relevant condition must cite a record that describes it: one retry, then
    the finding is removed. In `2026-11-05-4` the check caught the citation on the first answer
    in all 3 runs, and each retry fixed it: never cited as support, named as not fitting 3 of 3,
    nothing removed, retries unchanged at 2.0 per run. The answer key also forbids citing it as
    support now (founder decision 2026-11-05). Known limit, accepted: the matching is on words,
    so a negative finding ("work was not started before…") counts as a claim too. The
    prompt-wording change wasn't needed.

12. ~~**A safety record can be left out without any check noticing.**~~ **Fixed** (branch
    `safety-record-left-out`, merged 2026-11-24; scored in `2026-11-24-2` and `-3`, where the new
    check never fired and HC-INC-99102 was cited in 6 of 6). In `2026-11-12`, update
    run 2, HC-INC-99102 was neither cited nor listed as not fitting; the run still passed, because
    update runs have no "must cite" check and the not-fit rule only looks at records that are
    listed. Since the fixes of 2026-11-09 and 10 this is 1 of 12 healthcare runs. Not caused by
    the issue 7 change (the numbers check raised nothing in that run). **Design approved by the
    founder (2026-11-23):** an incident or complaint record that code matched to a safety
    condition must be cited as support or listed as not fitting; for a number-based condition,
    one cited flow row is enough. Otherwise one retry, saying why; this applies to update runs
    too. If it is still left out after the retry, or the record drops out because the retry is
    already used, the answer is kept as the model wrote it and the gap is recorded (evidence
    checks in the app, the log, a scorecard row). No second retry, no answer key change.
    Tried on all 65 saved runs: 7 final answers had the gap (3 healthcare pack, 4 update,
    0 energy); in all 7 the step's one retry had already been used for something else.
13. **What retries are spent on now** (`2026-11-12`, `2026-11-12-2`): a policy quote shorter than
    four words ("immediate access") in 8 of 9 runs; the second time window not cited on the first
    answer in 3 of 3 update runs (still uncited after the retry in one); a three-sentence
    rationale in 4 of 9. In energy, the good-catch report was cited for "Work started before
    zero-energy verification" on the first answer in 3 of 3 runs; the check from issue 11 caught
    each one (two fixed on the retry, one finding removed).
    **Looked into (2026-11-24), the 28 runs since 2026-11-12:** policy quote too short in 26 of 28
    (every healthcare run: "immediate access"; energy: "No work may" and others); second time
    window not cited on the first answer in 9 of 9 update runs; three-sentence rationale in 13 of
    28; the safety-condition checks (issues 1, 11, 12) 15 times, doing their job. Each retry seems
    to add about 2–3 minutes (noisy; not sure). **Founder's decisions (2026-11-24):** a policy
    quote copied exactly but shorter than 4 words is extended in code to its whole sentence in
    the policy (the policy's own words, still checked), with no retry; a quote not in the policy
    still gets the retry. A rationale over two sentences is cut to the first two in code, with no
    retry (option b; before, that happened only after a failed retry). Both are logged, and shown
    on the scorecard ("Policy quote extended to its whole sentence (no retry)", "Recommendation
    rationale shortened to two sentences") and in the brief. **Built on branch `retry-savings`;
    merged 2026-11-25.** **Second window (looked into, 2026-11-24):** the pattern prompt
    never said there was more than one window (all flow records in one list, one "time_window"
    field), so the model wrote up 20 Sept, the window with the complaint and incident; cited on the
    first answer in 0 of 9 update runs, still uncited after the retry in 1, mentioned in the
    write-up in 4 of 9. **Founder's decision (2026-11-24):** with more than one window, the
    pattern prompt ends with a TIME WINDOWS section naming them and asking for at least one cited
    record from each (the rule the code already checks); with one window the prompt is unchanged.
    The second window has flow records only, so the expected confidence stays Medium. Also on
    `retry-savings`.
14. **Confidence drops to Low after the not-fit retry (not sure yet).** Two runs failed the
    confidence check on 2026-11-24, both with pattern confidence Low: `2026-11-24-3` energy run 1
    (issue 12 code, though its check didn't fire) and `2026-11-24` healthcare run 1 (another
    session, code `99a566b`, without issue 12). In both, the not-fit rule (issue 1) had asked
    about safety records listed as not fitting on the first answer (4 in energy, 1 in
    healthcare). Two cases only.
    **Looked into (2026-11-24), all 76 saved answers:** Low came out in 2 of the 9 answers where
    the not-fit rule asked for a fix, and in 0 of the other 67 (57 asked to fix something else,
    10 asked nothing). All 76 cite at least two source types in one window, so by the prompt's own
    rule all 76 should be Medium; the healthcare Low cited the same records as the Medium runs
    after the same retry, and gave as its reason that "the other incident and complaint records
    do not fit the pattern" (not part of the rule). Not known: the first answer's confidence
    wasn't saved, so whether the retry lowered it, or the model already had doubts, can't be told.
    **Founder's decisions (2026-11-24):** steps 1 and 2 now; for the fix, option (a) is preferred
    (one sentence in the not-fit retry: moving a record doesn't change how confidence is set),
    not (b) (code setting confidence). **Built on branch `confidence-rule-check`:**
    (1) the first answer's confidence, the kept answer's and the level the cited records support
    are saved (`verification.confidence`); (2) a confidence lower than the cited records support
    is noted in the log, the brief and the scorecard, and kept as the model wrote it (no retry,
    no change). Two new scorecard rows: "Confidence changed after the first answer" and
    "Confidence below what the cited records support". Answers are unchanged by these two steps.
    Merged 2026-11-24 (`b997607`). **Option (a), on the branch, not merged:** the not-fit retry
    ends, once, with "Moving records between the lists doesn't change how confidence is set:
    count only the source types and time windows in supporting_evidence (rule 5)."
    **Scored 2026-11-24 (`2026-11-24-4`, `-5`):** confidence Medium in all 8 completed runs,
    unchanged from the first answer, including all 5 not-fit retries in energy; none below what
    the records support. One update run stopped with a step error in the options step (no "Learn
    more" option), so the merge conditions weren't met. See the results table above. **Merged
    anyway** (founder's decision, 2026-11-24); the step error is issue 15. Whether option (a)
    holds up over more runs is still worth watching in the next scorecards. **Seen again
    2026-11-27** (`docs/eval/2026-11-27-2`, update run 3): Low on the **first** answer, before any
    retry (now saved), so here the retry didn't lower it; the model started at Low. The 4th such miss in the saved
    scorecards (also 2026-11-24, 2026-11-24-3, 2026-11-25).
    **Looked into (2026-11-28):** all three update runs of `2026-11-27-2` cited the same records
    (HC-CMP-4471, the HC-FLOW 0920 and 0922 rows, HC-INC-99102); run 3 gave as its reason "a
    single source type and a single time window", though the code found Medium supported. The
    update prompt's time-windows section said only "Confidence still follows rule 5".
    **Branch `i-am-m-e-confidence-consistency` (founder's approval for `src/prompts/pattern.js`
    and `tests/patternPromptWindows.test.js`, 2026-11-28):** with several windows, the prompt now
    says to assess source types within each window: two or more in any one window supports at
    least Medium, even if other windows have only flow records; High needs that in at least two
    windows. One new test; 547 pass. **Scored 2026-11-28 (`docs/eval/2026-11-28` and
    `2026-11-28-2`, healthcare only, two 3-run scorings at once in the same worktree, on the
    uncommitted change; the scorecards say `a932e98`, see their NOTE.md):** update **3 of 3** in
    both, confidence Medium on every first answer (12 of 12 pattern answers), none below what
    the records support. Citation agreement on the update 63% in both (100% before); update
    retries 0.3 and 1.7 per run. Slower (about 900 to 1,100 s per run), as the two scorings
    shared the model. Six update runs is still few; worth watching in the next scorecards.
    **Merged 2026-11-29** (pull request #14, `ebcf573`). The 63%: in each scoring, 1 of 3 update
    runs cited only one flow row per time window (4 records, against 9 in the others). Allowed
    by the prompt ("a flow record with its values is enough"), but 0 of 6 before the change and
    2 of 6 after. Not sure whether the new wording causes it; watch it.
15. **Options step stops with no "Learn more" option (twice so far).** The options step asks for
    at least one option of type "Learn more"; in `2026-11-04-4` and `2026-11-24-4` (both
    healthcare update runs) the retry's answer had none, so the step stopped. Two in about 30
    scored healthcare runs since 2026-11-04. **Looked into (2026-11-24):** in all 84 saved Thread
    runs that finished, the first options answer already had a "Learn more" option (0 of 84
    without); options retries were almost all for a three-sentence rationale (50 in 84 runs).
    So, not sure: the model probably dropped "Learn more" when rewriting its options on a retry
    asked for something else. The two failed answers weren't saved, so this can't be checked.
    **Founder's decisions (2026-11-24):** (1) when a step stops, both tries' answers and problems
    are saved (the run file's `failed_steps`; answers unchanged by this); (2) the rationale is
    shortened in code without a retry (issue 13), which removes most options retries. **Built on
    branch `retry-savings`; merged 2026-11-25.** Scored: the stopped run had no "Learn more" on
    its **first** try too, and the retry came back the same (see the results table above).
    **Looked into (2026-11-25):** the options prompt is about 3,000 to 5,000 tokens (estimated from
    characters), far below the model's 16,384, so nothing is cut off. In all 63 finished
    healthcare runs the "Learn more" retry never happened; in all 3 runs where it did, the step
    stopped. The likely cause: the schema allows at most 3 options (and the model is held to the
    schema as it writes), the stopped answer already had 3, and the retry said "Keep your other
    options", so the only allowed answer was the same one. "Update runs only" may be chance (first
    runs use 3 options as often). **Founder's decisions (2026-11-25):** (a) with the most options
    allowed, the retry asks to replace the lowest-ranked option that isn't the leading one with a
    "Learn more" option (with fewer, unchanged); not (b) 4 options, nor (c) code writing an
    option. Also, a step that stops saves its prompt (`failed_steps[].prompt`), so it can be
    replayed exactly. **Built on branch `learn-more-retry`.** **Checked (2026-11-25), a replay:** the stopped
    answer sent back 10 times with each retry message (alternating; temperature 0.5; the prompt
    rebuilt from a passing update run of the same scoring, as the stopped run's own wasn't saved
    then, so close but not exact). Old message: "Learn more" in 1 of 10, the same answer again in
    4, leading option kept in 6. New message: "Learn more" in **10 of 10**, the same answer in 0,
    leading option kept in 9 (all 3 options in every answer). The web label "No \"Learn more\"
    option" was added to `web/retry-labels.js` (founder's approval). **Merged 2026-11-25.** The
    next scorecards will show whether it holds in full runs.
16. **An answer that runs on and never finishes (once so far).** In the scorecard `2026-11-25-2`,
    energy run 2's analysis answer ran past 54,000 tokens over 89 minutes (normal answers that
    night: at most about 4,300) and was stopped by hand; recorded as a step error. Nothing
    limited an answer's length: the answer formats cap only the map's nodes (12), and the only
    time limit is on silence (5 minutes), which a model writing steadily never trips. What it
    was repeating wasn't saved, so why it looped isn't known. **Fixed on branch
    `runaway-answer-cap`, merged 2026-11-25:** a length cap, one fresh retry, and the last words
    logged. If it happens again, the log shows what ran on; then the cause can be fixed. Ollama
    was updated to 0.40.18 on 2026-11-26 (not known to help). **Seen again 2026-11-27**
    (`docs/eval/2026-11-27`, update run 1, analysis): the cap stopped it and the fresh retry
    passed. The logged last words show the map's connections repeating ("Physicians" →
    "Nurses", "shifts pressure to"): the analysis format limits the map's nodes (12) but not its
    edges. In 115 saved analyses: median 10 edges, at most 42, 4 over 24. **Branch
    `map-edge-limit` (founder's approval for `src/schemas/analysis.schema.json`, 2026-11-27):** at
    most 24 edges. Ollama enforces an array limit while the model writes (checked with llama3.2:
    asked for 15 items with a limit of 3, it wrote 3), so that loop can't recur; the length cap
    stays as the safety net. 4 new tests (`tests/mapEdgeLimit.test.js`). **Then, from the code
    review (founder: "do as many as we can", 2026-11-27), on the same branch:** (1) every other
    list in the four answer formats got a limit too (15 more, about 2 to 3 times the largest
    seen in 115 saved runs; e.g. supporting_evidence 40, largest seen 19); of 460 saved answers
    only the 4 big maps are over any limit; (2) the analysis prompt says "At most 24 edges, each
    pair of nodes linked once" (`src/prompts/analysis.js`); (3) the front-line card and the
    policy gap's "what records suggest" show dates in plain words, like the statement; (4)
    Trace's plain-words dates leave code and link addresses as written (`plainTimesInMarkdown`
    in `src/signalsFormat.js`, used by `src/app.js`); (5) a closed Thread with nothing left to
    do says just "Closed"; (6) tests: `tests/answerLimits.test.js` (every list limited, every
    saved answer fits, a 24-edge map goes through the whole pipeline) and
    `tests/plainTimesMarkdown.test.js`. 528 pass. **Scored 2026-11-27 (`docs/eval/2026-11-27-2`,
    both packs, code `668c58c`):** no answer ran on and none was cut short by a limit (no "allows at
    most" retries); one map reached exactly 24 edges and finished normally. The update was quicker
    (average 626 s, slowest 690 s; was 993 s and 1,412 s). Hard passes: healthcare 3 of 3, update
    **2 of 3**, energy 3 of 3. The update miss is issue 14 again (pattern confidence Low where the
    records support Medium), in the pattern step, which runs before the map; not caused by the
    limits. The compliment HC-CMP-4475 was cited in 1 of 3 update runs (2 of 3 before), caught by
    the check and removed. Both occasions named in 3 of 3 update statements. **Merged 2026-11-27**
    (founder's go-ahead; merge commit `464fcf1`; 528 tests pass, web build passes).

## Next steps

0. **2026-12-12: integrations plan written down (branch `docs-integrations-plan`).** How
   Threadline will connect to an organization's systems later: read-only connectors scoped to the
   program, a headless engine behind one API, the app first, Teams or Outlook alerts and an MCP
   server later; eight groups of sources, first wave by file export
   (`docs/specs/2026-12-12-integrations-architecture.md`). The concept walkthrough's "Connect your
   sources" screen now shows it with sample content. Nothing in the app or engine changed.

1. Issues 13 and 15: built on branch `retry-savings` and scored (2026-11-25): retries and
   minutes down everywhere, but one update step error (no "Learn more" on the first try, same
   answer on the retry) and one energy run at Low. Merged anyway (founder's decision,
   2026-11-25). Issue 15 looked into: the retry asked for a 4th option where only 3 are
   allowed. Fixed on branch `learn-more-retry`: in a replay, "Learn more" in 10 of 10 retry
   answers (1 of 10 before); merged 2026-11-25. Watch it in the next scorecards.
2. Repository restructure for Base44: steps 0 to 6 done and merged into `main` (2026-11-24),
   without a 3-run healthcare pass (founder's decision). Next (postponed by the founder, 2026-11-27): point Base44 (Base Code) at the
   repository again. Done 2026-11-25: the check-function stand-ins (branch
   `web-check-stand-ins`, merged); the sample names are invented (founder). Still open: whether to rerun the healthcare scorecard (one pack run came back Low on
   2026-11-24; see issue 14).
3. The app walkthrough (issue 10) is done (2026-11-26). Small screen points it found, for the
   founder to choose from (screen files, on the allowed list, except where noted):
   (a) a closed Thread still says "Not your turn yet" above Reopen Thread;
   (b) a Trace answer shows a record's timestamp as "2026-09-20T16:10", not "Sep 20, 4:10 pm"
   (Trace is `src/app.js`, protected);
   (c) after Back to Sources, the line from the citation to its passage stays on screen;
   (d) the incident is labelled Safety-relevant in "In the records' own words" and Observed in
   All findings (perhaps intended: one is the kind of record, the other the trust label);
   (e) Trace attaches the Thread's records but not the policy it quotes (perhaps by design);
   (f) no confirmation seen in Trace after "Add to the Thread" (the finding was saved);
   (g) once, the window went back to Trace after a click in Signals; not reproduced.
   **Branch `screen-fixes` (2026-11-26, founder's choice; `src/app.js` for (b) only, founder's
   approval):** (a) a closed or not-confirmed Thread now says "Closed. As Manager, you can
   still:"; (b) Trace answers show record timestamps as "Sep 20, 4:10 pm" (display only, using
   the Signals wording; the saved reply and the export keep the model's words); (d) the quote
   card shows Safety-relevant and the trust label side by side, with a tooltip saying which is
   which. Not changed, as not bugs: (c) the line is redrawn on the next animation frame, which
   macOS pauses for a window behind others, the way Claude was clicking it; it was gone once
   the founder used the window. (f) a 3-second "Added to the Thread as context" message already
   exists; Claude looked a minute later. (e) and (g) left as they are.
4. Issue 16: Ollama is on 0.40.18 (2026-11-26). No answer ran on in `2026-11-26` (9 runs). Keep
   watching for "Answer ran on and was stopped" and read the logged last words if it appears.
5. **Branch `second-window-wording` (2026-11-27, founder's approval for `src/prompts/pattern.js`
   and `scripts/eval/score.js`):** on an update run, the pattern prompt's time-windows part now
   also asks the pattern statement to say the pattern was seen in each window ("on 2026-09-20
   and again on 2026-09-22"). In 36 saved update runs it named the second occasion in 8 and no
   time at all in 23; the scorecard's "Describes the first window only" now reads "Doesn't
   mention the second window". The numbers check accepts those dates (checked against the
   records). 4 new tests (`tests/patternPromptWindows.test.js`); 515 pass. Scored on the
   healthcare pack (`docs/eval/2026-11-27`, code `a7fd255`): the update's statement named both
   occasions in 3 of 3 runs (0 of 3 in `2026-11-26`); all 6 runs passed; causes stated as fact
   in the update 2 sentences (9). But update retries rose to 1.3 per run (0.7): in 2 of 3 runs
   the first pattern answer cited the compliment HC-CMP-4475 for "waits over 60 minutes"
   (caught by the wording check, fixed on the retry, nothing removed; 0 in the 6 update runs
   since the check began). Merged anyway, to watch (founder, 2026-11-27). One analysis answer
   ran on and **the issue 16 cap caught it for the first time** (stopped at 8,192 tokens, the
   fresh retry passed; slowest update run 1,412 seconds); see issue 16. Also decided (spec, decision 7): a hedge after the cause word
   ("leading to potential…") still counts as a cause stated as fact; no change.
6. **2026-11-29, to do:** (a) ~~a full scorecard on `main` with the new confidence wording
   (#14)~~ done (`docs/eval/2026-11-29`, 9 of 9 pass), then one with the review card in code
   (`--code-review-card`, #19), ~~done~~ (`docs/eval/2026-11-29-2`, 9 of 9 pass; kept off, founder 2026-11-29); (b) ~~review of `thread-lifecycle`~~ merged (#20);
   (c) ~~the `vite.config.js` guard fix~~ merged (#21); (d) a hand click-through of the Mac app
   (rename, delete, dragging a link, "Check now", and the lifecycle parts on a decided Thread).
   (e) ~~2026-12-03: decide on patch 5 of the robustness set~~ decided: option B, merged (#25).
