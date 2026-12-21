# Phase 1 | Batch Experiments

## Changelog

Batch 1.1.1 clarifies the input-tracking label without changing the measure or export keys. Browser tests check the visible sample counts, including partial and complete exclusions. The Research Suite workflow checks push events on main as well as PRs and verifies the five unminified v1 engine copies.

Batch 1.1 added an eight-arm recall benchmark, input-tracking error, per-control seed intervals and a norm audit to both hosts. CSV and manifests include the new results. The original ON and OFF paths, engine sources, state hashes and golden fixtures remain unchanged.

The Lab and Recall comparison now run the same paired experiments locally. The suite embeds the pinned Recall document with its script hashes intact. Its policy permits local blob workers while retaining the network restriction. BlackBox recognizes a Batch manifest and explains how to reopen it.

| View | 390 px | 1440 px |
| --- | --- | --- |
| State Dynamics Lab | [Setup](lab-setup-390x844.png) · [Results](lab-results-390x844.png) | [Setup](lab-setup-1440x950.png) · [Results](lab-results-1440x950.png) |
| Recall comparison | [Setup](recall-setup-390x844.png) · [Results](recall-results-390x844.png) | [Setup](recall-setup-1440x950.png) · [Results](recall-results-1440x950.png) |
| Lab controls | [Table](lab-controls-390x844.png) · [Audit](lab-controls-end-390x844.png) · [Plot](lab-distribution-390x844.png) | [Table](lab-controls-1440x950.png) · [Plot](lab-distribution-1440x950.png) |
| Recall controls | [Table](recall-controls-390x844.png) · [Audit](recall-controls-end-390x844.png) · [Plot](recall-distribution-390x844.png) | [Table](recall-controls-1440x950.png) · [Plot](recall-distribution-1440x950.png) |
| BlackBox manifest guidance | [Mobile](https://github.com/donaldtuttle/BlackBox-app/blob/29e76f3ff78a5ce9a80f84b59c1a78a50097c3de/docs/phase-1/guard-chromium-390x844.png) | [Desktop](https://github.com/donaldtuttle/BlackBox-app/blob/29e76f3ff78a5ce9a80f84b59c1a78a50097c3de/docs/phase-1/guard-chromium-1440x950.png) |

These screenshots use an unstarted Lab configuration or synthetic data. [Phase 0 includes the original five views and regression checks](../phase-0).

## One reproducible example

Open Recall comparison, select **Batch** and keep the synthetic demo. Select **Coherence** as the required primary metric. Keep seeds 0 through 255, recall off after step 118 and window 119 through 159. Run with bootstrap seed 20261220.

Each observer seed sees identical tokens and probabilities in both conditions. The 41 paired steps (autocorrelated) yield one change per seed. All 256 changes were negative. Mean Δρ was −0.045182 and the 95% percentile bootstrap interval was [−0.045994, −0.044356]. This interval describes variation across observer seeds for this fixed synthetic sequence. It says nothing about other prompts or model quality.

Download CSV and a manifest. Select Load manifest and rerun. The app checks the same summary and CSV checksum. Reselect the original file and run for private inputs. The manifest uses a SHA-256 digest and omits text, token alternatives and probabilities. Inputs and cancelled work remain local. Close the tab to discard in-memory work. Native hash mismatches are shown as exclusions and never treated as a zero effect.

## Can self-steering explain the result?

**Coherence (ρ)** is an internal state-input alignment and steering score. Recall changes the input used to calculate it. A higher value alone cannot demonstrate useful memory or correct answers.

**Input-tracking error (identity forecast)** measures the Euclidean distance between the entering state and that step's raw 12D input, before adaptive noise, recall or updates. Lower means closer tracking. All arms see the same input and enter step 119 with the same state. Their tracking scores can first differ at step 120. The export fields retain the original names `prediction` and `deltaPrediction` for compatibility.

The six direction controls use the actual same-seed Recall ON injection norm at each step. If that norm is zero, all six inject zero. The control labelled fixed direction uses one random unit direction per seed and the reference strength schedule. Reversed memory uses the negative of the ON injection. Random and least-similar controls read their own evolving summaries. The running average and state echo read and write no stored summaries after the cutoff. They still receive the reference strength schedule. This separates direction from magnitude, without showing how to generate those strengths independently.

| Arm minus Recall ON | Mean Δρ | 95% CI across seeds | Seeds with Δρ < 0 | Mean Δ tracking error |
| --- | ---: | ---: | ---: | ---: |
| Recall ON | 0 | [0, 0] | 0 | 0 |
| Recall OFF | −0.04518197 | [−0.04599391, −0.04435630] | 256 | −0.01487376 |
| Running average | −0.00001748 | [−0.00001985, −0.00001509] | 213 | −0.00002154 |
| State echo | −0.00010011 | [−0.00010497, −0.00009522] | 253 | −0.00010107 |
| Random memory | +0.00001016 | [−0.00000007, +0.00002041] | 117 | +0.00011160 |
| Least similar | −0.00000973 | [−0.00002430, +0.00000456] | 123 | +0.00022233 |
| Fixed direction | −0.04717719 | [−0.04919145, −0.04517733] | 256 | −0.01536685 |
| Reversed memory | −0.09335917 | [−0.09506104, −0.09164783] | 256 | −0.02964721 |

These are the 0–255 results with 10,000 whole-seed resamples, bootstrap seed 20261220 and type 7 percentiles. The app reports both intervals. The OFF minus ON coherence contrast was primary. Other contrasts are exploratory. No equivalence margin was set. In this example the norm audit counted 62,976 matches and a maximum absolute residual of 1.11 × 10⁻¹⁶.

A second check used 256 explicit seeds drawn with Mulberry32 from 0x20261220. The default Batch master-seed generator is different. The paired adapter test generates the second list directly. On that list, norm matching reduced the random-memory Δρ from +0.008702 to +0.00001369 and the least-similar Δρ from +0.017722 to +0.00000916. The residual random contrast had an exploratory 95% interval of [+0.00000334, +0.00002364]. The least-similar interval included zero. Removing a length advantage does not imply that direction has exactly zero effect.

## What does the tracking difference mean?

On the Mulberry32 list, mean tracking error fell by 0.014906 with recall disabled and 0.014747 with an unrelated fixed direction. Each fell on all 256 seeds. The ratio of those mean changes is 98.94%. On seeds 0–255 it is 103.32%. These ratios describe this demonstration and do not estimate a causal share.

A simple check uses a zero vector for every guess. Its error is just the length of the raw input, averaged over steps 119–159. On the Mulberry32 list, zero scored **0.938668**, lower than Recall ON (1.147409), OFF (1.132504) or fixed direction (1.132662). Shorter states can score better without capturing more useful information. The test runs in the [shared adapter checks](https://github.com/donaldtuttle/state-dynamics-engine/blob/073a472cd6ebee22097e931007869982c84a1706/apps/simulator/batch/core-test.cjs).

The score includes three probability features and nine token-hash features. The hash features are deterministic and can repeat when tokens repeat. Neither tracking nor coherence measures answer quality. Testing whether stored information helps would require an independent target, such as a held-out continuation of a repeating sequence scored against memory-free forecasts.

The [MEMORY-FORECAST follow-up](../memory-forecast/README.md) tested separate forecast targets, matched feedback controls and partial reminders. The first two tests found no practical forecasting benefit from recall. The later tests distinguish what a reader can extract from what R¹² selects.

## Audit and replay

The diagnostic state hashes use `toFixed(6)` for latent components, coherence and input energy or strength. Equal hashes alone cannot certify full-precision equality. [BlackBox audit rules](https://github.com/donaldtuttle/BlackBox-app/blob/29e76f3ff78a5ce9a80f84b59c1a78a50097c3de/README.md#audit-and-replay) describe the separate replay checks. Use the same build and browser version to reproduce full-precision CSV checksums. The app flags cross-browser differences. Earlier manifests require their original Batch build.

## Source pins and checks

The Phase 0 and 1 PRs were merged on December 20, 2026. [Batch 1.1.0](https://github.com/donaldtuttle/R12-app/tree/4c33c0ef38038c5afe1eb8cd94c7887081e5ce21) remains available to reproduce its manifests. For this revision, see the [shared module and methods](https://github.com/donaldtuttle/state-dynamics-engine/tree/073a472cd6ebee22097e931007869982c84a1706/apps/simulator/batch), [Recall](https://github.com/donaldtuttle/AI-Meter-app/tree/71831e1eaa9291ef5c7aded90c450fc32abca04d) and [BlackBox](https://github.com/donaldtuttle/BlackBox-app/tree/29e76f3ff78a5ce9a80f84b59c1a78a50097c3de).

The [workflow](../../.github/workflows/research-suite.yml) checks out immutable inputs, builds the Lab and checks all three Playwright engines. With sibling checkouts at those revisions, use Node 24.24.0 and Python 3. From R12-app run

```sh
(cd ../state-dynamics-engine && npm ci && npm --prefix apps/simulator ci && npm --prefix apps/simulator run check)
(cd checks && npm ci --ignore-scripts && node node_modules/playwright/cli.js install chromium firefox webkit)
python3 ../AI-Meter-app/tools/attach-batch.py --module ../state-dynamics-engine/apps/simulator/public/assets/batch.js --commit 073a472cd6ebee22097e931007869982c84a1706 --check
python3 tools/build-suite.py --check
node ../state-dynamics-engine/apps/simulator/batch/check-v1.cjs index.html ../AI-Meter-app/index.html ../AI-Meter-app/recall.html
set -e
for browser in chromium firefox webkit
do
  node checks/golden.cjs suite.html ../state-dynamics-engine/apps/simulator/dist "$browser"
  node checks/meter.cjs suite.html "$browser"
  node checks/batch.cjs suite.html ../state-dynamics-engine/apps/simulator/dist "$browser"
  node checks/inputs.cjs ../AI-Meter-app/recall.html "$browser"
  NODE_PATH="$PWD/checks/node_modules" node ../BlackBox-app/v2/batch-guard.cjs "$browser"
done
```

Both per-step hash arrays include the initial state. Any mismatch reports the first differing step and stops the check. The browser tests also exercise the worker pool, cancellation and resumed fallback, the active Lab snapshot, source matching, exclusions, privacy and manifest reload. The only damaged hashes used in tests are deliberate changes to synthetic input copies held in memory.

## What I did not change

- [x] Engine files, transition math, RNG, native seeds, hashes and regression values
- [x] Existing file formats and original synthetic sequence
- [x] Private recordings, frozen experiments, archives and downloads
- [x] Features reserved for Phases 2–5
