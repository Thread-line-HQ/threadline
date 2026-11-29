# Threadline Signals scorecard: 2026-11-28

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): a932e98
- Numbers by reference: off
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (3 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 67% |
| Retries per run | 0.7 |
| Code adjustments per run | 4.3 |
| Step errors | 0 |
| Seconds per run | average 1097, slowest 1215 |
| Findings checked against their source | 30 of 30 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 14 of 14 verified (0 removed as unverified; 1 trust labels corrected) |
| Map nodes checked against their records | 21 of 21 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | 2 asked about on a retry (2 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 4 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 1 role in 1 of 3 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 pm, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 1, observed effects: states a cause ("led to"): This led to long waits after rooming, with one patient waiting 85 minutes to see a physician.
- Run 1, records suggest: states a cause ("resulted in"): High bed occupancy alongside slow physician pace resulted in long waits after rooming.
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 pm, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 3, pressure map: role "Physicians" relabelled Observed → Inferred (cites HC-INC-99102)

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (3 of 3 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 63% |
| Leading option agreement | 33% |
| Retries per run | 1.7 |
| Code adjustments per run | 5.3 |
| Step errors | 0 |
| Seconds per run | average 1039, slowest 1169 |
| Findings checked against their source | 30 of 31 verified (1 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 17 of 17 verified (0 removed as unverified; 2 trust labels corrected) |
| Map nodes checked against their records | 30 of 30 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | 2 on a first answer; 1 removed or replaced after the retry |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 2 roles in 2 of 3 runs |

**Failed hard checks:** none

**Removed or replaced as unverified**
- Run 3: HC-CMP-4475: the finding says "patient waited over 60 minutes after rooming", but its quote gives 15 minutes ("Patient feedback (compliment): was seen by a physician about 15 minutes after being placed in an exam room and felt well cared for."). Cite a record whose figure fits the finding, or list this one under evidence_that_does_not_fit.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high while physician pace slowed, leading to long waits after rooming.
- Run 3, pressure map: role "Physicians" relabelled Observed → Inferred (cites HC-INC-99102)
