# Threadline Signals scorecard: 2026-11-27

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): a7fd255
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
| Retries per run | 0.0 |
| Code adjustments per run | 6.7 |
| Step errors | 0 |
| Seconds per run | average 491, slowest 579 |
| Findings checked against their source | 27 of 27 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 17 of 17 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 27 of 27 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 32 of 32 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 9 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 PM, bed occupancy was high and physician pace slowed, leading to long waits after rooming.
- Run 1, what appears to happen: states a cause ("as a result"): As a result, patients waited longer after being placed in an exam room.
- Run 1, card, why it may matter: states a cause ("as a result"): As a result, patients waited longer after being placed in an exam room.
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 pm, rooming continued while physician pace slowed, leading to high bed occupancy and long waits after rooming.
- Run 2, what appears to happen: states a cause ("leading to"): As the physician pace slowed, rooming continued, leading to high bed occupancy and long waits after rooming.
- Run 2, card, why it may matter: states a cause ("led to"): This led to high bed occupancy and long waits after rooming.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that rooming patients continued while physician pace slowed, leading to high bed occupancy and long waits after rooming.
- Run 3, situation: states a cause ("leading to"): The records suggest that rooming patients continued while physician pace slowed, leading to high bed occupancy and long waits after rooming.
- Run 3, observed effects: states a cause ("resulted in"): The increased room-to-physician time resulted in high bed occupancy and long waits for patients after being placed in an exam room.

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
| Leading option agreement | 67% |
| Retries per run | 1.3 |
| Code adjustments per run | 6.0 |
| Step errors | 0 |
| Seconds per run | average 993, slowest 1412 |
| Findings checked against their source | 38 of 38 verified (0 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 14 of 14 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 34 of 34 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 29 of 29 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | 2 on a first answer; 0 removed or replaced after the retry |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace slowed, leading to long waits after rooming.
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace was slow, leading to long waits after rooming.
