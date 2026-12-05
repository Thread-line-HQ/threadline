# Threadline Signals scorecard: 2026-12-04

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 38d7816
- Numbers by reference: off
- Code-built review card: off
- Pattern check (second reading of the cited records): on
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 33% (1 of 3 runs) |
| Required citations found | 33% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 89% |
| Leading option agreement | 67% |
| Retries per run | 1.7 |
| Code adjustments per run | 6.7 |
| Step errors | 0 |
| Seconds per run | average 576, slowest 687 |
| Findings checked against their source | 25 of 25 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 21 of 21 verified (0 removed as unverified; 3 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 32 of 32 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 7 sentences in 3 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 2 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |
| Pattern check: runs where it ran | 3 of 3 |
| Pattern check: concerns sent in the retry | 2 in 2 runs (HC-CMP-4471) |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: pattern_must_cite_all: Not cited: HC-CMP-4471
- Run 3: pattern_must_cite_all: Not cited: HC-CMP-4471

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("resulting in"): Records suggest that between 3:00 and 6:00 p.m., bed occupancy remained high while room-to-physician time exceeded 45 minutes, resulting in long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 1, what appears to happen: states a cause ("as a result"): As a result, patients experienced long waits after being placed in exam rooms, and there was no monitored bed available for a CTAS 1 or 2 arrival.
- Run 1, observed effects: states a cause ("led to"): This situation led to patient frustration and a potential delay in critical care.
- Run 1, what appears to happen: "patients experienced" from 1 record
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that, when bed occupancy is high and physicians are slow to see patients, rooming continues, leading to long waits after rooming.
- Run 2, what appears to happen: states a cause ("leads to"): This leads to long waits after rooming.
- Run 2, card, noticed: states a cause ("leading to"): Threadline noticed that, when bed occupancy is high and physicians are slow to see patients, rooming continues, leading to long waits after rooming.
- Run 3, records suggest: states a cause ("due to"): CTAS 1 or 2 arrivals experienced long waits after rooming due to a lack of monitored beds
- Run 3, what appears to happen: "patients experienced" from 1 record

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
| Citation agreement | 56% |
| Leading option agreement | 100% |
| Retries per run | 1.7 |
| Code adjustments per run | 8.7 |
| Step errors | 0 |
| Seconds per run | average 626, slowest 759 |
| Findings checked against their source | 29 of 29 verified (0 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 13 of 13 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 26 of 26 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 3 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 4 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |
| Pattern check: runs where it ran | 3 of 3 |
| Pattern check: concerns sent in the retry | 1 in 1 runs (HC-INC-99102) |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy was high and physician pace was slow, leading to long waits after rooming.
- Run 2, card, noticed: states a cause ("leading to"): Threadline noticed that on two occasions, bed occupancy was high and physician pace was slow, leading to long waits after rooming.
- Run 3, pattern statement: states a cause ("resulting in"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while room-to-physician time exceeded 45 minutes, resulting in long waits after rooming and no monitored bed for a CTAS 1 or 2 arrival.
- Run 3, card, noticed: states a cause ("resulted in"): Threadline noticed high bed occupancy and long room-to-physician times resulted in long waits after rooming and no monitored bed for critical patients.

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
| Leading option agreement | 100% |
| Retries per run | 2.0 |
| Code adjustments per run | 9.3 |
| Step errors | 0 |
| Seconds per run | average 688, slowest 729 |
| Findings checked against their source | 23 of 23 verified (0 removed as unverified; 3 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 2 of 3 runs |
| Analysis claims checked against their records | 12 of 12 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 29 of 29 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 2 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 3 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 2 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |
| Pattern check: runs where it ran | 3 of 3 |
| Pattern check: concerns sent in the retry | none |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that, as the number of active permits per inspector increased, the mean inspection wait time also increased, leading to a potential backlog of permits.
- Run 1, situation: states a cause ("leading to"): There is a potential backlog of permits at Synthetic Site B, as the number of active permits per inspector increases, leading to longer wait times for inspections.
- Run 1, observed effects: "crews began" from 1 record
- Run 2, observed effects: "contractors felt" from 0 records
- Run 3, pattern statement: states a cause ("leading to"): Records suggest that between 07:00 and 11:00 on 20 September 2026, the number of active permits per inspector exceeded 6, and the mean inspection wait time was above 60 minutes, leading to a potential backlog.
