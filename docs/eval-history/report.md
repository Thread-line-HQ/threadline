# Scorecard history

Worked out by `node scripts/eval/history.js` from the saved scorecards in `docs/eval/`. Do not edit by hand: run it again. It never calls the model.

36 scorecard folders, 145 run files, 79 rows (a row is one scorecard and one pack stage). The same rows are in `rows.csv`.

Where a value was not saved in older scorecards the table says "not recorded". Nothing is guessed or filled in. "n/a (fewer than 2 finished runs)" means agreement cannot be measured with one finished run (the scorecards print 100% there, which says nothing). A "*" after a folder name means that folder has a NOTE.md (see Notes).

How to read the confidence columns: "first answer" is what the model said first, "model's final" is after any retry and before the code checks, "records support" is what the code works out from the cited records, and the scorecard's own confidence figure is the answer kept at the end. First answer, model's final and records support were saved only from 2026-11-24-4 on. Counts such as "Medium 3" are runs.

## All scorecards, one row per scorecard and pack stage

| Folder | Date | Stage | Code version | Runs | Runs passing all hard checks | Hard checks passed | Step errors | Confidence: first answer | Confidence: model's final | Confidence: records support | Citation agreement | Leading option agreement | Retries per run | Seconds per run (average / slowest) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-04 | 2026-11-04 | healthcare first run | d839eb2 | 1 | 1 of 1 | 10 of 10 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 2.0 | 764 / 764 |
| 2026-11-04 | 2026-11-04 | healthcare update | d839eb2 | 1 | 1 of 1 | 5 of 5 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 2.0 | 730 / 730 |
| 2026-11-04 | 2026-11-04 | energy | d839eb2 | 1 | 0 of 1 | 0 of 1 | 1 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | n/a (no finished run) | 576 / 576 |
| 2026-11-04-2 | 2026-11-04 | energy | 0613ca4 | 1 | 1 of 1 | 9 of 9 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 2.0 | 1333 / 1333 |
| 2026-11-04-3 | 2026-11-04 | healthcare first run | 0613ca4 | 1 | 0 of 1 | 9 of 10 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 3.0 | 812 / 812 |
| 2026-11-04-3 | 2026-11-04 | healthcare update | 0613ca4 | 1 | 1 of 1 | 5 of 5 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 3.0 | 1003 / 1003 |
| 2026-11-04-3 | 2026-11-04 | energy | 0613ca4 | 1 | 1 of 1 | 9 of 9 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 4.0 | 1058 / 1058 |
| 2026-11-04-4 | 2026-11-04 | healthcare first run | 0613ca4 | 3 | 2 of 3 | 29 of 30 | 0 | not recorded | not recorded | not recorded | 89% | 33% | 2.3 | 725 / 820 |
| 2026-11-04-4 | 2026-11-04 | healthcare update | 0613ca4 | 3 | 2 of 3 | 10 of 11 | 1 | not recorded | not recorded | not recorded | 80% | 50% | 2.0 | 937 / 1035 |
| 2026-11-04-4 | 2026-11-04 | energy | 0613ca4 | 3 | 3 of 3 | 27 of 27 | 0 | not recorded | not recorded | not recorded | 90% | 67% | 2.3 | 809 / 857 |
| 2026-11-04-6 | 2026-11-04 | healthcare first run | 6b3006b | 3 | 1 of 3 | 28 of 30 | 0 | not recorded | not recorded | not recorded | 89% | 67% | 3.0 | 863 / 898 |
| 2026-11-04-6 | 2026-11-04 | healthcare update | 6b3006b | 3 | 3 of 3 | 15 of 15 | 0 | not recorded | not recorded | not recorded | 68% | 67% | 2.7 | 998 / 1255 |
| 2026-11-04-6 | 2026-11-04 | energy | 6b3006b | 3 | 3 of 3 | 27 of 27 | 0 | not recorded | not recorded | not recorded | 90% | 67% | 3.0 | 1026 / 1088 |
| 2026-11-05 | 2026-11-05 | healthcare first run | a107914 | 3 | 3 of 3 | 30 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 67% | 2.7 | 778 / 856 |
| 2026-11-05 | 2026-11-05 | healthcare update | a107914 | 3 | 3 of 3 | 15 of 15 | 0 | not recorded | not recorded | not recorded | 78% | 67% | 3.0 | 917 / 1167 |
| 2026-11-05-2 | 2026-11-05 | energy | 6196627 | 3 | 3 of 3 | 27 of 27 | 0 | not recorded | not recorded | not recorded | 100% | 67% | 2.0 | 938 / 1340 |
| 2026-11-05-3 | 2026-11-05 | healthcare first run | f98c201 | 3 | 2 of 3 | 29 of 30 | 0 | not recorded | not recorded | not recorded | 89% | 67% | 3.0 | 981 / 1082 |
| 2026-11-05-3 | 2026-11-05 | healthcare update | f98c201 | 3 | 3 of 3 | 15 of 15 | 0 | not recorded | not recorded | not recorded | 93% | 33% | 2.3 | 1148 / 1278 |
| 2026-11-05-4 | 2026-11-05 | energy | f98c201 | 3 | 3 of 3 | 30 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 67% | 2.0 | 881 / 1108 |
| 2026-11-09 | 2026-11-09 | healthcare first run | 4c61cab | 3 | 1 of 3 | 28 of 30 | 0 | not recorded | not recorded | not recorded | 89% | 67% | 2.7 | 816 / 849 |
| 2026-11-09 | 2026-11-09 | healthcare update | 4c61cab | 3 | 3 of 3 | 15 of 15 | 0 | not recorded | not recorded | not recorded | 93% | 33% | 2.7 | 951 / 1045 |
| 2026-11-09-2 | 2026-11-09 | energy | 4c61cab | 3 | 3 of 3 | 30 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 100% | 2.7 | 950 / 1111 |
| 2026-11-10 | 2026-11-10 | healthcare first run | 43b0bfa | 3 | 3 of 3 | 30 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 67% | 2.7 | 827 / 973 |
| 2026-11-10 | 2026-11-10 | healthcare update | 43b0bfa | 3 | 3 of 3 | 15 of 15 | 0 | not recorded | not recorded | not recorded | 93% | 67% | 2.7 | 807 / 863 |
| 2026-11-12 | 2026-11-12 | healthcare first run | 6e26b2a | 3 | 3 of 3 | 30 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 67% | 1.3 | 645 / 745 |
| 2026-11-12 | 2026-11-12 | healthcare update | 6e26b2a | 3 | 3 of 3 | 15 of 15 | 0 | not recorded | not recorded | not recorded | 75% | 67% | 3.0 | 775 / 834 |
| 2026-11-12-2 | 2026-11-12 | energy | 6e26b2a | 3 | 3 of 3 | 30 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 100% | 2.0 | 897 / 1198 |
| 2026-11-24 | 2026-11-24 | healthcare first run | 99a566b | 1 | 0 of 1 | 9 of 10 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 3.0 | 889 / 889 |
| 2026-11-24 | 2026-11-24 | healthcare update | 99a566b | 1 | 1 of 1 | 5 of 5 | 0 | not recorded | not recorded | not recorded | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 2.0 | 918 / 918 |
| 2026-11-24-2 | 2026-11-24 | healthcare first run | 5ac8b27 | 3 | 3 of 3 | 30 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 67% | 1.7 | 711 / 916 |
| 2026-11-24-2 | 2026-11-24 | healthcare update | 5ac8b27 | 3 | 3 of 3 | 15 of 15 | 0 | not recorded | not recorded | not recorded | 100% | 33% | 2.3 | 864 / 1010 |
| 2026-11-24-3 | 2026-11-24 | energy | 5ac8b27 | 3 | 2 of 3 | 29 of 30 | 0 | not recorded | not recorded | not recorded | 100% | 67% | 2.3 | 906 / 1062 |
| 2026-11-24-4 | 2026-11-24 | healthcare first run | 5ecd749 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 100% | 1.7 | 678 / 731 |
| 2026-11-24-4 | 2026-11-24 | healthcare update | 5ecd749 | 3 | 2 of 3 | 10 of 11 | 1 | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | 100% | 50% | 2.0 | 887 / 944 |
| 2026-11-24-5 | 2026-11-24 | energy | 5ecd749 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 100% | 2.7 | 981 / 1068 |
| 2026-11-24-6 | 2026-11-24 | healthcare first run | 06ee1c4 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 1.0 | 636 / 820 |
| 2026-11-24-6 | 2026-11-24 | healthcare update | 06ee1c4 | 3 | 2 of 3 | 10 of 11 | 1 | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | 100% | 50% | 1.0 | 758 / 915 |
| 2026-11-25 | 2026-11-25 | energy | 06ee1c4 | 3 | 2 of 3 | 29 of 30 | 0 | Low 1; Medium 2 | Low 1; Medium 2 | Medium 3 | 100% | 67% | 1.3 | 746 / 997 |
| 2026-11-25-2 | 2026-11-25 | healthcare first run | 9660bb5 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 100% | 0.0 | 468 / 533 |
| 2026-11-25-2 | 2026-11-25 | healthcare update | 9660bb5 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 92% | 67% | 1.3 | 631 / 648 |
| 2026-11-25-2 | 2026-11-25 | energy | 9660bb5 | 3 | 2 of 3 | 20 of 21 | 1 | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | 100% | 100% | 1.5 | 2315 / 5342 |
| 2026-11-26 | 2026-11-26 | healthcare first run | 4e8e68c | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 100% | 0.7 | 589 / 775 |
| 2026-11-26 | 2026-11-26 | healthcare update | 4e8e68c | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 93% | 67% | 0.7 | 487 / 580 |
| 2026-11-26 | 2026-11-26 | energy | 4e8e68c | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 1.0 | 707 / 742 |
| 2026-11-27 | 2026-11-27 | healthcare first run | a7fd255 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 0.0 | 491 / 579 |
| 2026-11-27 | 2026-11-27 | healthcare update | a7fd255 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 1.3 | 993 / 1412 |
| 2026-11-27-2 | 2026-11-27 | healthcare first run | 668c58c | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 0.7 | 533 / 689 |
| 2026-11-27-2 | 2026-11-27 | healthcare update | 668c58c | 3 | 2 of 3 | 14 of 15 | 0 | Low 1; Medium 2 | Low 1; Medium 2 | Medium 3 | 100% | 67% | 1.3 | 626 / 690 |
| 2026-11-27-2 | 2026-11-27 | energy | 668c58c | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 1.0 | 664 / 841 |
| 2026-11-28 * | 2026-11-28 | healthcare first run | a932e98 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 0.3 | 897 / 1071 |
| 2026-11-28 * | 2026-11-28 | healthcare update | a932e98 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 63% | 100% | 0.3 | 996 / 1129 |
| 2026-11-28-2 * | 2026-11-28 | healthcare first run | a932e98 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 0.7 | 1097 / 1215 |
| 2026-11-28-2 * | 2026-11-28 | healthcare update | a932e98 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 63% | 33% | 1.7 | 1039 / 1169 |
| 2026-11-29 | 2026-11-29 | healthcare first run | 41a79f0 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 33% | 0.3 | 514 / 618 |
| 2026-11-29 | 2026-11-29 | healthcare update | 41a79f0 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 85% | 67% | 0.7 | 615 / 722 |
| 2026-11-29 | 2026-11-29 | energy | 41a79f0 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 1.0 | 782 / 810 |
| 2026-11-29-2 | 2026-11-29 | healthcare first run | bfc0658 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 0.0 | 436 / 486 |
| 2026-11-29-2 | 2026-11-29 | healthcare update | bfc0658 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 33% | 1.0 | 658 / 779 |
| 2026-11-29-2 | 2026-11-29 | energy | bfc0658 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 67% | 1.0 | 621 / 673 |
| 2026-11-29-3 | 2026-11-29 | healthcare first run | 64f8651 | 1 | 0 of 1 | 9 of 10 | 0 | Low 1 | Low 1 | Medium 1 | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 2.0 | 565 / 565 |
| 2026-11-29-3 | 2026-11-29 | healthcare update | 64f8651 | 1 | 1 of 1 | 5 of 5 | 0 | Medium 1 | Medium 1 | Medium 1 | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 1.0 | 790 / 790 |
| 2026-11-29-3 | 2026-11-29 | energy | 64f8651 | 1 | 1 of 1 | 10 of 10 | 0 | Medium 1 | Medium 1 | Medium 1 | n/a (fewer than 2 finished runs) | n/a (fewer than 2 finished runs) | 1.0 | 640 / 640 |
| 2026-11-29-4 | 2026-11-29 | healthcare first run | 64f8651 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 33% | 0.0 | 492 / 531 |
| 2026-11-29-4 | 2026-11-29 | healthcare update | 64f8651 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 58% | 67% | 0.7 | 561 / 579 |
| 2026-11-29-5 | 2026-11-29 | healthcare first run | b409305 | 3 | 2 of 3 | 29 of 30 | 0 | Low 1; Medium 2 | Low 1; Medium 2 | Medium 3 | 100% | 67% | 1.0 | 563 / 656 |
| 2026-11-29-5 | 2026-11-29 | healthcare update | b409305 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 33% | 0.3 | 569 / 742 |
| 2026-11-29-5 | 2026-11-29 | energy | b409305 | 3 | 2 of 3 | 29 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 100% | 1.0 | 681 / 764 |
| 2026-12-04 | 2026-12-04 | healthcare first run | 38d7816 | 3 | 1 of 3 | 28 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 89% | 67% | 1.7 | 576 / 687 |
| 2026-12-04 | 2026-12-04 | healthcare update | 38d7816 | 3 | 3 of 3 | 15 of 15 | 0 | Medium 3 | Medium 3 | Medium 3 | 56% | 100% | 1.7 | 626 / 759 |
| 2026-12-04 | 2026-12-04 | energy | 38d7816 | 3 | 3 of 3 | 30 of 30 | 0 | Medium 3 | Medium 3 | Medium 3 | 100% | 100% | 2.0 | 688 / 729 |
| 2026-12-04-2 | 2026-12-04 | healthcare first run | bcb19ec | 3 | 3 of 3 | 30 of 30 | 0 | Medium 2; High 1 | Medium 2; High 1 | Medium 3 | 87% | 67% | 0.3 | 189 / 210 |
| 2026-12-04-2 | 2026-12-04 | healthcare update | bcb19ec | 3 | 2 of 3 | 10 of 11 | 1 | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | Medium 2 (2 of 3 runs) | 100% | 100% | 0.0 | 192 / 225 |
| 2026-12-04-2 | 2026-12-04 | energy | bcb19ec | 3 | 2 of 3 | 29 of 30 | 0 | Medium 2; High 1 | Medium 2; High 1 | Medium 3 | 67% | 100% | 1.0 | 214 / 280 |
| 2026-12-04-3 | 2026-12-04 | healthcare first run | f74500d | 5 | 2 of 5 | 37 of 41 | 1 | Medium 2; High 2 (4 of 5 runs) | Medium 2; High 2 (4 of 5 runs) | Medium 4 (4 of 5 runs) | 57% | 50% | 1.3 | 301 / 479 |
| 2026-12-04-3 | 2026-12-04 | healthcare update | f74500d | 5 | 2 of 5 | 14 of 17 | 2 | Medium 3 (3 of 5 runs) | Low 1; Medium 2 (3 of 5 runs) | Low 1; Medium 2 (3 of 5 runs) | 32% | 67% | 2.0 | 258 / 388 |
| 2026-12-04-3 | 2026-12-04 | energy | f74500d | 5 | 0 of 5 | 41 of 50 | 0 | Medium 3; High 2 | Low 3; Medium 2 | Low 4; Medium 1 | 57% | 80% | 1.2 | 266 / 287 |
| 2026-12-04-4 | 2026-12-04 | healthcare first run | 693d2ab | 5 | 4 of 5 | 40 of 41 | 1 | Medium 3; High 1 (4 of 5 runs) | Medium 3; High 1 (4 of 5 runs) | Medium 4 (4 of 5 runs) | 78% | 50% | 0.5 | 227 / 380 |
| 2026-12-04-4 | 2026-12-04 | healthcare update | 693d2ab | 5 | 4 of 5 | 20 of 21 | 1 | Medium 4 (4 of 5 runs) | Medium 4 (4 of 5 runs) | Medium 4 (4 of 5 runs) | 76% | 100% | 0.8 | 182 / 307 |
| 2026-12-04-4 | 2026-12-04 | energy | 693d2ab | 5 | 0 of 5 | 45 of 50 | 0 | Medium 4; High 1 | Medium 4; High 1 | Medium 5 | 90% | 80% | 0.2 | 180 / 228 |

# Things we are watching

## 1. Confidence Low on the first answer (issue 14)

| Count | How many | Folders it came from |
| --- | --- | --- |
| The first answer was Low | 4 of 138 stages that saved the first answer (3%) | 2026-11-25 (energy run 1); 2026-11-27-2 (update run 3); 2026-11-29-3 (healthcare run 1); 2026-11-29-5 (healthcare run 3) |
| The model's final answer was Low (after any retry, before code checks) | 8 of 138 | 2026-11-25 (energy run 1); 2026-11-27-2 (update run 3); 2026-11-29-3 (healthcare run 1); 2026-11-29-5 (healthcare run 3); 2026-12-04-3 (energy runs 1, 3, 5; update run 2) |
| The answer kept at the end was Low | 11 of 214 stages with a finished answer (5%) | 2026-11-24 (healthcare run 1); 2026-11-24-3 (energy run 1); 2026-11-25 (energy run 1); 2026-11-27-2 (update run 3); 2026-11-29-3 (healthcare run 1); 2026-11-29-5 (healthcare run 3); 2026-12-04-3 (energy runs 1, 3, 4, 5; update run 2) |
| First answer not recorded | 76 finished stages from older scorecards, plus 11 stages that stopped with an error and gave no answer | first saved in 2026-11-24-4 |

Every stage counted: 225 in 36 scorecard folders.

**In plain words**

- The hand count of 4 matches the answer **kept at the end**: 11 stages ended Low, and 11 of them failed the "acceptable pattern confidence" hard check.
- It does not match the **first** answer. Of the 138 stages that saved the first answer, 4 began Low.
- 2 of the 11 kept-Low stages come from before the first answer was saved (2026-11-24 (healthcare run 1); 2026-11-24-3 (energy run 1)). Whether they began Low is not recorded.
- I can't reproduce the 124. The saved scorecards hold 225 stages (214 with a finished answer). Counting folder by folder, the running total is 120 before 2026-11-27-2 and 129 after it, so 124 is not at a folder boundary. I could not tell which stages the hand count covered. Not sure.

| Folder | Stage | Run | First answer | Model's final | Records support | Kept |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-24 | healthcare | 1 | not recorded | not recorded | not recorded | Low |
| 2026-11-24-3 | energy | 1 | not recorded | not recorded | not recorded | Low |
| 2026-11-25 | energy | 1 | Low | Low | Medium | Low |
| 2026-11-27-2 | update | 3 | Low | Low | Medium | Low |
| 2026-11-29-3 | healthcare | 1 | Low | Low | Medium | Low |
| 2026-11-29-5 | healthcare | 3 | Low | Low | Medium | Low |
| 2026-12-04-3 | energy | 1 | High | Low | Low | Low |
| 2026-12-04-3 | energy | 3 | Medium | Low | Low | Low |
| 2026-12-04-3 | energy | 4 | High | Medium | Low | Low |
| 2026-12-04-3 | energy | 5 | Medium | Low | Low | Low |
| 2026-12-04-3 | update | 2 | Medium | Low | Low | Low |

## 2. The compliment HC-CMP-4475 cited as supporting evidence

| Count | How many | Folders it came from |
| --- | --- | --- |
| The saved final answer cites it as supporting evidence | 2 of 151 finished healthcare stages | 2026-11-04-4 (update run 3); 2026-11-29-4 (update run 3) |
| ...and the hard check "counter-evidence cited as support" is part of that stage's checks | 0 of 2 | none |
| The hard check "counter-evidence cited as support" failed | 0 of 78 stages that have the check | none |
| Cited by the model, then caught by the check against the record (asked again) | 12 stages | 2026-11-27 (update runs 1, 3); 2026-11-27-2 (update runs 1, 2); 2026-11-28-2 (update runs 1, 3); 2026-11-29 (update runs 1, 2); 2026-11-29-2 (update runs 2, 3); 2026-11-29-3 (update run 1); 2026-11-29-5 (update run 2) |
| ...fixed on the retry | 7 | 2026-11-27 (update runs 1, 3); 2026-11-27-2 (update run 2); 2026-11-28-2 (update run 1); 2026-11-29 (update runs 1, 2); 2026-11-29-2 (update run 3) |
| ...removed after the retry | 5 | 2026-11-27-2 (update run 1); 2026-11-28-2 (update run 3); 2026-11-29-2 (update run 2); 2026-11-29-3 (update run 1); 2026-11-29-5 (update run 2) |
| ...still cited in the final answer | 0 | none |

**In plain words**

- **Not caught:** 2 saved final answers cite the compliment as support (2026-11-04-4 (update run 3); 2026-11-29-4 (update run 3)). The scorecard's "counter-evidence cited as support" check did not run on that stage (it is only part of the healthcare first run and energy stages: 78 stages have it), so the scorecard shows no failure.
- **Caught:** in 12 stages the model cited it and the wording check against the record (a threshold in the finding, a different figure in the quote) found the mismatch and asked again (7 fixed on the retry, 5 removed after it). Example: "HC-CMP-4475: the finding says "Waits after rooming over 60 minutes", but its quote gives 15 minutes ("Patient feedback (compliment): was seen by a physician about 15 minu..."
- All of the catches are in later scorecards (first: 2026-11-27). Earlier scorecards have no such log entries; whether the check existed then, or the model simply did not cite it, is not recorded.

## 3. Options step stopped with no "Learn more" option (issue 15)

| Count | How many | Folders it came from |
| --- | --- | --- |
| The stage stopped: the options step ended with no "Learn more" option | 3 of 225 stages | 2026-11-04-4 (update run 1); 2026-11-24-4 (update run 2); 2026-11-24-6 (update run 1) |
| ...of those, the stopped answers were saved (failed_steps) | 1 of 3 | 2026-11-24-6 (update run 1) |
| The first options answer lacked it, the retry fixed it, the stage went on | 5 stages | 2026-11-26 (healthcare run 1); 2026-11-28-2 (update run 3); 2026-11-29 (healthcare run 3); 2026-11-29-5 (healthcare run 2); 2026-12-04 (update run 2) |

**In plain words**

- 3 stages stopped this way, in 3 scorecard folders. The second kind (retry fixed it) shows the retry can work: 2026-11-26 (healthcare run 1); 2026-11-28-2 (update run 3); 2026-11-29 (healthcare run 3); 2026-11-29-5 (healthcare run 2); 2026-12-04 (update run 2).
- The saved files do not say when the fix for issue 15 went in, so this report does not split the counts into before and after. The folder names above are in date order (2026-11-04 to 2026-12-04-4).

## 4. An answer that ran on and was stopped (issue 16)

| Folder | Where | What the saved file says | Outcome | Seconds |
| --- | --- | --- | --- | --- |
| 2026-11-27 | update run 1 | Stopped by the length cap (ran on past 8,192 tokens), analysis step | retry finished; the stage went on | 1412 |
| 2026-12-04-3 | healthcare run 3 | Stopped by the length cap () | stage stopped | 479 |
| 2026-12-04-3 | update run 4 | Stopped by the length cap () | stage stopped | 290 |
| 2026-12-04-4 | healthcare run 4 | Stopped by the length cap (ran on past 8,192 tokens), reviewCard step | retry finished; the stage went on | 380 |
| 2026-11-25-2 | energy run 2 | Ollama stopped mid-answer: "unexpected EOF". The file does not say what the answer was doing | stage stopped | 5342 (typical for this stage: 742) |

**In plain words**

- 4 stages saved the length cap's message ("ran on past ... tokens"). 2 of them went on after one more try.
- 1 stage stopped with Ollama's "unexpected EOF" and took far longer than normal (5342 seconds). The saved file does not say it was a runaway answer; docs/STATUS.md (issue 16) says that is what it was. So: not recorded in the file itself.

## 5. Sentences that state a cause as fact

The wording check flags a sentence that says one thing caused another ("leading to", "causing", "due to"). It keeps the sentence as written and shows it to people.

| Folder | Finished stages with the check | Sentences flagged | Stages with at least one |
| --- | --- | --- | --- |
| 2026-11-25-2 | 8 | 26 | 7 |
| 2026-11-26 | 9 | 18 | 6 |
| 2026-11-27 | 6 | 11 | 5 |
| 2026-11-27-2 | 9 | 17 | 7 |
| 2026-11-28 | 6 | 9 | 4 |
| 2026-11-28-2 | 6 | 5 | 3 |
| 2026-11-29 | 9 | 17 | 7 |
| 2026-11-29-2 | 9 | 9 | 5 |
| 2026-11-29-3 | 3 | 5 | 3 |
| 2026-11-29-4 | 6 | 12 | 5 |
| 2026-11-29-5 | 9 | 23 | 8 |
| 2026-12-04 | 9 | 14 | 7 |
| 2026-12-04-2 | 8 | 2 | 2 |
| 2026-12-04-3 | 12 | 3 | 3 |
| 2026-12-04-4 | 13 | 5 | 5 |
| **All** | 122 | 176 | 77 |

**In plain words**

- 176 sentences were flagged in 77 of 122 stages that have the check.
- The words that triggered it: "leading to" 101, "led to" 19, "due to" 16, "as a result" 12, "leads to" 7, "causing" 7, "resulting in" 7, "resulted in" 4, "as a result of" 3, "results in" 1, "caused" 1.
- Example: Records suggest that while the number of active permits remained high, the number of inspectors on duty did not increase, leading to a backlog of inspections and a delay in permit issuance.
- Not recorded: 21 folders have no saved wording-check result (2026-11-04, 2026-11-04-2, 2026-11-04-3, 2026-11-04-4, 2026-11-04-6, 2026-11-05, 2026-11-05-2, 2026-11-05-3, 2026-11-05-4, 2026-11-09, 2026-11-09-2, 2026-11-10, 2026-11-12, 2026-11-12-2, 2026-11-24, 2026-11-24-2, 2026-11-24-3, 2026-11-24-4, 2026-11-24-5, 2026-11-24-6, 2026-11-25). Their count is not recorded, not zero.

## 6. Update runs citing only one flow record per time window

A time window is the day in a flow record's id (2026-09-20 and 2026-09-22). "One per window" means the update run cited a flow record from each window but only one in each.

| Count | How many | Folders it came from |
| --- | --- | --- |
| Finished update runs | 73 |  |
| Cited only one flow record per window | 8 of 73 | 2026-11-28 (update run 1); 2026-11-28-2 (update run 2); 2026-11-29-4 (update run 2); 2026-12-04 (update run 1); 2026-12-04-2 (update runs 2, 3); 2026-12-04-4 (update runs 2, 4) |
| Cited no flow record from some window (only the first window, or none) | 4 of 73 | 2026-11-04-6 (update run 1); 2026-11-05 (update run 1); 2026-11-12 (update run 1); 2026-12-04-3 (update run 5) |

| Folder | Update runs finished | Citation agreement | One flow record per window | Some window not cited | Note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-04 | 1 | n/a (fewer than 2 finished runs) | none | none |  |
| 2026-11-04-3 | 1 | n/a (fewer than 2 finished runs) | none | none |  |
| 2026-11-04-4 | 2 | 80% | none | none |  |
| 2026-11-04-6 | 3 | 68% | none | run 1 |  |
| 2026-11-05 | 3 | 78% | none | run 1 |  |
| 2026-11-05-3 | 3 | 93% | none | none |  |
| 2026-11-09 | 3 | 93% | none | none |  |
| 2026-11-10 | 3 | 93% | none | none |  |
| 2026-11-12 | 3 | 75% | none | run 1 |  |
| 2026-11-24 | 1 | n/a (fewer than 2 finished runs) | none | none |  |
| 2026-11-24-2 | 3 | 100% | none | none |  |
| 2026-11-24-4 | 2 | 100% | none | none |  |
| 2026-11-24-6 | 2 | 100% | none | none |  |
| 2026-11-25-2 | 3 | 92% | none | none |  |
| 2026-11-26 | 3 | 93% | none | none |  |
| 2026-11-27 | 3 | 100% | none | none |  |
| 2026-11-27-2 | 3 | 100% | none | none |  |
| 2026-11-28 | 3 | 63% | run 1 | none | see NOTE.md |
| 2026-11-28-2 | 3 | 63% | run 2 | none | see NOTE.md |
| 2026-11-29 | 3 | 85% | none | none |  |
| 2026-11-29-2 | 3 | 100% | none | none |  |
| 2026-11-29-3 | 1 | n/a (fewer than 2 finished runs) | none | none |  |
| 2026-11-29-4 | 3 | 58% | run 2 | none |  |
| 2026-11-29-5 | 3 | 100% | none | none |  |
| 2026-12-04 | 3 | 56% | run 1 | none |  |
| 2026-12-04-2 | 2 | 100% | run 2, run 3 | none |  |
| 2026-12-04-3 | 3 | 32% | none | run 5 |  |
| 2026-12-04-4 | 4 | 76% | run 2, run 4 | none |  |

**Records cited by those runs**

| Folder | Run | Records cited |
| --- | --- | --- |
| 2026-11-28 | 1 | HC-CMP-4471, HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 |
| 2026-11-28-2 | 2 | HC-CMP-4471, HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 |
| 2026-11-29-4 | 2 | HC-CMP-4471, HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 |
| 2026-12-04 | 1 | HC-CMP-4471, HC-FLOW-20260920-1500, HC-FLOW-20260922-1400 |
| 2026-12-04-2 | 2 | HC-CMP-4471, HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 |
| 2026-12-04-2 | 3 | HC-CMP-4471, HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 |
| 2026-12-04-4 | 2 | HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 |
| 2026-12-04-4 | 4 | HC-CMP-4471, HC-FLOW-20260920-1500, HC-FLOW-20260922-1400, HC-INC-99102 |

**In plain words**

- 8 update runs cited one flow record per window (2026-11-28 (update run 1); 2026-11-28-2 (update run 2); 2026-11-29-4 (update run 2); 2026-12-04 (update run 1); 2026-12-04-2 (update runs 2, 3); 2026-12-04-4 (update runs 2, 4)). In each of those folders the other two update runs cited several records per window, and citation agreement fell to 63% and 63% and 58% and 56% and 100% and 76%.
- Before that, update citation agreement below 100% had a different cause: 4 runs cited only the first window's records (2026-11-04-6 (update run 1); 2026-11-05 (update run 1); 2026-11-12 (update run 1); 2026-12-04-3 (update run 5)).
- Leave out the one-per-window run in 2026-11-28 and the other 2 update runs agree 100%. So that one run accounts for the drop.
- Leave out the one-per-window run in 2026-11-28-2 and the other 2 update runs agree 100%. So that one run accounts for the drop.
- Leave out the one-per-window run in 2026-11-29-4 and the other 2 update runs agree 90%. So that one run accounts for the drop.
- Leave out the one-per-window run in 2026-12-04 and the other 2 update runs agree 100%. So that one run accounts for the drop.
- Leave out the one-per-window run in 2026-12-04-2 and the other 0 update runs agree n/a. So that one run accounts for the drop.
- Leave out the one-per-window run in 2026-12-04-4 and the other 2 update runs agree 100%. So that one run accounts for the drop.
- Lowest update citation agreement in a folder without a one-per-window run: 32% (2026-12-04-3).
- The saved files do not say why the model cited fewer records in those runs: the cause is not recorded. Both folders carry a NOTE.md about the code version (see Notes).

## Notes

**2026-11-28/NOTE.md** (copied as it is):

> # Note on the code version
> 
> The scorecard says code `a932e98`, but this run used the uncommitted change to
> `src/prompts/pattern.js` (multi-window confidence, issue 14), committed afterwards as `4ee65b6`
> on branch `i-am-m-e-confidence-consistency`. Runs `2026-11-28` and `2026-11-28-2` ran at the same
> time in the same worktree, so they shared the model and were slower than usual.

**2026-11-28-2/NOTE.md** (copied as it is):

> # Note on the code version
> 
> The scorecard says code `a932e98`, but this run used the uncommitted change to
> `src/prompts/pattern.js` (multi-window confidence, issue 14), committed afterwards as `4ee65b6`
> on branch `i-am-m-e-confidence-consistency`. Runs `2026-11-28` and `2026-11-28-2` ran at the same
> time in the same worktree, so they shared the model and were slower than usual.

**Check against the scorecards.** Every value in the table above that scorecard.md also prints (hard pass rate, step errors, retries, seconds, and the three agreements) was compared with what scorecard.md says. 516 values compared, 0 differences.
