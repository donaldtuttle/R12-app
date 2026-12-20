# Phase 0 | Suite sources and replay anchors

## Changelog

The suite is generated from the simulator in this repository, BlackBox-app/index.html
and AI-Meter-app/{index,recall}.html. The two legacy Meter URLs are generated
copies. The shell handles local navigation, handoffs and downloads after mounting
each unmodified document. The build stamps the suite and checks all four source
digests, the two legacy pages and the allowed inline scripts.

Check out the sibling commits in [the browser matrix](../../.github/workflows/research-suite.yml)
under their repository names. From R12-app run the following commands.

```sh
python3 tools/build-suite.py --check
npm --prefix checks ci --ignore-scripts
node checks/node_modules/playwright/cli.js install chromium firefox webkit
npm --prefix ../state-dynamics-engine ci
npm --prefix ../state-dynamics-engine/apps/simulator ci
npm --prefix ../state-dynamics-engine/apps/simulator run check
node checks/golden.cjs suite.html ../state-dynamics-engine/apps/simulator/dist
node checks/meter.cjs suite.html
node checks/screens.cjs suite.html ../state-dynamics-engine/apps/simulator/dist /tmp/review
```

To regenerate the suite after reviewing an upstream change, omit `--check` on
the first command. Never regenerate the golden hashes to hide a mismatch.

## Local verification

Playwright Chromium, Firefox and WebKit matched all 97 v1 hashes and 117 v2
hashes including the initial states. With periodic input and seed `0x51e1d`,
the v1 hash after 96 steps was `841715be`, and the v2 hash at tick 116 was
`3ff3c984`. BlackBox returned EXACT REPLAY, zero maximum error and 14/14 checks
for each browser's own two exports. A sequence failure names the first differing
zero-based step. Each browser tested the same synthetic 160-token sequence,
observer seeds 0 through 255, recall disabled after step 118 and mean off minus
on over 119 through 159. Mean Δρ was −0.045182 to six places, with 256 negative
seed differences. Bootstrap seed 20261220 is reserved for Phase 1.

| View | 390 px | 1440 px |
| --- | --- | --- |
| Simulator | [Phone](simulator-390x844.png) | [Desktop](simulator-1440x950.png) |
| Lab | [Phone](lab-390x844.png) | [Desktop](lab-1440x950.png) |
| BlackBox | [Phone](blackbox-390x844.png) | [Desktop](blackbox-1440x950.png) |
| Meter | [Phone](meter-390x844.png) | [Desktop](meter-1440x950.png) |
| Recall | [Phone](recall-390x844.png) | [Desktop](recall-1440x950.png) |

## What I did not change

- [x] Engine math, seeding, random streams, hash functions and session formats
- [x] Frozen studies, downloads, archival data and private recordings
- [x] The four standalone source documents and their existing controls
- [x] Production branches and publication settings
