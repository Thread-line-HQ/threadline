# Threadline Signals scorecard: 2026-11-26

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 4e8e68c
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
| Leading option agreement | 100% |
| Retries per run | 0.7 |
| Code adjustments per run | 3.3 |
| Step errors | 0 |
| Seconds per run | average 589, slowest 775 |
| Findings checked against their source | 27 of 27 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 16 of 16 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 27 of 27 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 3 sentences in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("causing"): Records suggest that, when bed occupancy is high and physicians are slow to see patients, rooming continues, causing long waits after rooming and a lack of monitored beds for high-acuity patients.
- Run 1, what appears to happen: states a cause ("leading to"): Despite the slow pace, patients continue to be roomed, leading to long waits after rooming.
- Run 1, card, noticed: states a cause ("causing"): Threadline noticed that, when bed occupancy is high and physicians are slow, rooming continues, causing long waits and a lack of monitored beds.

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
| Citation agreement | 93% |
| Leading option agreement | 67% |
| Retries per run | 0.7 |
| Code adjustments per run | 8.0 |
| Step errors | 0 |
| Seconds per run | average 487, slowest 580 |
| Findings checked against their source | 31 of 31 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 13 of 13 verified (0 removed as unverified; 1 trust labels corrected) |
| Map nodes checked against their records | 18 of 18 verified (0 removed as unverified; 5 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 9 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 1 role in 1 of 3 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that when bed occupancy is high and physicians are slow to see patients, rooming continues, leading to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 1, what appears to happen: states a cause ("leading to"): Despite the slowdown, rooming continues, leading to a backlog of patients waiting to see the physicians.
- Run 1, what appears to happen: states a cause ("results in"): This results in long waits after rooming and a lack of monitored beds for critical patients.
- Run 1, observed effects: states a cause ("due to"): Patients express frustration due to the extended wait times, and there may be concerns about the availability of monitored beds for high-acuity patients.
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that when bed occupancy is high and physicians are slow to see patients, rooming continues, leading to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 2, what appears to happen: states a cause ("leads to"): This leads to long waits after rooming and may result in no monitored bed for a CTAS 1 or 2 arrival.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that when bed occupancy is high and physicians are slow to see patients, rooming continues, leading to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 3, what appears to happen: states a cause ("leads to"): This leads to long waits after rooming and a lack of monitored beds for critical patients.
- Run 3, observed effects: states a cause ("due to"): Patients experience frustration due to extended waits, and critical patients may not receive the necessary level of monitoring.
- Run 3, pressure map: role "Physicians" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 1: pattern_text_mentions_second_window: Describes the first window only
- Run 2: pattern_text_mentions_second_window: Describes the first window only
- Run 3: pattern_text_mentions_second_window: Describes the first window only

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
| Code adjustments per run | 6.3 |
| Step errors | 0 |
| Seconds per run | average 707, slowest 742 |
| Findings checked against their source | 36 of 36 verified (0 removed as unverified; 3 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 13 of 13 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 29 of 29 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 6 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 1 passage in 1 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that between 07:00 and 11:00 on 2026-09-20, the number of active permits per inspector exceeded 6, and the mean inspection wait time exceeded 60 minutes, leading to work starting before zero-energy verification and inspectors covering more than 6 permits.
- Run 2, situation: states a cause ("led to"): This led to a significant delay in inspection wait times, with the mean wait exceeding 60 minutes.
- Run 2, what appears to happen: states a cause ("as a result of"): As a result of the backlog and long wait times, some contractor crews began work before receiving zero-energy verification.
- Run 2, what appears to happen: "crews began" from 1 record
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that while the number of active permits remained high, the number of inspectors on duty stayed low, leading to a backlog of inspections and an increase in the mean inspection wait time.
- Run 3, what appears to happen: states a cause ("leading to"): As the backlog grows, the mean inspection wait time increases, leading to potential safety risks.
- Run 3, card, why it may matter: states a cause ("leading to"): As the backlog grows, the mean inspection wait time increases, leading to potential safety risks.
