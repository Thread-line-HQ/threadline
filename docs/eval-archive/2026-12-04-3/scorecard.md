# Threadline Signals scorecard: 2026-12-04

- Model: qwen3:8b
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 5
- Code version (git commit): f74500d
- Numbers by reference: off
- Code-built review card: off
- Pattern check (second reading of the cited records): on
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 40% (2 of 5 runs) |
| Required citations found | 50% |
| Runs citing an unrelated decoy | 1 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 50% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (4 successful runs) |
| Citation agreement | 57% |
| Leading option agreement | 50% |
| Retries per run | 1.3 |
| Code adjustments per run | 5.3 |
| Step errors | 1 |
| Seconds per run | average 301, slowest 479 |
| Findings checked against their source | 14 of 14 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 4 of 4 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 4 runs |
| Analysis claims checked against their records | 19 of 19 verified (0 removed as unverified; 4 trust labels corrected) |
| Map nodes checked against their records | 34 of 34 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 4 of 4 runs |
| Other wording checked for numbers | 40 of 40 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 4 of 4 |
| Recommendation rationale shortened to two sentences | 0 of 4 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | none |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 1 of 4 runs |
| Roles relabelled Inferred (no cited record names them) | 4 roles in 4 of 4 runs |
| Pattern check: runs where it ran | 4 of 4 |
| Pattern check: concerns sent in the retry | 1 in 1 runs (HC-INC-99102) |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: pattern_must_cite_all: Not cited: HC-INC-99102
- Run 1: must_not_cite_anywhere: Cited a record it shouldn't: HC-INC-99110
- Run 3: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "patternCheck" step: The answer ran on past 8,192 tokens without finishing, so it was stopped. It ended: "" (the file stays in the incoming folder; Check now will try again)
- Run 5: pattern_must_cite_all: Not cited: HC-CMP-4471

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 2, pressure map: role "Charge Nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 4, pressure map: role "charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 5, what appears to happen: "Patients waited" from 1 record
- Run 5, observed effects: "patients expressed" from 0 records
- Run 5, pressure map: role "Charge Nurse" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 5: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 40% (2 of 5 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 67% (3 successful runs) |
| Citation agreement | 32% |
| Leading option agreement | 67% |
| Retries per run | 2.0 |
| Code adjustments per run | 9.7 |
| Step errors | 2 |
| Seconds per run | average 258, slowest 388 |
| Findings checked against their source | 12 of 13 verified (1 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 3 runs |
| Analysis claims checked against their records | 11 of 11 verified (0 removed as unverified; 1 trust labels corrected) |
| Map nodes checked against their records | 21 of 21 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 6 (uncited: 2026-09-22 14:00 to 16:00 in run 5) |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | run 2 (Medium → Low) |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 3 passages in 2 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | 1 role in 1 of 3 runs |
| Pattern check: runs where it ran | 3 of 3 |
| Pattern check: concerns sent in the retry | 3 in 2 runs (HC-INC-99102, HC-CMP-4471) |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 2: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium
- Run 3: no_step_errors: Skipped because the earlier stage of this run failed.
- Run 4: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "patternCheck" step: The answer ran on past 8,192 tokens without finishing, so it was stopped. It ended: "" (the file stays in the incoming folder; Check now will try again)

**Removed or replaced as unverified**
- Run 5: HC-FLOW-20260922-1400: has no field "room, ". Use the field names exactly as they appear in the record.

**Flagged by the wording check (kept as written; people decide)**
- Run 2, situation: "patients experienced" from 0 records
- Run 2, observed effects: "Staff reported" from 0 records
- Run 5, what appears to happen: states a cause ("leading to"): During periods of high bed occupancy, rooming delays coincided with slow physician pacing, leading to extended waits for patients.
- Run 5, observed effects: "Patients experienced" from 1 record
- Run 5, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-FLOW-20260920-1500)

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 0% (0 of 5 runs) |
| Required citations found | 20% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 1 (target 0) |
| Counter-evidence acknowledged (soft) | 80% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 80% (5 successful runs) |
| Citation agreement | 57% |
| Leading option agreement | 80% |
| Retries per run | 1.2 |
| Code adjustments per run | 3.4 |
| Step errors | 0 |
| Seconds per run | average 266, slowest 287 |
| Findings checked against their source | 8 of 8 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 1 of 5 runs |
| Analysis claims checked against their records | 16 of 16 verified (0 removed as unverified; 2 trust labels corrected) |
| Map nodes checked against their records | 32 of 32 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 55 of 55 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 5 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | run 1 (High → Low); run 3 (Medium → Low); run 4 (High → Medium); run 5 (Medium → Low) |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 2 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 2 roles in 2 of 5 runs |
| Pattern check: runs where it ran | 5 of 5 |
| Pattern check: concerns sent in the retry | 8 in 4 runs (EN-NM-20260920-01, EN-INC-20260920-06) |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: pattern_must_cite_all: Not cited: EN-NM-20260920-01
- Run 1: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium
- Run 2: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06
- Run 3: pattern_must_cite_all: Not cited: EN-NM-20260920-01
- Run 3: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium
- Run 4: pattern_must_cite_all: Not cited: EN-NM-20260920-01
- Run 4: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium
- Run 5: pattern_must_cite_all: Not cited: EN-NM-20260920-01
- Run 5: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pressure map: role "Contractor" relabelled Observed → Inferred (cites EN-INC-20260920-06)
- Run 3, what appears to happen: states a cause ("leading to"): Inspectors are handling more than 6 permits, leading to extended wait times.
- Run 5, what appears to happen: states a cause ("leading to"): Inspectors are handling more than 6 permits each, leading to wait times exceeding 60 minutes.
- Run 5, pressure map: role "Crew" relabelled Observed → Inferred (cites EN-PERMIT-20260920-0700)

**Soft checks not met**
- Run 2: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
