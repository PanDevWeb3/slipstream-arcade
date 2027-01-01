# The rider who scored without touching the mouse

[Compare the early generator and the release in the interactive case study.](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/workflow/)

One of the most useful test players in Slipstream Arcade does absolutely nothing.

In an early version of Ghostline, you could leave the controls alone, sink to the bottom of the screen and still collect points on some courses. A booth attendant might see a perfectly plausible score from a visitor who had walked away. Every input would replay correctly. The game would still have rewarded the wrong thing.

## Where PyCharm came in

The arcade runs in a browser. The playable courses come from a small Python project. That split gave the project a place to catch bad levels before a visitor ever sees one.

The workflow paired OpenAI Codex with **JetBrains PyCharm Community Edition 2024.3.5**. Codex helped write the generator, input recorder, tests and game. PyCharm’s command-line formatter and inspection runner operated on the project using the shared inspection profile. PyCharm’s bundled Python test and coverage runners ran the build and geometry suite. The repository includes [the build configuration](.run/Build_offline_arcade.run.xml) and [the course test configuration](.run/Verify_all_courses.run.xml). [Test evidence](docs/jetbrains-evidence.txt) records the tool version and scope.

The first fix bounded the ring centers and kept each opening clear of both edges. Then a Python test checked the actual radii on **all 32 courses**. A separate test ran the shipping JavaScript engine for 30 seconds without pressing anything. Both checks matter. One protects the geometry. The other protects how the game interprets it.

On the original 32 course seeds, six early layouts paid an idle rider. Course 27 awarded 210 points for crossing rings 3 and 9. With the same scoring engine, every release layout paid zero points for the empty input list. The [reproduction steps](docs/QA.md#reproduce-the-idle-flight) use the early ring data and the shipping engine.

## A rival made of inputs

A first visitor needs a rival, even when the board is empty. The CPU tries 104 combinations of reaction delay and look-ahead for each course during the build. The Python tool keeps the control changes from a run near the target pace. The browser independently plays that sequence and computes its score. The CPU is labelled, makes mistakes and never takes a place on the board.

That choice unlocked the rest of the game. A small input recording can drive a purple opponent, reconstruct the action on a second display, or travel inside a scorecard PNG. A visitor can take the file to another machine and still race the same course. The game recalculates the result when the card opens. Imported duels stay out of the event rankings.

## What survived testing

- PyCharm's Python test runner exercised the offline build, pace generation, reflection geometry, one-pixel aiming error, flight limits and drone separation.
- JavaScript tests checked 3,072 rack and orientation combinations. They compared 640 simulated runs with both local replays and decoded card data.
- Browser tests exercised real PNG downloads, score reset, card re-import, replays and the audience display. A separate test loaded cards in a fresh browser profile with a different simulated date.
- An early browser test exposed a dropped connection after a local-file reload. The audience window now reconnects to its original play window where the browser permits it.

## What the tools contributed

The AI was most useful when it could propose a rule that another runtime could check. An idle rider must earn zero. A valid shot must survive rounding. A replay must produce the same score at the same instant. Those are small, repeatable checks that make a booth easier to trust.

OpenAI image generation and Sound supplied custom illustration and instrumental material. The event footage uses scripted inputs and the game's own simulation. The development workflow used PyCharm’s tooling from the command line. It did not use Junie or Air. The [asset record](docs/ASSETS.md) and [test instructions](docs/QA.md) describe the boundaries of those claims.
