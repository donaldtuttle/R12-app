# Phase 1 | Batch Experiments

## Changelog

The Lab and Recall comparison now run the same paired experiments locally. The suite embeds the pinned Recall document with its script hashes intact. Its policy permits local blob workers while retaining the network restriction. BlackBox recognizes a Batch manifest and explains how to reopen it.

| View | 390 px | 1440 px |
| --- | --- | --- |
| State Dynamics Lab | [Setup](lab-setup-390x844.png) · [Results](lab-results-390x844.png) | [Setup](lab-setup-1440x950.png) · [Results](lab-results-1440x950.png) |
| Recall comparison | [Setup](recall-setup-390x844.png) · [Results](recall-results-390x844.png) | [Setup](recall-setup-1440x950.png) · [Results](recall-results-1440x950.png) |
| BlackBox manifest guidance | [Mobile](https://github.com/donaldtuttle/BlackBox-app/blob/0c9ac0e3ef4d81d9603c8ae8ce4d56edd8728252/docs/phase-1/guard-chromium-390x844.png) | [Desktop](https://github.com/donaldtuttle/BlackBox-app/blob/0c9ac0e3ef4d81d9603c8ae8ce4d56edd8728252/docs/phase-1/guard-chromium-1440x950.png) |

These screenshots use an unstarted Lab configuration or synthetic data. [Phase 0 includes the original five views and regression checks](../phase-0).

## One reproducible example

Open Recall comparison, select **Batch** and keep the synthetic demo. Select **Coherence** as the required primary metric. Keep seeds 0 through 255, recall off after step 118 and window 119 through 159. Run with bootstrap seed 20261220.

Each observer seed sees identical tokens and probabilities in both conditions. The 41 paired steps (autocorrelated) yield one change per seed. All 256 changes were negative. Mean Δρ was −0.045182 and the 95% percentile bootstrap interval was [−0.045994, −0.044356]. This interval describes variation across observer seeds for this fixed synthetic sequence. It says nothing about other prompts or model quality.

Download CSV and a manifest. Select Load manifest and rerun. The app checks the same summary and CSV checksum. Reselect the original file and run for private inputs. The manifest uses a SHA-256 digest and omits text, token alternatives and probabilities. Inputs and cancelled work remain local. Close the tab to discard in-memory work. Native hash mismatches are shown as exclusions and never treated as a zero effect.

## Source pins and checks

Review the Phase 0 parents first. Then review the [shared module and methods](https://github.com/donaldtuttle/state-dynamics-engine/tree/1316797f5c230d7c402bdc8c139a5103e2ec75f1/apps/simulator/batch), [Recall](https://github.com/donaldtuttle/AI-Meter-app/tree/ce893954e0eaf8038dd57a5bc6dcb4423d0e3030), [BlackBox](https://github.com/donaldtuttle/BlackBox-app/tree/0c9ac0e3ef4d81d9603c8ae8ce4d56edd8728252) and the assembled suite. Preserve the pinned commits when integrating.

The [workflow](../../.github/workflows/research-suite.yml) checks out immutable inputs, builds the Lab and checks all three Playwright engines. With sibling checkouts at those revisions, use Node 24.24.0 and Python 3. From R12-app run

```sh
(cd ../state-dynamics-engine && npm ci && npm --prefix apps/simulator ci && npm --prefix apps/simulator run check)
(cd checks && npm ci --ignore-scripts && node node_modules/playwright/cli.js install chromium firefox webkit)
python3 ../AI-Meter-app/tools/attach-batch.py --module ../state-dynamics-engine/apps/simulator/public/assets/batch.js --commit 1316797f5c230d7c402bdc8c139a5103e2ec75f1 --check
python3 tools/build-suite.py --check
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
- [x] Main branches, deployed sites and the work reserved for Phases 2–5
