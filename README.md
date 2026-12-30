[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/baltikano9/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/baltikano9/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

# Granite & Frost

A top-down curling match at the Harbour Curling Club. You skip Lantern Red against the Harbour Teal AI over 4 or 8 ends, eight stones each, with the hammer, the free guard zone and the hog-line rule all in play. Stones slide and curl late, sweepers visibly straighten the line, and the AI follows a real end plan: draw to the button, guard when ahead, take out your shot stone, freeze around guards. Everything is vector-drawn on a canvas, and the sound is a small WebAudio synth. There are no assets and no network.

## How to play

- Move the mouse to place the broom on the ice. A dotted path shows the predicted curl and where the stone would stop.
- Pick a shot with the buttons or keys 1-4 (Draw, Guard, Takeout, Freeze). The weight meter shows the green band for the called shot.
- A / D (or the toggles) choose out-turn or in-turn; arrow keys fine-tune the aim.
- Hold the mouse button or Space to charge the weight meter and release to throw. Over or under the band changes where the stone stops.
- While your stone slides, hold the mouse button or S to sweep: less friction, less curl.
- Closest stones to the button score. The team that did not score gets the hammer; a blank end keeps it. A tie after the last end goes to an extra end.
- P / Esc pauses, M mutes, R restarts on the final screen.

## Run it

Serve `game/` with any static server, for example `node serve.ts` (then open http://localhost:8080 in desktop Chrome). Screenshot scenes: `?shot=cover|aim|sweep|score&seed=7`.

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

---
Part of the [make.fun bounty: Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125).
