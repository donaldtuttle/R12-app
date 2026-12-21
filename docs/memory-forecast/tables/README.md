# Results and audit guide

[Plain-language review](../studies.md) · [Exploratory MF-6 tables](../exploratory/README.md) · [Local lock and table digests](../study-records.json)

The comparison tables retain all 206 original rows, including MF-1's 44 exploratory rows and one noise check. The seven studies used different questions, samples and decision rules. A count of positive labels across studies would have no common interpretation.

| Study | Independent held-out sample | Paired interval | Comparison rows | Other data |
|---|---:|---:|---|---|
| MF-1 | 384 sequences in three families | 99.5% primary, 95% other | [55](mf1-comparisons.csv) | See the role and mask columns |
| MF-2 | 1,024 pairs | 99.7% | [13](mf2-contrasts.csv) | [Scores](mf2-scores.csv) |
| MF-3 | 1,024 pairs | 99.5% | [9](mf3-contrasts.csv) | [Scores](mf3-scores.csv) · [Separation](mf3-separation-summary.csv) |
| MF-4 | 1,024 pairs | 99.8% | [24](mf4-contrasts.csv) | [Scores](mf4-scores.csv) |
| MF-5 | 1,024 units | 99.9% | [45](mf5-contrasts.csv) | [Scores](mf5-scores.csv) |
| MF-6 | 2,048 units | 99.9% | [20](mf6-comparisons.csv) | [Diagnostics](mf6-diagnostics.csv) |
| MF-7 | 2,048 units | 99.9% | [40](mf7-comparisons.csv) | [Diagnostics](mf7-diagnostics.csv) |

Each study resampled whole independent units, keeping repeated observations together. MF-1 used 10,000 paired draws per family, MF-2 and MF-3 used 20,000, and MF-4 through MF-7 used 50,000. Percentile intervals in fitted-reader studies condition on the fitted readers. The exploratory MF-6 profile uses descriptive counts and means only.

## Which way is better?

- **MF-1.** Negative favors recall on. The percent column gives 100 times the geometric mean of paired mean squared error ratios minus 100. A benefit required a mean log ratio at or below −0.02 and an upper limit below zero. Each hypothesis required all five primary comparisons. The noise check and first appearances are separate.
- **MF-2 through MF-5.** Higher skill means less mean squared error than predicting zero. A skill of 50 means half the error, with no implication of 50% classification accuracy. A positive comparison favors recall on in MF-2 or model A over B in MF-3 through MF-5. A benefit required a gain of at least two points and a lower limit above zero. An upper limit below two received the no-meaningful-benefit label. Other outcomes were inconclusive. The MF-3 separation summary extracts checkpoint medians and counts from the original summary. A blank value means unavailable.
- **MF-6.** The planned cells use six values after eleven presentations. Each included schedule and request has five comparisons. A successful selector had to improve over both swapping the reminder and selecting a uniformly random slot. Reliable selection also required the lower bound above 50% hits. Content required hidden-sign gains over both chance and the other reminder. Only the majority test used the 50% decision threshold directly. The others used the two-point margin. The sign columns are percentages. Window picks are counts. The `both` schedule has a stronger and longer rival.
- **MF-7.** Subtract the right condition from the left. Positive and negative decisions require at least two points in the indicated direction and an interval excluding zero. Within margin requires the entire interval strictly inside ±2 points. The diagnostic fields `hit`, `wrong`, `prefix`, `frozen` count target wins for the normal cue, altered cue, last-choice restriction and paused writes. Divide by 4,096 for rates. `specific` is the right-minus-altered advantage in points. `crowding` compares the excess of restricted over normal hits between checkpoints. `unrelated` shares three visible signs, `similar` shares five. Floor effects can hide differences.

## Provenance

These seven study records are **locally frozen and unregistered**. The MF-1 superseding notice dated 21 December 2026 and its machine-readable status take precedence over the original registration flag and any conflicting text. The original history has been preserved. No owner registration, signed seed attestation or external timestamp is claimed. The study plans screened assigned seeds against available prior lists. Unrecorded private use cannot be excluded.

[Study records](../study-records.json) lists local Git revisions, times, SHA-256 digests of protocols, both locks, result manifests and summaries, and the exact public CSV copies. The local commit identifiers belong to the studies' own histories. They are separate from GitHub publication commits. MF-1's effective status file is also identified by digest. The MF-3 separation extract and the [post hoc analysis](../exploratory/README.md) are derived files. They are outside the original locks.

From a checkout, enter `docs/memory-forecast` and run the following command with Python 3. It checks the distributed tables and their arithmetic without running R12.

```sh
python verify.py
```

The [recency script](../exploratory/recency.py) separately verifies the original MF-6 measurements when supplied with the archived study. The repository contains aggregate evidence. Original per-unit vectors, fitted readers and local Git bundles remain in their study archives.
