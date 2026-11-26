# Stand-ins for the two check functions in the web build

Status: **proposed 2026-11-24; both proposals approved by the founder and built on 2026-11-25**
(branch `web-check-stand-ins`: `web/quote-answers.js`, `web/no-names-check.js`, `vite.config.js`,
`web/sample.css`, `tests/webStandIns.test.js`). The quote check's answers sit in
`keyQuotes()`, which now feeds "In the records' own words" (no longer a Summary tab).

## Why

The web build leaves out the engine. Two small check functions still get in, because screen
code imports them, and the bundler keeps only those functions:

| Function | From | Used by | What for, in the browser |
| --- | --- | --- | --- |
| `quoteProblem(quote, record)` | `src/verify.js` | `src/signalsData.js`, `keyQuotes()` | Shows a quote on the Summary tab only if it really is in its record (anything else is skipped) |
| `peoplesNamesIn(text)` | `src/names.js` | `src/roles.js` (`entryProblem`), via the Roles setup screen and when roles are read | Refuses a role name that looks like a person's name ("Dr. Patel") |

Neither carries the engine's retry wording into `dist/` any more: the web build's copy of
`verify.js` already has labels in place of its messages, and `names.js` has no messages. What
remains is the checking logic itself, plus the patterns in `names.js` for spotting names.

## Proposal 1: quote check, worked out at build time (recommended)

The sample data is fixed when the web build is made, so the answer for every sample quote can
be worked out then, using the real `quoteProblem` in Node. The browser gets only the answers.

- In the web build, `src/verify.js` is swapped (like `storage.js` and `monitor.js` now) for a
  generated module. At build time it runs the real `quoteProblem` on every supporting quote in
  the bundled sample Threads against its record. It then exports a `quoteProblem` that looks up
  each pair (record id and quote): `null` if the real check passed it, otherwise a label.
- A pair that isn't in the table counts as not matching, so a quote is never shown as checked
  when it wasn't.
- What the browser shows doesn't change: the same quotes appear as today, and no checking logic
  ships. A saved test can confirm that the stand-in agrees with the real check on every sample
  quote.
- Cost: about 40 lines in `vite.config.js` / `web/`, and one test. No change to `src/`.

The other way, not recommended: rewrite the matching (normalise the text, then find the quote
in it) in `web/`. It would ship a copy of the logic, which could drift from `verify.js`.

## Proposal 2: names check, by hiding Roles setup in the web build (recommended)

- In the web build, hide "Set up roles…" (with `web/sample.css`, the same way "Check now" is
  hidden), and swap `src/names.js` for a stand-in whose `peoplesNamesIn` returns no names.
- Roles setup needs the setup passcode, and in the browser it saves nothing, so hiding it loses
  little. The role picker ("Acting as") still works from the shipped `data/roles.json`.
- The shipped roles are no longer name-checked in the browser. They're fixed data, checked in
  the Mac app and by the saved tests.
- Cost: a few lines in `vite.config.js`, `web/` and `web/sample.css`. No change to `src/`.

The other way: keep the real `peoplesNamesIn` (20 lines, patterns only, no retry wording) if
Roles setup should stay usable in browser demos. Then nothing changes.

## Either way

- The Mac app is unchanged; it always uses the real `verify.js` and `names.js`.
- `vite.config.js` would add `src/verify.js` and `src/names.js` to its engine list, so the web
  build stops if anything else pulls them in later.
