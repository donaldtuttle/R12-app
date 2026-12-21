# MF-6 recency analysis · Exploratory

**21 December 2026.** We recomputed how closely every saved summary matched R12's state at the time of each question. We used only the original MF-6 numerical recordings. No fresh seeds, simulation, fitting or new hypothesis tests were involved. We chose these summaries of the data after seeing MF-6 and MF-7.

## What the code settles

The source is the Meter section of the [pinned Batch 1.1.1 bundle](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L920). The [v1 reference](https://github.com/donaldtuttle/qoft-calculus/blob/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd/src/engine.ts#L356-L383) uses the same storage and lookup rules. The [adapter check](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/batch/check-v1.cjs) distinguishes external input from the simulator's own stimulus.

1. **Writing.** With [defaults](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L960-L969), the engine [averages the last 12 post-update states](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L1198-L1216) at positive multiples of 12. It appends the result and removes the oldest only when the count exceeds 48. With uninterrupted writes from step zero, the first removal is at step 588. The shorter rolling state history used to compute averages is a separate list.
2. **Choosing.** [Alignment](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L1134-L1139) maps cosine similarity to a score from zero to one using `(1 + cosine) / 2`, clipped to range. A norm below 0.000000001 gives zero. [Lookup](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L1218-L1226) scans in storage order, accepts scores of at least 0.15 and replaces its choice only on a strictly higher score. Exact ties favor the older entry. No timestamp enters the score.
3. **Updating.** [Lookup precedes the next input](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L1228-L1239). The selected vector contributes [0.25 times its similarity times its stored values](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L1107-L1114) to the input. The engine [records the updated state and then summarizes](https://github.com/donaldtuttle/state-dynamics-engine/blob/106391cc74f5ddf2cd8da1139612f57570b21d44/apps/simulator/public/assets/batch.js#L1272-L1275). A zero input still advances the system. There is no wall-clock expiry rule.

MF-4 had 17 summaries at the question, MF-6 had 26 and MF-7 had at most 27. Capacity could not have caused a miss. The rules alone do not specify which vectors will be most alike.

## What the saved states show

The main view uses the original six-value reminder after eleven presentations, entering step 324 before any new summary. Each of the 2,048 independent units contributes two schedules, four versions of the hidden signs and two requests. The resulting **32,768 choices are repeated observations**. We pooled them descriptively with equal weight. Each question had the same 26 slots, stamped 12 through 312.

![Similarity and win rate for each stored summary, from oldest to newest](recency.svg)

| Which summaries? | Wins | Share of requests |
|---|---:|---:|
| Oldest | 41 | 0.13% |
| Newest | 10,871 | 33.18% |
| Last three combined | 19,256 | 58.76% |
| Last eight combined | 26,081 | 79.59% |

The last three groups overlap. Even the longest late event ended by step 216. Slots 19–26 cover steps 217–312, all background inputs. Their states can still carry earlier influences. A background win tells us where the chosen summary came from, without telling us everything encoded there.

| Schedule and requested event | Requests | Newest wins | Requested window wins |
|---|---:|---:|---:|
| Equal, standard | 8,192 | 2,723 | 665 |
| Equal, rival | 8,192 | 2,820 | 622 |
| Stronger and longer rival, standard | 8,192 | **2,651** | 650 |
| Stronger and longer rival, rival | 8,192 | 2,677 | 983 |

The often quoted 2,651 applies to just one row. The slot means at the two ends of the bank were 0.934464 and 0.986895. The newest beat the oldest on 32,546 requests (99.32%) and had a higher mean score in 2,042 of 2,048 independent units. The median lead over the runner-up was only 0.000377.

The tendency had frequent exceptions. Across adjacent slots, the newer one scored higher in 496,576 of 819,200 comparisons (60.62%). No request had a strictly increasing sequence across all 26. Within the last eight background slots the newer neighbor won 57.29% of such comparisons. In the equal schedule the median rank of the best requested summary was 16th for the earlier event and 6th for the later event, separately for each request type.

## What remains identifiable

The analysis holds the **final state** fixed within a request and compares records from different moments. It never follows one fixed record across a series of later states. The early event had more subsequent inputs and another event between it and the reminder. These data show the recency pattern directly but cannot split the effects of delay, event order and intervening content.

[MF-7](../studies.md#mf-7) had already manipulated those factors in separate histories. It shows what changing the input schedule did at a fixed delay. Its first quiet checkpoint was already near zero, limiting estimates of further loss. Neither study estimates a passive forgetting rate.

## Recompute from the archived MF-6 study

The [script](recency.py) requires Python 3 and NumPy. The original check used Python 3.12.16 and NumPy 2.3.5. From this directory, point it at an extracted original MF-6 study and a new output directory. The archive is separate from the public aggregate tables.

```sh
python recency.py /path/to/MEMORY-FORECAST-6 ./recomputed
diff -ru analysis recomputed
```

The script verifies the manifest digest, observation and metadata hashes, all unit hashes and the diagnostics table. It re-scores 26 candidates for each of 262,144 saved calls across all probes and exposures. All **6,815,744** scores cleared the threshold. The minimum was 0.228908. There were no ties for first place. All stored choices and all 32 original target and newest counts matched. These checks reuse the recordings and provide no independent replication.

- [By slot](analysis/by-slot.csv) contains the full gradient. `slot` starts at 1. `stamp` is the last update included. Scores are mapped similarities, never probabilities.
- [Group totals](analysis/groups.csv) give the main pooled group, both schedules, all four schedule/request cells and other probe or exposure summaries. Groups overlap. `both` means a rival that is both stronger and longer.
- [Target ranks](analysis/targets.csv) separate event position and request. Rank 1 is best. Each target spans two slots, or four for the longer rival.
- [Audit](analysis/audit.json) records input identity and agreement. [Original diagnostics](../tables/mf6-diagnostics.csv) remain separate from all retrospective quantities.

[Back to the seven studies](../README.md)
