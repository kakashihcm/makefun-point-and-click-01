# makefun-point-and-click-01 — The Clockwork Lighthouse

My entry for the make.fun bounty **"Make the best point and click game"** ($100, 50 paid
places, closes 03:00 Tuesday 8 December 2026 Vietnam time). I am @kakashihcm on make.fun.

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/kakashihcm/makefun-point-and-click-01/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/kakashihcm/makefun-point-and-click-01/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

## The game

**The Clockwork Lighthouse** — a stormy night, a feverish keeper, a dark lamp, and the
*Meridian Star* steering straight for the reef. You are Wren, the keeper's apprentice, and
tonight the light is yours to keep.

- **Click to walk** through three painted scenes: the lamp room with its great Fresnel lens
  and clockwork gears, Keeper Mara's cottage with the stove, the cat and the locked cabinet,
  and the rocky dock where gulls ride the storm.
- **Look / Use / Talk** verbs (buttons or keys 1·2·3), hover labels on every hotspot, and a
  dialogue panel with portraits — Mara guides you from her sickbed, if you ask her.
- **Inventory puzzles**: the brass key opens the cabinet, the oil can fills the reservoir,
  the lens cloth clears the soot, the crank handle from the dock crate winds the clockwork,
  and the matches strike the flame. A "THE LIGHTING" checklist tracks your progress.
- **A complete little story**: title screen, objective ribbon, ambient rain, waves, thunder,
  a ship that turns away when the beam sweeps the bay, and an ending worth the climb.
- Everything is procedural canvas painting — seeded decor, animated character with a storm
  lantern, rotating beam — plus small WebAudio sounds. No assets, no network, no build step.

## How to play

Serve the folder with any static HTTP server and open `game/index.html` in desktop Chrome,
or open the file directly. Click **Begin the night watch**, then click the world to walk,
click hotspots to interact, click an inventory item and then a hotspot to use it there.

## Screenshots

1. `1-cover.jpg` — the lamp room: dark lens, dialogue, inventory, checklist.
2. `2-workshop.jpg` — the cottage: Keeper Mara, the open cabinet, the stove and Biscuit.
3. `3-dock.jpg` — the rocky dock in the storm, the *Meridian Star* closing on the reef.
4. `4-ending.jpg` — the beacon lit, beam sweeping, the ship turning away.

Screenshots are real browser renders staged with `?shot=cover|workshop|dock|ending&seed=7`
(see `shots.json`).

## Layout

- `game/index.html` + `game/src/main.js` — engine, hotspots, dialogue, inventory, puzzles.
- `game/src/paint.js` — every painted scene, character, item icon and portrait.
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).
- `screenshots/` — the four renders above, first by name is the cover.

Original idea, art, names and code. MIT licensed; see `LICENSE`.
