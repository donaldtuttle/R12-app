# R12 memory and forecasting

**Research checkpoint · 21 December 2026 · Experiments paused**

R12 can keep a record of an event and still pick the wrong record when given a reminder. In a two-event test, the eight newest summaries covered only background input. They won **79.59%** of the main lookup requests. This figure comes from an [exploratory reanalysis of saved MF-6 states](exploratory/README.md).

The seven studies asked three different questions. Does feedback improve a forecast? Can an external reader use an earlier experience? Can R12 find that experience by itself? Each question has its own score.

[Study results and limits](studies.md) · [Code and exploratory analysis](exploratory/README.md) · [Results tables](tables/README.md) · [Audit record](study-records.json) · [Earlier tests](studies.md#earlier-tests)

## What we found

| Study | Test | Result |
|---|---|---|
| [MF-1](studies.md#mf-1) | Predict what follows a returning pattern or condition | Switching recall on raised forecast error by 0.86% and 2.38%, respectively. |
| [MF-2](studies.md#mf-2) | Make an early clue necessary | A reader of the final state reduced error by 0.97% with recall and 1.15% without it. Neither met the two-point target. |
| [MF-3](studies.md#mf-3) | Check what survives 96 distractions | A nonlinear reader of one snapshot reduced error by 0.97%. Giving a reader a second, matched history with the opposite clue allowed a 96.66% reduction. |
| [MF-4](studies.md#mf-4) | Hide when the clue started | An external reader that knew the duration found a change overlapping the clue in 1,883 of 2,048 histories and cut error by 48.69%. |
| [MF-5](studies.md#mf-5) | Add a stronger, longer competitor | An external reader using deliberately distinct tags cut error by 62.64%. State echo and a running average reproduced the scan's gain over recall off. |
| [MF-6](studies.md#mf-6) | Ask R12 itself using half a pattern | With equal events, it selected the earlier one on 11 of 8,192 requests for it and the later one on 1,276 of 8,192 requests for it. |
| [MF-7](studies.md#mf-7) | Vary the delay and what happens during it | At 96 updates, a repeated event in place of 24 random inputs reduced hits from 23.97% to 0.44%. Quiet updates alone could also displace the target. |

MF-1 compares forecast error with recall off. MF-2 to MF-5 report the reduction in mean squared error relative to guessing zero, the best guess when the clue is unavailable in these paired tasks. MF-6 and MF-7 count whether the selected summary came from the requested time window. Choosing the right window alone cannot demonstrate recovery of the missing values.

## Why recent summaries often win

R12 compares each saved summary with its current state. The code gives no explicit bonus for age. In the recorded histories, recent summaries tended to look more like that state. A lead of less than one thousandth of a point on the similarity scale often decided the winner.

[![Exploratory MF-6 results. Mean similarity rose from 0.9345 to 0.9869 across the 26 slots. The newest slot won 33.18% of requests.](exploratory/recency.svg)](exploratory/README.md)

## Scope and status

The experiments used synthetic numerical inputs with the [Batch 1.1.1 R12 v1 external-input adapter](https://github.com/donaldtuttle/state-dynamics-engine/tree/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/batch). These results apply to those inputs, settings and readers. They do not measure language-model accuracy, human memory or the separate State Dynamics v2 engine.

Each original study used local design and execution locks before its held-out run. All seven passed their recorded validity checks with zero exclusions. **None was owner-registered.** The [status correction and audit guide](tables/README.md#provenance) explain the superseded MF-1 entry and limits of seed verification. MF-7 was already complete when the MF-6 reanalysis was requested. The reanalysis is retrospective and did not trigger another run.

This checkpoint contains aggregate results and a read-only analysis script. Original study archives remain separate. No personal recordings, prompts or model outputs are included. The proposed S1 stability study remains outside this record.

[Back to the simulator](../../README.md) · [Batch methods and control results](../phase-1/README.md)
