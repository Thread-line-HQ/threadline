# Threadline Signals scorecard: 2026-12-05

- Model: qwen3:8b
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 5
- Code version (git commit): 9733420
- Numbers by reference: off
- Code-built review card: off
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 60% (3 of 5 runs) |
| Required citations found | 75% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 25% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 75% (4 successful runs) |
| Citation agreement | 49% |
| Leading option agreement | 75% |
| Retries per run | 1.0 |
| Code adjustments per run | 4.0 |
| Step errors | 1 |
| Seconds per run | average 195, slowest 227 |
| Findings checked against their source | 13 of 14 verified (1 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 4 of 4 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 4 runs |
| Analysis claims checked against their records | 17 of 17 verified (0 removed as unverified; 5 trust labels corrected) |
| Map nodes checked against their records | 33 of 33 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 4 runs |
| Other wording checked for numbers | 40 of 40 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 4 of 4 |
| Recommendation rationale shortened to two sentences | 0 of 4 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | 1 on a first answer; still in neither list at the end: HC-INC-99102 in run 5 |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | none |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 5 roles in 4 of 4 runs |

**Failed hard checks**
- Run 3: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "reviewCard" step: The card has 81 words; the limit is 80 across all text fields. Shorten it. (the file stays in the incoming folder; Check now will try again)
- Run 5: pattern_must_cite_all: Not cited: HC-INC-99102, HC-CMP-4471
- Run 5: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium

**Removed or replaced as unverified**
- Run 4: HC-FLOW-20260920-1600: has no field "room_2_physician_minutes". Use the field names exactly as they appear in the record.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 1, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 2, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 4, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102, HC-FLOW-20260920-1500)
- Run 5, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-FLOW-20260920-1500)

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 2: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 5: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 20% (1 of 5 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (1 successful run) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 1.0 |
| Code adjustments per run | 10.0 |
| Step errors | 4 |
| Seconds per run | average 182, slowest 259 |
| Findings checked against their source | 6 of 6 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 1 of 1 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 1 runs |
| Analysis claims checked against their records | 4 of 4 verified (0 removed as unverified; 1 trust labels corrected) |
| Map nodes checked against their records | 9 of 9 verified (0 removed as unverified; 3 trust labels corrected) |
| Review card wording verified | 1 of 1 runs |
| Other wording checked for numbers | 10 of 10 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 2 of 2 |
| Recommendation rationale shortened to two sentences | 0 of 1 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 1 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 1 role in 1 of 1 runs |

**Failed hard checks**
- Run 1: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "reviewCard" step: The card has 81 words; the limit is 80 across all text fields. Shorten it. (the file stays in the incoming folder; Check now will try again)
- Run 2: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "reviewCard" step: The card has 83 words; the limit is 80 across all text fields. Shorten it. (the file stays in the incoming folder; Check now will try again)
- Run 3: no_step_errors: Skipped because the earlier stage of this run failed.
- Run 4: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "reviewCard" step: The card has 82 words; the limit is 80 across all text fields. Shorten it.; card.noticed: "Threadline noticed high bed occupancy (0.93, 0.91) and prolonged room-to-physician times (76, 66 min) with patient wait times >60 min and CTAS 2 patients lacking monitored beds on 2026-09-20 and 22." mentions 22, which isn't in the records it cites (HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 and 2 more). (the file stays in the incoming folder; Check now will try again)

**Flagged by the wording check (kept as written; people decide)**
- Run 5, what appears to happen: states a cause ("leading to"): Rooming delays coincided with high bed occupancy, leading to extended waits for physician care and potential gaps in monitored bed availability for critical patients.
- Run 5, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 80% (4 of 5 runs) |
| Required citations found | 80% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 80% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 80% (5 successful runs) |
| Citation agreement | 80% |
| Leading option agreement | 80% |
| Retries per run | 1.4 |
| Code adjustments per run | 4.8 |
| Step errors | 0 |
| Seconds per run | average 183, slowest 245 |
| Findings checked against their source | 9 of 9 verified (0 removed as unverified; 2 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 17 of 17 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 30 of 30 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 5 of 5 runs |
| Other wording checked for numbers | 52 of 52 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 5 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | 1 on a first answer; still in neither list at the end: EN-NM-20260920-01 in run 5 |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 1 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 4 passages in 2 of 5 runs |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks**
- Run 5: pattern_must_cite_all: Not cited: EN-NM-20260920-01
- Run 5: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium

**Flagged by the wording check (kept as written; people decide)**
- Run 1, what appears to happen: "Contractors began" from 1 record
- Run 2, what appears to happen: states a cause ("leading to"): Inspectors are handling more than 6 permits each, leading to extended wait times.
- Run 2, card, why it may matter: states a cause ("due to"): Elevated inspection wait times and safety risks due to inspector backlogs.
- Run 5, observed effects: "Contractors began" from 0 records
- Run 5, records suggest: "Contractors began" from 0 records
- Run 5, card, why it may matter: "contractors began" from 0 records

**Soft checks not met**
- Run 5: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
