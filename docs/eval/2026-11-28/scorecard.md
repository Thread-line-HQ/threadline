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
| Retries per run | 0.3 |
| Code adjustments per run | 4.3 |
| Step errors | 0 |
| Seconds per run | average 897, slowest 1071 |
| Findings checked against their source | 25 of 25 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 26 of 26 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 6 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 PM on September 20, 2026, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 1, what appears to happen: states a cause ("leading to"): As the waiting room count increased, the time between rooming and physician assessment also increased, leading to long waits after rooming.
- Run 2, pattern statement: states a cause ("causing"): Records suggest that between 3:00 and 6:00 p.m., bed occupancy was high and physician pace slowed, causing long waits after rooming.
- Run 2, card, noticed: states a cause ("causing"): Threadline noticed that between 3:00 and 6:00 p.m., bed occupancy was high and physician pace slowed, causing long waits after rooming.
- Run 3, what appears to happen: states a cause ("leading to"): Despite the high bed occupancy, patients continued to be roomed, leading to extended wait times after rooming.
- Run 3, observed effects: states a cause ("due to"): One patient expressed frustration due to an 85-minute wait after being placed in an exam room.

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
| Leading option agreement | 100% |
| Retries per run | 0.3 |
| Code adjustments per run | 8.0 |
| Step errors | 0 |
| Seconds per run | average 996, slowest 1129 |
| Findings checked against their source | 35 of 35 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 1 trust labels corrected) |
| Map nodes checked against their records | 23 of 23 verified (0 removed as unverified; 8 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 29 of 29 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 3 sentences in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 1 role in 1 of 3 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pressure map: role "Physicians" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and room-to-physician time was above 45 minutes, leading to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 3, what appears to happen: states a cause ("led to"): This led to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 3, card, why it may matter: states a cause ("led to"): This led to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
