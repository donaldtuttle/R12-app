# Seven tests of R12 memory

[Overview](README.md) · [All comparison tables](tables/README.md) · [Exploratory MF-6 analysis](exploratory/README.md)

All seven studies used the same R12 v1 external-input adapter with synthetic sequences. R12 updates twelve numbers at each step. With the default settings, it saves a summary every twelve steps and feeds a fraction of one selected summary into its next update. Four distinctions matter throughout.

- **Forecasting** asks what happens next and scores the prediction against a known answer.
- **A fitted reader** is a separate model trained to turn specified R12 values into an answer.
- **An external scan** searches the stored summaries using information provided by the experimenter.
- **Native lookup** is the choice R12 makes with its existing rule, before it sees the next input.

## MF-1

**Does recall help when an experience returns?** A linear predictor read the current state to forecast the next input, a vector of twelve numbers. Percent changes use the geometric mean of paired error ratios. There were 128 held-out sequences per family, including a separate noise check. Turning recall on produced these changes in mean squared forecast error relative to turning it off.

| Returning experience | Error change | 99.5% paired interval |
|---|---:|---:|
| Repeated pattern | +0.864% | +0.626% to +1.127% |
| Returning conditions | +2.379% | +1.885% to +2.885% |

Both hypotheses failed their benefit rule. Repeating the last input beat the recall-on predictor in all 256 structured sequences. On noise, the guard passed. Two **exploratory** first-appearance comparisons showed 1.895% lower error for patterns (inconclusive) and 4.409% lower error for conditions (benefit at that exploratory margin). Comparing first appearances with returns also changes the point in the sequence.

**Status correction.** The original local registration flag was erroneous. The superseding record identifies MF-1 as locally frozen, unregistered, without owner seed attestation. The [audit record](study-records.json) carries that correction.

[MF-1 comparisons](tables/mf1-comparisons.csv)

## MF-2

**What if the recent inputs cannot reveal the answer?** Both members of a pair saw the same recent inputs. Their earlier patterns and the required answers were opposites. Zero is the best prediction available from the shared recent inputs alone. A reader that improves over zero must extract some earlier information.

With 1,024 held-out pairs, a linear reader reduced error by **0.969% with recall** and **1.147% without**. Both were small. Neither the practical benefit of the recall-on state nor an additional contribution of stored recall met the planned criteria.

Two details prevent misleading comparisons.

- Reading the summary selected at the final update gave a 0.954% reduction across **all 2,048 sequences**. The count 171 records how often the selection came from the clue window.
- A full-input mean (12 features) and six running averages (72 features) reduced error by 83.36% and 94.06%. They directly saw the repeated clue, unlike a recent-only prediction. The difference in access makes them separate benchmarks.

[MF-2 scores](tables/mf2-scores.csv) · [Comparisons](tables/mf2-contrasts.csv)

## MF-3

**Does a nonlinear reader reveal a hidden pattern?** On 1,024 fresh pairs the tested nonlinear reader reduced error by 1.89% at the end of the clue, 1.30% on the supplied stored summary and 0.97% after 96 distractions. All nine comparisons fell short of the practical margin.

Opposite clues still gave distinct late states in 1,024 of 1,024 pairs. At that point the median root-mean-square distance was 0.0403 for opposite clues and 0.2757 for a change of observer. A diagnostic reader given the difference between deliberately matched opposite histories cut error by 96.66%. That privileged second history would be unavailable to a single observer. The results show a measurable trace and leave open how much a different reader could recover from one snapshot.

[MF-3 scores](tables/mf3-scores.csv) · [Comparisons](tables/mf3-contrasts.csv) · [State separation](tables/mf3-separation-summary.csv)

## MF-4

**Can a reader locate a single change without its start time?** The clue began at one of 72 positions. The external scan knew it lasted 24 steps. It compared summaries two writes apart and chose the biggest change. Its chosen later window overlapped the clue in **1,883 of 2,048 histories**, compared with 143 for native lookup. Even a partial overlap counted. The scan reduced error by 48.69% with normal feedback and 25.06% with recall off.

Separately, training and testing a final-state reader on the same observer increased its error reduction from 1.25% to 49.41%, averaged over four fixed observers. This holds both initialization and the noise sequence fixed. Moving a different set of readers trained on the fixed 96-step schedule to another observer produced error 62.83 times the zero baseline. The calibration was specific to the observer.

[MF-4 scores](tables/mf4-scores.csv) · [Comparisons](tables/mf4-contrasts.csv)

## MF-5

**Can the scan distinguish two events?** The task reserved four channels for tags and eight for the answer. Flipping exactly two of four signs made the tags orthogonal. An external reader could match the requested tag even when the rival was amplified. Here are the reductions in error on the standard request.

| Rival | Equal | 1.75× amplitude | Twice as long | Both |
|---|---:|---:|---:|---:|
| External tag reader | 62.88% | 63.03% | 62.37% | 62.64% |

The reader could also switch requests. This demonstrates the utility of the deliberately separate tag channels. Selecting an experience from a weak, overlapping reminder is a different task.

**What did feedback contribute?** These are score differences in percentage points. Positive favors recall on.

| Scan | On minus off | On minus echo | On minus running average | On minus fixed direction |
|---|---:|---:|---:|---:|
| Single event, fresh replication | +24.47 | −1.35 | −0.28 | +27.34 |
| Stronger and longer rival | +7.58 | −0.59 | −0.16 | +8.49 |

Current-state feedback reproduced the gain. The controls borrowed normal recall's strength and timing, which can themselves carry information. The study found no special advantage for the direction of the selected summary over echo or a running average. It does not establish that all feedback policies are interchangeable.

[MF-5 scores](tables/mf5-scores.csv) · [Comparisons](tables/mf5-contrasts.csv)

## MF-6

**Can the built-in lookup use a partial reminder?** Each of two events had six visible values and six withheld ones. Just one visible sign distinguished the events. R12 received the six-value reminder eleven times. Each cell below contains 8,192 requests drawn from 2,048 independent cases.

| Rival | Standard requested | Rival requested | Both requests correct in the same history |
|---|---:|---:|---:|
| Equal | 665 (8.12%) | 622 (7.59%) | 2 |
| Stronger and longer | 650 (7.93%) | 983 (12.00%) | 7 |

The right reminder increased target selections by 2.44 to 3.99 points over asking for the other event. Neither schedule passed the joint rule for flexible selection, reliable location or cue-dependent recovery of hidden signs. Agreement with hidden signs ranged from 53.72% to 63.93%, yet swapping the request changed agreement by less than 0.09 points in either direction. That weak dependence limits what we can infer about content.

With equal events, requesting the earlier one succeeded 11 times and requesting the later one succeeded 1,276 times out of 8,192 each. The [exploratory follow-up](exploratory/README.md) examines every candidate score in the saved states. It leaves the original decisions intact.

[MF-6 comparisons](tables/mf6-comparisons.csv) · [Diagnostics](tables/mf6-diagnostics.csv)

## MF-7

**What changed with delay and intervening events?** This study had already finished before the retrospective MF-6 analysis. Its 2,048 independent cases each used two variants of a target recorded in the same place. Delays of 0, 12, 24, 48, 96, 144 and 240 updates were followed by eleven partial reminders.

After zero updates the target was most recent. It won 99.44% with the correct reminder and 99.24% with one sign reversed. After 12 zero-input updates, a single new summary won 4,090 of 4,096 choices. This checkpoint coincides with the first new write. That summary averages the twelve states immediately before the reminders. Eleven reminder inputs then precede the lookup, which compares all candidates with the resulting state. This timing helps explain the abrupt change without requiring any decay of the original record. The planned 12-to-96 quiet comparison went from 0.15% to zero, already too close to zero to detect much further loss.

| Delay contents at 96 updates | Target hits | Rate | Rate with one sign reversed |
|---|---:|---:|---:|
| All zero | 0 | 0.00% | 0.00% |
| Random background | 982 | 23.97% | 15.21% |
| Random with a 24-step event sharing three signs | 24 | 0.59% | 0.46% |
| Random with a 24-step event sharing five signs | 18 | 0.44% | 0.37% |

Replacing 24 random steps with a five-sign event of matched per-channel strength cost 23.54 points (99.9% interval 20.65 to 26.49). The extra cost of sharing five signs instead of three was 0.15 points (−0.34 to +0.68). In an otherwise quiet delay, both an isolated event and a random burst yielded zero hits at 96. The cost depends on the comparison.

**One possible explanation.** Random signs may cancel as the engine averages recent states, while repetition may create a more consistent competitor. The study did not isolate that mechanism. The mean similarity of the best target summary to the final state also differed across schedules, at 0.9942 with random input, 0.9865 with the five-sign event and 0.7691 with quiet updates. Both the state used to ask the question and the available choices can change.

**Two checks separated the final choice from the history leading up to it.** In the five-sign condition, rescoring the unchanged final state against only the original seven summaries gave 4,071 target hits. Newer candidates displaced 4,053, leaving 18 actual hits. Only 1,031 of all 4,096 choices went to the competing event itself. Pausing new writes throughout the delay also changed feedback. It yielded 99.02% hits and even the altered reminder gave 98.73%. The target remained the newest stored event in both checks.

With writes paused during quiet updates, hits still fell to 57.52% by 96 steps. The changing state can alter the choice even when the candidates stay fixed. Every original summary remained intact. An active zero-input step includes internal dynamics. This experiment estimates no wall-clock decay rate.

[MF-7 comparisons](tables/mf7-comparisons.csv) · [Diagnostics](tables/mf7-diagnostics.csv)

## Earlier tests

These separate R12 checks motivated the series. Their measures and implementations differ. The numbers below summarize earlier results without re-running those experiments.

- **BlackBox R12 memory intervention.** In the [December 20 v1 fork implementation](https://github.com/donaldtuttle/BlackBox-app/blob/f23a0a9e6231dd75f96735e20e86b74f3d352528/index.html), disabling recall raised average reflex confidence while lowering coherence, time stable and collapse counts together in 1,480 of 1,536 pulsed branches. That represents 256 seeds at six overlapping intervention times. The four metrics are related by construction. Reflex confidence measures internal agreement.
- **[Batch 1.1.1](../phase-1/README.md).** Over 256 observer seeds on one fixed synthetic sequence, recall off minus on averaged −0.045182 for coherence and −0.014874 for input-tracking error. Echo and the running average tracked normal coherence closely. On those same seeds, using a fixed direction matched to the feedback length gave a tracking change of −0.015367. A smaller state can reduce this error.
- **R12-ORIGIN-01.** On a character task, a small classifier scored 127/512 with recall and 126/512 without it for each of two noise sources. A current-character control scored 133/512. The planned evidence criterion failed. Coherence and recall varied together.
- **R12-FORECAST-01.** This separate three-feature next-step task required all 34 checks. Across 256 paired seeds, 4 of 12 motif checks, 3 of 12 regime checks and all 10 noise checks passed. A tuned exponential average reduced mean squared error by 12.91% and 43.92% relative to recall on for the two structured tasks. The overall result was null.

These prior findings are background. This checkpoint makes no claim about a live language model, a dedicated stability test or unfinished study kits.
