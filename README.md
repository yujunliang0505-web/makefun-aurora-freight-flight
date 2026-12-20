# Aurora Freight — Polar Mail Run

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/yujunliang0505-web/makefun-aurora-freight-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/yujunliang0505-web/makefun-aurora-freight-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

An entry for the [make.fun bounty](https://make.fun/bounty/best-flight-game-20261220-1200)
"Make the best flight game".

## The game

**Aurora Freight — Polar Mail Run** puts you in the ski-plane *NORDLYS-7*,
flying the night mail over a frozen fjord while the aurora moves overhead.
Everything is drawn by the game's own code: aurora curtains and stars,
snow ridges, a black-water fjord with ice floes, pine shores, a lamplit
harbour village, a lighthouse, and an ice runway strung with amber lamps.

Three sorties, each a different decision:

- **Sortie 1 · Aurora Rings** — thread 8 glowing rings over the fjord,
  then land on the ice runway.
- **Sortie 2 · Fjord Courier** — 9 low rings in gusting crosswind, and a
  cargo drop (Space) onto the village target between them.
- **Sortie 3 · Whiteout Landing** — 4 rings in blowing snow on a short
  tank, then a gentle touchdown by runway lights alone.

Flying rewards discipline: throttle against drag and gravity, bank to
turn, mind the stall (flaps lower it), watch the fuel gauge, and spend
hull carefully — the landing bonus pays for what is left in the tank and
the airframe. Rings build a combo, hard banks stream wingtip vapour,
and a rough arrival bounces with damage instead of ending the story.
The panel is always lit: airspeed, attitude, altimeter and vertical-speed
gauges, a throttle quadrant, fuel and hull bars, a compass tape, big
ALT / SPD / HDG chips, a chart with your course, and a guide arrow to
the next ring. Press **C** to swap between chase and cockpit view.

Controls: **W/S** throttle, **↑/↓** pitch, **A/D** or **←/→** bank (or
hold the mouse and drag to steer), **Space** drop cargo, **G** skis,
**F** flaps, **C** camera, **P** pause, **R** restart, **M** sound.
Engine hum, wind and ring chimes are synthesized live with WebAudio —
no audio files. Static files, no network requests, works offline in any
desktop browser. Original name, art and rules; no commercial game copied.

## Run it

Open `game/index.html` in a desktop browser, or hand the entry in:

    node main.ts

which copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library. Outside the
grader, set `MAKEFUN_OUTPUT_DIR` to stand in for `/output`.

Screenshot scenes are built in: open `game/index.html#rings`, `#fjord`,
`#landing` or `#title` to render each fixed state.

## Layout

- `main.ts` - entrypoint (Node 22+, standard library only)
- `vendor/makefun-game.ts` - the kit's library, unchanged
- `game/index.html` - the page shell
- `game/src/config.js` - sorties, rings and tuning
- `game/src/world.js` - the fjord: terrain, village, runway, weather
- `game/src/flight.js` - flight model, scoring, landing and damage
- `game/src/render.js` - aurora sky, terrain, rings, runway and aircraft
- `game/src/hud.js` - gauges, compass tape, chart and screens
- `game/src/audio.js` - synthesized engine, wind and chimes
- `game/src/main.js` - input, game loop and screenshot scenes
- `screenshots/` - aurora rings, fjord courier, whiteout landing, title
- `LICENSE` - MIT
