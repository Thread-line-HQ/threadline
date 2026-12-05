# Threadline Signals scorecard: 2026-12-04

- Model: qwen3:8b
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 5
- Code version (git commit): 693d2ab
- Numbers by reference: off
- Code-built review card: off
- Pattern check (second reading of the cited records): on
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 80% (4 of 5 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 25% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (4 successful runs) |
| Citation agreement | 78% |
| Leading option agreement | 50% |
| Retries per run | 0.5 |
| Code adjustments per run | 5.3 |
| Step errors | 1 |
| Seconds per run | average 227, slowest 380 |
| Findings checked against their source | 16 of 16 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 4 of 4 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 4 runs |
| Analysis claims checked against their records | 18 of 18 verified (0 removed as unverified; 4 trust labels corrected) |
| Map nodes checked against their records | 29 of 29 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 4 of 4 runs |
| Other wording checked for numbers | 40 of 40 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 4 of 4 |
| Recommendation rationale shortened to two sentences | 0 of 4 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 2 of 4 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 4 roles in 3 of 4 runs |
| Pattern check: runs where it ran | 4 of 4 |
| Pattern check: concerns sent in the retry | none |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "reviewCard" step: The card has 82 words; the limit is 80 across all text fields. Shorten it. (the file stays in the incoming folder; Check now will try again)

**Flagged by the wording check (kept as written; people decide)**
- Run 2, what appears to happen: states a cause ("leading to"): Extended rooming times coincided with limited monitored bed availability for critical patients, leading to prolonged waits for care.
- Run 3, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 4, what appears to happen: states a cause ("leading to"): Rooming processes continued while downstream physician care slowed, leading to extended waits for patients.
- Run 4, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 4, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 5, pressure map: role "charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 3: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 4: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 5: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 80% (4 of 5 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (4 successful runs) |
| Citation agreement | 76% |
| Leading option agreement | 100% |
| Retries per run | 0.8 |
| Code adjustments per run | 4.5 |
| Step errors | 1 |
| Seconds per run | average 182, slowest 307 |
| Findings checked against their source | 17 of 17 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 4 of 4 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 4 runs |
| Analysis claims checked against their records | 16 of 16 verified (0 removed as unverified; 3 trust labels corrected) |
| Map nodes checked against their records | 29 of 29 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 4 of 4 runs |
| Other wording checked for numbers | 38 of 38 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 8 of 8 |
| Recommendation rationale shortened to two sentences | 0 of 4 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 4 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 2 passages in 2 of 4 runs |
| Roles relabelled Inferred (no cited record names them) | 3 roles in 2 of 4 runs |
| Pattern check: runs where it ran | 4 of 4 |
| Pattern check: concerns sent in the retry | none |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: no_step_errors: Skipped because the earlier stage of this run failed.

**Flagged by the wording check (kept as written; people decide)**
- Run 2, what appears to happen: "Patients experienced" from 1 record
- Run 2, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 2, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, observed effects: "Patients expressed" from 1 record
- Run 4, what appears to happen: states a cause ("leading to"): Bed occupancy remained above 90% while room-to-physician times exceeded 45 minutes, leading to waits after rooming that surpassed 60 minutes.
- Run 4, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 2: pattern_text_mentions_second_window: Doesn't mention the second window
- Run 3: pattern_text_mentions_second_window: Doesn't mention the second window

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 0% (0 of 5 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 5 (target 0) |
| Counter-evidence acknowledged (soft) | 0% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (5 successful runs) |
| Citation agreement | 90% |
| Leading option agreement | 80% |
| Retries per run | 0.2 |
| Code adjustments per run | 4.2 |
| Step errors | 0 |
| Seconds per run | average 180, slowest 228 |
| Findings checked against their source | 16 of 16 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 5 of 5 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 5 runs |
| Analysis claims checked against their records | 17 of 17 verified (0 removed as unverified; 2 trust labels corrected) |
| Map nodes checked against their records | 38 of 38 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 4 of 5 runs |
| Other wording checked for numbers | 49 of 49 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 5 of 5 |
| Recommendation rationale shortened to two sentences | 0 of 5 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 2 of 5 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 3 passages in 3 of 5 runs |
| Roles relabelled Inferred (no cited record names them) | 2 roles in 2 of 5 runs |
| Pattern check: runs where it ran | 5 of 5 |
| Pattern check: concerns sent in the retry | none |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06
- Run 2: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06
- Run 3: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06
- Run 4: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06
- Run 5: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06

**Flagged by the wording check (kept as written; people decide)**
- Run 2, what appears to happen: states a cause ("leading to"): Inspectors were overburdened with more than 6 permits each, leading to prolonged wait times and work starting before zero-energy verification.
- Run 2, observed effects: "Contractors began" from 1 record
- Run 2, pressure map: role "Contractor" relabelled Observed → Inferred (cites EN-INC-20260920-06)
- Run 4, pattern statement: states a cause ("leading to"): Records suggest that during a period of high permit-to-inspector ratio and prolonged inspection waits, work began before zero-energy verification, leading to near-misses.
- Run 4, observed effects: "contractors started" from 1 record
- Run 4, pressure map: role "Contractor" relabelled Observed → Inferred (cites EN-INC-20260920-06)
- Run 5, observed effects: "Contractors began" from 1 record

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
- Run 2: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
- Run 3: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
- Run 4: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
- Run 5: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
