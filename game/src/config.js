// config.js — sorties, ring courses and flight tuning for Aurora Freight.
// One clear job: the numbers that define the three night-mail sorties.

export const PLANE_NAME = 'NORDLYS-7';

export const TUNING = {
  maxSpeed: 168,        // knots, full throttle level
  stallSpeed: 52,       // knots, clean wing
  stallSpeedFlaps: 41,  // knots, flaps down
  cruiseThrottle: 0.62,
  ringRadius: 46,       // metres of grace around a ring centre
  runwayLength: 900,    // metres of lit ice
  ceiling: 2600,        // feet, soft ceiling where lift fades
};

function ring(dist, lateral, alt) {
  return { dist, lateral, alt, taken: false, missed: false };
}

export const SORTIES = [
  {
    id: 'aurora',
    name: 'Sortie 1 · Aurora Rings',
    brief: 'Thread 8 rings over the fjord, then land on the ice runway.',
    sky: { top: '#07142e', mid: '#123a5e', low: '#2e7d8c', aurora: 1.0, fog: 0.08, snow: 0 },
    wind: 2,
    fuel: 100,
    cargo: false,
    rings: [
      ring(500, 0, 900), ring(1050, -140, 1050), ring(1600, 120, 850),
      ring(2150, 260, 1150), ring(2700, -60, 950), ring(3250, -280, 1200),
      ring(3800, 40, 800), ring(4350, 0, 650),
    ],
    runwayDist: 5200,
    par: 95,
  },
  {
    id: 'fjord',
    name: 'Sortie 2 · Fjord Courier',
    brief: '9 low rings, gusting wind, one mail drop (Space).',
    sky: { top: '#0a1a33', mid: '#1b4a63', low: '#3f8f8a', aurora: 0.65, fog: 0.16, snow: 0.25 },
    wind: 11,
    fuel: 92,
    cargo: true,
    cargoDist: 2950,
    rings: [
      ring(450, -80, 620), ring(950, 180, 520), ring(1450, -220, 700),
      ring(1950, 60, 480), ring(2450, 300, 640), ring(3450, -160, 560),
      ring(3950, -320, 760), ring(4450, 120, 600), ring(4950, 0, 520),
    ],
    runwayDist: 5800,
    par: 110,
  },
  {
    id: 'whiteout',
    name: 'Sortie 3 · Whiteout Landing',
    brief: '4 rings in blowing snow, short tank, land by lights.',
    sky: { top: '#101c2c', mid: '#2c4258', low: '#7d97a8', aurora: 0.3, fog: 0.62, snow: 1 },
    wind: 7,
    fuel: 46,
    cargo: false,
    rings: [
      ring(550, 100, 800), ring(1300, -180, 650),
      ring(2050, 160, 720), ring(2800, 0, 500),
    ],
    runwayDist: 3700,
    par: 80,
  },
];

export const GRADE_LINES = [
  [0.92, 'S — Postmaster of the Polar Night'],
  [0.78, 'A — Aurora ace'],
  [0.62, 'B — Steady night pilot'],
  [0.45, 'C — Mail delivered, mostly'],
  [0.0, 'D — The fjord keeps the change'],
];

export function gradeFor(score, maxScore) {
  const ratio = maxScore > 0 ? score / maxScore : 0;
  for (const [floor, label] of GRADE_LINES) {
    if (ratio >= floor) return label;
  }
  return GRADE_LINES[GRADE_LINES.length - 1][1];
}
