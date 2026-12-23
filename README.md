[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/zixhandi/paper-kite-kart-club/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/zixhandi/paper-kite-kart-club/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# Paper Kite Kart Club — a harbour-meadow kart racer

An original, fully offline kart racing game built for the make.fun free
bounty "Make the best kart racer game"
(best-kart-racer-game-20261222-1600).

Six club karts line up on the grid at Kite Meadow Circuit — a harbour
pond in the infield, paper kites drifting over the grass, a lighthouse
on the hill corner and a grandstand by the chequered line. You start
6th in the coral kart. Three laps, five AI rivals with their own
temperaments, and rows of glowing **? crates** on the asphalt.

## Items

Drive through a crate to draw an item (leaders mostly draw shields;
the back of the field draws speed — catch-up spice, never a free win):

- 🌶 **Chili Boost** — a fiery burst of speed, flames and all.
- 🫧 **Bubble Shield** — blocks one hit and shoves rivals aside.
- ✈ **Paper Dart** — a homing paper plane that spins the kart ahead.

## The race

- Countdown lights on the grid — hold ↑ to rev and release on GO for
  a clean-start boost.
- Live HUD: lap counter, position, race clock, last/best lap, full
  standings, item slot and speed.
- Grass is slow, kerbs are kind, karts trade paint. Drift with Shift.
- Cross the chequered line first after 3 laps to win the Kite Cup;
  the results board shows every finisher and estimated gaps.

## How to play

Open `game/index.html` in any desktop browser. No build step, no
network, no external assets — all art is Canvas-drawn and every sound
(engine putter included) is synthesized with WebAudio.

- **Keyboard**: ↑/W drive, ↓/S brake & reverse, ←→/A D steer,
  Shift drift, Space use item, P pause, M sound, R race again.
- **Mouse**: Start / Use Item / Pause / Sound / Race Again buttons,
  or hold the pointer on the track to steer toward it.

## Files

| Path | What it is |
|---|---|
| `game/index.html` | Page shell, canvas and mouse buttons |
| `game/src/track.js` | Circuit geometry (Catmull-Rom centreline), racers, item odds |
| `game/src/sim.js` | Race simulation: physics, AI rivals, crates, darts, laps, results |
| `game/src/render.js` | All Canvas art: track, harbour, karts, HUD, title, podium |
| `game/src/audio.js` | Synthesized engine, countdown, items and fanfare (WebAudio) |
| `game/src/main.js` | Input, game loop, screens, screenshot poses |
| `main.ts` | Node 22 entry: copies game/ + screenshots/, writes dossier.json |
| `vendor/makefun-game.ts` | make.fun kit library, copied unchanged from the kit |
| `screenshots/01-grid.jpg` | Title over the full circuit: six karts on the grid, ? crates, chequered line |
| `screenshots/02-race.jpg` | Lap 2 of 3, 3rd place, Chili Boost lit, Paper Dart in hand |
| `screenshots/03-finish.jpg` | Chequered flag — P1, confetti over the harbour straight |
| `screenshots/04-podium.jpg` | Kite Cup results board with gaps |
| `LICENSE` | MIT |

Screenshots are real renders of the game's own code: the page exposes
`?shot=grid|race|finish|podium` poses that simulate an actual race
(autopilot at the player's wheel) and freeze on that frame; the maker
rendered those exact frames to JPEG with a Canvas 2D rasterizer (no
browser was available on the build machine, so this is noted honestly
rather than claimed as a browser capture). The race logic was verified
by headless full-race playthroughs across several seeds.
