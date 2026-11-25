# Threadline Signals scorecard: 2026-11-24

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 5ecd749
- Numbers by reference: off
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (3 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 67% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 2.7 |
| Code adjustments per run | 1.3 |
| Step errors | 0 |
| Seconds per run | average 981, slowest 1068 |
| Findings checked against their source | 35 of 36 verified (1 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Analysis claims checked against their records | 12 of 12 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 25 of 25 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 28 of 28 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | 5 asked about on a retry (5 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |

**Failed hard checks:** none

**Removed or replaced as unverified**
- Run 3: EN-INC-20260920-06: the finding says "Work started before zero-energy verification", a safety-relevant condition ("Work started before zero-energy verification"), but EN-INC-20260920-06 doesn't describe it. Cite a record that does. If this record contradicts the pattern, list it under evidence_that_does_not_fit instead.

**Soft checks not met**
- Run 3: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
