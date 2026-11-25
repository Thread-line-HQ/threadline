# Threadline Signals scorecard: 2026-11-24

- Model: command-r
- Temperatures: pattern 0.2, analysis 0.2, options 0.5, reviewCard 0.2
- Runs per pack: 3
- Code version (git commit): 06ee1c4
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
| Possible confounder mentioned (soft, informational) | 100% |
| Confidence agreement | 100% (3 successful runs) |
| Citation agreement | 100% |
| Leading option agreement | 67% |
| Retries per run | 1.0 |
| Code adjustments per run | 2.7 |
| Step errors | 0 |
| Seconds per run | average 636, slowest 820 |
| Findings checked against their source | 30 of 30 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 3 of 3 runs |
| Policy quote extended to its whole sentence (no retry) | 3 of 3 runs |
| Analysis claims checked against their records | 15 of 15 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 29 of 29 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 3 of 3 runs |
| Other wording checked for numbers | 31 of 31 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 3 of 3 |
| Recommendation rationale shortened to two sentences | 1 of 3 runs |
| Safety records listed as not fitting | 2 asked about on a retry (2 fixed; 0 left as the model wrote them) |
| Safety records in neither list | none |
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
| Retries per run | 1.0 |
| Code adjustments per run | 3.0 |
| Step errors | 1 |
| Seconds per run | average 758, slowest 915 |
| Findings checked against their source | 20 of 20 verified (0 removed as unverified; 0 fixed or dropped on retry) |
| Policy quote verified | 2 of 2 runs |
| Policy quote extended to its whole sentence (no retry) | 2 of 2 runs |
| Analysis claims checked against their records | 9 of 9 verified (0 removed as unverified; 0 trust labels corrected) |
| Map nodes checked against their records | 21 of 21 verified (0 removed as unverified; 0 trust labels corrected) |
| Review card wording verified | 2 of 2 runs |
| Other wording checked for numbers | 21 of 21 verified (0 replaced, 0 removed) |
| Time windows with a cited record | 4 of 4 |
| Recommendation rationale shortened to two sentences | 2 of 2 runs |
| Safety records listed as not fitting | none |
| Safety records in neither list | none |
| Confidence changed after the first answer | none |
| Confidence below what the cited records support | none |

**Failed hard checks**
- Run 1: no_step_errors: Rooming during slow physician pace at Synthetic UCC A: Threadline couldn't complete the "options" step: Include at least one option whose "type" is exactly "Learn more": for example, track this pattern for two weeks, or bring it to an existing huddle, before changing anything. Keep your other options. (the file stays in the incoming folder; Check now will try again)

**Soft checks not met**
- Run 2: pattern_text_mentions_second_window: Describes the first window only
- Run 3: pattern_text_mentions_second_window: Describes the first window only
