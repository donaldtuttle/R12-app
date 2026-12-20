# R12 Live Recorder · Windows · 2.1

Record a response from a model running on your PC, then replay it one piece of text at a time. Each piece is called a token. You can see which token the model picked and what other choices it scored at that moment.

**[Download the Windows ZIP](https://github.com/donaldtuttle/R12-app/raw/refs/heads/main/downloads/R12-Live-Recorder-2.1-Windows.zip)**

## Windows setup

1. Install [Python 3 for Windows](https://www.python.org/downloads/windows/). In Command Prompt, check that `py -3 --version` or `python --version` prints a Python 3 version. No extra Python packages are needed.
2. Install [LM Studio](https://lmstudio.ai/). Download and load a local text model that fits your computer. GPT-OSS 20B is one example if your hardware supports it. The recorder needs a model and runtime that return token probabilities.
3. In LM Studio, open **Developer** and start the [local server](https://lmstudio.ai/docs/developer/core/server) on port **1234**. Keep **Serve on Local Network** off. The recorder connects to `127.0.0.1` on this PC. If authentication is enabled, supply your LM Studio token through the local `LM_API_TOKEN` environment variable and run the launcher from that terminal.
4. Right-click the ZIP and choose **Extract All**. Open the extracted folder and double-click **Start Recorder.bat**. Leave the console open. If your browser does not open, paste the address printed in the console into your browser. Keep that temporary address private.
5. Select the model and choose **Test probabilities**. This sends short test prompts and selects a working mode if one is available. **Live** can show scores as words arrive. **Batch** receives them after generation finishes. Some servers deliver all scores at the end even in Live mode.

## First experiment · Did the model always pick its top choice?

1. Choose **32** visible tokens. Enter “Give me five unusual names for a mountain town and explain each one.”
2. Click **Measure completion**. When it finishes, choose **Save Meter JSON**. Find the file beginning with `R12-local-` in your downloads.
3. Open **BlackBox** from the recorder. Choose **Load** and select that file. In **Token Inspector**, start at the first token and choose **Next non-top**.
4. If it jumps, compare the selected token with the longest probability bar. How close were the scores? If it finds no example, try another prompt. A run can pick the top choice every time.

These scores describe possible next pieces of text. They don’t tell you whether the answer is correct. The R¹² charts describe a separate simulation that follows the response.

## Replay and privacy

Open **AI-Meter/index.html** from the extracted folder or [AI Meter online](https://donaldtuttle.github.io/R12-app/meter/). Choose **Open JSON** and select the recording. To try disabling recall after step 118, record at least 120 scored tokens. Choose 256 and ask for a longer answer. The limit caps how much is recorded. It cannot force a longer reply.

Keep the extracted folders together. Press **Ctrl+C** in the console to stop the recorder. Saved files may include prompts, answers and model names. LM Studio may keep local logs. Keep recordings outside public repositories. The recorder does not upload them to GitHub.

## Troubleshooting

- **No model listed** — Start the server on port 1234, load the model and choose **Refresh models**.
- **No mode passes** — Check the server’s authentication settings, update LM Studio and its model runtime, reload the model and test again. Try a different model if scores are unavailable.
- **Only the demo appears** — Start the Windows launcher for capture. The hosted suite handles playback.

The launcher uses the Python standard library. Its local web page and Python source are inside AI-Meter/R12-Meter-2.1.bat. The R¹² engine is adapted from [qoft-calculus](https://github.com/donaldtuttle/qoft-calculus/tree/0f440d8d45ea078c61f2fe06ee0a6b9b0f2646bd) under MPL 2.0. See LICENSE and NOTICE. [BlackBox source](https://github.com/donaldtuttle/BlackBox-app).

ZIP SHA-256 `f6dddc4012c6ceda59a5affeafb73cb054e295fb0f36d04b622fd5be7f10ebdc`
