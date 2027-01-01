# Slipstream Arcade

**One guest can race every fan in line.** Save a PNG at the finish line and a friend can drop it into the arcade to race the same run offline. Three 30-second skill games share one offline arcade and a 90-second Triple Relay.

[**Play in English**](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/?lang=en) · [**Challenge ACE in 30 seconds**](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/?lang=en#duel) · [**Offline game and five PNG cards**](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/Slipstream-Play.zip) · [中文版](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/?lang=zh)

![Slipstream Arcade game selection](docs/arcade.jpg)

## Play

For a quick test, open the game link above. To run a booth offline, extract the downloaded ZIP and open **index.html** in a current desktop browser. Once downloaded, the file works without Wi-Fi. The entire runtime, course library, illustrations, music, fonts and notices are inside it. No accounts, extensions or install step.

From a source checkout, build the same file with Python 3.10 or newer. Only the standard library is needed.

```sh
python3 tools/build.py
```

Open `build/index.html`. On Windows, `py tools/build.py` also works. If the browser restricts local files, serve the folder on the booth computer. This needs no internet connection.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory build
```

Then open [the local arcade](http://127.0.0.1:4173/). Keep the same URL and browser profile on a booth machine so today's records persist.

## Reproduce a scoring bug

[210 points. Zero input.](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/workflow/) compares an early set of 32 flight courses with the 32 in the release. The browser runs both sets with the same scoring engine and an empty replay. The case study includes the PyCharm regression test and selected coverage output.

## Pick a challenge

| Game         | Your move                                                                 | What earns the most                                                                     |
| ------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Bankshot     | Aim at a rail and click. On touch, drag and release.                      | Only the reflected path breaks crystals. Sweep an entire rack with the first shot.      |
| Ghostline    | Hold to climb, release to dive.                                           | Thread the center of each ring while chasing the purple ghost. A miss breaks the chain. |
| Phase Hunt   | Track the gold drone through the shuffle. Click it after the drones stop. | Answer quickly in the 1.2-second window. Every wave can be mirrored between runs.       |
| Triple Relay | Play all three in order.                                                  | Combine all three scores. Each leg also competes on its own board.                      |

Each game opens with a short live example. The relay has 90 seconds of scored play. With all countdowns and both automatic handoffs, expect about 106 seconds from Start to results without pausing. Choose **Next player** for a quick reset, or let results time out after 25 seconds.

| Keyboard                                | Action                                          |
| --------------------------------------- | ----------------------------------------------- |
| 1 / 2 / 3 in the lobby                  | Select a solo game                              |
| Space or Enter in the lobby, then again | Select and start the relay                      |
| Left / Right, Shift, Space              | Rotate aim, hold Shift for fine movement, shoot |
| Hold / release Space                    | Climb / dive in Ghostline                       |
| 1 through 6 during a pick               | Select a drone from left to right               |
| Esc or P                                | Pause or return. Esc leaves a replay.           |
| M / F                                   | Toggle audio / fullscreen when supported        |

**G** opens Ghost cards from the lobby. The interface follows the browser language, with an English / Chinese switch. Add `?lang=en` or `?lang=zh` to open in a specific language. Direct launch fragments are `#bankshot`, `#ghostline`, `#phase-hunt`, `#relay`, `#board`, `#cards` and `#duel`. For example, `index.html?lang=en#ghostline` opens the flight preview.

## Race a PNG

1. Finish any run. Pick a tag and choose **Save ghost card**. This downloads an ordinary portrait PNG that also contains inputs for the run. To get a past run or just one leg of a relay, use the download icon in its leaderboard row.
2. Drop the original PNG on the home screen of another copy of the arcade, or select **Ghost cards** and **Open a PNG card**. Try the bundled ACE demo for a quick challenge without a file.
3. The game reconstructs the score and loads the matching course, even on a different day. Card duels have their own result and stay off the local rankings. You can save your reply as another card.

The file contains the visible tag and result, plus game and course identifiers, orientation, shuffle flags and timed actions. It does not need a network connection or a player account. Share the original file. Re-encoding the image or taking a screenshot strips the replay data.

## Run an event

1. Use a single station in a normal browser profile. Extend the desktop to a second monitor if available. Click **Spectator screen**, allow that window, move it to the second monitor and press **F** there. Return focus to the play window before starting.
2. Ask a guest to play once. On the result screen, enter a short tag, such as ACE. A tag can contain one to three letters A–Z or digits. The default tag is generated on the device.
3. In **Leaderboard**, choose the appropriate game and click the ghost icon next to the guest. That board now keeps the guest’s run as a target even if the guest drops out of the top ten. Use **Unpin** to restore the leader. Without a recorded score, the unranked CPU sets a starting pace.
4. Race the target. The score gap in the lower right compares the two runs at the same instant. Ghostline also draws the opponent’s flight. The audience window shows the current run alongside the local standings. It switches to the final result and then to rotating daily boards.
5. Save a personal PNG card from results or export the leaderboard as CSV before the end of the event. The daily boards roll over with the device's local date. **Clear scores** requires a second confirmation and clears all four boards and pins.

The top ten **runs** on each board use browser storage. An earlier tied score keeps its place. Zero scores, previews, CPU pace runs and replays do not enter the boards. Results, aliases and input histories stay on this device. The app has no analytics or remote leaderboard. A profile with storage disabled keeps the active session in memory. Local-file persistence and pop-up support vary by browser. Use the loopback option above when running a staffed event.

This is friendly competition on one supervised station. Local scores are editable by someone with access to the browser. For prizes, have staff verify runs on site. A newly opened online page needs its initial download. Save the standalone build for offline use.

![The live audience view with the previous leader and the current player](docs/spectator.jpg)

## How the games work

- `tools/courses.py` generates a 32-day rotation. It works backwards from a valid reflected ray, bounds the climb between consecutive gates, and makes drone identities follow visible, separated paths.
- `tools/pacer.py` evaluates 104 flight controllers per course. It keeps a plausible opening pace as an input sequence. The browser scores the CPU with the same rules as a player.
- `src/engine.js` runs at 120 simulation steps per second, independent of frame rate. A replay stores actions, course, orientation and shuffle flags. Replays reproduce scoring. The aiming guide between Bankshot shots is interpolated.
- `src/cards.js` inserts a standard PNG text record. It checks the file structure and replay data, then runs the scoring simulation before accepting a target.
- `src/scores.js` and `src/spectator.js` exchange local updates between windows. The other window simulates the action from inputs, avoiding a video stream or server.
- `tools/build.py` embeds the game and all required resources in a single HTML file.

## Verification and JetBrains tooling

Open this folder in **PyCharm**, select a Python 3.10+ interpreter, then use **Build offline arcade** and **Verify all courses** in the shared run configurations. PyCharm Community Edition's command-line formatter, inspections and Python test and coverage runners were used on the project. See [the workflow story](AI_SHOWCASE.md) and [test evidence](docs/QA.md).

```sh
python3 tools/build.py
python3 -m unittest discover -s tests -v
node tests/engine.cjs
```

Node 18+ is needed only for the JavaScript test command. No npm packages are used. Browser tests are optional and use Python Playwright. [Testing instructions](docs/QA.md) include the commands and scope.

## Credits and license

The source is released under the [MIT license](LICENSE). The three fonts carry their own SIL Open Font License notices. [Asset notes](docs/ASSETS.md) describe the illustrations, soundtrack, fonts and AI assistance. All characters and the arcade identity were created for this project. No team or game publisher endorsement is implied.
