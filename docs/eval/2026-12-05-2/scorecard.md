# Threadline Signals scorecard: 2026-12-05

- Model: qwen3:8b
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 5
- Code version (git commit): c7031a5
- Numbers by reference: off
- Code-built review card: on
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (5 of 5 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 20% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (5 successful runs) |
| Citation agreement | 79% |
| Leading option agreement | 80% |
| Retries per run | 0.2 |
| Code adjustments per run | 3.4 |
| Step errors | 0 |
| Seconds per run | average 142, slowest 178 |
| Findings checked against their source | 21 of 21 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 22 of 22 verified (0 removed as unverified; 3 trust labels corrected) |
| Map nodes checked against their records | 36 of 36 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 50 of 50 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 5 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 2 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 3 roles in 3 of 5 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 4, what appears to happen: states a cause ("leading to"): Rooming processes continued while physicians took longer than 45 minutes to see patients, leading to extended waits for some patients.
- Run 4, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 5, what appears to happen: states a cause ("leading to"): Rooming processes continued while downstream physician care slowed, leading to extended waits for patients.
- Run 5, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 3: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 4: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 5: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (5 of 5 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (5 successful runs) |
| Citation agreement | 76% |
| Leading option agreement | 80% |
| Retries per run | 1.2 |
| Code adjustments per run | 5.2 |
| Step errors | 0 |
| Seconds per run | average 197, slowest 330 |
| Findings checked against their source | 21 of 21 verified (0 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 21 of 21 verified (0 removed as unverified; 5 trust labels corrected) |
| Map nodes checked against their records | 40 of 40 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 51 of 51 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 10 of 10 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 2 of 5 runs |
| Roles relabelled Inferred (no cited record names them) | 3 roles in 3 of 5 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 2, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, what appears to happen: "Patients experienced" from 1 record
- Run 4, what appears to happen: "Patients waited" from 1 record
- Run 5, what appears to happen: states a cause ("leading to"): Rooming delays coincided with slow physician pace, leading to waits exceeding 60 minutes for some patients, alongside instances where monitored beds were unavailable for CTAS 2 arrivals.
- Run 5, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 80% (4 of 5 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 1 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (5 successful runs) |
| Citation agreement | 87% |
| Leading option agreement | 80% |
| Retries per run | 1.2 |
| Code adjustments per run | 1.2 |
| Step errors | 0 |
| Seconds per run | average 171, slowest 200 |
| Findings checked against their source | 11 of 11 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 32 of 32 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 53 of 53 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 5 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 1 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 1 of 5 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks**
- Run 3: must_not_cite_anywhere: Cited a record it shouldn't: EN-INC-20260920-05

**Flagged by the wording check (kept as written; people decide)**
- Run 3, what appears to happen: states a cause ("cause"): Permit processing delays cause work to start only after zero-energy verification, but inspectors are handling more than 6 permits simultaneously.
- Run 3, records suggest: states a cause ("due to"): Permit inspections are delayed due to high volume, with inspectors handling more than 6 permits and mean wait times exceeding 60 minutes.
- Run 5, observed effects: "Contractors began" from 1 record
- Run 5, records suggest: "Contractors began" from 1 record
