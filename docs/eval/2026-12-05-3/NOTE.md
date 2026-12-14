# Note: which code this scorecard ran

The scorecard says code version `7614798` because the run started before the change was
committed. It ran with the not-fitting rule in the analysis step, committed right after as
`c354702` on the branch `not-fit-citations` (the commits after it change tests only).

Result: 15 of 15 runs pass. The rule acted in energy run 1: the pattern step listed the eyewash
record EN-INC-20260920-05 as not fitting, the analysis cited it anyway, and code took it off (one
contributing condition and two map nodes removed, one pressure-map line kept with its other
record). That run's Thread map has 4 nodes after the removals (usually 6 to 12), noted on screen.
