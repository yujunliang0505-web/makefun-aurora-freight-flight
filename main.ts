// Aurora Freight — Polar Mail Run
// Entry for the make.fun bounty "Make the best flight game"
// (best-flight-game-20261220-1200).
//
// The game itself is the static site under game/: a chase-and-cockpit
// flight game over a frozen fjord under the aurora, played with keyboard
// and mouse in a desktop browser, with no network requests. This program
// only hands it in: it copies game/ and screenshots/ beside this file to
// /output and writes /output/dossier.json with the vendored make.fun
// library, exactly as the kit asks. Outside the grader, set
// MAKEFUN_OUTPUT_DIR to stand in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Open game/index.html in a desktop browser to fly. Screenshot scenes are
// built in: game/index.html#rings, #fjord, #landing and #title each render
// one fixed, deterministic state of the real game. The three sorties —
// Aurora Rings, Fjord Courier with its mail drop, and the Whiteout Landing
// on a short tank — all live in game/src/, split by job: config, world,
// flight model, renderer, HUD, audio and the main loop.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB, an oversized game/ tree or an over-long path).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Aurora Freight handed in: game/, screenshots/ and dossier.json are in ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
