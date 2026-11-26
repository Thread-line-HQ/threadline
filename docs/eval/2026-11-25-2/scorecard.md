# Threadline Signals scorecard: 2026-11-25

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 9660bb5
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
| Retries per run | 0.0 |
| Code adjustments per run | 7.3 |
| Step errors | 0 |
| Seconds per run | average 468, slowest 533 |
| Findings checked against their source | 30 of 30 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 14 of 14 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 26 of 26 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 11 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 PM, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 1, what appears to happen: states a cause ("as a result"): As a result, patients experienced long waits after being placed in exam rooms.
- Run 1, observed effects: states a cause ("led to"): This led to a patient expressing strong frustration after waiting 85 minutes to see a physician, and a CTAS 2 chest pain patient not having access to a monitored bed.
- Run 1, card, why it may matter: states a cause ("as a result"): As a result, patients experienced long waits after being placed in exam rooms.
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that between 3:00 and 6:00 PM, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 2, what appears to happen: states a cause ("as a result"): As a result, patients experienced long waits after being placed in exam rooms, and there were instances where monitored beds were not immediately available for critical patients.
- Run 2, observed effects: states a cause ("led to"): This led to patient frustration and potential delays in critical care.
- Run 2, card, why it may matter: states a cause ("led to"): This led to patient frustration and potential delays in critical care.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that rooming patients continued while physician pace slowed, leading to high bed occupancy and long waits after rooming.
- Run 3, what appears to happen: states a cause ("leading to"): Records suggest that rooming patients continued while physician pace slowed, leading to high bed occupancy and long waits after rooming.
- Run 3, card, noticed: states a cause ("leading to"): Threadline noticed that rooming patients continued while physician pace slowed, leading to high bed occupancy and long waits after rooming.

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
| Citation agreement | 92% |
| Leading option agreement | 67% |
| Retries per run | 1.3 |
| Code adjustments per run | 6.3 |
| Step errors | 0 |
| Seconds per run | average 631, slowest 648 |
| Findings checked against their source | 29 of 29 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 14 of 14 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 33 of 33 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 32 of 32 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 10 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that when bed occupancy is high and physicians are slow to see patients, rooming continues, leading to long waits after rooming.
- Run 2, what appears to happen: states a cause ("leads to"): This leads to long waits after rooming.
- Run 2, records suggest: states a cause ("leading to"): Rooming continues when bed occupancy is high and physicians are slow to see patients, leading to long waits after rooming
- Run 2, card, why it may matter: states a cause ("leads to"): This leads to long waits after rooming.
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that, when bed occupancy is high and physicians are slow to see patients, rooming continues, leading to long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 3, what appears to happen: states a cause ("leads to"): This leads to long waits after rooming and a lack of monitored beds for critical patients.
- Run 3, observed effects: states a cause ("due to"): Patients express frustration due to extended wait times, and there may be concerns about the availability of monitored beds for urgent cases.
- Run 3, records suggest: states a cause ("leading to"): Rooming continues despite high bed occupancy and slow physician pace, leading to long waits after rooming and no monitored bed for CTAS 1 or 2 arrivals
- Run 3, card, noticed: states a cause ("leading to"): Threadline noticed that, when bed occupancy is high and physicians are slow, rooming continues, leading to long waits and no monitored bed for CTAS 1 or 2.
- Run 3, card, why it may matter: states a cause ("due to"): Patients express frustration due to extended wait times.

**Soft checks not met**
- Run 1: pattern_text_mentions_second_window: Describes the first window only
- Run 2: pattern_text_mentions_second_window: Describes the first window only
- Run 3: pattern_text_mentions_second_window: Describes the first window only

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 67% (2 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (2 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 1.5 |
| Code adjustments per run | 5.5 |
| Step errors | 1 |
| Seconds per run | average 2315, slowest 5342 |
| Findings checked against their source | 18 of 18 verified (0 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 2 of 2 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 2 runs |
| Analysis claims checked against their records | 8 of 8 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 18 of 18 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 2 of 2 runs |
| Other wording checked for numbers | 20 of 20 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 2 of 2 |
| Recommendation rationale shortened to two sentences | 1 of 2 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 5 sentences in 2 of 2 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 3 passages in 1 of 2 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks**
- Run 2: no_step_errors: Permit issuance during inspector backlog at Synthetic Site B: Ollama error: an error was encountered while running the model: unexpected EOF (the file stays in the incoming folder; Check now will try again)

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that while the number of active permits remained high, the number of inspectors on duty did not increase, leading to a backlog of inspections and a delay in permit issuance.
- Run 1, what appears to happen: states a cause ("leading to"): As the number of active permits remained high, the inspectors became overwhelmed, leading to delays in permit issuance.
- Run 1, what appears to happen: states a cause ("resulted in"): This resulted in a situation where some crews began work before receiving zero-energy verification, potentially compromising safety.
- Run 1, what appears to happen: "crews began" from 1 record
- Run 1, observed effects: "crews started" from 1 record
- Run 1, records suggest: "crews started" from 1 record
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that between 07:00 and 11:00 on September 20, 2026, at Synthetic Site B, the number of active permits per inspector exceeded 6, and the mean inspection wait time exceeded 60 minutes, leading to a potential backlog.
- Run 3, situation: states a cause ("due to"): Between 07:00 and 11:00 on September 20, 2026, at Synthetic Site B, there was a potential backlog of permits due to an increased number of active permits per inspector and a prolonged mean inspection wait time.
