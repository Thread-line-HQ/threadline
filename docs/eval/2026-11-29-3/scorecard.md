# Threadline Signals scorecard: 2026-11-29

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 1
- Code version (git commit): 64f8651
- Numbers by reference: off
- Code-built review card: off
- Answer key: approved

All data is synthetic. "Hard" checks decide whether a run passed; "soft" checks are reported only.

## Healthcare pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 0% (0 of 1 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (1 successful run) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 2.0 |
| Code adjustments per run | 8.0 |
| Step errors | 0 |
| Seconds per run | average 565, slowest 565 |
| Findings checked against their source | 7 of 7 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 1 of 1 runs |
| Policy quote extended to its whole sentence (no retry) | 1 of 1 runs |
| Analysis claims checked against their records | 5 of 5 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 10 of 10 verified (0 removed as unverified; 4 trust labels corrected) |
| Review card wording verified | 1 of 1 runs |
| Other wording checked for numbers | 10 of 10 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 1 of 1 |
| Recommendation rationale shortened to two sentences | 0 of 1 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | 1 of 1 runs: run 1 (Low; the records support Medium) |
| States a cause as fact (flagged, kept as written) | 1 sentence in 1 of 1 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks**
- Run 1: acceptable_pattern_confidence: Pattern confidence Low; acceptable: Medium

**Flagged by the wording check (kept as written; people decide)**
- Run 1, observed effects: states a cause ("led to"): This led to a complaint from one patient about the long wait after being placed in an exam room.

## Healthcare update (second flow file, same Thread)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (1 of 1 runs) |
| Required citations found | n/a |
| Runs citing an unrelated decoy | n/a |
| Counter-evidence or confounder cited as support | n/a |
| Counter-evidence acknowledged (soft) | n/a |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (1 successful run) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 1.0 |
| Code adjustments per run | 5.0 |
| Step errors | 0 |
| Seconds per run | average 790, slowest 790 |
| Findings checked against their source | 11 of 12 verified (1 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 1 of 1 runs |
| Policy quote extended to its whole sentence (no retry) | 1 of 1 runs |
| Analysis claims checked against their records | 4 of 4 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 12 of 12 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 1 of 1 runs |
| Other wording checked for numbers | 9 of 9 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 2 of 2 |
| Recommendation rationale shortened to two sentences | 0 of 1 runs |
| Safety records listed as not fitting | 1 asked about on a retry (1 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 1 of 1 runs |
| Wording contradicts its record (retried, then removed) | 1 on a first answer; 1 removed or replaced after the retry |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Removed or replaced as unverified**
- Run 1: HC-CMP-4475: the finding says "waits after rooming over 60 minutes", but its quote gives 15 minutes ("Patient feedback (compliment): was seen by a physician about 15 minutes after being placed in an exam room and felt well cared for."). Cite a record whose figure fits the finding, or list this one under evidence_that_does_not_fit.

**Flagged by the wording check (kept as written; people decide)**
- Run 1, pattern statement: states a cause ("leading to"): Records suggest that on 2026-09-20 and again on 2026-09-22, bed occupancy remained high while physician pace slowed, leading to long waits after rooming.
- Run 1, what appears to happen: states a cause ("leading to"): As bed occupancy remained high, physician pace slowed, leading to long waits after rooming.

## Energy pack (benchmark + decoys)

| Measure | Result |
| --- | --- |
| Hard pass rate | 100% (1 of 1 runs) |
| Required citations found | 100% |
| Runs citing an unrelated decoy | 0 (target 0) |
| Counter-evidence or confounder cited as support | 0 (target 0) |
| Counter-evidence acknowledged (soft) | 100% |
| Possible confounder mentioned (soft, informational) | n/a |
| Confidence agreement | 100% (1 successful run) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 1.0 |
| Code adjustments per run | 4.0 |
| Step errors | 0 |
| Seconds per run | average 640, slowest 640 |
| Findings checked against their source | 8 of 8 verified (0 removed as unverified; 1 fixed or dropped on retry) |
| Policy quote verified | 1 of 1 runs |
| Policy quote extended to its whole sentence (no retry) | 1 of 1 runs |
| Analysis claims checked against their records | 4 of 4 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 9 of 9 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 1 of 1 runs |
| Other wording checked for numbers | 9 of 9 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 1 of 1 |
| Recommendation rationale shortened to two sentences | 0 of 1 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |
| States a cause as fact (flagged, kept as written) | 2 sentences in 1 of 1 runs |
| Wording contradicts its record (retried, then removed) | none |
| One record written as many (flagged, kept as written) | none |
| Roles relabelled Inferred (no cited record names them) | none |

**Failed hard checks:** none

**Flagged by the wording check (kept as written; people decide)**
- Run 1, situation: states a cause ("leading to"): At Synthetic Site B, inspectors were dealing with a backlog of permits, leading to long waits for verification.
- Run 1, records suggest: states a cause ("due to"): Work begins on isolated equipment before zero-energy verification is completed, due to long waits for inspector verification.
