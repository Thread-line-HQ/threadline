# Threadline Signals scorecard: 2026-12-05

- Model: qwen3:8b
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 5
- Code version (git commit): 7614798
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
| Counter-evidence acknowledged (soft) | 60% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (5 successful runs) |
| Citation agreement | 80% |
| Leading option agreement | 80% |
| Retries per run | 0.0 |
| Code adjustments per run | 5.4 |
| Step errors | 0 |
| Seconds per run | average 142, slowest 150 |
| Findings checked against their source | 21 of 21 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 21 of 21 verified (0 removed as unverified; 6 trust labels corrected) |
| Map nodes checked against their records | 42 of 42 verified (0 removed as unverified; 9 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 49 of 49 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 5 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Records listed as not fitting, cited by the analysis (taken off in code) | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 2 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 6 roles in 4 of 5 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 1, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, what appears to happen: states a cause ("leading to"): Rooming processes were delayed alongside slow physician pacing, leading to extended waits for patients.
- Run 3, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 4, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 5, what appears to happen: states a cause ("leading to"): Bed occupancy remained above 90% while room-to-physician times exceeded 45 minutes, leading to delays in physician access.
- Run 5, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 2: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged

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
| Citation agreement | 71% |
| Leading option agreement | 80% |
| Retries per run | 0.4 |
| Code adjustments per run | 3.4 |
| Step errors | 0 |
| Seconds per run | average 156, slowest 224 |
| Findings checked against their source | 20 of 20 verified (0 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 22 of 22 verified (0 removed as unverified; 3 trust labels corrected) |
| Map nodes checked against their records | 39 of 39 verified (0 removed as unverified; 3 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 50 of 50 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 10 of 10 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Records listed as not fitting, cited by the analysis (taken off in code) | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 3 sentences in 3 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 6 passages in 4 of 5 runs |
| Roles relabelled Inferred (no cited record names them) | 3 roles in 3 of 5 runs |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, records suggest: states a cause ("caused"): High occupancy caused CTAS 2 patients to lack monitored beds during two separate time windows
- Run 2, what appears to happen: "Patients waited" from 1 record
- Run 3, what appears to happen: states a cause ("led to"): High bed occupancy and slow physician pacing led to delays in patient care, with some patients waiting over 60 minutes after rooming.
- Run 3, observed effects: "patients expressed" from 1 record
- Run 3, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 4, what appears to happen: states a cause ("leading to"): Rooming processes continued while physician availability lagged, leading to extended waits for patients and critical arrivals lacking monitored beds.
- Run 4, observed effects: "Patients waited" from 1 record
- Run 4, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 5, situation: "patients experienced" from 1 record
- Run 5, what appears to happen: "patients waited" from 1 record
- Run 5, observed effects: "Patients reported" from 1 record
- Run 5, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (5 of 5 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (5 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 1.2 |
| Code adjustments per run | 2.2 |
| Step errors | 0 |
| Seconds per run | average 198, slowest 265 |
| Findings checked against their source | 10 of 10 verified (0 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 29 of 29 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 52 of 52 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 5 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Records listed as not fitting, cited by the analysis (taken off in code) | 1 of 5 runs: run 1: contributing conditions "Near-miss reports of verification delays" removed (EN-INC-20260920-05); map node "Contractor role" removed (EN-INC-20260920-05); map node "Safety protocol risk" removed (EN-INC-20260920-05); EN-INC-20260920-05 taken off pressure map "Inspector" |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 3 sentences in 3 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 1 of 5 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, what appears to happen: "Contractors began" from 1 record
- Run 1, records suggest: "contractors began" from 1 record
- Run 2, what appears to happen: states a cause ("leading to"): Inspectors were managing multiple permits with extended wait times, leading to potential delays in verification processes.
- Run 4, what appears to happen: states a cause ("leading to"): Inspectors are handling more than 6 permits, leading to extended wait times.
- Run 5, what appears to happen: states a cause ("leading to"): Inspectors are handling more than 6 permits simultaneously, leading to extended wait times.
