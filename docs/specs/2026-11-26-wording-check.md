# Wording check: does the wording say what the records say?

Status: **approved, built on the branch `wording-check-design`, and merged as pull request #12
(2026-11-25).** The founder's decisions are recorded at the end. Its first full run is the
scorecard `docs/eval/2026-11-25-2`.

## Why

Code already checks what it can count: every quote must be in its record, every number in the
wording must be in the records, trust labels must match what is cited, safety conditions must be
cited both ways. What it doesn't check is **whether the wording means what the records say**.
A finding can quote its record exactly and still claim something the record doesn't say. The
Help guide says so ("What isn't checked yet: whether the wording of a claim matches the record").

## What the saved runs show (all 92 saved Thread runs, 2026-11-04 to 2026-11-25)

Read by Claude in a cloud session, with code to count; no model calls. Six kinds of problem:

| | Kind | Example from a saved run | Runs | Caught today? |
| --- | --- | --- | --- | --- |
| W1 | **A cause stated as fact.** Shared rule 2 says "Never state a cause as established fact", but nothing checks it. | "bed occupancy remained high while room-to-physician time exceeded 45 minutes, **resulting in** long waits after rooming" | **81 of 92** (25 of the 27 most recent). 163 sentences; 129 with no "may", "could" or "appears" before the cause word. Mostly the pattern statement (72), then "what records suggest" (44) and the card (47). | No |
| W2 | **The finding says the opposite of its quote** (a negation). | Finding "Work started before zero-energy verification"; quote "…did not begin work until sign-off was complete" (the good-catch report) | 7 (all before 2026-11-05) | Only for safety conditions, since `f98c201` (issue 11) |
| W3 | **The finding's figure contradicts the quote's.** | Finding "Waits after rooming over 60 minutes"; quote "seen by a physician about 15 minutes after being placed in an exam room" (the compliment, HC-CMP-4475) | 1 (2026-11-04-4), shown as support | No |
| W4 | **One record written up as many.** | Card: "**Patients** expressed frustration at long waits" from one complaint; "CTAS 1 and CTAS 2 patients experienced long waits" from one CTAS 2 incident and one complaint | 12 (6 of the 27 most recent) | No |
| W5 | **A role the cited records don't mention**, still labelled Observed or Authoritative (should be Inferred, by shared rule 3). | Pressure map: "Charge nurse: managing bed availability", citing only the triage incident; "Nurses", citing flow rows | 13 (2 of the 27 most recent) | No |
| W6 | **A time of day used as a length of time.** | "Patient waited **16:10** after rooming" (16:10 is when the complaint was logged) | 1 (2026-11-04-6) | No: since issue 7, a record's own timestamp is allowed in wording |

Not counted as problems: the category phrase "CTAS 1 or 2" (allowed by the founder, 2026-11-13);
"slow physician pace" (a system measure, not a person); vague words like "remained high" (in
4 findings, every one with its figures beside it).

W1 is the big one: nearly every Thread states a cause the records can't show. The records show
things **happening together** (high occupancy, long waits, a complaint, an incident), and a
person has to decide whether one caused the other. That is the line "Threadline notices; people
decide".

## Proposal

All checks are in code, with fixed word lists and rules, so they are fast (no model time), the
same every run, and testable without the AI, like the other checks. Each problem is handled the
way the checks already handle things, never hidden: listed under **What was checked** on the
Thread page, in the log, and on the scorecard.

| | Check | What happens | Why that way |
| --- | --- | --- | --- |
| W1 | Cause words ("leading to", "due to", "led to", "causing", "resulting in", "caused", "because of", "as a result") in wording about the records: the pattern statement, the vignette, "what records suggest", and the card's "noticed" and "why it may matter". A cause word with "may", "might", "could", "possibly" or "appears" before it in the same sentence counts as hedged and is allowed (see decision 1). | **First:** the shared rules get one more sentence and an example (say "at the same time as" or "alongside", not "leading to"). **Then** code flags what's left: the sentence stays as written, marked "States a cause; the records show these happened together", and the count goes on the scorecard. No retry. | A retry costs about 1.5 to 3.4 minutes (see "Time" below), and W1 is in almost every run; a retry here would undo the time saved by `retry-savings`. Score the prompt change first; add a retry only if flagging isn't enough. |
| W2 | A quoted finding whose quote has a negation ("did not", "not", "never", "no … until", "without") near the finding's own key words. Extends the issue 11 check from safety conditions to every quoted finding. | One retry (in the pattern step's existing retry), then the finding is **removed and listed**, like a quote that isn't in its record. | A wrong fact; rare now, so the retry costs little. |
| W3 | A finding with a threshold ("over 60 minutes", "above 90%") whose quote has a figure of the same unit on the other side of it. | Same as W2. | A wrong fact. |
| W4 | Plural people words ("patients", "staff", "crews", "contractors", "workers", "nurses") with an experience verb ("experienced", "waited", "reported", "expressed", "began", "started"), where the wording's cited records include only one incident or complaint. | Flag (listed, no retry): "One record, written as many". | Usually harmless in meaning but overstates; flag first and see. |
| W5 | A pressure-map role whose words (singular or plural) appear in none of its cited records, labelled anything but Inferred. | **Code relabels it Inferred** (logged as a label correction, like the existing ones). | Shared rule 3 already says what to do; code can apply it without asking the model. |
| W6 | A clock time ("16:10", "4:10 pm") straight after "waited", "wait of", "waiting" or "for". | Same as W2. | A wrong fact the numbers check now lets through. |

Not proposed now: a second model call that asks "does this quote say this?" for each finding.
It could catch meaning that no word list can, but it adds model time, can be wrong itself, and
is harder to test. Worth trying later, behind a switch, flagging only.

## How it would be checked

1. **Replay on the saved runs** (no model): the counts above become the expected flags. Every
   flag is read by a person for false alarms; the target is none on the "Not counted" examples.
2. **Saved tests** (`tests/wordingCheck.test.js`, new): each kind with a failing and a passing
   example taken from the saved runs, plus the "Not counted" examples, which must pass.
3. **A 3-run scorecard** for each pack: hard pass rates unchanged; new rows "States a cause"
   (count), "Wording contradicts its record" (count, removed), "One record written as many"
   (count), "Roles relabelled Inferred" (count); minutes per run compared with `2026-11-25`.

## Time

From the 92 saved runs (no per-step timing is saved; worked out by comparing runs): with no
retries a run takes about 7 minutes (healthcare pack), 9 (update) and 10 (energy); each retry
adds about 1.5 (pattern), 3.4 (analysis), 2.2 (options) or 1.8 (review card) minutes. Since
`retry-savings` (8 runs) the median run is about 10 minutes with 1.1 retries, against 14 minutes
and 2.4 retries before. W2, W3 and W6 are rare, so their retries should cost little. W1 and W4
add no retries.

## Decisions (founder, 2026-11-26)

1. **Hedged cause words are allowed.** "may be due to" and "could be leading to" are tentative
   language, as shared rule 2 asks.
2. **"Records suggest that X, leading to Y" still counts.** The opening doesn't hedge the cause
   in the second half.
3. **W1: prompt change plus a visible flag; no retry.**
4. **W4: flag; no retry.**
5. **W5: code relabels the role Inferred.**
6. **Approved to build** in `src/wording.js` (new), `src/pipeline.js`, `src/prompts/sharedRules.js`
   and section 6 of the spec, `tests/wordingCheck.test.js` (new), `scripts/eval/` (scorecard rows),
   `src/evidenceView.js` and `web/retry-labels.js`. The wrong-fact checks (W2, W3, W6) get one
   retry, then the item is removed or its wording replaced.
7. **A hedge after the cause word still counts (2026-11-27).** "…leading to potential safety
   concerns" says the backlog caused the concern; "potential" hedges the size of the effect, not
   the link. In the saved runs (109, 236 flagged sentences), 8 had every cause word followed
   straight by "potential", and 27 more hedged later in the sentence ("…caused crews to begin
   work…, potentially compromising safety"). All stay flagged. No change to `src/wording.js`.

## As built (2026-11-26)

- **Where the results go.** `meta.meaning` on each run, beside `meta.verification`:
  `asked` (wrong-fact problems on the first answers), `contradictions` (removed or replaced
  after the retry; these are also in verification's removed and replaced lists), `causes` and
  `one_as_many` (flagged, kept as written), `roles_inferred`. Not inside `meta.verification`,
  because a saved test pins that object's exact shape (`tests/pipeline.test.js`), and tests are
  never edited to make a change pass. A relabelled role is also counted in
  `verification.analysis.labels_corrected`, like the other label corrections.
- **On the Thread page** ("Is it real?", What was checked): three new rows (causes stated as
  fact, one record written as many, roles relabelled Inferred) and a list, "Flagged, kept as
  written (people decide)". Screen file: `src/signals-ui.js` (on the allowed list).
- **On the scorecard:** four rows and a list of every flagged passage, by run.
- **Shared rule 2** gained: "Records show things happening together: write 'at the same time as'
  or 'alongside', not 'leading to', 'due to' or 'resulting in', unless you hedge it ('may be due to')."
- **Changes made while building, to avoid false alarms found in the replay:**
  - W2 reads the negation's own words: the few words after "not" must be about the finding
    ("did not see a physician for 85 minutes" is a wait, not a denial of "waits over 60 minutes").
    A plain "no" in the quote is not read as a denial ("no available monitored bed" fits
    "monitored bed shortage").
  - W4 skips hedged wording ("some crews may have felt pressured").
  - W5 needs all of a role's words in its records, with short forms ("RN" for nurse): "Nurses"
    citing the triage RN's report is fine; "Charge nurse" citing it is not.
- **Web build:** none of the engine's new wording ships; `web/retry-labels.js` turns the three new
  retry messages into short labels.

## Replay on the saved runs (2026-11-26; code only, no model)

The checks run over the final output of all 92 saved Thread runs (2026-11-04 to 2026-11-25).
Every flag was read.

| | Kind | Flags | Runs | False alarms |
| --- | --- | --- | --- | --- |
| W1 | Cause stated as fact | 239 sentences | 86 of 92 (all 27 since 2026-11-24) | None clear. 4 are borderline: a patient's frustration put down to the wait ("frustration due to the lengthy wait"), which the complaint itself does. The founder confirmed these count (2026-11-25); they stay flagged |
| W2 | Finding says the opposite of its quote | 7 | 7 | None: all the good-catch report, before issue 11's fix |
| W3 | Figure contradicts the quote | 1 | 1 | None: the compliment (HC-CMP-4475) |
| W4 | One record written as many | 4 passages | 2 | None: all "Patients expressed…" from one complaint. Narrower than the 12 estimated above: "CTAS 1 and CTAS 2 patients" from two records isn't one record written as many, and isn't caught |
| W5 | Role its records don't name | 15 (13 not already Inferred) | 15 | None |
| W6 | Time of day as a length of time | 1 | 1 | None: "waited 16:10" |

The saved runs hold only the answers that were kept, so this can't show how often the retry fixes
W2, W3 or W6; the scorecard's "Wording contradicts its record" row does.

**Tests:** 32 in `tests/wordingCheck.test.js` (each kind with failing and passing examples from
the saved runs, the "Not counted" ones, and the pipeline end to end). All 505 tests pass; both
builds pass.

**Merged as pull request #12 (2026-11-25).** First full run: the scorecard
`docs/eval/2026-11-25-2` (3 runs per pack), compared with `2026-11-24-6` (healthcare) and
`2026-11-25` (energy): hard passes no worse (healthcare 3 of 3, update 3 of 3, energy 2 of 3;
the energy failure was the model getting stuck, not this check), causes stated as fact flagged in
every run, one record written as many in 1 energy run, nothing contradicted or relabelled, and
no clear false alarms.
