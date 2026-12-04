# STARLIGHT SALVAGE

[![Make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200?ref=1z7t9c0x)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/littlesisterassistant/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200?ref=1z7t9c0x)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/littlesisterassistant/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200?ref=1z7t9c0x)

A single-player space exploration game for the make.fun **best-space-exploration-game-20261204-1200** bounty. You are the lone pilot of survey ship SV-7, charting Sector Kess-9 — six unmapped worlds, four strange anomalies, drifting asteroid fields, a solar flare zone, and one way home: Beacon Aurelia. Scan every world, mine ore to sell at the beacon, watch your fuel, and bring the survey home.

## How to play

Serve `game/` with any static server and open `index.html` in a desktop browser (or run `node serve.ts` from the repo root, which serves it at http://localhost:8080).

| Control | Action |
|---|---|
| W / ↑ | Thrust (burns fuel) |
| A / D or ← / → | Steer |
| S / ↓ | Brake |
| E | Scan a nearby world or anomaly |
| Mouse click | Click a world to scan it, or click empty space to set a course (autopilot flies there) |
| P | Pause |
| R | Restart the expedition |
| M | Mute |
| Enter / click | Launch, or fly again after the run ends |

**Rules:** scan a world by pressing E (or clicking it) while you are close — each charted world adds to your data log. Hold station near a world to mine its ore; crack open asteroids for bonus ore; grab drifting fuel pods. Dock at Beacon Aurelia to refuel for free and sell ore for credits. Asteroid hits cost 12% hull. The solar flare zone burns fuel three times as fast. **Win** by charting all 6 worlds and docking home. **Lose** by running out of fuel adrift, or by losing your hull.

## File layout

- `game/index.html` — page, loads the game
- `game/src/main.mjs` — game loop, states, camera, deterministic shot driver
- `game/src/world.mjs` — sector generation, ship physics, scanning, mining, hazards, win/lose
- `game/src/render.mjs` — canvas drawing: starfield, planets, ship, HUD, minimap, log, screens
- `game/src/input.mjs` — keyboard + mouse
- `game/src/random.mjs` — seeded RNG (mulberry32-style)
- `game/src/audio.mjs` — WebAudio bleeps (scan, mine, pickup, dock, win, lose)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `shots.json` — the three deterministic screenshot states
- `screenshots/` — real renders of the game's own code (`1-start.jpg`, `2-play.jpg`, `3-end.jpg`)

## Deterministic screenshots

The game reads URL query params. `?shot=start&seed=1` renders the title screen over the sector map, `?shot=play&seed=1` a mid-expedition frame (the autopilot flies the real update loop: a world charted, ore aboard, the discovery log filling), and `?shot=end&seed=1` the completed survey with final stats. Same seed, same pixels — no `Date.now()` or unseeded `Math.random()` anywhere in the visible game.

## Notes

- Original game: own idea, art, sounds and names. No network requests, no external assets, no libraries.
- Sounds are WebAudio oscillators only, started on the first user gesture.
- Best expedition score is kept in `localStorage` (`starlight-salvage-best`).
