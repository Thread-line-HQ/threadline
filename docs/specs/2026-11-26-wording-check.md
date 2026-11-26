# Wording check: does the wording say what the records say?

Status: **proposed 2026-11-26, for the founder's decisions** (see "Decisions" at the end).
Nothing is built yet. Building it changes protected files (`src/verify.js` or a new engine file,
`src/pipeline.js`, `src/prompts/sharedRules.js`, a new test file), so it needs the founder's
approval of this design first.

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

## Decisions for the founder

1. **Hedged cause words:** is "may be due to" or "could be leading to" acceptable wording, or
   should every cause word be flagged? (Proposed: hedged is allowed, as shared rule 2 asks for
   tentative language.)
2. **"Records suggest that X, leading to Y":** does the opening "records suggest" hedge the
   whole sentence? (Proposed: no; the cause in the second half is still stated as fact.)
3. **W1, a cause stated as fact:** prompt change plus flag (proposed), or also a retry?
4. **W4, one record written as many:** flag (proposed), or retry?
5. **W5, a role no cited record mentions:** code relabels it Inferred (proposed), or retry?
6. **Approval to build:** `src/verify.js` (or a new `src/wording.js`), `src/pipeline.js`,
   `src/prompts/sharedRules.js` (and the spec's section 6, where the shared rules are written
   first), a new `tests/wordingCheck.test.js`, `scripts/eval/` (the scorecard rows), and the
   screen labels in `src/evidenceView.js` and `web/retry-labels.js`.
