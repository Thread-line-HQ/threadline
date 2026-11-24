# Threadline status (2026-11-24)

A one-page summary for picking the work back up. Pull request #1 (`verify-card-map`) was merged
into `main` on 2026-11-09, and branch `safety-record-not-fit` on 2026-11-10 (merge commit
`693b354`), and `numbers-check-false-alarms` on 2026-11-13 (merge commit `e13b3d6`). This
branch: `safety-record-left-out` (issue 12), scored 2026-11-24, **not merged** (one energy run
failed; see issue 14). A separate branch, `signals-redesign`,
holds the Signals screen redesign (stages 1 to 3 of 5; see `docs/specs/2026-11-12-signals-redesign.md` on that branch). All data
is synthetic.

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
- **Tests and scorecard:** 293 saved tests (`npm test`, no AI needed). `npm run eval` runs the
  benchmark packs through the real model and writes a scorecard to `docs/eval/<date>/`.
- **Switches, off by default:** "numbers by reference" (the model writes figures as references and
  code fills in the values) and the stricter "Learn more" check.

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

On branch `numbers-check-false-alarms` (issue 7), scored 2026-11-12 (`2026-11-12` healthcare,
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
and minutes no worse) were not met, so the branch is not merged.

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
7. ~~**The numbers check was too strict**~~ **Fixed** (branch `numbers-check-false-alarms`, merged
   2026-11-13) on times, dates and labels. **Scored on 2026-11-12:** no numbers complaint, and nothing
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
8. **Duplicate citation:** every healthcare run cites HC-FLOW-20260920-1500 twice. This is harmless,
   and the fix is deferred to its own change.
9. **Numbers by reference:** not yet clearly better on this model. It stays off.
10. **App walkthrough** (step 5 of `docs/TESTING-ON-MAC.md`) hasn't been done yet.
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

12. **A safety record can be left out without any check noticing.** In `2026-11-12`, update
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
14. **Confidence drops to Low after the not-fit retry (not sure yet).** Two runs failed the
    confidence check on 2026-11-24, both with pattern confidence Low: `2026-11-24-3` energy run 1
    (issue 12 code, though its check didn't fire) and `2026-11-24` healthcare run 1 (another
    session, code `99a566b`, without issue 12). In both, the not-fit rule (issue 1) had asked
    about safety records listed as not fitting on the first answer (4 in energy, 1 in
    healthcare). Two cases only; not yet looked into.

## Next steps

1. Issue 12 (a safety record left out): built and scored on branch `safety-record-left-out`
   (2026-11-24); not merged, because energy passed 2 of 3. Founder to decide: merge anyway,
   or look into issue 14 first.
2. Signals redesign: finish the stage 3 browser check, then stage 4, on branch
   `signals-redesign` (another session).
3. Issue 13 (what retries are spent on) waits.
4. Still not done: the app walkthrough (issue 10).
