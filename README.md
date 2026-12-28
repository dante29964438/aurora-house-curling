# aurora-house-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/dante29964438/aurora-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/dante29964438/aurora-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

![Aurora House Curling — End 4, tied 3–3, hammer with Crimson](screenshots/1-cover.jpg)

**Aurora House Curling** is a complete, original curling game set at the fictional
Frosthaven Arena, under the aurora. You skip the Crimson rink against Nils Aalto's
Azure AI over a full eight-end championship: eight stones a side each end, the
hammer passing to the team that did not score, a blank end keeping the hammer,
the free-guard zone protecting early guards, and the hog line removing stones
that stop short.

## How it plays

- **Aim** with the mouse (or ←/→), set **weight** with ↑/↓ or the slider, and pick
  the handle with **Q/E** — the dotted line predicts the curling path and where the
  stone will rest, or where it will make contact.
- **Shot calls** on keys 1–4 or the panel: Draw, Guard, Takeout and Freeze, each
  pre-aimed at the house, the guard zone or the shot stone.
- **Throw** with SPACE, then **sweep** by holding SPACE or the mouse: hard sweeping
  melts a film of water ahead of the stone, so it runs farther and holds its line —
  the glossy swept line stays shining on the ice. Let go and the curl bites late.
- Stones slide, curl, collide and roll with elastic granite physics; only the team
  with the stone closest to the pin scores, one point per stone inside the
  opponent's best.
- The **Azure skip** imagines draws, guards, freezes and takeouts with the same
  physics engine, scores each imagined house, and plays the best plan with
  human error at three levels: Club, National and World.
- **House cam** (C) zooms to the rings for the deciding stones; generated arena
  sound (stone rumble, granite clack, brush whoosh, crowd swell) can be muted
  with M. Everything is offline static files — no network, no tracking.

The game opens on a championship position — End 4, tied 3–3, Azure counting one,
hammer yours — so the first stone matters. **New Match** starts a fresh
eight-end game from the first lead stone.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Node 22.18+ runs the
entrypoint that hands the game in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/src/config.js` — sheet geometry, teams, shot presets and ice tuning
- `game/src/physics.js` — friction, curl, sweeping, collisions, hog-line rule
- `game/src/scoring.js` — counting stones, end scoring, match totals
- `game/src/ai.js` — the Azure skip's shot imagination and evaluation
- `game/src/render.js` — the sheet from above, house, brush trail, scoreboard
- `game/src/audio.js` — synthesized arena sound, no audio files
- `game/src/main.js` — match flow, input, sweeping and end/hammer logic

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
