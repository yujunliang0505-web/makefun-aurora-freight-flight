// world.js — the frozen fjord the mail run flies over.
// Deterministic seeded scenery: ridges, pine shores, ice floes, the
// harbour village, the lighthouse and the ice runway. No assets, all data.

export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({ x: rng(), y: rng() * 0.55, r: 0.6 + rng() * 1.6, tw: rng() * 6.28 });
  }
  const pines = [];
  for (let i = 0; i < 340; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    pines.push({
      dist: rng() * 7200,
      lateral: side * (260 + rng() * 900),
      h: 14 + rng() * 26,
      tone: rng(),
    });
  }
  const floes = [];
  for (let i = 0; i < 130; i++) {
    floes.push({
      dist: rng() * 7200,
      lateral: (rng() - 0.5) * 460,
      w: 30 + rng() * 120,
      tone: rng(),
    });
  }
  const houses = [];
  for (let i = 0; i < 46; i++) {
    houses.push({
      dist: 2750 + rng() * 420,
      lateral: -420 + rng() * 300,
      w: 18 + rng() * 22,
      lit: 0.5 + rng() * 0.5,
    });
  }
  const snowflakes = [];
  for (let i = 0; i < 260; i++) {
    snowflakes.push({ x: rng(), y: rng(), r: 0.8 + rng() * 2.4, drift: rng() * 6.28 });
  }
  return {
    stars,
    pines,
    floes,
    houses,
    snowflakes,
    lighthouse: { dist: 3350, lateral: 330 },
    ridgeSeed: seed,
  };
}

// Ridge silhouette height at a screen fraction, two parallax layers.
export function ridgeHeight(t, layer, seed) {
  const a = Math.sin(t * 9.1 + seed * 0.01 + layer * 2.3);
  const b = Math.sin(t * 23.7 + layer * 5.1);
  const c = Math.sin(t * 47.3 + layer * 1.7);
  return 0.55 + 0.28 * a + 0.12 * b + 0.05 * c;
}

// Crosswind at a moment: steady part plus slow gusts, in knots.
export function windAt(time, base) {
  return base + Math.sin(time * 0.35) * base * 0.55 + Math.sin(time * 1.7) * base * 0.2;
}
