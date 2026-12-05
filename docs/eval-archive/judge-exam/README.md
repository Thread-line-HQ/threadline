# The judge exam (results only)

A test of whether a model, reading one finding beside the record it cites, can say correctly
whether the record supports it (the pattern check's question), on known answers: 24 to 26 cases,
and a whole-run mode rebuilt from saved runs. Built on 2026-12-04 to decide whether to trust a
model as a judge before it could change anything.

The exam, its cases (`data/eval/judge-exam.json`, a draft never signed off) and the pattern
check were never merged. Their branches (`pattern-checker`, `judge-exam`) were deleted on
2026-12-05 by the founder's decision, keeping only these reports. In them, `docs/eval/2026-12-04`
(Command R runs) is `docs/eval-archive/2026-12-04-command-r`, and `docs/eval/2026-12-04-2` is
`docs/eval-archive/2026-12-04-2`.

In short: as a judge, Command R raised many false alarms and missed the good-catch record;
Qwen3 8B caught it but, given a second question, raised many false alarms too. The good-catch
problem was solved in code instead (#28).
