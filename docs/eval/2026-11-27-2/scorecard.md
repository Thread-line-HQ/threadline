# Threadline Signals scorecard: 2026-11-27

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 668c58c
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
| Code adjustments per run | 6.0 |
| Step errors | 0 |
| Seconds per run | average 533, slowest 689 |
| Findings checked against their source | 21 of 21 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 17 of 17 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 30 of 30 verified (0 removed as unverified; 7 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 3 of 3 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("resulting in"): Records suggest that between 2026-09-20T15:00 and 2026-09-20T18:00, bed occupancy remained high and room-to-physician time exceeded 45 minutes, resulting in long waits after rooming.

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 67% (2 of 3 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 67% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 67% |
| Retries per run | 1.3 |
| Code adjustments per run | 8.3 |
| Step errors | 0 |
| Seconds per run | average 626, slowest 690 |
| Findings checked against their source | 33 of 34 verified (1 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 13 of 13 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 22 of 22 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 28 of 28 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | 2 asked about on a retry (2 fixed; 0 left as the model wrote them) |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | 1 of 3 runs: run 3 (Low; the records support Medium) |
| States a cause as fact (flagged, kept as written) | 9 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | 2 on a first answer; 1 removed or replaced after the retry |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks**
- Run 3: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium

**Removed or replaced as unverified**
- Run 1: HC-CMP-4475: the finding says "Waits after rooming over 60 minutes", but its quote gives 15 minutes ("Patient feedback (compliment): was seen by a physician about 15 minutes after being placed in an exam room and felt well cared for."). Cite a record whose figure fits the finding, or list this one under evidence_that_does_not_fit.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 1, what appears to happen: states a cause ("led to"): This led to long waits after rooming.
- Run 1, card, why it may matter: states a cause ("led to"): This led to long waits after rooming.
- Run 2, pattern statement: states a cause ("causing"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace slowed, causing long waits after rooming.
- Run 2, what appears to happen: states a cause ("caused"): This caused long waits after rooming.
- Run 2, card, noticed: states a cause ("causing"): Threadline noticed that on 2026-09-20 and 2026-09-22, bed occupancy was high and physician pace slowed, causing long waits after rooming.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 3, what appears to happen: states a cause ("leading to"): Despite high bed occupancy, physician pace slowed, leading to long waits after rooming.
- Run 3, card, why it may matter: states a cause ("leading to"): Despite high bed occupancy, physician pace slowed, leading to long waits after rooming.

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (3 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 67% |
| Retries per run | 1.0 |
| Code adjustments per run | 5.3 |
| Step errors | 0 |
| Seconds per run | average 664, slowest 841 |
| Findings checked against their source | 28 of 28 verified (0 removed as unverified; 3 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 1 of 3 runs |
| Analysis claims checked against their records | 14 of 14 verified (0 removed as unverified; 1 trust labels corrected) |
| Map nodes checked against their records | 28 of 28 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 32 of 32 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 7 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 2 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | 1 role in 1 of 3 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that, as the number of active permits per inspector rose above 6, the mean inspection wait time increased, leading to a backlog of permits awaiting inspection.
- Run 1, situation: states a cause ("leading to"): At Synthetic Site B, the number of active permits per inspector rose above 6, leading to a backlog of permits awaiting inspection.
- Run 1, records suggest: states a cause ("due to"): Some work begins on isolated equipment before zero-energy verification, due to permit backlog
- Run 1, what appears to happen: "contractors began" from 1 record
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that between 07:00 and 11:00 on 20 September 2026, inspectors at Synthetic Site B were covering more than 6 permits each, leading to a backlog of active permits and an increase in mean inspection wait times.
- Run 2, what appears to happen: states a cause ("as a result of", "leading to"): As a result of the backlog, mean inspection wait times increased, leading to a delay in zero-energy verification for some work crews.
- Run 2, pressure map: role "Work crews" relabelled Observed → Inferred (cites EN-NM-20260920-01)
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that between 07:00 and 11:00 on 2026-09-20, while the number of active permits remained high, the number of inspectors on duty was insufficient to prevent a backlog, leading to delays in zero-energy verification and potentially unsafe work conditions.
- Run 3, situation: states a cause ("led to"): This led to a backlog of inspections and a significant delay in zero-energy verification.
- Run 3, what appears to happen: "crews began" from 1 record
