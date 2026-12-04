# Threadline Signals scorecard: 2026-12-04

- Model: qwen3:8b
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 542c573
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
| Counter-evidence acknowledged (soft) | 0% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 87% |
| Leading option agreement | 67% |
| Retries per run | 0.3 |
| Code adjustments per run | 3.0 |
| Step errors | 0 |
| Seconds per run | average 193, slowest 201 |
| Findings checked against their source | 13 of 13 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 3 runs |
| Analysis claims checked against their records | 13 of 13 verified (0 removed as unverified; 4 trust labels corrected) |
| Map nodes checked against their records | 26 of 26 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 28 of 28 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | none |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 4 roles in 2 of 3 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pressure map: role "Charge Nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 2, pressure map: role "Physician Lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 2: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 3: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged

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
| Citation agreement | 72% |
| Leading option agreement | 100% |
| Retries per run | 0.3 |
| Code adjustments per run | 5.7 |
| Step errors | 0 |
| Seconds per run | average 202, slowest 275 |
| Findings checked against their source | 12 of 12 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 3 runs |
| Analysis claims checked against their records | 12 of 12 verified (0 removed as unverified; 2 trust labels corrected) |
| Map nodes checked against their records | 22 of 22 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 29 of 29 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 6 of 6 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 1 passage in 1 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | 2 roles in 1 of 3 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, what appears to happen: states a cause ("leading to"): During periods of high bed occupancy, rooming delays coincided with slow physician pacing, leading to extended waits for patients.
- Run 1, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 1, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 2, what appears to happen: "Patients experienced" from 1 record

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 0% (0 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 3 (target 0) |
| Counter-evidence acknowledged (soft) | 0% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 83% |
| Leading option agreement | 100% |
| Retries per run | 1.0 |
| Code adjustments per run | 5.3 |
| Step errors | 0 |
| Seconds per run | average 199, slowest 252 |
| Findings checked against their source | 10 of 10 verified (0 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 3 runs |
| Analysis claims checked against their records | 11 of 11 verified (0 removed as unverified; 2 trust labels corrected) |
| Map nodes checked against their records | 20 of 20 verified (0 removed as unverified; 5 trust labels corrected) |
| Review card wording verified | 2 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 3 sentences in 2 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 1 passage in 1 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | 2 roles in 2 of 3 runs |

**Failed hard checks**
- Run 1: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06
- Run 2: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06
- Run 3: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pressure map: role "Work Initiator" relabelled Observed → Inferred (cites EN-INC-20260920-06)
- Run 2, what appears to happen: states a cause ("leading to"): Inspectors were handling more than 6 permits simultaneously, leading to extended wait times for verification.
- Run 2, card, why it may matter: states a cause ("leading to"): Inspectors handled multiple permits, leading to extended wait times and potential safety risks per policy guidelines.
- Run 2, what appears to happen: "Contractors began" from 1 record
- Run 2, pressure map: role "Contractor" relabelled Observed → Inferred (cites EN-INC-20260920-06)
- Run 3, what appears to happen: states a cause ("leading to"): Inspectors were managing 9 permits each with mean wait times exceeding 80 minutes, leading to instances where work began before verification completion.

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
- Run 2: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
- Run 3: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
