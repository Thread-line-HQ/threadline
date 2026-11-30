# Thread lifecycle: what happens after people act

**Status (2026-11-29):** built on branch `thread-lifecycle`, not merged. Brief 2
(`docs/briefs/2026-11-29/2-thread-lifecycle.md`), written by Claude Code after Copilot's credits ran
out. The branch starts from the architecture tidy-up (`i-am-m-e-architecture-tidy`, pull request
18), so merge that one first.

## In short

| Feature | What a person sees | What never happens |
| --- | --- | --- |
| **Did the decision work?** | In Decide, "Before and after the decision": how often the pattern was seen before the decision, what was found since (occasions, and new records nearby), and, once it has been analysed again, when and the confidence then and now. The digest lists the Thread as "seen again since the decision"; it is flagged when the new records show a safety-relevant condition. The Overview counts these Threads | The status never changes. The analysis the decision was made on is never overwritten |
| **Seen again after closing** | A new Thread says "Seen again: the same pattern was closed on …, in THR-…", with a button to open it. The closed Thread lists the new one | A closed Thread is never reopened by itself |
| **Waiting too long** | "Waiting 9 days in Under review, for a front-line lead to confirm…" on the Thread page; a row on the Overview; a list in the digest. 7 days, set in `src/config.js` (`waitingTooLongDays`) | No status change, no automatic action |
| **Same pattern as another Thread** | A manager presses "Same pattern as another Thread…" in Decide, picks the other Thread and gives a reason. This Thread closes and points to the other; the other lists it. "Undo join…" puts it back | Nothing is deleted. Only manager permission can join or undo |
| **The status rules pinned down** | (Nothing on screen.) A new test tries every status × every action × every permission kind | |

## How each part works

### Did the decision work?

- **When:** a Thread is in *Decision recorded* or *Outcome review due*.
- **What "Check now" does then** (`src/monitor.js`, `src/lifecycle.js`):
  - New flow records that cross the same trigger (same domain, pattern and location) are listed on the Thread as occasions "found since the decision", in code, and saved before the model runs (so they're kept if the analysis fails).
  - New incident or complaint records near the Thread's times are listed by id.
  - Then the Thread is analysed again, as any open Thread is (founder's decision 2). Every run is kept; the decision records which run it was made on (`based_on_run`), and the Thread page says "Analysed again since the decision", with the confidence then and now.
  - If the new records show a safety-relevant condition, the Thread is flagged (founder's decision 1): at most once per Thread per day, counted in the daily flag cap (3), and listed in the digest too, because its status doesn't show the flag. Past the cap it goes to the digest, marked "over today's flag limit".
- **What's stored:** `later_occasions` on the Thread, plus a history line by Threadline.
- **What's shown:**
  - Decide, "Before and after the decision": occasions before, occasions found since (with dates), and new records nearby.
  - The digest: the Thread is listed as "seen again since the decision", with "safety-relevant condition in the new records" when that's so.
  - The Overview: "Seen again since a decision" counts these Threads.
- **Wording:** "found since the decision", because a late file can bring records dated before the decision.
- **After the Thread closes:** what was found stays, worded in the past tense ("Found after the decision"). New occasions after closing make a new, linked Thread (next part).

### Seen again after closing

- **When:** "Check now" finds a pattern with no open Thread.
- **What happens:** it still makes a new Thread, as before. If a Closed or Not confirmed Thread exists for the same pattern, the new Thread records which one (`follows`), when it closed, and its outcome.
- **The old Thread:** gets a note and a link (`seen_again_after`). It stays Closed.

### Waiting too long

- **Counting:** days since the Thread entered its current status, worked out from its history. Notes and added context don't restart the count; a status change does.
- **After a decision:** the count starts on the outcome review date, so nobody counts as late before it's due.
- **Who acts next:** follows the same table the screen already uses: a manager from Inferred, Flagged, Validated pattern and after the decision; a front-line lead in Under review.

### Same pattern as another Thread

- **The rule:** joining is its own rule, like Reopen, outside the usual status table. Only open Threads in the same domain can be joined, and not into a Thread that is itself joined.
- **The joined Thread:** goes to *Closed* and points to the other one (`joined_into`), keeping the status it had.
- **The other Thread:** lists it (`joined_from`).
- **Later occasions:** "Check now" records later occasions of the joined Thread's pattern on the other Thread, in code. Mixing the two patterns into one model run would be unreliable.
- **Undo join:** puts the joined Thread back to the status it had. Both Threads keep a record of the join and its undo.
- **Reopen:** refused for a joined Thread ("Undo the join instead"), so the two Threads can't get out of step.

## Files

| File | What changed |
| --- | --- |
| `src/lifecycle.js` (new, protected) | Used by "Check now": recording occasions and records in code, finding the earlier closed Thread, which open Thread a joined pattern belongs to |
| `src/threads.js` | The parts the screens need, beside the other status rules: before and after, waiting, joining and its undo. Reopen refuses a joined Thread |
| `src/monitor.js` | Decided Threads and joined patterns are recorded in code; new Threads link to an earlier closed one; the summary has `seenAgain` |
| `src/config.js` | `waitingTooLongDays: 7` |
| `src/signals-lifecycle.js`, `src/signals-lifecycle-text.js` (new, screen files) | The Thread page's parts and the join form; their wording (no drawing, tested) |
| `src/signals-thread.js`, `src/signals-step-decide.js`, `src/signals-page.js`, `src/signals-setup.js`, `src/signals-view-overview.js` | A few lines each: where the new parts appear; the digest's wording; "Check now" passes Threads seen again to the digest |
| `docs/guide-signals.md` | The Help text: "Same pattern twice" and "After a decision" |
| `AGENTS.md` | The new files on the Protected and Allowed lists |
| `tests/lifecycle.test.js`, `tests/lifecycleMonitor.test.js`, `tests/statusTable.test.js`, `tests/signalsLifecycleWords.test.js`, `tests/notifySeenAgain.test.js` (new) | 39 tests. No test from before this branch was changed. Four of this branch's own tests were changed for the founder's decisions 2 and 6 |
| `src/notify.js`, `src/signals-page.js` | The seen-again flag (decision 1) and its line in the digest |

## How it was checked

- `npm test`: 663 of 663 pass.
- `npm run build` and `npm run build:desktop`: both build.
- The same-behaviour check from the tidy-up shows no difference: the four steps send the same prompts and give the same results.
- **"Check now", end to end, with a stand-in model:**
  - a decided Thread gets the update's occasion listed, then is analysed again; the run the decision was made on is kept; the update's records count as safety-relevant;
  - if that analysis fails, what was found is still kept and the file waits for the next check;
  - an undecided Thread is still re-analysed as before;
  - a closed pattern seen again makes a new, linked Thread;
  - a joined pattern's occasion goes to the other Thread, without the model.
- **Threads saved before this change:** every saved Thread in `docs/eval/` was loaded. They show no new parts except "waiting", and the Overview's four counts are unchanged.
- **In a browser:** the Mac app's page was loaded with made-up example Threads (decided and seen again; joined; linked to a closed one). Each part showed as described. As a manager, joining and undoing were both tried. No errors.
- **The web build:** still shows its sample data, with the "Sample data" label.
- **Wording:** all of it passes the same names and behaviour-label check the AI's answers go through.

## Decisions for the founder

Decided on 2026-11-29:

1. **Seen again since the decision, with a safety-relevant condition: flagged.** Otherwise digest and Overview only. (First built as digest only.)
2. **Decided Threads are analysed again.** Confidence and map stay current. The analysis the decision was made on is kept and named on the Thread page. (First built as not analysed again.)
3. **A joined Thread is Closed,** not a new status, so every screen and count that knows the statuses keeps working. It doesn't count as "Closed, with outcome recorded", because it has no outcome.
4. **Joining only within a domain.** Location and pattern can differ, because a manager judges what's the same pattern.
5. **The web build's sample Threads say "Waiting 19 days in Flagged"**, and the number grows in a demo. Kept as is (founder, 2026-11-29).
6. **Found while pinning the status rules** (founder left it to Claude, 2026-11-29):
   - **Doesn't match what I see:** now only in Under review, as the screen offers it (the rules allowed it from Inferred and Flagged too). It moves a Thread to Not confirmed, so it should only follow a manager's request for front-line validation.
   - **Request more information:** left as it is, in every status. It changes nothing but adds a note, and asking after a Thread closed can be useful.
   - Both are written down in `tests/statusTable.test.js`.

## Not sure

- How "found since the decision" reads at a real outcome review. Worth looking at with someone who runs one.
- The 7-day limit for "waiting too long" was picked as a start, not from data.
