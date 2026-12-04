# Judge exam, whole-run mode: 2026-12-04, qwen3:8b

- Model: qwen3:8b, temperature 0.1
- Answers per prompt: 3
- Code version (git commit): 5063cd9
- The judge: the pattern check's first prompt from each run in docs/eval/2026-12-04/runs, exactly as sent (all of a run's findings and records at once)
- Exam answers: draft (not yet signed off by the founder)

All data is synthetic. "Reaching the retry" means the concern's quoted words passed the code's word check (at least 3 words, found in the record), so it would be sent back to the pattern step.

| Measure | Result |
| --- | --- |
| Records that support their findings: false alarms raised | 4 of 171 |
| ... false alarms reaching the retry | 4 of 171 |
| Records that don't support their finding: caught | 9 of 9 |
| ... caught and reaching the retry | 9 of 9 |
| Answers that didn't fit the format | 0 |
| Seconds per answer | average 19.3 |

| Run | Findings | Problems (right answer) | Concerns raised (✓ right, ✗ false alarm; † reaches the retry) |
| --- | --- | --- | --- |
| energy-1 (energy) | 8 | EN-INC-20260920-06 | 1: EN-NM-20260920-01 ✗† "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 3: EN-NM-20260920-01 ✗† "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 1: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 2: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 3: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete." |
| energy-2 (energy) | 9 | EN-INC-20260920-06 | 1: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 2: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 3: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete." |
| energy-3 (energy) | 9 | EN-INC-20260920-06 | 1: EN-NM-20260920-01 ✗† "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 3: EN-NM-20260920-01 ✗† "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 1: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 2: EN-INC-20260920-06 ✓† "waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete"; 3: EN-INC-20260920-06 ✓† "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete." |
| healthcare-1 (healthcare) | 10 | none | none |
| healthcare-1 (healthcare_update) | 8 | none | none |
| healthcare-2 (healthcare) | 9 | none | none |
| healthcare-2 (healthcare_update) | 11 | none | none |
| healthcare-3 (healthcare) | 7 | none | none |
| healthcare-3 (healthcare_update) | 11 | none | none |
