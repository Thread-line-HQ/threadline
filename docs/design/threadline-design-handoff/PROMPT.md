# Prompt for the Mac Claude Code session

Copy everything below the line into Claude Code in `~/Projects/threadline` after placing this folder at `docs/design/threadline-design-handoff/`.

---

We're bringing the approved design from the concept walkthrough into the real app. The handoff is in `docs/design/threadline-design-handoff/`:
- `HANDOFF.md` is the brief.
- `reference/index.html` is the walkthrough to open in a browser.
- `reference/src/` is the walkthrough's code, for reference only. Don't paste it in.

Please:
1. Start from an up-to-date `main`. Read `AGENTS.md`, `docs/STATUS.md` and `HANDOFF.md`. Open `reference/index.html` and look at it at laptop and phone widths, in light and dark.
2. Work on **Phase 1 only** (look and feel) on a new branch, `design/phase-1-look`. Before changing anything, give me a short plan: which files you'll change, how the walkthrough's tokens and components map onto the app's existing styles and screens, and anything in the handoff that doesn't fit the app as it is. Wait for my OK.
3. Keep to screens and styles. Don't touch the engine, prompts, tests or eval data; if something seems to need that, stop and ask me. Prefix new style names (for example `tl-`) to avoid clashes, and check for collisions with existing class names.
4. Check that the colours work in the Tauri app on my macOS version (`light-dark()` needs macOS 14.5+; use a `prefers-color-scheme` fallback if needed).
5. When it's done, run all saved tests and both builds. Take screenshots at 390, 1100 and 1440px in light and dark of Overview, a Thread and Trace. Then build the Mac app (`npm run build` in `desktop/`) so I can walk through it, and open a pull request. Don't merge until I've said so.
6. Update `docs/STATUS.md` with what changed, if there are no erros/issues.

We'll do Phases 2 to 4 (sidebar, quick search, showing the checking) one at a time afterwards, the same way.
