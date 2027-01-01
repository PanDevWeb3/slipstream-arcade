# Slipstream Arcade

**A guest plays once. Every fan can race the ghost.**

[Start the relay](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/?lang=en#relay) · [Race ACE in 30 seconds](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/?lang=en#duel) · [Download an offline copy with five challenge cards](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/Slipstream-Play.zip)

## Inspiration

At a crowded esports booth, a visiting player might have time for one game. A fan near the back of the line might never get a turn with them. A high score gives the fan a number to beat. A ghost lets them see the moment they pull ahead.

Slipstream Arcade gives the guest a 30-second challenge. The booth can keep their run available all day. A fan can even take the run home in the same PNG that shows the score.

## What it does

One mouse is enough for three different skills.

- **Bankshot** tests aim and geometry. Only a rebound can break crystals. Find an angle that clears the entire rack in one shot.
- **Ghostline** tests control under pressure. Hold to climb and release to dive through moving rings. The purple rider follows a saved run, and a live number shows the scoring gap.
- **Phase Hunt** tests visual tracking. Find the gold drone before the light goes out, follow it through the crowd, then make your pick in 1.2 seconds.

Play a single game or combine all three in a **90-second Triple Relay**. Each leg also competes on its own daily board. The first visitor races a clearly marked CPU. Staff can pin a guest on any board, replay a run, export scores or hand the controls to the next fan. A second window shows the action and leaderboard to the queue.

## The scorecard is playable

Choose **Save ghost card** after a game. The PNG is a normal image with a compact recording of the course and actions. Drop the original file into another copy of Slipstream. It reconstructs the run, checks its score and starts a separate duel, even on a different day. No video upload, server or account is needed. Card duels never change daily rankings.

## Methodology

Python generates a 32-day course rotation. Bankshot starts from a solution and places the crystals along the reflected ray. Ghostline searches 104 possible opening pilots per course to give a first visitor a rival that makes mistakes. Each Phase Hunt wave can flip horizontally, making it harder to win by memorizing lane numbers from the queue.

JavaScript and Canvas run the arcade. A fixed 120-step-per-second simulation keeps scoring independent of display refresh. The same code evaluates a player's run, a replay and the data inside a ghost card. A local channel carries inputs and score updates to the second window, which redraws the action. A Python build embeds all required assets in a single HTML file.

## How PyCharm was used

The project used **JetBrains PyCharm Community Edition 2024.3.5**. Its command-line formatter and inspection runner processed the Python project. The bundled test and coverage runners executed the course and packaging tests, including checks for idle scoring, one-pixel aiming error and hidden drone crossings. The repository includes PyCharm project settings, two run configurations, an inspection profile and a test record.

[See how an idle rider earned 210 points and how PyCharm helped verify the fix.](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/workflow/)

## Challenges and testing

An early flight course could reward a player who walked away. The generator now keeps every ring clear of the boundary. Tests also play a complete round with zero input. More simulations check 3,072 bank layouts in two orientations, and 640 recorded runs match the local replay and the card decoder. Automated browser tests covered 120 consecutive solo rounds in Chromium, 18 in Firefox and 12 in WebKit. They also checked handoffs, both windows, downloads, replays, PNG challenges and reset. These are software tests. A staffed event would be the next place to test queue speed and difficulty with visitors.

## Demo and testing instructions

1. Open [the game](https://slipstream-arcade.bubblymyrtle512.chatgpt.site/?lang=en) in a current desktop browser or extract the download and open `index.html`. Select **Ghost cards → Try the demo ghost** to chase ACE's 3,785-point flight, or select **Start relay** in the lobby.
2. On the results screen, pick a short tag. Download the ghost card. Choose **Next player** and drop the original PNG on the lobby.
3. For ranked play, start a normal game. Choose **Leaderboard**, select its tab and pin the run with the ghost icon. Open **Spectator screen** from the lobby to follow the next attempt.

The English video shows scripted browser gameplay. The game calculates the scores. It includes the actual second window and a separate clean browser session with a simulated later date for the card transfer. OpenAI Codex generated the game designs and code from a brief for short, original booth games. It also ran the automated tests and prepared the text and demo. OpenAI image generation and Sound produced the custom illustrations and instrumental track. The repository includes asset credits and a workflow report.

## Built with

JetBrains PyCharm, Python, JavaScript, HTML Canvas, CSS, Web Audio, browser storage, BroadcastChannel and Playwright.
