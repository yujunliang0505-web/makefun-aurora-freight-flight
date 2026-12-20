// render.js — draws the polar night: aurora sky, ridges, the frozen fjord,
// rings, the ice runway and the ski-plane itself. Pure canvas, no assets.

import { ridgeHeight } from './world.js';

const HORIZON = 0.52;

function project(view, dist, lateral, altFt) {
  // Chase camera behind and above the plane; nearer things loom larger.
  const dz = Math.max(1, dist - view.dist);
  const scale = 400 / (dz + 190);
  const x = view.w / 2 + (lateral - view.lateral) * scale * 1.25;
  const y = view.h * HORIZON - (altFt - view.alt) * scale * 0.72 + dz * 0.010;
  return { x, y, scale, dz };
}

export function drawScene(ctx, view, world, sortie, flight, time) {
  const { w, h } = view;
  drawSky(ctx, view, world, sortie, time);
  drawRidges(ctx, view, world, sortie);
  drawGround(ctx, view, world, sortie, flight);
  drawVillage(ctx, view, world, sortie, flight, time);
  drawRunway(ctx, view, sortie, flight, time);
  drawRings(ctx, view, sortie, flight, time);
  if (view.camera === 'chase') drawPlane(ctx, view, flight, time);
  else drawCockpitFrame(ctx, view, flight);
  if (sortie.sky.snow > 0) drawSnow(ctx, view, world, sortie, flight, time);
  if (sortie.sky.fog > 0.1) {
    ctx.fillStyle = 'rgba(196,214,226,' + (sortie.sky.fog * 0.34) + ')';
    ctx.fillRect(0, 0, w, h);
  }
}

function drawSky(ctx, view, world, sortie, time) {
  const { w, h } = view;
  const g = ctx.createLinearGradient(0, 0, 0, h * HORIZON);
  g.addColorStop(0, sortie.sky.top);
  g.addColorStop(0.62, sortie.sky.mid);
  g.addColorStop(1, sortie.sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h * HORIZON + 2);

  // Stars, dimmed where the aurora is bright.
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(time * 2 + s.tw);
    ctx.fillStyle = 'rgba(235,244,255,' + (0.75 * tw) + ')';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, 6.29);
    ctx.fill();
  }

  // Moon with a pale halo.
  const mx = w * 0.83, my = h * 0.13;
  const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
  halo.addColorStop(0, 'rgba(240,246,255,0.5)');
  halo.addColorStop(1, 'rgba(240,246,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 90, my - 90, 180, 180);
  ctx.fillStyle = '#eef3fa';
  ctx.beginPath(); ctx.arc(mx, my, 21, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(180,196,214,0.55)';
  ctx.beginPath(); ctx.arc(mx - 7, my + 4, 5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 8, my - 7, 4, 0, 6.29); ctx.fill();

  // Aurora curtains: three waving translucent bands with ray streaks.
  const strength = sortie.sky.aurora;
  if (strength <= 0) return;
  const bands = [
    { y: 0.10, amp: 26, hue: '80,255,170', a: 0.34 },
    { y: 0.17, amp: 36, hue: '64,220,190', a: 0.26 },
    { y: 0.25, amp: 30, hue: '150,120,255', a: 0.16 },
  ];
  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    ctx.beginPath();
    for (let x = 0; x <= w; x += 14) {
      const t = x / w;
      const y = h * band.y +
        Math.sin(t * 7 + time * 0.35 + b * 1.9) * band.amp +
        Math.sin(t * 17 - time * 0.22 + b) * band.amp * 0.35;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = w; x >= 0; x -= 14) {
      const t = x / w;
      const y = h * band.y + h * 0.16 +
        Math.sin(t * 7 + time * 0.35 + b * 1.9) * band.amp * 0.7;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, h * band.y - 20, 0, h * band.y + h * 0.18);
    grad.addColorStop(0, 'rgba(' + band.hue + ',' + band.a * strength + ')');
    grad.addColorStop(1, 'rgba(' + band.hue + ',0)');
    ctx.fillStyle = grad;
    ctx.fill();
  }
  // Vertical rays shimmering inside the brightest curtain.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const x = t * w + Math.sin(time * 0.6 + i) * 6;
    const top = h * 0.10 + Math.sin(t * 7 + time * 0.35) * 26;
    const len = h * (0.10 + 0.07 * Math.sin(i * 2.7 + time));
    ctx.strokeStyle = 'rgba(120,255,190,' + 0.10 * strength + ')';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - 12, top + len); ctx.stroke();
  }
  ctx.restore();
}

function drawRidges(ctx, view, world, sortie) {
  const { w, h } = view;
  const layers = [
    { base: HORIZON, height: 0.20, colour: '#27435f', snow: '#9db8cc' },
    { base: HORIZON + 0.015, height: 0.13, colour: '#16283e', snow: '#c7d9e6' },
  ];
  layers.forEach((layer, li) => {
    ctx.beginPath();
    ctx.moveTo(0, h * layer.base + 2);
    for (let x = 0; x <= w; x += 10) {
      const t = x / w + view.lateral * 0.00004 * (li + 1);
      const y = h * layer.base - ridgeHeight(t, li, world.ridgeSeed) * h * layer.height;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h * layer.base + 2);
    ctx.closePath();
    ctx.fillStyle = layer.colour;
    ctx.fill();
    // Snow line along the crest.
    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
      const t = x / w + view.lateral * 0.00004 * (li + 1);
      const y = h * layer.base - ridgeHeight(t, li, world.ridgeSeed) * h * layer.height;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = layer.snow;
    ctx.lineWidth = li === 0 ? 2 : 3;
    ctx.globalAlpha = 0.75;
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

function drawGround(ctx, view, world, sortie, flight) {
  const { w, h } = view;
  const horizonY = h * HORIZON;
  // Snow plain.
  const g = ctx.createLinearGradient(0, horizonY, 0, h);
  g.addColorStop(0, '#5d7d95');
  g.addColorStop(0.35, '#8fb0c4');
  g.addColorStop(1, '#d7e6ef');
  ctx.fillStyle = g;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // The fjord: a dark water band down the middle, narrowing to the horizon.
  const sway = -view.lateral * 0.55;
  ctx.beginPath();
  ctx.moveTo(w * 0.40 + sway * 0.15, horizonY);
  ctx.lineTo(w * 0.60 + sway * 0.15, horizonY);
  ctx.lineTo(w * 0.86 + sway, h);
  ctx.lineTo(w * 0.14 + sway, h);
  ctx.closePath();
  const wg = ctx.createLinearGradient(0, horizonY, 0, h);
  wg.addColorStop(0, '#1d4258');
  wg.addColorStop(1, '#0d2739');
  ctx.fillStyle = wg;
  ctx.fill();
  // Aurora reflected on the water.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(90,255,180,' + 0.10 * sortie.sky.aurora + ')';
  for (let i = 0; i < 7; i++) {
    const y = horizonY + (i / 7) * (h - horizonY) + ((flight.dist * 0.6 + i * 90) % 90);
    ctx.fillRect(w * 0.30 + sway * 0.6, y, w * 0.40, 3 + i * 2);
  }
  ctx.restore();

  // Ground speed stripes rushing under the plane.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 12; i++) {
    const frac = ((flight.dist / 90 + i / 12) % 1);
    const y = horizonY + Math.pow(frac, 2.1) * (h - horizonY);
    ctx.lineWidth = 1 + frac * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.globalAlpha = 0.10 + frac * 0.22;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Ice floes on the fjord.
  for (const floe of world.floes) {
    if (floe.dist < view.dist - 60 || floe.dist > view.dist + 2400) continue;
    const p = project(view, floe.dist, floe.lateral, 0);
    if (p.x < -160 || p.x > w + 160 || p.y < horizonY) continue;
    const fw = floe.w * p.scale * 1.5;
    ctx.fillStyle = floe.tone > 0.5 ? 'rgba(226,240,248,0.92)' : 'rgba(190,216,232,0.9)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, fw, Math.max(1.5, fw * 0.16), 0, 0, 6.29);
    ctx.fill();
  }

  // Pine shores, dark triangles with snowy shoulders.
  const sorted = world.pines
    .filter((p) => p.dist > view.dist - 40 && p.dist < view.dist + 2200)
    .sort((a, b) => b.dist - a.dist);
  for (const pine of sorted) {
    const p = project(view, pine.dist, pine.lateral, 0);
    if (p.x < -80 || p.x > w + 80 || p.y < horizonY - 4) continue;
    const ph = pine.h * p.scale * 2.6;
    if (ph < 2) continue;
    ctx.fillStyle = pine.tone > 0.5 ? '#14301f' : '#1b4028';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - ph);
    ctx.lineTo(p.x - ph * 0.34, p.y);
    ctx.lineTo(p.x + ph * 0.34, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(230,242,250,0.8)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - ph);
    ctx.lineTo(p.x - ph * 0.13, p.y - ph * 0.68);
    ctx.lineTo(p.x + ph * 0.13, p.y - ph * 0.68);
    ctx.closePath();
    ctx.fill();
  }
}

function drawVillage(ctx, view, world, sortie, flight, time) {
  const { w } = view;
  for (const house of world.houses) {
    if (house.dist < view.dist - 60 || house.dist > view.dist + 2600) continue;
    const p = project(view, house.dist, house.lateral, 0);
    if (p.x < -80 || p.x > w + 80) continue;
    const hw = house.w * p.scale * 1.7;
    const hh = hw * 0.62;
    if (hw < 2) continue;
    ctx.fillStyle = '#3a2c26';
    ctx.fillRect(p.x - hw / 2, p.y - hh, hw, hh);
    ctx.fillStyle = '#e8f1f8';
    ctx.beginPath();
    ctx.moveTo(p.x - hw * 0.62, p.y - hh);
    ctx.lineTo(p.x, p.y - hh - hw * 0.42);
    ctx.lineTo(p.x + hw * 0.62, p.y - hh);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,196,92,' + house.lit + ')';
    ctx.fillRect(p.x - hw * 0.28, p.y - hh * 0.62, hw * 0.2, hh * 0.3);
    ctx.fillRect(p.x + hw * 0.1, p.y - hh * 0.62, hw * 0.2, hh * 0.3);
  }

  // Lighthouse with a sweeping beam.
  const lh = world.lighthouse;
  if (lh.dist > view.dist - 80 && lh.dist < view.dist + 3000) {
    const p = project(view, lh.dist, lh.lateral, 0);
    const th = 150 * p.scale * 1.6;
    if (th > 6) {
      ctx.fillStyle = '#e8e2d4';
      ctx.fillRect(p.x - th * 0.09, p.y - th, th * 0.18, th);
      ctx.fillStyle = '#c33d2e';
      ctx.fillRect(p.x - th * 0.09, p.y - th * 0.78, th * 0.18, th * 0.16);
      ctx.fillRect(p.x - th * 0.09, p.y - th * 0.44, th * 0.18, th * 0.16);
      const beamA = Math.sin(time * 0.7) * 0.9;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,236,170,0.20)';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - th);
      ctx.lineTo(p.x + Math.cos(beamA) * th * 4.4, p.y - th + Math.sin(beamA) * th * 1.5 - th * 0.3);
      ctx.lineTo(p.x + Math.cos(beamA) * th * 4.4, p.y - th + Math.sin(beamA) * th * 1.5 + th * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(p.x, p.y - th, Math.max(2, th * 0.07), 0, 6.29); ctx.fill();
    }
  }

  // Cargo target: a ring of red flares on the snow by the village.
  if (sortie.cargo && !flight.cargoDropped) {
    const p = project(view, sortie.cargoDist, -270, 0);
    if (p.dz > 0 && p.dz < 3000) {
      const r = 130 * p.scale * 1.5;
      ctx.strokeStyle = 'rgba(255,90,70,0.95)';
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.26, 0, 0, 6.29);
      ctx.stroke();
      ctx.fillStyle = '#ff6a55';
      ctx.font = 'bold ' + Math.max(11, r * 0.22) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MAIL DROP', p.x, p.y - r * 0.4);
    }
  }
}

function drawRunway(ctx, view, sortie, flight, time) {
  const start = sortie.runwayDist;
  const end = start + 900;
  if (end < view.dist - 100 || start > view.dist + 3400) return;
  const aL = project(view, Math.max(start, view.dist + 30), -62, 0);
  const aR = project(view, Math.max(start, view.dist + 30), 62, 0);
  const bL = project(view, end, -62, 0);
  const bR = project(view, end, 62, 0);
  ctx.beginPath();
  ctx.moveTo(aL.x, aL.y); ctx.lineTo(aR.x, aR.y);
  ctx.lineTo(bR.x, bR.y); ctx.lineTo(bL.x, bL.y);
  ctx.closePath();
  ctx.fillStyle = '#274b63';
  ctx.fill();
  ctx.strokeStyle = 'rgba(235,245,252,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Centreline dashes on the ice.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let d = start + 40; d < end - 30; d += 95) {
    if (d < view.dist + 20) continue;
    const p = project(view, d, 0, 0);
    const q = project(view, d + 42, 0, 0);
    const wdt = Math.max(1.5, 7 * p.scale);
    ctx.beginPath();
    ctx.moveTo(p.x - wdt, p.y); ctx.lineTo(p.x + wdt, p.y);
    ctx.lineTo(q.x + wdt * 0.6, q.y); ctx.lineTo(q.x - wdt * 0.6, q.y);
    ctx.closePath();
    ctx.fill();
  }
  // Amber edge lamps, the lifeline in the whiteout.
  for (let d = start; d <= end; d += 90) {
    if (d < view.dist + 10) continue;
    for (const side of [-72, 72]) {
      const p = project(view, d, side, 0);
      const pulse = 0.75 + 0.25 * Math.sin(time * 3 + d * 0.02);
      const r = Math.max(1.6, 9 * p.scale) * pulse;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.4);
      glow.addColorStop(0, 'rgba(255,190,80,0.85)');
      glow.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - r * 3.4, p.y - r * 3.4, r * 6.8, r * 6.8);
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.55, 0, 6.29); ctx.fill();
    }
  }
  // Threshold chevrons.
  if (start > view.dist) {
    const p = project(view, start, 0, 0);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold ' + Math.min(30, Math.max(12, 54 * p.scale)) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ICE RWY 36', p.x, p.y - 26 * p.scale);
  }
}

function drawRings(ctx, view, sortie, flight, time) {
  const next = sortie.rings.find((r) => !r.taken && !r.missed);
  const ordered = [...sortie.rings].sort((a, b) => b.dist - a.dist);
  for (const ring of ordered) {
    if (ring.dist < view.dist - 30 || ring.dist > view.dist + 3200) continue;
    const p = project(view, ring.dist, ring.lateral, ring.alt);
    const r = 118 * p.scale * 1.65;
    if (r < 3) continue;
    const isNext = ring === next;
    const pulse = isNext ? 1 + Math.sin(time * 4) * 0.045 : 1;
    ctx.save();
    ctx.lineWidth = Math.max(2.5, r * 0.085);
    if (ring.taken) ctx.strokeStyle = 'rgba(110,255,170,0.55)';
    else if (ring.missed) ctx.strokeStyle = 'rgba(255,110,90,0.45)';
    else if (isNext) ctx.strokeStyle = '#ffd34d';
    else ctx.strokeStyle = 'rgba(140,225,255,0.8)';
    ctx.shadowColor = isNext ? 'rgba(255,200,60,0.9)' : 'rgba(120,220,255,0.6)';
    ctx.shadowBlur = isNext ? 26 : 10;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * pulse, r * 0.94 * pulse, 0, 0, 6.29);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Lanterns around the ring, like buoys strung in the sky.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + time * 0.25;
      const lx = p.x + Math.cos(a) * r * pulse;
      const ly = p.y + Math.sin(a) * r * 0.94 * pulse;
      ctx.fillStyle = isNext ? '#ffe9a8' : 'rgba(200,240,255,0.9)';
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(1.6, r * 0.045), 0, 6.29);
      ctx.fill();
    }
    if (isNext) {
      const idx = sortie.rings.indexOf(ring) + 1;
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold ' + Math.max(13, r * 0.24) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RING ' + idx, p.x, p.y - r * 1.12);
    }
    ctx.restore();
  }
}

function drawPlane(ctx, view, flight, time) {
  const { w, h } = view;
  const cx = w / 2;
  const cy = h * 0.595 - flight.pitch * h * 0.035 + Math.sin(time * 7) * 2 + flight.bounce * -26;
  const s = Math.min(w, h) / 720;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(flight.bank * 0.62);
  ctx.scale(s, s);

  // Wingtip vapour in hard banks.
  if (Math.abs(flight.bank) > 0.45) {
    ctx.strokeStyle = 'rgba(240,250,255,0.55)';
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 238, 6);
      ctx.quadraticCurveTo(side * 285, 34, side * 300, 92);
      ctx.stroke();
    }
  }

  // Main wing, high-wing bush plane style, cream with crimson tips.
  const wing = ctx.createLinearGradient(-250, 0, 250, 0);
  wing.addColorStop(0, '#b03030');
  wing.addColorStop(0.14, '#f2e3c2');
  wing.addColorStop(0.5, '#f7ecd2');
  wing.addColorStop(0.86, '#f2e3c2');
  wing.addColorStop(1, '#b03030');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-252, -6);
  ctx.quadraticCurveTo(-120, -26, 0, -24);
  ctx.quadraticCurveTo(120, -26, 252, -6);
  ctx.lineTo(240, 14);
  ctx.quadraticCurveTo(0, 30, -240, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,30,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Flap / aileron hints.
  ctx.strokeStyle = 'rgba(90,60,40,0.5)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 70, 20);
    ctx.lineTo(side * 215, 10);
    ctx.stroke();
  }
  // Wing struts.
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 26, 58);
    ctx.lineTo(side * 132, -2);
    ctx.stroke();
  }

  // Tailplane and fin.
  ctx.fillStyle = '#b03030';
  ctx.beginPath();
  ctx.moveTo(-86, 96); ctx.lineTo(86, 96); ctx.lineTo(72, 114); ctx.lineTo(-72, 114);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, 52); ctx.lineTo(7, 52); ctx.lineTo(16, 108); ctx.lineTo(-16, 108);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e3c2';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N7', 0, 88);

  // Fuselage: rounded body tapering to the tail, seen from behind-above.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#c94a3a');
  body.addColorStop(0.5, '#e86a4e');
  body.addColorStop(1, '#b23a2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.bezierCurveTo(44, -52, 50, 6, 34, 62);
  ctx.bezierCurveTo(24, 96, 10, 112, 0, 114);
  ctx.bezierCurveTo(-10, 112, -24, 96, -34, 62);
  ctx.bezierCurveTo(-50, 6, -44, -52, 0, -58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,30,24,0.5)';
  ctx.stroke();
  // Cream cheatline and cargo pod with the mail sacks.
  ctx.fillStyle = '#f7ecd2';
  ctx.fillRect(-40, 34, 80, 9);
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.ellipse(0, 76, 30, 20, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#f2e3c2';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('MAIL', 0, 81);

  // Cabin glass with lit interior and pilot silhouette.
  const glass = ctx.createLinearGradient(0, -52, 0, 6);
  glass.addColorStop(0, '#bfe6f2');
  glass.addColorStop(1, '#3d6d86');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-30, -34);
  ctx.quadraticCurveTo(0, -52, 30, -34);
  ctx.lineTo(34, 8);
  ctx.quadraticCurveTo(0, 20, -34, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,0.85)';
  ctx.beginPath(); ctx.arc(0, -6, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#26313c';
  ctx.beginPath(); ctx.arc(0, -14, 9, 0, 6.29); ctx.fill();
  ctx.fillRect(-11, -6, 22, 16);
  ctx.fillStyle = '#c33d2e';
  ctx.fillRect(-10, -24, 20, 6);

  // Propeller blur disc ahead of the nose.
  ctx.save();
  ctx.globalAlpha = 0.16 + flight.throttle * 0.14;
  ctx.fillStyle = '#eaf4fb';
  ctx.beginPath(); ctx.ellipse(0, -62, 58, 13, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,34,30,0.75)';
  ctx.lineWidth = 5;
  const pa = time * (14 + flight.throttle * 46);
  for (const off of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(Math.cos(pa + off) * 56, -62 + Math.sin(pa + off) * 11);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath(); ctx.arc(0, -62, 7, 0, 6.29); ctx.fill();

  // Skis and legs, down or tucked.
  const skiY = flight.skis ? 128 : 104;
  ctx.strokeStyle = '#4a3a2c';
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 22, 84);
    ctx.lineTo(side * 44, skiY - 8);
    ctx.stroke();
    ctx.fillStyle = '#31424f';
    ctx.beginPath();
    ctx.moveTo(side * 44 - 34, skiY);
    ctx.quadraticCurveTo(side * 44 + 30, skiY - 4, side * 44 + 42, skiY - 14);
    ctx.lineTo(side * 44 + 42, skiY - 6);
    ctx.quadraticCurveTo(side * 44, skiY + 6, side * 44 - 34, skiY + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Navigation lights: red left, green right, white tail strobe.
  const strobe = (time % 1.1) < 0.09;
  ctx.fillStyle = '#ff4a3d';
  ctx.beginPath(); ctx.arc(-250, 2, 6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3dff7a';
  ctx.beginPath(); ctx.arc(250, 2, 6, 0, 6.29); ctx.fill();
  if (strobe) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(0, 112, 7, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawCockpitFrame(ctx, view, flight) {
  const { w, h } = view;
  ctx.save();
  ctx.translate(w / 2, h * 0.62);
  ctx.rotate(flight.bank * 0.35);
  ctx.translate(-w / 2, -h * 0.62);
  // Nose and cowling low in frame.
  ctx.fillStyle = '#b23a2e';
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.78);
  ctx.quadraticCurveTo(w * 0.5, h * 0.66, w * 0.64, h * 0.78);
  ctx.lineTo(w * 0.68, h * 0.86);
  ctx.lineTo(w * 0.32, h * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7ecd2';
  ctx.fillRect(w * 0.47, h * 0.70, w * 0.06, h * 0.05);
  // Window pillars.
  ctx.fillStyle = 'rgba(24,32,40,0.92)';
  ctx.fillRect(0, 0, w * 0.045, h);
  ctx.fillRect(w * 0.955, 0, w * 0.045, h);
  ctx.fillRect(0, 0, w, h * 0.045);
  ctx.fillRect(w * 0.485, 0, w * 0.03, h * 0.30);
  ctx.restore();
}

function drawSnow(ctx, view, world, sortie, flight, time) {
  const { w, h } = view;
  const count = Math.floor(world.snowflakes.length * sortie.sky.snow);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < count; i++) {
    const flake = world.snowflakes[i];
    const speed = 0.12 + flight.speed / 900;
    const y = ((flake.y + time * speed) % 1) * h;
    const x = ((flake.x + Math.sin(time * 1.4 + flake.drift) * 0.02 - flight.bank * 0.05 + 1) % 1) * w;
    ctx.beginPath();
    ctx.arc(x, y, flake.r, 0, 6.29);
    ctx.fill();
  }
}
