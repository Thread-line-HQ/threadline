# Note on the code version

The scorecard says code `a932e98`, but this run used the uncommitted change to
`src/prompts/pattern.js` (multi-window confidence, issue 14), committed afterwards as `4ee65b6`
on branch `i-am-m-e-confidence-consistency`. Runs `2026-11-28` and `2026-11-28-2` ran at the same
time in the same worktree, so they shared the model and were slower than usual.
