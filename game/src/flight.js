// flight.js — the flight model, scoring, cargo, landing and damage.
// Arcade-honest: throttle fights drag and gravity, bank turns the nose,
// the wing stalls, fuel and hull turn a sortie into decisions.

import { TUNING } from './config.js';
import { windAt } from './world.js';

export function newFlight(sortie) {
  return {
    dist: 0,            // metres along the course
    lateral: 0,         // metres right of the course line
    alt: 950,           // feet
    speed: 96,          // knots
    heading: 352,       // degrees
    pitch: 0,           // -1..1, positive climbs
    bank: 0,            // -1..1, positive banks right
    throttle: TUNING.cruiseThrottle,
    vsi: 0,             // feet per minute
    fuel: sortie.fuel,
    hull: 100,
    skis: false,
    flaps: false,
    stalled: false,
    wind: 0,
    time: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    ringsTaken: 0,
    cargoAboard: sortie.cargo,
    cargoDropped: false,
    cargoScore: 0,
    phase: 'rings',     // rings -> landing -> done
    landed: false,
    crashed: false,
    bounce: 0,
    message: '',
    messageTime: 0,
    events: [],
  };
}

function say(f, text) {
  f.message = text;
  f.messageTime = 2.6;
}

export function stepFlight(f, sortie, input, dt) {
  if (f.phase === 'done') return;
  f.time += dt;
  f.messageTime = Math.max(0, f.messageTime - dt);
  f.bounce = Math.max(0, f.bounce - dt * 2.2);
  f.wind = windAt(f.time, sortie.wind);

  // Throttle and control surfaces ease toward what the pilot asks.
  f.throttle += input.throttleDelta * dt * 0.55;
  f.throttle = Math.max(0, Math.min(1, f.throttle));
  const pitchTarget = input.pitch;
  const bankTarget = input.bank;
  f.pitch += (pitchTarget - f.pitch) * Math.min(1, dt * 3.2);
  f.bank += (bankTarget - f.bank) * Math.min(1, dt * 3.6);

  // Speed: thrust against drag, gravity along the flight path, flap drag.
  const stallAt = f.flaps ? TUNING.stallSpeedFlaps : TUNING.stallSpeed;
  const thrust = f.throttle * 46;
  const drag = 0.0016 * f.speed * f.speed + (f.flaps ? 3.2 : 0) + (f.skis ? 1.4 : 0);
  const gravity = -f.pitch * 26;
  f.speed += (thrust - drag + gravity) * dt;
  f.speed = Math.max(18, Math.min(TUNING.maxSpeed + 24, f.speed));
  f.stalled = f.speed < stallAt && f.alt > 30;

  // Climb: pitch and speed make lift; a stall takes it away.
  let climb = f.pitch * (f.speed - 34) * 13;
  if (f.stalled) climb = -950 - (stallAt - f.speed) * 40;
  if (f.alt > TUNING.ceiling) climb -= (f.alt - TUNING.ceiling) * 2.4;
  f.vsi += (climb - f.vsi) * Math.min(1, dt * 2.4);
  f.alt += (f.vsi / 60) * dt;

  // Bank turns the heading and slides the plane sideways; wind pushes too.
  const turnRate = f.bank * 21 * Math.min(1.25, f.speed / 95);
  f.heading = (f.heading + turnRate * dt + 360) % 360;
  const groundSpeed = f.speed * 0.514; // knots to m/s
  f.dist += groundSpeed * dt * Math.cos(f.bank * 0.32);
  f.lateral += (f.bank * groundSpeed * 0.62 + f.wind * 0.55) * dt;
  f.lateral = Math.max(-950, Math.min(950, f.lateral));

  // Fuel burn follows the throttle; an empty tank glides.
  if (f.fuel > 0) {
    f.fuel = Math.max(0, f.fuel - dt * (0.32 + f.throttle * 0.85));
    if (f.fuel === 0) say(f, 'Tank dry — glide her home');
  } else {
    f.throttle = 0;
  }

  // Rings: judged as the plane crosses each ring's distance.
  for (const r of sortie.rings) {
    if (r.taken || r.missed) continue;
    if (f.dist >= r.dist) {
      const offLat = Math.abs(f.lateral - r.lateral);
      const offAlt = Math.abs(f.alt - r.alt);
      if (offLat < TUNING.ringRadius * 2.1 && offAlt < TUNING.ringRadius * 2.4) {
        r.taken = true;
        f.ringsTaken += 1;
        f.combo += 1;
        f.bestCombo = Math.max(f.bestCombo, f.combo);
        const centred = offLat < 42 && offAlt < 48;
        const points = (centred ? 160 : 100) + (f.combo - 1) * 25;
        f.score += points;
        f.events.push(centred ? 'ring-centre' : 'ring');
        say(f, (centred ? 'Dead centre! +' : 'Ring threaded +') + points);
      } else {
        r.missed = true;
        f.combo = 0;
        f.events.push('miss');
        say(f, 'Ring missed — combo lost');
      }
    }
  }

  // Cargo drop: scored by how close the parcel lands to the village target.
  if (input.drop && f.cargoAboard) {
    f.cargoAboard = false;
    f.cargoDropped = true;
    const fallTime = Math.sqrt(Math.max(0.2, (f.alt * 0.3048) / 4.9));
    const landDist = f.dist + groundSpeed * fallTime * 0.72;
    const landLat = f.lateral + f.wind * fallTime * 0.4;
    const err = Math.hypot(landDist - sortie.cargoDist, landLat + 270);
    f.cargoScore = err < 90 ? 300 : err < 200 ? 200 : err < 380 ? 100 : 25;
    f.score += f.cargoScore;
    f.events.push('cargo');
    say(f, 'Mail away! Drop scored +' + f.cargoScore);
  }

  // Phase change: all rings judged, or the runway is close.
  const ringsLeft = sortie.rings.some((r) => !r.taken && !r.missed);
  if (f.phase === 'rings' && (!ringsLeft || f.dist > sortie.runwayDist - 1400)) {
    f.phase = 'landing';
    say(f, 'Runway ahead — skis down (G), mind your speed');
  }

  // Ground contact: landing, bounce or crash.
  if (f.alt <= 0) {
    f.alt = 0;
    const onRunway = f.dist > sortie.runwayDist - 60 &&
      f.dist < sortie.runwayDist + TUNING.runwayLength &&
      Math.abs(f.lateral) < 85;
    const gentle = f.vsi > -620 && f.speed < 104;
    if (onRunway && gentle && f.skis) {
      f.landed = true;
      f.phase = 'done';
      const fuelBonus = Math.round(f.fuel * 4);
      const hullBonus = Math.round(f.hull * 2);
      const softBonus = f.vsi > -260 ? 180 : 90;
      f.score += 400 + fuelBonus + hullBonus + softBonus;
      f.landingNote = 'Touchdown +' + (400 + fuelBonus + hullBonus + softBonus) +
        ' (fuel ' + fuelBonus + ', hull ' + hullBonus + ', soft ' + softBonus + ')';
      f.events.push('land');
    } else if (f.hull > 34 && f.vsi > -1250) {
      // A rough arrival bounces: damage, lost speed, one more chance.
      const hurt = onRunway && !f.skis ? 26 : 18 + Math.max(0, (-f.vsi - 500) / 28);
      f.hull = Math.max(0, f.hull - hurt);
      f.alt = 46;
      f.vsi = 330;
      f.speed = Math.max(58, f.speed - 14);
      f.bounce = 1;
      f.combo = 0;
      f.events.push('bounce');
      say(f, !f.skis && onRunway ? 'Skis up! The ice bites back' : 'Hard bounce — hull ' + Math.round(f.hull) + '%');
      if (f.hull <= 0) finishCrash(f, 'The airframe gives up on the ice.');
    } else {
      finishCrash(f, onRunway ? 'Too fast, too steep — the runway wins.' : 'Down on the fjord, far from the lights.');
    }
  }

  // Overshot the runway far behind: the sortie ends as a missed arrival.
  if (f.phase === 'landing' && f.dist > sortie.runwayDist + TUNING.runwayLength + 1600) {
    f.phase = 'done';
    f.landed = false;
    f.landingNote = 'You sailed past the lights into the polar night.';
    f.events.push('overshoot');
  }
}

function finishCrash(f, note) {
  f.crashed = true;
  f.phase = 'done';
  f.landingNote = note;
  f.events.push('crash');
}

export function maxScoreFor(sortie) {
  let total = 0;
  sortie.rings.forEach((_, i) => { total += 160 + i * 25; });
  if (sortie.cargo) total += 300;
  total += 400 + Math.round(sortie.fuel * 4) + 200 + 180;
  return total;
}
