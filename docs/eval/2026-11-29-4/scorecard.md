# Threadline Signals scorecard: 2026-11-29

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 64f8651
- Numbers by reference: off
- Code-built review card: off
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
| Leading option agreement | 33% |
| Retries per run | 0.0 |
| Code adjustments per run | 6.3 |
| Step errors | 0 |
| Seconds per run | average 492, slowest 531 |
| Findings checked against their source | 24 of 24 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 16 of 16 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 27 of 27 verified (0 removed as unverified; 3 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 33 of 33 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 8 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("resulting in"): Records suggest that between 3:00 and 6:00 PM, bed occupancy was high and physician response times were slow, resulting in long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 1, what appears to happen: states a cause ("as a result"): As a result, patients experienced long waits after being placed in exam rooms, and there was no monitored bed available for a CTAS 1 or 2 arrival.
- Run 1, observed effects: states a cause ("led to"): This led to patient frustration and a potential delay in critical care.
- Run 1, card, why it may matter: states a cause ("as a result"): As a result, patients experienced long waits after being placed in exam rooms, and there was no monitored bed available for a CTAS 1 or 2 arrival.
- Run 2, observed effects: states a cause ("due to"): Patients express frustration due to long waits, and there may be challenges in accommodating critical arrivals due to a lack of monitored beds.
- Run 2, card, why it may matter: states a cause ("due to"): Patients express frustration due to long waits, and there may be challenges in accommodating critical arrivals.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that while bed occupancy remained high, physician pace slowed, leading to long waits after rooming.
- Run 3, observed effects: states a cause ("leading to"): Patients experienced long waits after being roomed, leading to frustration.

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
| Citation agreement | 58% |
| Leading option agreement | 67% |
| Retries per run | 0.7 |
| Code adjustments per run | 5.3 |
| Step errors | 0 |
| Seconds per run | average 561, slowest 579 |
| Findings checked against their source | 31 of 31 verified (0 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 13 of 13 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 27 of 27 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 29 of 29 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 4 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace slowed, leading to long waits after rooming.
- Run 3, what appears to happen: states a cause ("leading to"): As bed occupancy remained high, physician pace slowed, leading to long waits after rooming.
- Run 3, card, why it may matter: states a cause ("leading to"): As bed occupancy remained high, physician pace slowed, leading to long waits after rooming.
