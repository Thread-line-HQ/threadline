# Threadline Signals scorecard: 2026-12-04

- Model: qwen3:8b
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): bcb19ec
- Numbers by reference: off
- Code-built review card: off
- Pattern check (second reading of the cited records): on
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (3 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 33% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 87% |
| Leading option agreement | 67% |
| Retries per run | 0.3 |
| Code adjustments per run | 4.0 |
| Step errors | 0 |
| Seconds per run | average 189, slowest 210 |
| Findings checked against their source | 13 of 13 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 3 runs |
| Analysis claims checked against their records | 12 of 12 verified (0 removed as unverified; 3 trust labels corrected) |
| Map nodes checked against their records | 23 of 23 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 3 roles in 2 of 3 runs |
| Pattern check: runs where it ran | 3 of 3 |
| Pattern check: concerns sent in the retry | none |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pressure map: role "Charge Nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 2, what appears to happen: states a cause ("leading to"): Rooming processes were delayed alongside prolonged physician availability times, leading to extended patient waits and lack of monitored beds for critical arrivals.
- Run 3, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged
- Run 2: should_acknowledge_as_not_fitting: HC-CMP-4475 not acknowledged

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 67% (2 of 3 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (2 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 0.0 |
| Code adjustments per run | 4.0 |
| Step errors | 1 |
| Seconds per run | average 192, slowest 225 |
| Findings checked against their source | 8 of 8 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 2 of 2 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 2 runs |
| Analysis claims checked against their records | 7 of 7 verified (0 removed as unverified; 3 trust labels corrected) |
| Map nodes checked against their records | 16 of 16 verified (0 removed as unverified; 2 trust labels corrected) |
| Review card wording verified | 2 of 2 runs |
| Other wording checked for numbers | 20 of 20 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 4 of 4 |
| Recommendation rationale shortened to two sentences | 0 of 2 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | none |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | 3 roles in 2 of 2 runs |
| Pattern check: runs where it ran | 2 of 2 |
| Pattern check: concerns sent in the retry | none |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "reviewCard" step: The card has 82 words; the limit is 80 across all text fields. Shorten it. (the file stays in the incoming folder; Check now will try again)

**Flagged by the wording check (kept as written; people decide)**
- Run 2, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pressure map: role "Charge nurse" relabelled Observed → Inferred (cites HC-INC-99102)
- Run 3, pressure map: role "Physician lead" relabelled Observed → Inferred (cites HC-INC-99102)

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 67% (2 of 3 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 1 (target 0) |
| Counter-evidence acknowledged (soft) | 33% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 67% |
| Leading option agreement | 100% |
| Retries per run | 1.0 |
| Code adjustments per run | 9.0 |
| Step errors | 0 |
| Seconds per run | average 214, slowest 280 |
| Findings checked against their source | 8 of 9 verified (1 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 0 of 3 runs |
| Analysis claims checked against their records | 10 of 10 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 20 of 20 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 3 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | 4 passages in 2 of 3 runs |
| Roles relabelled Inferred (no cited record names them) | none |
| Pattern check: runs where it ran | 3 of 3 |
| Pattern check: concerns sent in the retry | 2 in 2 runs (EN-INC-20260920-06) |
| Pattern check: record still cited after the retry (noted, kept) | none |

**Failed hard checks**
- Run 1: must_not_cite_as_support: Cited as supporting evidence: EN-INC-20260920-06

**Removed or replaced as unverified**
- Run 3: EN-INC-20260920-06: the finding says "Work started before zero-energy verification", a safety-relevant condition ("Work started before zero-energy verification"), but EN-INC-20260920-06 doesn't describe it. Cite a record that does. If this record contradicts the pattern, list it under evidence_that_does_not_fit instead.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, what appears to happen: "Contractors began" from 1 record
- Run 1, records suggest: "contractors began" from 1 record
- Run 2, what appears to happen: states a cause ("leading to"): Inspectors were handling more than 6 permits each, leading to extended wait times.
- Run 2, what appears to happen: "Contractors began" from 1 record
- Run 2, records suggest: "contractors began" from 1 record

**Soft checks not met**
- Run 1: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
- Run 3: should_acknowledge_as_not_fitting: EN-INC-20260920-06 not acknowledged
