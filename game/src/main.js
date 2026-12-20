// main.js — input, the game loop, screen flow and screenshot scenes.
// Keyboard and mouse: W/S throttle, arrows pitch and bank, drag to steer.

import { SORTIES } from './config.js';
import { buildWorld } from './world.js';
import { newFlight, stepFlight } from './flight.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawDebrief } from './hud.js';
import { makeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = makeAudio();
const world = buildWorld(20261220);

const state = {
  screen: 'title', // title | flying | debrief
  sortieIndex: 0,
  campaign: 0,
  counted: false,
  paused: false,
  camera: 'chase',
  time: 0,
  best: 0,
};
try {
  state.best = Number(window.localStorage.getItem('aurora-freight-best') || 0);
} catch (err) {
  state.best = 0;
}

let sortie = SORTIES[0];
let flight = newFlight(sortie);
const keys = new Set();
const mouse = { down: false, dx: 0, dy: 0 };

function resetSortie(index) {
  state.sortieIndex = index;
  sortie = SORTIES[index];
  // Fresh ring state each attempt: clone the course definition.
  sortie = { ...sortie, rings: sortie.rings.map((r) => ({ ...r, taken: false, missed: false })) };
  flight = newFlight(sortie);
  state.counted = false;
  state.paused = false;
}

function startSortie(index) {
  resetSortie(index);
  state.screen = 'flying';
  audio.unlock();
}

function finishSortie() {
  if (!state.counted) {
    state.campaign += flight.score;
    state.counted = true;
    if (state.sortieIndex >= SORTIES.length - 1 && state.campaign > state.best) {
      state.best = state.campaign;
      try {
        window.localStorage.setItem('aurora-freight-best', String(state.best));
      } catch (err) { /* private mode: best simply does not persist */ }
    }
  }
  state.screen = 'debrief';
}

function readInput() {
  let pitch = 0;
  let bank = 0;
  let throttleDelta = 0;
  if (keys.has('arrowup')) pitch += 1;
  if (keys.has('arrowdown')) pitch -= 1;
  if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
  if (keys.has('arrowright') || keys.has('d')) bank += 1;
  if (keys.has('w')) throttleDelta += 1;
  if (keys.has('s')) throttleDelta -= 1;
  if (mouse.down) {
    bank += Math.max(-1, Math.min(1, mouse.dx / 130));
    pitch += Math.max(-1, Math.min(1, -mouse.dy / 130));
  }
  return {
    pitch: Math.max(-1, Math.min(1, pitch)),
    bank: Math.max(-1, Math.min(1, bank)),
    throttleDelta,
    drop: keys.has(' '),
  };
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    event.preventDefault();
  }
  audio.unlock();
  if (event.repeat) { keys.add(key); return; }
  keys.add(key);

  if (key === 'm') audio.toggleMute();
  if (state.screen === 'title') {
    if (key >= '1' && key <= '3') resetSortie(Number(key) - 1);
    if (key === 'enter') { state.campaign = 0; startSortie(state.sortieIndex); }
    return;
  }
  if (state.screen === 'debrief') {
    if (key === 'enter') {
      if (state.sortieIndex >= SORTIES.length - 1) {
        state.campaign = 0;
        resetSortie(0);
        state.screen = 'title';
      } else {
        startSortie(state.sortieIndex + 1);
      }
    }
    if (key === 'r') startSortie(state.sortieIndex);
    return;
  }
  // Flying.
  if (key === 'p') state.paused = !state.paused;
  if (key === 'r') startSortie(state.sortieIndex);
  if (key === 'c') state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
  if (key === 'g') flight.skis = !flight.skis;
  if (key === 'f') flight.flaps = !flight.flaps;
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener('pointerdown', (event) => {
  mouse.down = true;
  mouse.dx = 0;
  mouse.dy = 0;
  mouse.x = event.clientX;
  mouse.y = event.clientY;
  audio.unlock();
  if (state.screen === 'title') {
    state.campaign = 0;
    startSortie(state.sortieIndex);
  }
});
window.addEventListener('pointermove', (event) => {
  if (!mouse.down) return;
  mouse.dx = event.clientX - mouse.x;
  mouse.dy = event.clientY - mouse.y;
});
window.addEventListener('pointerup', () => {
  mouse.down = false;
  mouse.dx = 0;
  mouse.dy = 0;
});

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
}
window.addEventListener('resize', resize);
resize();

// Screenshot scenes: fixed deterministic states of the real game, reached
// with #rings, #fjord, #landing or #title. The world still renders live.
function applyShotScene() {
  const shot = (window.location.hash || '').replace('#', '');
  if (shot === 'rings') {
    resetSortie(0);
    state.screen = 'flying';
    flight.dist = 1120; flight.lateral = -40; flight.alt = 980; flight.wind = 3;
    flight.speed = 112; flight.heading = 354; flight.bank = -0.34;
    flight.pitch = 0.18; flight.throttle = 0.74; flight.vsi = 420;
    flight.score = 365; flight.combo = 2; flight.bestCombo = 2; flight.ringsTaken = 2;
    sortie.rings[0].taken = true; sortie.rings[1].taken = true;
    flight.message = 'Ring threaded +125';
    flight.messageTime = 3;
  } else if (shot === 'fjord') {
    resetSortie(1);
    state.screen = 'flying';
    flight.dist = 2520; flight.lateral = -120; flight.alt = 640; flight.wind = 13;
    flight.speed = 104; flight.heading = 348; flight.bank = 0.42;
    flight.pitch = -0.06; flight.throttle = 0.68; flight.vsi = -140;
    flight.score = 720; flight.combo = 3; flight.bestCombo = 3; flight.ringsTaken = 5;
    sortie.rings.slice(0, 5).forEach((r) => { r.taken = true; });
    flight.message = 'Mail drop ahead — Space over the flares';
    flight.messageTime = 3;
  } else if (shot === 'landing') {
    resetSortie(2);
    state.screen = 'flying';
    flight.dist = 3050; flight.lateral = 26; flight.alt = 330; flight.wind = 6;
    flight.speed = 82; flight.heading = 353; flight.bank = 0.08;
    flight.pitch = -0.22; flight.throttle = 0.38; flight.vsi = -380;
    flight.skis = true; flight.flaps = true; flight.fuel = 21;
    flight.phase = 'landing';
    flight.score = 540; flight.ringsTaken = 4; flight.bestCombo = 4;
    sortie.rings.forEach((r) => { r.taken = true; });
    flight.message = 'Runway lights in sight — skis down';
    flight.messageTime = 3;
  } else if (shot === 'title') {
    resetSortie(0);
    state.screen = 'title';
    flight.dist = 900; flight.alt = 1050; flight.speed = 108; flight.bank = 0.22;
  }
  return shot !== '';
}
const shotMode = applyShotScene();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  if (state.screen === 'flying' && !state.paused && !shotMode) {
    stepFlight(flight, sortie, readInput(), dt);
    for (const name of flight.events) audio.event(name);
    flight.events.length = 0;
    if (flight.phase === 'done') finishSortie();
  } else if (state.screen === 'title') {
    // A slow scenic drift behind the title board.
    flight.dist += dt * 42;
    if (flight.dist > 4200) flight.dist = 200;
    flight.bank = Math.sin(state.time * 0.4) * 0.3;
    flight.alt = 1020 + Math.sin(state.time * 0.5) * 90;
  }
  audio.update(flight, state.screen === 'flying' && !shotMode);

  const ratio = window.devicePixelRatio || 1;
  const view = {
    w: window.innerWidth,
    h: window.innerHeight,
    dist: flight.dist,
    lateral: flight.lateral,
    alt: flight.alt,
    camera: state.camera,
  };
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawScene(ctx, view, world, sortie, flight, state.time);
  if (state.screen === 'title') drawTitle(ctx, view, state);
  else {
    drawHud(ctx, view, sortie, flight, state);
    if (state.screen === 'debrief') drawDebrief(ctx, view, sortie, flight, state);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
