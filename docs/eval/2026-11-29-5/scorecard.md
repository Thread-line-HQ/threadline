# Threadline Signals scorecard: 2026-11-29

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): b409305
- Numbers by reference: off
- Code-built review card: off
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 67% (2 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 67% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 67% |
| Retries per run | 1.0 |
| Code adjustments per run | 6.0 |
| Step errors | 0 |
| Seconds per run | average 563, slowest 656 |
| Findings checked against their source | 27 of 27 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 27 of 27 verified (0 removed as unverified; 3 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | 1 of 3 runs: run 3 (Low; the records support Medium) |
| States a cause as fact (flagged, kept as written) | 8 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks**
- Run 3: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that rooming continued alongside a slow physician pace, with bed occupancy above 90% and room-to-physician times exceeding 45 minutes, leading to waits over 60 minutes after rooming.
- Run 1, what appears to happen: states a cause ("leading to"): Patients are being roomed, but physicians are slow to see them, leading to long waits after rooming.
- Run 1, observed effects: states a cause ("due to"): Patients express frustration due to extended wait times.
- Run 2, observed effects: states a cause ("led to"): This situation led to patient frustration and potentially impacted the quality of care.
- Run 2, records suggest: states a cause ("due to"): High-acuity patients experience long waits after rooming due to a lack of monitored beds.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 pm, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 3, observed effects: states a cause ("led to"): This led to long waits after rooming, with some patients waiting over an hour to see a physician.
- Run 3, card, why it may matter: states a cause ("led to"): This led to long waits after rooming, with some patients waiting over an hour to see a physician.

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
| Retries per run | 0.3 |
| Code adjustments per run | 8.3 |
| Step errors | 0 |
| Seconds per run | average 569, slowest 742 |
| Findings checked against their source | 38 of 39 verified (1 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 13 of 13 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 24 of 24 verified (0 removed as unverified; 6 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 32 of 32 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 11 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | 1 on a first answer; 1 removed or replaced after the retry |
| One record written as many (flagged, kept as written) | 1 passage in 1 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Removed or replaced as unverified**
- Run 2: HC-CMP-4475: the finding says "Waits after rooming over 60 minutes", but its quote gives 15 minutes ("Patient feedback (compliment): was seen by a physician about 15 minutes after being placed in an exam room and felt well cared for."). Cite a record whose figure fits the finding, or list this one under evidence_that_does_not_fit.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 1, what appears to happen: states a cause ("leads to"): This leads to long waits after rooming.
- Run 1, observed effects: states a cause ("leading to"): Patients experience long waits after being placed in an exam room, leading to frustration.
- Run 1, records suggest: states a cause ("due to"): Long waits after rooming due to high bed occupancy and slow physician pace
- Run 1, card, noticed: states a cause ("leading to"): Threadline noticed that bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 1, card, why it may matter: states a cause ("due to"): Patients experienced frustration due to extended waiting times, and triage nurses faced challenges in finding monitored beds for CTAS 1 or 2 arrivals.
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 2, what appears to happen: states a cause ("leading to"): However, physician pace slowed, leading to long waits after rooming.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 3, what appears to happen: states a cause ("leading to"): As bed occupancy remains high, physician pace slows, leading to long waits after rooming.
- Run 3, card, noticed: states a cause ("leading to"): Threadline noticed bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 3, card, why it may matter: "Patients expressed" from 1 record

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 67% (2 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 1 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 1.0 |
| Code adjustments per run | 4.0 |
| Step errors | 0 |
| Seconds per run | average 681, slowest 764 |
| Findings checked against their source | 32 of 32 verified (0 removed as unverified; 3 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 2 of 3 runs |
| Analysis claims checked against their records | 12 of 12 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 25 of 25 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 32 of 32 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 4 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 1 passage in 1 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks**
- Run 2: must_not_cite_anywhere: Cited a record it shouldn't: EN-NM-20260920-02

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that, as the number of active permits per inspector rose, the mean inspection wait time increased, leading to a backlog of permits awaiting inspection.
- Run 2, situation: states a cause ("leading to"): A backlog of permits awaiting inspection developed as the number of active permits per inspector rose, leading to longer wait times for verification.
- Run 2, what appears to happen: "crews began" from 1 record
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that between 07:00 and 11:00, there was a backlog of permits with a long wait time for inspections, leading to inspectors covering more than 6 permits each.
- Run 3, what appears to happen: states a cause ("as a result", "leading to"): As a result, inspectors were covering more than 6 permits each, leading to delays in zero-energy verification.
