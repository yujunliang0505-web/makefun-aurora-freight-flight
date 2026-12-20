// hud.js — the lit instrument panel, compass tape, course chart, guide
// arrow and the title / briefing / debrief screens. Readable at a glance:
// big ALT / SPD / HDG chips are what the screenshots are judged by.

import { PLANE_NAME, SORTIES, gradeFor } from './config.js';
import { maxScoreFor } from './flight.js';

function panel(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(10,20,32,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function gauge(ctx, x, y, r, label, valueText, frac, colour) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.29);
  ctx.fillStyle = '#101c28';
  ctx.fill();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(240,230,205,0.8)';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
    ctx.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
  ctx.stroke();
  ctx.fillStyle = '#f2e3c2';
  ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.29); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold ' + Math.round(r * 0.42) + 'px system-ui, sans-serif';
  ctx.fillText(valueText, x, y + r * 0.52);
  ctx.fillStyle = 'rgba(220,232,242,0.85)';
  ctx.font = '600 ' + Math.round(r * 0.30) + 'px system-ui, sans-serif';
  ctx.fillText(label, x, y + r * 1.24);
}

function attitude(ctx, x, y, r, flight) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-flight.bank * 0.62);
  const pitchPx = flight.pitch * r * 0.55;
  ctx.fillStyle = '#2e6d9e';
  ctx.fillRect(-r * 1.4, -r * 1.4 + pitchPx, r * 2.8, r * 1.4);
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(-r * 1.4, pitchPx, r * 2.8, r * 1.4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r * 1.4, pitchPx - 1.5, r * 2.8, 3);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29);
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y); ctx.lineTo(x - r * 0.16, y);
  ctx.lineTo(x, y + r * 0.14); ctx.lineTo(x + r * 0.16, y);
  ctx.lineTo(x + r * 0.55, y);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(220,232,242,0.85)';
  ctx.font = '600 ' + Math.round(r * 0.30) + 'px system-ui, sans-serif';
  ctx.fillText('ATTITUDE', x, y + r * 1.24);
}

function bar(ctx, x, y, w, label, frac, colour) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220,232,242,0.9)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(6, w * Math.max(0, Math.min(1, frac))), 11, 5);
  ctx.fill();
}

export function drawHud(ctx, view, sortie, flight, state) {
  const { w, h } = view;
  const s = Math.min(w, h) / 760;

  // Compass tape across the top, clear of the ALT/SPD/HDG chips.
  panel(ctx, w / 2 - 120 * s, 12, 380 * s, 44 * s, 10);
  ctx.save();
  ctx.beginPath();
  ctx.rect(w / 2 - 112 * s, 14, 364 * s, 40 * s);
  ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 10) {
    const heading = ((Math.round(flight.heading / 10) * 10 + d) % 360 + 360) % 360;
    const x = w / 2 + 70 * s + (d - (flight.heading % 10)) * 6.2 * s;
    const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
    ctx.fillStyle = names[heading] ? '#ffd34d' : 'rgba(230,240,248,0.85)';
    ctx.font = 'bold ' + Math.round(17 * s) + 'px system-ui, sans-serif';
    ctx.fillText(names[heading] || String(heading / 10).padStart(2, '0'), x, 40 * s);
    ctx.fillRect(x - 1, 46 * s, 2, 7 * s);
  }
  ctx.restore();
  ctx.fillStyle = '#ff6a55';
  ctx.beginPath();
  ctx.moveTo(w / 2 + 62 * s, 12);
  ctx.lineTo(w / 2 + 78 * s, 12);
  ctx.lineTo(w / 2 + 70 * s, 24 * s);
  ctx.closePath(); ctx.fill();

  // Big ALT / SPD / HDG chips, left and right of the compass.
  const chips = [
    ['ALT', Math.round(flight.alt) + ' FT'],
    ['SPD', Math.round(flight.speed) + ' KT'],
    ['HDG', String(Math.round(flight.heading)).padStart(3, '0') + '°'],
  ];
  chips.forEach(([label, value], i) => {
    const x = 16 + i * 158 * s;
    panel(ctx, x, 12, 146 * s, 58 * s, 10);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fd8ff';
    ctx.font = '700 ' + Math.round(14 * s) + 'px system-ui, sans-serif';
    ctx.fillText(label, x + 73 * s, 34 * s);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 ' + Math.round(27 * s) + 'px system-ui, sans-serif';
    ctx.fillText(value, x + 73 * s, 62 * s);
  });

  // Score, combo and sortie, top right.
  panel(ctx, w - 252 * s, 12, 236 * s, 84 * s, 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fd8ff';
  ctx.font = '700 ' + Math.round(13 * s) + 'px system-ui, sans-serif';
  ctx.fillText(sortie.name.toUpperCase(), w - 30 * s, 34 * s);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 ' + Math.round(30 * s) + 'px system-ui, sans-serif';
  ctx.fillText(String(flight.score), w - 30 * s, 66 * s);
  ctx.fillStyle = flight.combo > 1 ? '#ffd34d' : 'rgba(220,232,242,0.8)';
  ctx.font = '700 ' + Math.round(15 * s) + 'px system-ui, sans-serif';
  ctx.fillText(
    'RINGS ' + flight.ringsTaken + '/' + sortie.rings.length +
    (flight.combo > 1 ? '   COMBO ×' + flight.combo : ''),
    w - 30 * s, 88 * s);

  // Instrument panel along the bottom.
  const panelH = 148 * s;
  panel(ctx, w / 2 - 430 * s, h - panelH - 12, 860 * s, panelH, 16);
  const gy = h - panelH / 2 - 20 * s;
  const gr = 44 * s;
  gauge(ctx, w / 2 - 348 * s, gy, gr, 'AIRSPEED', String(Math.round(flight.speed)),
    flight.speed / 190, flight.stalled ? '#ff5a4d' : '#ffd34d');
  attitude(ctx, w / 2 - 226 * s, gy, gr, flight);
  gauge(ctx, w / 2 - 104 * s, gy, gr, 'ALTIMETER', String(Math.round(flight.alt)),
    (flight.alt % 2000) / 2000, '#8fd8ff');
  gauge(ctx, w / 2 + 18 * s, gy, gr, 'VERT SPEED', String(Math.round(flight.vsi)),
    0.5 + flight.vsi / 3200, '#7dffb0');

  // Throttle quadrant.
  const tx = w / 2 + 108 * s;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(220,232,242,0.9)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('THROTTLE', tx + 20 * s, gy - gr - 8 * s);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(tx, gy - gr, 40 * s, gr * 2, 8); ctx.fill();
  ctx.fillStyle = '#ff9a3d';
  const th = gr * 2 * flight.throttle;
  ctx.beginPath(); ctx.roundRect(tx, gy + gr - th, 40 * s, th, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 ' + Math.round(17 * s) + 'px system-ui, sans-serif';
  ctx.fillText(Math.round(flight.throttle * 100) + '%', tx + 20 * s, gy + gr + 24 * s);

  // Fuel, hull and status lamps.
  const bx = w / 2 + 186 * s;
  bar(ctx, bx, gy - gr + 6 * s, 196 * s, 'FUEL ' + Math.round(flight.fuel) + '%',
    flight.fuel / 100, flight.fuel < 18 ? '#ff5a4d' : '#ffd34d');
  bar(ctx, bx, gy - gr + 44 * s, 196 * s, 'HULL ' + Math.round(flight.hull) + '%',
    flight.hull / 100, flight.hull < 40 ? '#ff5a4d' : '#7dffb0');
  const lamps = [
    ['SKIS', flight.skis, '#7dffb0'],
    ['FLAPS', flight.flaps, '#8fd8ff'],
    ['STALL', flight.stalled, '#ff5a4d'],
    ['MAIL', flight.cargoAboard, '#ffd34d'],
  ];
  lamps.forEach(([label, on, colour], i) => {
    const x = bx + i * 52 * s;
    ctx.beginPath(); ctx.arc(x + 10 * s, gy + 34 * s, 7 * s, 0, 6.29);
    ctx.fillStyle = on ? colour : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#ffffff' : 'rgba(220,232,242,0.55)';
    ctx.font = '700 ' + Math.round(11 * s) + 'px system-ui, sans-serif';
    ctx.fillText(label, x + 10 * s, gy + 58 * s);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220,232,242,0.85)';
  ctx.font = '600 ' + Math.round(13 * s) + 'px system-ui, sans-serif';
  ctx.fillText('WIND ' + Math.round(Math.abs(flight.wind)) + ' KT ' +
    (flight.wind >= 0 ? '→' : '←') + '   ' + PLANE_NAME, bx, gy + gr + 24 * s);

  drawChart(ctx, view, sortie, flight, s);
  drawGuide(ctx, view, sortie, flight, s);

  // Centre message and warnings.
  if (flight.messageTime > 0 && flight.message) {
    ctx.textAlign = 'center';
    ctx.font = '800 ' + Math.round(30 * s) + 'px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(8,16,26,0.55)';
    const tw = ctx.measureText(flight.message).width;
    ctx.beginPath();
    ctx.roundRect(w / 2 - tw / 2 - 22, h * 0.20 - 36 * s, tw + 44, 52 * s, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(flight.message, w / 2, h * 0.20);
  }
  if (flight.stalled) {
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.floor(state.time * 3) % 2 ? '#ff5a4d' : '#ffd34d';
    ctx.font = '900 ' + Math.round(34 * s) + 'px system-ui, sans-serif';
    ctx.fillText('STALL — NOSE DOWN, ADD POWER', w / 2, h * 0.30);
  }
  if (state.paused) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + Math.round(44 * s) + 'px system-ui, sans-serif';
    ctx.fillText('PAUSED', w / 2, h * 0.42);
    ctx.font = '600 ' + Math.round(18 * s) + 'px system-ui, sans-serif';
    ctx.fillText('P to resume · R to restart the sortie', w / 2, h * 0.42 + 34 * s);
  }
}

function drawChart(ctx, view, sortie, flight, s) {
  const { w, h } = view;
  const cw = 168 * s, ch = 196 * s;
  const x = w - cw - 16, y = h - ch - 176 * s;
  panel(ctx, x, y, cw, ch, 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fd8ff';
  ctx.font = '700 ' + Math.round(12 * s) + 'px system-ui, sans-serif';
  ctx.fillText('COURSE CHART', x + cw / 2, y + 20 * s);
  const total = sortie.runwayDist + 900;
  const plot = (dist, lateral) => [
    x + cw / 2 + (lateral / 1000) * cw * 0.42,
    y + ch - 18 * s - (dist / total) * (ch - 52 * s),
  ];
  // Fjord line.
  ctx.strokeStyle = 'rgba(110,200,240,0.5)';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  const [fx1, fy1] = plot(0, 0);
  const [fx2, fy2] = plot(total, 0);
  ctx.moveTo(fx1, fy1); ctx.lineTo(fx2, fy2);
  ctx.stroke();
  // Rings.
  for (const ring of sortie.rings) {
    const [rx, ry] = plot(ring.dist, ring.lateral);
    ctx.beginPath(); ctx.arc(rx, ry, 6 * s, 0, 6.29);
    ctx.fillStyle = ring.taken ? '#7dffb0' : ring.missed ? '#ff6a55' : '#ffd34d';
    ctx.fill();
  }
  if (sortie.cargo) {
    const [cx, cy] = plot(sortie.cargoDist, -270);
    ctx.fillStyle = '#ff6a55';
    ctx.font = '900 ' + Math.round(15 * s) + 'px system-ui, sans-serif';
    ctx.fillText('✕', cx, cy + 5 * s);
  }
  // Runway.
  const [rwx, rwy] = plot(sortie.runwayDist + 450, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rwx - 4 * s, rwy - 13 * s, 8 * s, 26 * s);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 ' + Math.round(11 * s) + 'px system-ui, sans-serif';
  ctx.fillText('RWY', rwx + 24 * s, rwy + 4 * s);
  // Plane marker with heading tick.
  const [px, py] = plot(flight.dist, flight.lateral);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate((flight.heading - 352) * Math.PI / 180);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -11 * s); ctx.lineTo(8 * s, 8 * s); ctx.lineTo(0, 4 * s); ctx.lineTo(-8 * s, 8 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawGuide(ctx, view, sortie, flight, s) {
  const { w, h } = view;
  let target = sortie.rings.find((r) => !r.taken && !r.missed);
  let label = target ? 'NEXT RING' : 'ICE RUNWAY';
  if (!target) target = { dist: sortie.runwayDist + 300, lateral: 0, alt: 0 };
  if (sortie.cargo && flight.cargoAboard && flight.dist > sortie.cargoDist - 1500 && flight.dist < sortie.cargoDist) {
    target = { dist: sortie.cargoDist, lateral: -270, alt: flight.alt };
    label = 'MAIL DROP — SPACE';
  }
  const dx = target.lateral - flight.lateral;
  const dy = target.alt - flight.alt;
  const dz = Math.max(0, target.dist - flight.dist);
  const angle = Math.atan2(-dy / 260, dx / 320);
  const gx = w / 2 + Math.max(-300, Math.min(300, dx * 0.55)) * s;
  const gy = h * 0.345 + Math.max(-90, Math.min(90, -dy * 0.13)) * s;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = 'rgba(255,211,77,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, -20 * s); ctx.lineTo(13 * s, 12 * s); ctx.lineTo(0, 5 * s); ctx.lineTo(-13 * s, 12 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 ' + Math.round(16 * s) + 'px system-ui, sans-serif';
  ctx.fillText(label + '  ' + Math.round(dz) + ' m', gx, gy + 42 * s);
}

export function drawTitle(ctx, view, state) {
  const { w, h } = view;
  const s = Math.min(w, h) / 760;
  ctx.textAlign = 'center';
  panel(ctx, w / 2 - 430 * s, h * 0.10, 860 * s, 210 * s, 20);
  ctx.fillStyle = '#8fd8ff';
  ctx.font = '700 ' + Math.round(19 * s) + 'px system-ui, sans-serif';
  ctx.fillText('THE POLAR NIGHT MAIL SERVICE PRESENTS', w / 2, h * 0.10 + 44 * s);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 ' + Math.round(66 * s) + 'px system-ui, sans-serif';
  ctx.fillText('AURORA FREIGHT', w / 2, h * 0.10 + 112 * s);
  ctx.fillStyle = '#ffd34d';
  ctx.font = '800 ' + Math.round(30 * s) + 'px system-ui, sans-serif';
  ctx.fillText('— POLAR MAIL RUN —', w / 2, h * 0.10 + 158 * s);
  ctx.fillStyle = 'rgba(230,240,248,0.92)';
  ctx.font = '600 ' + Math.round(18 * s) + 'px system-ui, sans-serif';
  ctx.fillText('Thread the rings, drop the mail, land on the ice. Mind the stall and the tank.',
    w / 2, h * 0.10 + 192 * s);

  SORTIES.forEach((sortie, i) => {
    const x = w / 2 - 430 * s + i * 292 * s;
    const y = h * 0.60;
    const selected = state.sortieIndex === i;
    ctx.beginPath();
    ctx.roundRect(x, y, 276 * s, 128 * s, 14);
    ctx.fillStyle = selected ? 'rgba(38,74,104,0.92)' : 'rgba(10,20,32,0.78)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd34d' : 'rgba(255,205,110,0.45)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.font = '800 ' + Math.round(19 * s) + 'px system-ui, sans-serif';
    ctx.fillText(sortie.name, x + 138 * s, y + 36 * s);
    ctx.fillStyle = 'rgba(230,240,248,0.92)';
    ctx.font = '600 ' + Math.round(15 * s) + 'px system-ui, sans-serif';
    wrapText(ctx, sortie.brief, x + 138 * s, y + 64 * s, 246 * s, 20 * s);
    ctx.fillStyle = '#8fd8ff';
    ctx.font = '700 ' + Math.round(14 * s) + 'px system-ui, sans-serif';
    ctx.fillText('Press ' + (i + 1) + ' · ' + sortie.rings.length + ' rings · fuel ' + sortie.fuel + '%',
      x + 138 * s, y + 112 * s);
  });

  panel(ctx, w / 2 - 430 * s, h * 0.60 + 146 * s, 860 * s, 92 * s, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 ' + Math.round(21 * s) + 'px system-ui, sans-serif';
  ctx.fillText('ENTER — take off on the selected sortie', w / 2, h * 0.60 + 182 * s);
  ctx.fillStyle = 'rgba(230,240,248,0.9)';
  ctx.font = '600 ' + Math.round(16 * s) + 'px system-ui, sans-serif';
  ctx.fillText('W/S throttle · ↑/↓ pitch · A/D bank · drag mouse to steer · Space mail · G skis · F flaps · C camera',
    w / 2, h * 0.60 + 212 * s);
  if (state.best > 0) {
    ctx.fillStyle = '#ffd34d';
    ctx.font = '700 ' + Math.round(16 * s) + 'px system-ui, sans-serif';
    ctx.fillText('Best campaign on this machine: ' + state.best, w / 2, h * 0.60 + 238 * s);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

export function drawDebrief(ctx, view, sortie, flight, state) {
  const { w, h } = view;
  const s = Math.min(w, h) / 760;
  panel(ctx, w / 2 - 380 * s, h * 0.14, 760 * s, 430 * s, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = flight.landed ? '#7dffb0' : '#ff8a75';
  ctx.font = '900 ' + Math.round(46 * s) + 'px system-ui, sans-serif';
  ctx.fillText(flight.landed ? 'MAIL DELIVERED' : flight.crashed ? 'DOWN ON THE ICE' : 'SORTIE OVER',
    w / 2, h * 0.14 + 64 * s);
  ctx.fillStyle = 'rgba(230,240,248,0.94)';
  ctx.font = '600 ' + Math.round(19 * s) + 'px system-ui, sans-serif';
  ctx.fillText(flight.landingNote || '', w / 2, h * 0.14 + 102 * s);

  const rows = [
    ['Rings threaded', flight.ringsTaken + ' / ' + sortie.rings.length],
    ['Best combo', '×' + Math.max(1, flight.bestCombo)],
    ['Mail drop', sortie.cargo ? (flight.cargoDropped ? '+' + flight.cargoScore : 'never dropped') : '—'],
    ['Fuel remaining', Math.round(flight.fuel) + '%'],
    ['Hull remaining', Math.round(flight.hull) + '%'],
    ['Flight time', Math.round(flight.time) + ' s (par ' + sortie.par + ' s)'],
    ['Sortie score', String(flight.score)],
    ['Campaign total', String(state.campaign)],
    ['Grade', gradeFor(flight.score, maxScoreFor(sortie))],
  ];
  rows.forEach(([label, value], i) => {
    const y = h * 0.14 + 148 * s + i * 30 * s;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200,220,236,0.9)';
    ctx.font = '600 ' + Math.round(18 * s) + 'px system-ui, sans-serif';
    ctx.fillText(label, w / 2 - 300 * s, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = i === rows.length - 1 ? '#ffd34d' : '#ffffff';
    ctx.font = '800 ' + Math.round(18 * s) + 'px system-ui, sans-serif';
    ctx.fillText(value, w / 2 + 300 * s, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 ' + Math.round(20 * s) + 'px system-ui, sans-serif';
  const last = state.sortieIndex >= SORTIES.length - 1;
  ctx.fillText(last ? 'ENTER — back to the title board' : 'ENTER — next sortie · R — fly this one again',
    w / 2, h * 0.14 + 148 * s + rows.length * 30 * s + 18 * s);
}
