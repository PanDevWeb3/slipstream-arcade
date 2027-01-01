# How to check Slipstream Arcade

## Fast manual check

1. Open the single HTML file. Choose **Ghost cards → Try the demo ghost**. The start button should show ACE and 3,785. Hold the mouse to climb, then release. The board should stay empty after this unranked duel.
2. Open **Spectator screen**. Move that window to another display or place it alongside the main one. Start a normal relay. The spectator view should show the current game and total. A second physical monitor is optional.
3. In Bankshot, aim for the marked rail on the first rack. Check that a direct pass does not score. Finish all three games, enter a tag and save the PNG.
4. Open the leaderboard. Pin that run, play its replay and confirm the replay did not create another score. Start another relay to see the pinned opponent.
5. Drop the saved PNG into a fresh copy of the game. It should show the same tag and score. Finish the card duel. There should be no new daily entry.
6. For a local-file booth, reload the primary window and check the audience display. If a browser blocks pop-ups or isolates its file windows, use the loopback server documented in the [README](../README.md).

## Automated checks

Run from the repository root. The default build and Python tests require only Python 3.10+.

```sh
python3 tools/build.py
python3 -m unittest discover -s tests -v
node tests/engine.cjs
```

The Python suite covers an offline bundle with embedded notices, daily rotation, reflected paths, one-pixel aiming tolerance, gate speed, edge clearance, CPU inputs and drone separation. The Node test uses the production logic and the generated course library. It checks empty, automated and noisy input traces, including correctness at the first selectable instant in Phase Hunt.

For the optional automated browser checks, install Playwright in a development environment. The test scripts use an available system Chromium or Playwright’s installed Chromium, plus Playwright’s Firefox and WebKit engines. Linux may require Playwright’s browser system dependencies. These tools are not required for play.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium firefox webkit
python3 tests/booth.py --browser chromium --rounds 120
python3 tests/booth.py --browser firefox --rounds 18
python3 tests/booth.py --browser webkit --rounds 12
python3 tests/touch.py
python3 tests/portable.py reports/chromium-score.png reports/firefox-score.png reports/webkit-score.png
```

## Release results

| Check                      | Recorded result                                                                                                                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PyCharm Python test runner | 8 tests passed. See [the selected output](jetbrains-evidence.txt).                                                                                                    |
| Bank geometry              | 32 courses × 48 racks × 2 orientations, or 3,072 layouts                                                                                                              |
| Production simulation      | 640 runs checked against 640 local replays and 640 card data reconstructions                                                                                          |
| Consecutive solo rounds    | 120 in Chromium, 18 in Firefox and 12 in WebKit                                                                                                                       |
| Three-browser booth flows  | Relay, pause, score editing, card and CSV downloads, replay, pin, local persistence, spectator window, reset and unranked PNG challenge                               |
| Mobile layout and input    | Emulated Chinese 390 × 844 touch viewport, drag, hold, tap, orientation change, day rollover and denied storage                                                       |
| Portable PNG               | Original files from all three engines accepted in a fresh Chromium profile with a different simulated course day. A damaged replay and unrelated bytes were rejected. |

Browser automation uses a controlled frame clock for repeatability. Chromium received the built HTML through local request interception with the context offline. Firefox opened the file with the context offline. WebKit opened the local file with its normal network setting. Browser automation used isolated profiles and two browser windows. It did not test physical event hardware, a real audience queue or specific phone models. These checks measure functional behavior, not a guaranteed frame rate.

A separate real-time check opened the served game without a simulated frame clock, loaded all menu and game routes, played the demo ghost with pointer input, checked the audio clock and returned to the lobby. The 30-second scored portion completed in approximately 30.3 seconds on that run. No outside requests were observed. When another workload caused a long interruption during an earlier trial, the game entered its pause screen. Losing focus or a gap of more than 0.9 seconds between frames deliberately pauses active play.

All five included example files were exported through the game's own download flow. Each passed an independent PNG chunk check and was subsequently opened in a fresh profile with another simulated course day. Input was automated for the demonstrations. The examples are not reported as human high scores.

## Recording and replay scope

A replay records accepted actions and simulation steps. It does not capture mouse paths, live video or microphone input. The aiming guide is reconstructed between shots. Ghost cards use a versioned PNG text field and require the original file and a compatible course library. They are a friendly way to share runs. Scores and local files are not a prize adjudication system.

## Reproduce the idle flight

From the repository root, build and compare the release and the workflow page.

```sh
python3 tools/build.py
python3 tools/build_story.py
node tests/idle.cjs
```

Open `build/workflow/index.html` and choose either set of courses. Both use the JavaScript in `src/engine.js` and an empty input list. The chart plots the first 12.5 seconds of course 27. The scores cover the full 30 seconds. The 32 bars mark the courses in one-based order.

The [early rings](early-flight.json) come from the flight lists in `all_courses()` in the first commit's `tools/courses.py`. The generator previously used `range(20, 81, 2)` instead of `range(24, 77, 2)`. The case study freezes that data to keep the experiment reproducible even in a source ZIP. It isolates the effect of the layout change by holding the release engine fixed. The early courses never enter a ranked game.
