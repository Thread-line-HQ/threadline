# Threadline Signals scorecard: 2026-11-24

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 5ecd749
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
| Possible confounder mentioned (soft, informational) | 67% |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 100% |
| Retries per run | 1.7 |
| Code adjustments per run | 1.3 |
| Step errors | 0 |
| Seconds per run | average 678, slowest 731 |
| Findings checked against their source | 24 of 24 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Analysis claims checked against their records | 14 of 14 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 26 of 26 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 30 of 30 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 0 of 3 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | 1 on a first answer; all fixed on the retry |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |

**Failed hard checks:** none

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
| Leading option agreement | 50% |
| Retries per run | 2.0 |
| Code adjustments per run | 2.5 |
| Step errors | 1 |
| Seconds per run | average 887, slowest 944 |
| Findings checked against their source | 24 of 24 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 2 of 2 runs |
| Analysis claims checked against their records | 11 of 11 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 21 of 21 verified (0 removed as unverified; 3 trust labels corrected) |
| Review card wording verified | 2 of 2 runs |
| Other wording checked for numbers | 22 of 22 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 4 of 4 |
| Recommendation rationale shortened to two sentences | 0 of 2 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |

**Failed hard checks**
- Run 2: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "options" step: Include at least one option whose "type" is exactly "Learn more": for example, track this pattern for two weeks, or bring it to an existing huddle, before changing anything. Keep your other options. (the file stays in the incoming folder; Check now will try again)

**Soft checks not met**
- Run 1: pattern_text_mentions_second_window: Describes the first window only
- Run 3: pattern_text_mentions_second_window: Describes the first window only
