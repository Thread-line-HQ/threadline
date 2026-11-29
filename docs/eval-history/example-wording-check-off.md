# Worked example: the wording check turned off, replayed on all 27 scorecards

How this was made: the repository was copied to a scratch folder outside the project. Every scorecard was replayed there with the code unchanged (the "before"), then `src/wording.js` in the scratch copy was changed so that none of its six checks finds anything, and every scorecard was replayed again with `--compare` (the "now"). Nothing in the project's `src/` was touched. All of these are approximate replays (no saved run has its exchanges yet), so this compares one approximate replay with another.

Below, "before" lines are in the replay with the check on and not in the replay with it off; "now" lines are the other way round.

**34 of 90 runs replayed differently from the earlier replay.**

| Scorecard | Run |
| --- | --- |
| 2026-11-04-3 | energy run 1 |
| 2026-11-04-3 | healthcare run 1 |
| 2026-11-04-4 | healthcare run 2 |
| 2026-11-04-4 | healthcare run 3 |
| 2026-11-05 | healthcare run 3 |
| 2026-11-05-3 | healthcare run 1 |
| 2026-11-05-3 | healthcare run 3 |
| 2026-11-05-4 | energy run 1 |
| 2026-11-09 | healthcare run 2 |
| 2026-11-25-2 | energy run 1 |
| 2026-11-25-2 | energy run 3 |
| 2026-11-25-2 | healthcare run 1 |
| 2026-11-25-2 | healthcare run 2 |
| 2026-11-25-2 | healthcare run 3 |
| 2026-11-26 | energy run 2 |
| 2026-11-26 | energy run 3 |
| 2026-11-26 | healthcare run 1 |
| 2026-11-26 | healthcare run 2 |
| 2026-11-26 | healthcare run 3 |
| 2026-11-27 | healthcare run 1 |
| 2026-11-27 | healthcare run 2 |
| 2026-11-27 | healthcare run 3 |
| 2026-11-27-2 | energy run 1 |
| 2026-11-27-2 | energy run 2 |
| 2026-11-27-2 | energy run 3 |
| 2026-11-27-2 | healthcare run 1 |
| 2026-11-27-2 | healthcare run 2 |
| 2026-11-27-2 | healthcare run 3 |
| 2026-11-28 | healthcare run 1 |
| 2026-11-28 | healthcare run 2 |
| 2026-11-28 | healthcare run 3 |
| 2026-11-28-2 | healthcare run 1 |
| 2026-11-28-2 | healthcare run 2 |
| 2026-11-28-2 | healthcare run 3 |

## 2026-11-04-3, energy run 1

- before: energy: differs
- before: energy: Final answers: analysis.pressure_map[1].trust_label: "Observed" → "Inferred"
- now: energy: same result

## 2026-11-04-3, healthcare run 1

- before: healthcare_update: Final answers: pattern.pattern_statement: "Records suggest that bed occupancy remained high at 93% to 92% while physician pace slow… → "Records suggest a possible pattern: Rooming during slow physician pace at Synthetic UCC …; pattern.supporting_evidence.length: 8 → 4; and 14 more; analysis.pressure_map[1].trust_label: "Observed" → "Inferred"; card.noticed: "Threadline noticed bed occupancy remained high at 93% to 92%, with physician pace slowin… → "Threadline noticed a possible pattern: Rooming during slow physician pace at Synthetic U…
- now: healthcare_update: Final answers: pattern.pattern_statement: "Records suggest that bed occupancy remained high at 93% to 92% while physician pace slow… → "Records suggest a possible pattern: Rooming during slow physician pace at Synthetic UCC …; pattern.supporting_evidence.length: 8 → 4; and 14 more; card.noticed: "Threadline noticed bed occupancy remained high at 93% to 92%, with physician pace slowin… → "Threadline noticed a possible pattern: Rooming during slow physician pace at Synthetic U…

## 2026-11-04-4, healthcare run 2

- before: healthcare: differs
- before: healthcare: Final answers: analysis.pressure_map[1].trust_label: "Observed" → "Inferred"
- now: healthcare: same result

## 2026-11-04-4, healthcare run 3

- before: healthcare: differs
- before: healthcare: Final answers: analysis.pressure_map[0].trust_label: "Observed" → "Inferred"
- before: healthcare_update: differs
- before: healthcare_update: Final answers: pattern.supporting_evidence.length: 10 → 9; pattern.supporting_evidence[6].source_id: "HC-CMP-4475" → "HC-FLOW-20260922-1400"; and 9 more; card.evidence_badge: "Based on 9 records: EMR flow export, complaint" → "Based on 8 records: EMR flow export, complaint"
- before: healthcare_update: Cited records: no longer cited HC-CMP-4475
- now: healthcare: same result
- now: healthcare_update: same result

## 2026-11-05, healthcare run 3

- before: healthcare: differs
- before: healthcare: Final answers: analysis.pressure_map[0].trust_label: "Observed" → "Inferred"
- now: healthcare: same result

## 2026-11-05-3, healthcare run 1

- before: healthcare: differs
- before: healthcare: Final answers: analysis.pressure_map[1].trust_label: "Observed" → "Inferred"
- now: healthcare: same result

## 2026-11-05-3, healthcare run 3

- before: healthcare: differs
- before: healthcare: Final answers: analysis.pressure_map[1].trust_label: "Observed" → "Inferred"
- now: healthcare: same result

## 2026-11-05-4, energy run 1

- before: energy: differs
- before: energy: Final answers: analysis.pressure_map[2].trust_label: "Observed" → "Inferred"
- now: energy: same result

## 2026-11-09, healthcare run 2

- before: healthcare: differs
- before: healthcare: Final answers: analysis.pressure_map[4].trust_label: "Observed" → "Inferred"
- now: healthcare: same result

## 2026-11-25-2, energy run 1

- before: energy: same result
- now: energy: differs
- now: energy: Wording check: meaning.causes.length: 3 → 0; meaning.one_as_many.length: 3 → 0

## 2026-11-25-2, energy run 3

- before: energy: same result
- now: energy: differs
- now: energy: Wording check: meaning.causes.length: 2 → 0

## 2026-11-25-2, healthcare run 1

- before: healthcare: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 4 → 0

## 2026-11-25-2, healthcare run 2

- before: healthcare: same result
- before: healthcare_update: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 4 → 0
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 4 → 0

## 2026-11-25-2, healthcare run 3

- before: healthcare: same result
- before: healthcare_update: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 3 → 0
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 6 → 0

## 2026-11-26, energy run 2

- before: energy: same result
- now: energy: differs
- now: energy: Wording check: meaning.causes.length: 3 → 0; meaning.one_as_many.length: 1 → 0

## 2026-11-26, energy run 3

- before: energy: same result
- now: energy: differs
- now: energy: Wording check: meaning.causes.length: 3 → 0

## 2026-11-26, healthcare run 1

- before: healthcare: same result
- before: healthcare_update: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 3 → 0
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 4 → 0

## 2026-11-26, healthcare run 2

- before: healthcare_update: same result
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 2 → 0

## 2026-11-26, healthcare run 3

- before: healthcare_update: same result
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 3 → 0

## 2026-11-27, healthcare run 1

- before: healthcare: same result
- before: healthcare_update: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 3 → 0
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 1 → 0

## 2026-11-27, healthcare run 2

- before: healthcare: same result
- before: healthcare_update: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 3 → 0
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 1 → 0

## 2026-11-27, healthcare run 3

- before: healthcare: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 3 → 0

## 2026-11-27-2, energy run 1

- before: energy: same result
- now: energy: differs
- now: energy: Wording check: meaning.causes.length: 3 → 0; meaning.one_as_many.length: 1 → 0

## 2026-11-27-2, energy run 2

- before: energy: same result
- now: energy: differs
- now: energy: Wording check: meaning.causes.length: 2 → 0

## 2026-11-27-2, energy run 3

- before: energy: same result
- now: energy: differs
- now: energy: Wording check: meaning.causes.length: 2 → 0; meaning.one_as_many.length: 1 → 0

## 2026-11-27-2, healthcare run 1

- before: healthcare: same result
- before: healthcare_update: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 1 → 0
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 3 → 0

## 2026-11-27-2, healthcare run 2

- before: healthcare_update: same result
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 3 → 0

## 2026-11-27-2, healthcare run 3

- now: healthcare_update: Wording check: meaning.causes.length: 3 → 0

## 2026-11-28, healthcare run 1

- before: healthcare: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 2 → 0

## 2026-11-28, healthcare run 2

- before: healthcare: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 2 → 0

## 2026-11-28, healthcare run 3

- before: healthcare: same result
- before: healthcare_update: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 2 → 0
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 3 → 0

## 2026-11-28-2, healthcare run 1

- before: healthcare: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 3 → 0

## 2026-11-28-2, healthcare run 2

- before: healthcare: same result
- now: healthcare: differs
- now: healthcare: Wording check: meaning.causes.length: 1 → 0

## 2026-11-28-2, healthcare run 3

- before: healthcare_update: same result
- now: healthcare_update: differs
- now: healthcare_update: Wording check: meaning.causes.length: 1 → 0
