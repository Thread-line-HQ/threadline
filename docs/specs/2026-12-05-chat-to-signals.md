# From a conversation to Signals: bringing data in and watching a pattern

**Status (2026-12-05):** proposed, for the founder's review. Nothing here is built. It follows the
review of 2026-12-05 (a test with public spreadsheets): a conversation found patterns, but there
was no way to take them to Signals, and Signals could not have read the files anyway.

## The problem, in short

- **Today the link is one way.** A Thread can open its records in a conversation ("Discuss in a
  conversation"). A conversation can't send anything to Signals.
- **Signals can't read what people bring.** It reads CSV or JSON record files with `source_id`,
  `source_type`, `timestamp`, `location` and `domain` on every row, and only the metrics the
  domain's triggers name. People bring spreadsheets with their own column names.
- **Each domain has one trigger, and the customer can't add one.** The code already loops over a
  list of triggers (`findTriggeredWindows`, `src/records.js`), but triggers are a *shipped* field:
  `mergePackagedRules` (`src/storage.js`) replaces them from the packaged file on every start, so a
  trigger the customer added would be lost.
- **A conversation can't find trends in a large file.** The model sees the passages that best match
  the question (16,000 characters): 0.3% of a 7 MB log in the test. Signals checks every row in
  code. So a pattern a conversation *suggests* should be *checked* by Signals, never copied in.

## The idea: the conversation suggests, Signals checks

One rule keeps it honest: **nothing the model wrote becomes a Thread.** A conversation can suggest
what to watch; Signals turns that into a trigger, runs it in code over every row, and Threads come
only from rows that cross it, through the usual analysis and checks.

### What a person sees

1. **"Watch in Signals" on a source card** (Sources, for a spreadsheet or CSV marked Observed).
   It opens a short form, filled in by code from the file:
   - *When:* the date and time columns (one, or a date column plus a time column).
   - *Where:* the location column (e.g. "Facility").
   - *What to watch:* a number column (e.g. "Wait (Min)"), a comparison and a value, and a name for
     the pattern ("ER waits above 240 minutes"). The value starts at the column's 90th percentile,
     worked out in code, with the column's range shown so the number means something.
   - A preview: the first rows as Signals will read them, and "N of M rows cross this today".
   Confirming writes a record file into the incoming folder and saves the trigger, then runs
   Check now. The conversation shows "Watching in Signals: ER waits above 240 minutes · 3 Threads ›".
2. **"Watch this in Signals" under a pattern in an answer.** When an answer's claim cites rows of
   a spreadsheet, the same form opens with the cited column and location chosen. The model's
   wording is never used as the trigger: the person picks the column and the value.
3. **Back links both ways.** A Thread that came from such a trigger says "Watched since a
   conversation: <title> ›" (the existing Trace link). The conversation lists the Threads its
   trigger produced. "Discuss in a conversation" keeps working as today.
4. **Triggers you added** appear in the House rules dialog, under the shipped ones, where they can
   be renamed, changed or removed. Shipped triggers stay read-only.

### What never happens

- A Thread made from the model's words, or from a sample of the rows.
- A trigger saved without the person confirming the column, the value and the name.
- Records from the person's files committed to the repository (they live in the app's data folder).
- Changes to the safety rules: safety-relevant conditions stay shipped and code-checked.

## How it would work

| Part | Where | Notes |
| --- | --- | --- |
| Column mapping and the record file | New `src/import.js` (engine, so protected) | Pure functions: guess the columns, build records (`source_id` from file and row, `source_type` = a per-domain `"<domain> flow"` kind, ISO timestamps from the spreadsheet dates fixed in this branch), percentile suggestion. Tested with synthetic spreadsheets |
| Size | `import.js` | Only the mapped columns are written, which keeps a 7 MB sheet well under the 10 MB record-file limit. Over the limit: split by month, said in the form |
| Customer triggers | `src/storage.js` | A new customer field, `user_triggers`, kept by `mergePackagedRules` (like `user_overrides`); `findTriggeredWindows` reads shipped triggers plus `user_triggers`. Each run records which trigger fired (shipped or the customer's) |
| The form | `src/chat/` (new `watch.js`), the Sources card, the answer claim | Uses the existing source card and claim badges |
| Thread ↔ conversation links | `src/chat/signals-link.js`, `src/signals-trace.js` | The conversation id is saved with the customer trigger, so Threads it produces link back |
| Analysis | unchanged | Once records cross a trigger, the four Signals steps and their checks run as they do for the shipped triggers |

## Decisions for the founder

1. **The suggested value:** the column's 90th percentile (recommended), or a value the person
   always types?
2. **Who may add a trigger:** any role, or manager permission only (recommended: manager, like
   joining Threads)?
3. **Customer triggers and the eval:** they're per install, so they never enter the scorecards.
   Is that right, or should a benchmark pack cover one customer trigger?
4. **Text records:** v1 brings in number columns only. Incident or complaint text from spreadsheets
   (the qualitative side of a Thread) would come in a second step.

## Phases

1. **Bring data in and add triggers** (the form from a source card, `user_triggers`, links back).
   Usable on its own.
2. **"Watch this in Signals" from an answer** (prefilled from the cited rows).
3. **Text records**, if decision 4 says so.
