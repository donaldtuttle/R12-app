# R¹² Simulator

**[Open R¹² Simulator](https://donaldtuttle.github.io/R12-app/)** · [Open all three apps](https://donaldtuttle.github.io/R12-app/suite.html)

**[Download R12 Live Recorder for Windows](https://github.com/donaldtuttle/R12-app/raw/refs/heads/main/downloads/R12-Live-Recorder-2.1-Windows.zip)** · [Setup and first experiment](https://github.com/donaldtuttle/R12-app/tree/main/recorder#readme)

## What it is

Imagine twelve sliders that move together. At each step, the simulator takes the current positions, adds a new input and calculates where the sliders move next. The chart shows the history of all twelve values. That’s where the 12 in R¹² comes from.

## Why it matters

How soon does memory make a difference? You can run the same experiment twice with the same starting point and inputs. One run can use summaries of earlier steps. The other can’t. You can see exactly when their paths split.

## Quick start

1. Open the simulator. It starts with a 96-step example. Leave the settings as they are.
2. Turn on **Compare memory**. Look for the first difference at **step 13**.
3. Move the timeline between steps 12 and 13. The first memory summary is stored at step 12. The next step is the first time it can affect this run.

The gold marks show when the simulation moves toward one of its preset targets. The app calls this a *collapse*. The opening example has three.

Want to change the input instead? Choose **Inspect in BlackBox** and follow the BlackBox quick start from step 2.

**Explore the guides** · [R¹² Simulator](https://github.com/donaldtuttle/R12-app#readme) · [BlackBox](https://github.com/donaldtuttle/BlackBox-app#readme) · [AI Meter](https://github.com/donaldtuttle/AI-Meter-app#readme)

**[Standalone AI Meter repository](https://github.com/donaldtuttle/AI-Meter-app)** · [Original Meter URL (still supported)](https://donaldtuttle.github.io/R12-app/meter/)

## Compare recall against controls

Open **Recall comparison → Batch** in the suite. Choose a primary metric and run the synthetic example. Recall ON and OFF are paired with six controls of matched injection strength. Coherence measures internal alignment and steering. **Input-tracking error (identity forecast)** measures how closely the entering state matches the raw input before recall is added. Neither score establishes that stored content helps on an independent task. [Methods, control results and screenshots](docs/phase-1/README.md) explain why the two can move in opposite directions.

### Can R¹² find a particular experience?

[Read the seven MEMORY-FORECAST studies](docs/memory-forecast/README.md). On synthetic inputs, a separate reader could recover a trace from stored summaries. R¹²'s own lookup often chose recent background instead. The [exploratory analysis of recorded choices](docs/memory-forecast/exploratory/README.md) shows how close the scores were for all 26 summaries.

## Using the apps

| App | What it opens | What it can do |
|---|---|---|
| [R¹² Simulator](https://donaldtuttle.github.io/R12-app/) | Native `qoft-simulator-session/v1` JSON | Change seed, input and mechanisms, queue a pulse, compare recall, or run the session checks |
| [BlackBox](https://donaldtuttle.github.io/BlackBox-app/) | Native recordings, audits, Meter JSON, and other supported traces | Replay, fork, audit or inspect captured tokens |
| [AI Meter](https://donaldtuttle.github.io/AI-Meter-app/) | Native simulator JSON, R12-local recordings and BlackBox-Meter traces | Replay simulation steps or recorded tokens and compare recall on the same inputs. Use the Windows recorder above for live capture. |

**Which session do I have?** R¹² Simulator saves `qoft-simulator-session/v1` files. [State Dynamics Lab](https://donaldtuttle.github.io/state-dynamics-engine/simulator/) saves `state-dynamics-session/v2` files. In BlackBox, choose **R¹² & traces** for v1 or **State Dynamics** for v2. Each format uses its own replay rules.

**Simulator to AI Meter** — Choose **Export JSON** in the simulator, then **Open JSON** in AI Meter and select the same `qosmos-r12-*.json` file. The replay opens at the last recorded step. Press **Play** to restart or move the slider to an earlier step to try **Disable recall after this step**. The simulator records twelve state values and events. Text and ranked token choices require a Meter recording.

**Inspect in BlackBox** passes an in-memory file to the inspector. The simulator passes the entire baseline even when you are viewing an earlier step. AI Meter passes the original simulator session or the selected token baseline, including prompt and token details when recorded. To inspect a different run, export its JSON and choose **Load** in BlackBox. Navigation links alone carry no recording data.

## Open your experiment in R¹²

In BlackBox, choose **Open R¹² app** on a native simulation. The simulator opens at the selected step with the full run available on the timeline. The suite asks before replacing an existing simulator view. Standalone BlackBox opens a new tab.

An active fork opens as a read-only replay. Choose **Open original run** to work with the original simulation at the same step. Use **Audit** in BlackBox to save both paths. The companion links are for navigation. **New R¹² simulation** starts a fresh example when viewing other recording types.

## Offline and privacy

[Download the single-file suite](https://github.com/donaldtuttle/R12-app/raw/refs/heads/main/suite.html) and open it in a browser with JavaScript enabled. The suite keeps the views together. Export before reloading or closing the page.

Only synthetic examples ship with these apps. Selected files are processed locally. Opening the hosted inspector requests the public BlackBox page. No recording data is placed in a URL, uploaded or stored on a server by these apps. Keep your own recordings, reports and audits private.

## Implementation

The simulator uses [QOSMOS Public Typed Realization A](https://github.com/donaldtuttle/qoft-calculus/tree/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd). The [original simulator](https://donaldtuttle.github.io/qoft-calculus/simulator/) remains available. The native engine caps sessions at 16,384 steps. Loading requires exact replay of the saved fields. Numerical differences between JavaScript engines can affect matching.

The Meter adapter uses a separate input derived from token data. P_Conf measures self-model agreement. It cannot establish whether a response is correct. These are software demonstrations with no claim of physical or cognitive validity.

The HTML files contain the executable source and styles. The pinned [engine](https://github.com/donaldtuttle/qoft-calculus/blob/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd/src/engine.ts) and [session and compliance modules](https://github.com/donaldtuttle/qoft-calculus/tree/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd/apps/simulator/src) are available under [MPL 2.0](LICENSE). See [NOTICE](NOTICE) and embedded component notices. [BlackBox source](https://github.com/donaldtuttle/BlackBox-app).
