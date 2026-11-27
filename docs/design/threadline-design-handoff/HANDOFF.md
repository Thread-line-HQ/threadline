# Threadline design update: handoff for the Mac app

*November 27, 2026. Prepared from the concept walkthrough (https://claude.ai/artifact/EYiM2PU6P8EbUE4dJAubY2), which the founder approved. "Threadline" is a working name; a naming decision is due the week of November 30.*

## What this is

The concept walkthrough settled a new look and three new behaviours. This handoff carries them into the real app (the repo `Thread-line-HQ/threadline`: Signals and Trace screens in vanilla JS, web build and Tauri Mac app).

- **The walkthrough is the visual reference.** Open `reference/index.html` in a browser to see every screen in light and dark, at laptop and phone widths.
- **The reference code shows how; it is not to be pasted in.** Bring the look and behaviour into the app's own files and patterns.
- **The engine is out of scope.** Nothing here changes the engine, prompts, tests or eval data.

## Ground rules

1. Follow `AGENTS.md`. Engine, prompts, tests and eval data are protected. This work touches screens and styles only. If a step seems to need a protected file, stop and ask the founder.
2. **One phase per branch and pull request.** All saved tests must pass, and the founder checks the Mac app (`npm run build` in `desktop/`) before anything merges.
3. Show only real data from the app's saved runs and records. Never invent a number for a label, badge or progress step.
4. **Copy rules:**
   - No em dashes.
   - Use plain, professional labels with no slogans:
     - "Needs your review", not "Your move".
     - "Input requested".
     - "All fields are editable".
     - "Generated from the Thread record".
   - Keep the functional labels: the source labels (Threadline's draft, From the records, Checked by code, From people), and locked controls for roles that can't act.
5. Colour is never the only signal; every colour has a label beside it.
6. **The phone layout keeps working.** The app already has a phone layout at 760px and below.

## Phase 1: Look and feel (styles and shared components)

**Colour tokens** (light, dark):

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | #f5f5f7 | #000000 | Page ground |
| `--surface` | #ffffff | #1c1c1e | Cards, app window |
| `--raised` | #fbfbfd | #242426 | Grouped lists, sidebar |
| `--ink` | #1d1d1f | #f5f5f7 | Text |
| `--muted` | #6e6e73 | #a1a1a6 | Secondary text |
| `--line` | #d9d9de | #3a3a3c | Hairlines |
| `--fill` | #f0f0f3 | #2c2c2e | Quiet buttons, hover |
| `--blue` / `--blue-tint` | #0071e3 / #e8f1fd | #2997ff / #0f2a47 | Needs your review, links, current item |
| `--red` / `--red-tint` | #c8492b / #fdeee9 | #e07a62 / #3a1a12 | Getting worse, dig into it now |
| `--amber` / `--amber-tint` | #9a5a12 / #fdf3e3 | #d4a252 / #3a2a10 | Keep monitoring, flags |
| `--green` / `--green-tint` | #4f7a5c / #eef3ef | #8db59a / #1b261f | Normal for us, done (muted sage, never bright) |

- **Important for the Mac app:** the walkthrough uses CSS `light-dark()`, which needs Safari 17.5 or later (macOS 14.5+). Tauri uses the system's Safari engine, so define dark values in a `@media (prefers-color-scheme: dark)` block instead, unless the minimum macOS is known to be 14.5+.
- **Type:** system font first (`-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "Segoe UI", Roboto, sans-serif`); four sizes; titles 26 to 36px with line-height 1.08 and tracking -0.02em; body 16px; nothing below 13px; labels in sentence case; tabular numbers in figures.
- **Shape and depth:** radius 20px for the app window, 14 to 16px for cards and groups, 99px for chips. Shadow `0 1px 2px rgb(0 0 0/.04), 0 8px 24px rgb(0 0 0/.06)`. Frosted top bar with `backdrop-filter: saturate(180%) blur(20px)`.
- **Motion:** ease `cubic-bezier(.2,.8,.2,1)`, 150 to 400ms. New content rises 10px with a 45ms stagger. Changing screens is a light 260ms fade with a 14px slide. **Do not use the View Transitions API**: it was choppy on iPhone with tall pages. Turn all motion off under `prefers-reduced-motion`.
- **Components** (see `reference/src/styles.css` and `reference/src/app.js`):
  - Chips, source labels and segmented controls.
  - Grouped lists, and buttons (primary, quiet, pressed).
  - A step row for views with several steps, keeping the current step scrolled into view.
  - Focus rings (3px, 45% blue).
- **Traffic-light colour code** for themes and patterns: Dig into it now = red; Keep monitoring = amber; Normal for us = sage green; Not a real issue = grey. Choice buttons carry a coloured dot, so they double as the legend.
- **Charts** (`drawChart` and `tangents` in `reference/src/app.js`):
  - Smooth monotone curves with a soft fill under the line.
  - Test cycles as shaded bands.
  - A labelled baseline median and aim, and one highlighted latest value.
  - Weekly counts as zero-based bars.
  - Every trend states what it counts and where from (for example "Patients per month · ED tracking board").
  - The reporting rate (for example "Up 15% · last 3 months vs the 9 before") is shown separately from the problem itself.
- **Copy sweep:** replace "Your move" everywhere (the Thread page's blue shading) with "Needs your review"; remove slogans.

## Phase 2: Desktop app frame (sidebar)

- At 1100px and wider, a slim sidebar sits inside the app window, like Mail or Notes. Narrower windows and phones keep today's layout.
- **Contents, mapped onto the app's real views** (the Mac session confirms the mapping):
  - the site or program name (a static label while there is one site; a switcher later);
  - Signals views: Overview, Threads (badge = Threads needing review), Activity, Help;
  - Trace, which is real in the app and so not greyed out;
  - Setup and settings, if any, pinned to the bottom.
- **Behaviour:**
  - It stays in view as you scroll: `position: sticky` with a height based on the viewport, so the bottom item never falls off screen.
  - The current item has `aria-current="page"`, and the sidebar is a `<nav aria-label="App">`.
  - If there is a switcher, it closes on an outside click, on Escape and on navigation, and toggles without redrawing the screen.
  - The window's title bar shows the current place and the Search button, and doesn't repeat the program name the sidebar already shows.

## Phase 3: Quick search (⌘K)

- A Search button in the app's title bar, plus ⌘K on Mac and Ctrl+K elsewhere (check `metaKey` on Mac and `ctrlKey` elsewhere; ignore key events with no `key`), opens a command bar.
- **It indexes** the app's views, the Threads, the alerts and the records cited by Threads. It reads only; nothing is created.
- **Behaviour:**
  - Arrow keys move the selection, Enter opens it, and Escape or a backdrop click closes it.
  - Focus returns to the opener on close, and moves to the new view's heading after a result opens.
  - The body scroll lock is released on every way out.
  - Tab stays in the box.
  - Clicking inside the panel never steals focus from the box (`preventDefault` on mousedown except for the input and Cancel).
- **Accessibility:**
  - The input is a combobox with `aria-controls`, `aria-autocomplete="list"`, `aria-label` and `aria-activedescendant`. Remove `aria-activedescendant` when there are no results.
  - Results are `role="option"` with `aria-selected`, and hovering updates the active option.
- **Results:**
  - Ranking: label starts with the query, then label contains it, then the secondary text contains it.
  - At most 12 results, with no duplicates.
  - With no results, show a helpful line, for example "Try a screen name, a Thread or a record number such as R-2."
- **Phone:** full screen, with a visible Cancel button in place of the Esc hint, and a 40px minimum touch target on the Search button.

## Phase 4: Showing the checking happen

- The first time a Thread is opened, show a short sequence of three steps over about 1.5 seconds, then reveal the claims with their source labels. Keep a one-line summary under the title afterwards.
- **Use the engine's real check results from the saved run, not stand-ins.** For example: "Read N records" / "Checking quotes and numbers against the sources" / "N findings checked · M removed as unverified". The app already saves what was checked and what was removed; show those numbers.
- **Behaviour:**
  - It plays once per Thread; afterwards the summary shows straight away.
  - A Skip button finishes it at once and moves focus to the summary.
  - A redraw mid-sequence resumes, not restarts.
  - Under reduced motion, show the summary straight away.
  - Steps are announced through a polite live region.
  - A finished step shows a tick icon, not a filled circle.

## Later (not this handoff)

These are the part B screens from `claude/threadline-workflow-design.md`, in the order agreed (planning mode with calibration first). Discovery conversations may reorder them. Their walkthrough versions are in the reference for when that work starts:
- planning mode with live calibration checks;
- the baseline review;
- the records panel beside claims;
- the dashboard preview;
- the takeaway record and export.

## Lessons from the walkthrough (avoid repeating these)

- **Style-name clashes happened twice:** a chart class named like the title bar, and a search label named like a checks row. Give new classes a prefix (for example `tl-`) and check that new names don't collide with existing ones.
- A component's `display` rule can override the `hidden` attribute. Add `[hidden]{display:none!important}`.
- Playwright won't click an element with `aria-disabled`; pass `force=True` in tests that check a disabled control.
- **Count what the label says.** A "Threads" badge counts Threads, not alerts.
- On a phone every overlay needs a visible way out.
- Labels must never imply a finished product that doesn't exist.

## How to check each phase

- All saved tests pass, and both builds pass (web and `desktop/`).
- Screenshots at 390, 1100 and 1440px, in light and dark, of Overview, a Thread and Trace.
- No sideways scrolling at any width, and nothing below 13px.
- Keyboard-only run of the phase's new behaviour, plus a reduced-motion run.
- The founder walks through it in the Mac app before merge.
