# R¹² Simulator

**[Run the simulator](https://donaldtuttle.github.io/R12-app/)** · [BlackBox](https://donaldtuttle.github.io/BlackBox-app/) · [AI Meter / Live Replay](https://donaldtuttle.github.io/R12-app/meter/) · [All three in one tab](https://donaldtuttle.github.io/R12-app/suite.html)

Explore how twelve numbers change over time. Run the same inputs with memory recall switched on and off, inspect the first difference, then open a recording in BlackBox to try a fork. The browser runs the simulation on your device.

## First experiment

1. Open **R¹² Simulator**. The initial 96 synthetic steps use seed `0x51e1d` and periodic input. Gold lines mark the three steps where the state moves toward a fixed target.
2. Select **Compare memory**. In this example the runs first differ at step 13. They use the same seed and inputs. Recall changes from the beginning of the run.
3. Choose **Inspect in BlackBox** to replay the baseline locally. In **Fork** choose **Fork at step 0** and set the stimulus to **basin**. The first difference in collapse timing is at step 16. Forks are experimental. Save an audit to keep the comparison.
4. For a token-driven example, open **AI Meter** and choose **Disable recall after this step** at 118. The synthetic text stays fixed. [Recall comparison](https://donaldtuttle.github.io/R12-app/meter/recall.html) shows when the observer states diverge.

## Using the apps

| App | What it opens | What it can do |
|---|---|---|
| [R¹² Simulator](https://donaldtuttle.github.io/R12-app/) | Native `qoft-simulator-session/v1` JSON | Change seed, input and mechanisms, queue a pulse, compare recall, or run the session checks |
| [BlackBox](https://donaldtuttle.github.io/BlackBox-app/) | Native recordings, audits, Meter JSON, and other supported traces | Replay, fork, audit or inspect captured tokens |
| [AI Meter](https://donaldtuttle.github.io/R12-app/meter/) | Native simulator JSON, R12-local recordings and BlackBox-Meter traces | Replay simulation steps or recorded tokens and compare recall on the same inputs. Live model capture requires a separate local recorder. |

**Simulator to AI Meter** — Choose **Export JSON** in the simulator, then **Open JSON** in AI Meter and select the same `qosmos-r12-*.json` file. The replay opens at the last recorded step. Press **Play** to restart or move the slider to an earlier step to try **Disable recall after this step**. The simulator records twelve state values and events. Text and ranked token choices require a Meter recording.

**Inspect in BlackBox** passes an in-memory file to the inspector. The simulator passes the entire baseline even when you are viewing an earlier step. AI Meter passes the original simulator session or the selected token baseline, including prompt and token details when recorded. To inspect a different run, export its JSON and choose **Load** in BlackBox. Navigation links alone carry no recording data.

## Offline and privacy

[Download the single-file suite](https://github.com/donaldtuttle/R12-app/raw/refs/heads/main/suite.html) and open it in a browser with JavaScript enabled. The suite keeps the views together. Export before reloading or closing the page.

Only synthetic examples ship with these apps. Selected files are processed locally. Opening the hosted inspector requests the public BlackBox page. No recording data is placed in a URL, uploaded or stored on a server by these apps. Keep your own recordings, reports and audits private.

## Implementation

The simulator uses [QOSMOS Public Typed Realization A](https://github.com/donaldtuttle/qoft-calculus/tree/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd). The [original simulator](https://donaldtuttle.github.io/qoft-calculus/simulator/) remains available. The native engine caps sessions at 16,384 steps. Loading requires exact replay of the saved fields. Numerical differences between JavaScript engines can affect matching.

The Meter adapter uses a separate input derived from token data. P_Conf measures self-model agreement. It cannot establish whether a response is correct. These are software demonstrations with no claim of physical or cognitive validity.

The HTML files contain the executable source and styles. The pinned [engine](https://github.com/donaldtuttle/qoft-calculus/blob/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd/src/engine.ts) and [session and compliance modules](https://github.com/donaldtuttle/qoft-calculus/tree/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd/apps/simulator/src) are available under [MPL 2.0](LICENSE). See [NOTICE](NOTICE) and embedded component notices. [BlackBox source](https://github.com/donaldtuttle/BlackBox-app).
