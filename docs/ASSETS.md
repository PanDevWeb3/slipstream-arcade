# Art, sound and attribution

## Made for Slipstream Arcade

- The fox, hare and lynx portraits and the stadium, cloud course and rooftop skylines were created for this project using OpenAI image generation. The six WebP files in `assets/` are the production sources used by the build.
- `assets/ace.json` is an illustrative input trace from a scripted Ghostline run in the arcade. The gallery tags ACE and FLY are fictional and do not represent professional players.
- The logo, symbols, rail court, crystals, hover racers, rings, drones, special effects and live display are drawn with project-specific SVG, CSS and Canvas code. The game uses no publisher assets, team logos, player likenesses or third-party match data.
- The instrumental soundtrack was generated for this game with OpenAI Sound. The game uses a locally encoded loop in `assets/rush.mp3`. Effects use short Web Audio oscillator and noise envelopes in `src/audio.js`.
- OpenAI Codex generated the game designs, source, tests, documentation and scripted demonstration from the project brief. The demonstration uses scripted input sequences in a browser. The engine computes the scores and decodes the ghosts. The cursor highlight, cuts, music mix and English captions are presentation elements. The demo tags are examples.
- JetBrains PyCharm Community Edition was used for Python formatting, static inspections, test execution and coverage. No proprietary IDE binaries are bundled with this repository.

## Fonts

The Latin web fonts were sourced via [Google Fonts](https://fonts.google.com/). Each is packaged locally under the SIL Open Font License 1.1. The corresponding notices are included in the standalone HTML. Chinese text uses available system fonts.

| Family                                               | Use                     | Notice                                                           |
| ---------------------------------------------------- | ----------------------- | ---------------------------------------------------------------- |
| [Anton](https://fonts.google.com/specimen/Anton)     | Display type            | [Anton OFL](../assets/fonts/anton-LICENSE.txt)                   |
| [Outfit](https://fonts.google.com/specimen/Outfit)   | Interface               | [Outfit OFL](../assets/fonts/outfit-LICENSE.txt)                 |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | Timer, score and labels | [JetBrains Mono OFL](../assets/fonts/jetbrains-mono-LICENSE.txt) |

The [MIT license](../LICENSE) covers the project's own code and contributions to the extent applicable. The fonts remain under their respective notices. Tool and company names identify the technologies and the event.
