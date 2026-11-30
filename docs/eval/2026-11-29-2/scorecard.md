# Threadline Signals scorecard: 2026-11-29

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): bfc0658
- Numbers by reference: off
- Code-built review card: on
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
| Retries per run | 0.0 |
| Code adjustments per run | 3.3 |
| Step errors | 0 |
| Seconds per run | average 436, slowest 486 |
| Findings checked against their source | 24 of 24 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 17 of 17 verified (0 removed as unverified; 1 trust labels corrected) |
| Map nodes checked against their records | 30 of 30 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 32 of 32 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 1 role in 1 of 3 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pattern statement: states a cause ("resulting in"): Records suggest that between 3:00 and 6:00 pm on September 20, 2026, bed occupancy remained high while room-to-physician time exceeded 45 minutes, resulting in long waits after rooming and a lack of monitored beds for CTAS 1 or 2 arrivals.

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
| Citation agreement | 100% |
| Leading option agreement | 33% |
| Retries per run | 1.0 |
| Code adjustments per run | 5.3 |
| Step errors | 0 |
| Seconds per run | average 658, slowest 779 |
| Findings checked against their source | 33 of 34 verified (1 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 14 of 14 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 30 of 30 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 29 of 29 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 5 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | 2 on a first answer; 1 removed or replaced after the retry |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Removed or replaced as unverified**
- Run 2: HC-CMP-4475: the finding says "Waits after rooming over 60 minutes", but its quote gives 15 minutes ("Patient feedback (compliment): was seen by a physician about 15 minutes after being placed in an exam room and felt well cared for."). Cite a record whose figure fits the finding, or list this one under evidence_that_does_not_fit.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, patients were roomed while physician pace slowed, leading to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 1, what appears to happen: states a cause ("leading to"): During these periods, patients were roomed while physician pace slowed, leading to long waits after rooming.
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace was slow, leading to long waits after rooming.
- Run 2, what appears to happen: states a cause ("leading to"): With bed occupancy above 90%, physicians were unable to keep up with the flow of patients being roomed, leading to long waits after rooming.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace was slow, leading to long waits after rooming.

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
| Code adjustments per run | 2.7 |
| Step errors | 0 |
| Seconds per run | average 621, slowest 673 |
| Findings checked against their source | 31 of 31 verified (0 removed as unverified; 3 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 3 runs |
| Analysis claims checked against their records | 12 of 12 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 26 of 26 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 3 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 3 sentences in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 1 passage in 1 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("resulting in"): Records suggest that between 07:00 and 11:00, there was a backlog of active permits per inspector, resulting in a delay in inspections and a potential increase in safety risks.
- Run 1, situation: states a cause ("leading to"): Between 07:00 and 11:00, there was a significant backlog of active permits per inspector, leading to a delay in inspections.
- Run 1, what appears to happen: states a cause ("as a result of"): As a result of the backlog, some crews may have started work before receiving zero-energy verification, potentially increasing safety risks.
- Run 2, what appears to happen: "contractors began" from 1 record
