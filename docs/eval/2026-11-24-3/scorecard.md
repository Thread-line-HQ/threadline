# Threadline Signals scorecard: 2026-11-24

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 5ac8b27
- Numbers by reference: off
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 67% (2 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 67% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 67% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 67% |
| Retries per run | 2.3 |
| Code adjustments per run | 1.0 |
| Step errors | 0 |
| Seconds per run | average 906, slowest 1062 |
| Findings checked against their source | 36 of 36 verified (0 removed as unverified; 3 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 22 of 22 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 29 of 29 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | 4 asked about on a retry (4 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |

**Failed hard checks**
- Run 1: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
