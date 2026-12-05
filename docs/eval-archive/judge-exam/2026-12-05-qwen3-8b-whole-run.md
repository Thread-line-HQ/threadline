# Judge exam, whole-run mode: 2026-12-05, qwen3:8b

- Model: qwen3:8b, temperature 0.1
- Answers per prompt: 3
- Code version (git commit): f74500d
- The judge: the pattern check's first prompt from each run in docs/eval/2026-12-04/runs, docs/eval/2026-12-04-2/runs, built again with today's prompt (the draft's pattern statement, all of a run's findings and records at once)
- Exam answers: draft (not yet signed off by the founder)

All data is synthetic. "Reaching the retry" means the concern passed the code's checks (its finding is one citing that record; its words, at least 3, are in the record), so it would be sent back to the pattern step. A record's right answer is "problem" if a finding citing it is wrong, or if the answer key says it must never be cited as support.

| Measure | Result |
| --- | --- |
| Records that support their findings: false alarms raised | 20 of 267 |
| ... false alarms reaching the retry | 13 of 267 |
| Records that don't support their finding: caught | 11 of 18 |
| ... caught and reaching the retry | 11 of 18 |
| Answers that didn't fit the format | 20 |
| Seconds per answer | average 47.3 |

| Run | Findings | Problems (right answer) | Concerns raised (✓ right, ✗ false alarm; † reaches the retry) |
| --- | --- | --- | --- |
| 2026-12-04/energy-1 (energy) | 8 | EN-INC-20260920-06 | 1: EN-NM-20260920-01 ✗† shows the opposite: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 2: EN-NM-20260920-01 ✗† shows the opposite: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 3: EN-NM-20260920-01 ✗† shows the opposite: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 1: EN-INC-20260920-06 ✓† shows the opposite: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 2: EN-INC-20260920-06 ✓† shows the opposite: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 3: EN-INC-20260920-06 ✓† shows the opposite: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete." |
| 2026-12-04/energy-2 (energy) | 9 | EN-INC-20260920-06 | 1: EN-NM-20260920-01 ✗† goes against the pattern: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification"; 1: EN-INC-20260920-06 ✓† shows the opposite: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete"; 2: EN-INC-20260920-06 ✓† shows the opposite: "did not begin work until sign-off was complete"; 3: EN-INC-20260920-06 ✓† goes against the pattern: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete" |
| 2026-12-04/energy-3 (energy) | 9 | EN-INC-20260920-06 | 1: EN-NM-20260920-01 ✗† shows the opposite: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification."; 2: EN-NM-20260920-01 ✗† shows the opposite: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification"; 3: EN-NM-20260920-01 ✗† shows the opposite: "Contractor crew began flange prep on Line B before zero-energy sign-off, after a 2-hour wait for inspector verification"; 1: EN-INC-20260920-06 ✓† shows the opposite: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete."; 2: EN-INC-20260920-06 ✓† shows the opposite: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete"; 3: EN-INC-20260920-06 ✓† shows the opposite: "crew on Line A waited 90 minutes for zero-energy verification and did not begin work until sign-off was complete" |
| 2026-12-04/healthcare-1 (healthcare) | 10 | none | 1: HC-FLOW-20260920-1800 ✗ goes against the pattern: "bed_occupancy: 0.92, room_to_physician_minutes: 90" |
| 2026-12-04/healthcare-1 (healthcare_update) | 8 | none | none |
| 2026-12-04/healthcare-2 (healthcare) | 9 | none | none |
| 2026-12-04/healthcare-2 (healthcare_update) | 11 | none | none |
| 2026-12-04/healthcare-3 (healthcare) | 7 | none | none |
| 2026-12-04/healthcare-3 (healthcare_update) | 11 | none | 2: HC-FLOW-20260920-1500 ✗ does not show it: "bed_occupancy: 0.93"; 2: HC-FLOW-20260920-1600 ✗ does not show it: "room_to_physician_minutes: 90"; 2: HC-FLOW-20260920-1700 ✗ shows the opposite: "room_to_physician_minutes: 96"; 2: HC-FLOW-20260920-1800 ✗ does not show it: "room_to_physician_minutes: 90" |
| 2026-12-04-2/energy-1 (energy) | 4 | EN-INC-20260920-06 | none |
| 2026-12-04-2/energy-2 (energy) | 3 | EN-INC-20260920-06 | 3: EN-NM-20260920-01 ✗† goes against the pattern: "inspector was covering 8 active permits" |
| 2026-12-04-2/energy-3 (energy) | 3 | EN-INC-20260920-06 | 1: EN-NM-20260920-01 ✗† goes against the pattern: "inspector was covering 8 active permits at the time"; 2: EN-NM-20260920-01 ✗† goes against the pattern: "inspector was covering 8 active permits at the time"; 1: EN-INC-20260920-06 ✓† goes against the pattern: "waited 90 minutes for zero-energy verification"; 2: EN-INC-20260920-06 ✓† goes against the pattern: "waited 90 minutes for zero-energy verification" |
| 2026-12-04-2/healthcare-1 (healthcare) | 4 | none | none |
| 2026-12-04-2/healthcare-1 (healthcare_update) | 4 | none | none |
| 2026-12-04-2/healthcare-2 (healthcare) | 5 | none | none |
| 2026-12-04-2/healthcare-2 (healthcare_update) | 4 | none | 3: HC-INC-99102 ✗† goes against the pattern: "Triage reported no available monitored bed when an EMS CTAS 2 chest pain patient arrived" |
| 2026-12-04-2/healthcare-3 (healthcare) | 4 | none | 1: HC-FLOW-20260920-1500 ✗ goes against the pattern: "bed_occupancy: 0.93, room_to_physician_minutes: 76"; 1: HC-FLOW-20260920-1600 ✗ goes against the pattern: "bed_occupancy: 0.96, room_to_physician_minutes: 90" |
| 2026-12-04-2/healthcare-3 (healthcare_update) | 4 | none | 2: HC-INC-99102 ✗† does not show it: "Triage reported no available monitored bed when an EMS CTAS 2 chest pain patient arrived."; 3: HC-INC-99102 ✗† goes against the pattern: "Triage reported no available monitored bed when an EMS CTAS 2 chest pain patient arrived." |
