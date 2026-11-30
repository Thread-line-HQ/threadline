# Threadline Signals scorecard: 2026-11-29

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 41a79f0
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
| Retries per run | 0.3 |
| Code adjustments per run | 4.7 |
| Step errors | 0 |
| Seconds per run | average 514, slowest 618 |
| Findings checked against their source | 27 of 27 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 16 of 16 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 29 of 29 verified (0 removed as unverified; 3 trust labels corrected) |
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
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that from 3pm to 6pm, rooming continued while physician pace slowed, leading to patients waiting over 60 minutes after rooming.
- Run 1, what appears to happen: states a cause ("as a result"): As a result, patients waited over 60 minutes after rooming, and there was no monitored bed available for a CTAS 2 chest pain patient.
- Run 1, card, noticed: states a cause ("leading to"): Threadline noticed that from 3pm to 6pm, rooming continued while physician pace slowed, leading to patients waiting over 60 minutes after rooming.
- Run 3, pattern statement: states a cause ("causing"): Records suggest that from 3:00 to 6:00 PM, while bed occupancy remained high, physician pace slowed, causing patients to wait over an hour after rooming.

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
| Citation agreement | 85% |
| Leading option agreement | 67% |
| Retries per run | 0.7 |
| Code adjustments per run | 5.7 |
| Step errors | 0 |
| Seconds per run | average 615, slowest 722 |
| Findings checked against their source | 36 of 36 verified (0 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 16 of 16 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 27 of 27 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 4 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | 2 on a first answer; 0 removed or replaced after the retry |
| One record written as many (flagged, kept as written) | 1 passage in 1 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("led to"): Records suggest that on 2026-09-20 and again on 2026-09-22, a high bed occupancy alongside a slow physician pace led to long waits after rooming, alongside a lack of monitored beds for CTAS 1 or 2 arrivals.
- Run 1, observed effects: "Patients expressed" from 1 record
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace was slow, leading to long waits after rooming.
- Run 2, what appears to happen: states a cause ("led to"): This led to long waits after rooming.
- Run 2, card, noticed: states a cause ("leading to"): Threadline noticed high bed occupancy and slow physician pace on 2026-09-20 and 2026-09-22, leading to long waits after rooming.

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
| Leading option agreement | 67% |
| Retries per run | 1.0 |
| Code adjustments per run | 6.7 |
| Step errors | 0 |
| Seconds per run | average 782, slowest 810 |
| Findings checked against their source | 36 of 37 verified (1 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 1 of 3 runs |
| Analysis claims checked against their records | 12 of 12 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 27 of 27 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 27 of 27 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 9 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 3 passages in 3 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Removed or replaced as unverified**
- Run 1: EN-INC-20260920-06: the finding says "Work started before zero-energy verification", a safety-relevant condition ("Work started before zero-energy verification"), but EN-INC-20260920-06 doesn't describe it. Cite a record that does. If this record contradicts the pattern, list it under evidence_that_does_not_fit instead.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, situation: states a cause ("resulting in"): At Synthetic Site B, there was a backlog of permits, with inspectors covering more than 6 permits each, resulting in long wait times for zero-energy verification.
- Run 1, what appears to happen: states a cause ("leading to"): From 07:00 to 11:00, inspectors were overwhelmed with the number of permits, leading to delays in zero-energy verification.
- Run 1, what appears to happen: states a cause ("as a result"): As a result, some contractor crews began work before receiving the necessary sign-off, potentially compromising safety.
- Run 1, what appears to happen: "crews began" from 1 record
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that, as the number of active permits per inspector rose above 6, the mean inspection wait time increased, leading to a slowdown in downstream processing.
- Run 2, situation: states a cause ("leading to"): At Synthetic Site B, the number of active permits per inspector rose above 6, leading to a backlog of inspections.
- Run 2, observed effects: states a cause ("due to"): This slowdown in downstream processing due to the inspector backlog may have led to potential safety risks, as seen in the near-miss report.
- Run 2, what appears to happen: "crews began" from 1 record
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that between 7:00 and 11:00 on September 20, 2026, at Synthetic Site B, the number of active permits per inspector exceeded 6, and the mean inspection wait time exceeded 60 minutes, leading to work starting before zero-energy verification and inspectors covering more than 6 permits.
- Run 3, what appears to happen: states a cause ("leading to"): With a high workload, inspectors faced long wait times, leading to delays in zero-energy verifications.
- Run 3, what appears to happen: states a cause ("as a result"): As a result, some contractor crews started work before receiving the necessary sign-off, potentially compromising safety.
- Run 3, what appears to happen: "crews started" from 1 record

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
