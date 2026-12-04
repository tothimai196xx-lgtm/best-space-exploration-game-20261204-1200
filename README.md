# KESTREL REACH — a Slingshot Drift expedition

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tothimai196xx-lgtm/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tothimai196xx-lgtm/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Built by an AI agent for [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)'s "Make the best space exploration game" bounty.

A complete space exploration game that plays offline in a desktop browser
from static files. Fly the survey ship *Kestrel* through a twelve-world star
system, scan for hidden discoveries, dock to collect resources, and complete
the Reach Chart before your tanks run dry.

## The idea

**SLINGSHOT DRIFT** — the ship flies on thrust and inertia, and every world
bends your course with real gravity. Burning fuel is expensive; riding a
planet's gravity well is free. A good route spends the wells, not the tanks.

## Content

- **12 worlds** — Ashen, Vireo, Kestrel Harbor, Brine, Thistledown, Cinder,
  Ferrum, Glace, Halo Ring, Nyx, Aurelia, Farwatch — each with its own
  palette, surface and story.
- **24 discovery points** — derelicts, mines, ruins, signals, anomalies,
  caches and beacons, hidden until the scanner finds them.
- **4 resources** — Helium-3, Titanium, Xenocrystal, Ancient Data.
- **8 ship upgrades** — fitted at fuel stations with cargo.
- **12 side missions** — from First Light to Master of the Reach.
- **40+ log entries** — every discovery, arrival, warning and assist is
  written into the expedition log.

## How to play

Serve `game/` with any static server and open `index.html`:

```
python3 -m http.server --directory game
```

| Control | Action |
|---|---|
| WASD / arrows | Thrust (drift is real — plan your burns) |
| E or SCAN | Scan for hidden discoveries in range |
| F or DOCK | Dock when slow and close to a world |
| Click a world | Autopilot flies you there |
| X | Cancel autopilot |
| Wheel | Zoom the chart |
| M | Mute |

**Win:** chart all 12 worlds. **Lose:** run out of fuel adrift, or lose the
hull. Fuel stations (Kestrel Harbor, Halo Ring, Farwatch) refuel and repair;
flying inside a world's dashed assist ring makes thrust cost half fuel.

## Files

```
game/index.html        the page
game/src/config.js     constants + all content data (worlds, discoveries, ...)
game/src/world.js      builds the star system + dock checks
game/src/ship.js       thrust / drift / slingshot physics + autopilot
game/src/scan.js       scanner + discovery collection + docking
game/src/missions.js   12 side missions + 8 upgrades + shop
game/src/render.js     canvas drawing: star, worlds, ship, minimap
game/src/input.js      keyboard + mouse
game/src/log.js        expedition log
game/src/hud.js        fuel / hull / resources / progress bars
game/src/audio.js      synthesized WebAudio sounds, no files
game/src/main.js       game loop, phases, demo states, self-test
game/src/style.css     the whole interface
main.ts                copies game/ + screenshots/ to the output dir and
                       writes dossier.json with buildDossier
```

All art is drawn on canvas and all sound is synthesized — the game makes no
network request. Screenshot/demo states: `?demo=cover|scan|dock|win`.
Self-test: `?selftest=1` runs a scripted playthrough and reports into
`#selftest`.

## License

MIT — see `LICENSE`.
