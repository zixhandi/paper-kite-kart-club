// Paper Kite Kart Club — all drawing (Canvas 2D, no image assets).
// The full Kite Meadow Circuit on one screen: harbour pond, orchard,
// grandstand, kite shadows drifting over the grass, red-and-white kerbs,
// a chequered start/finish line and gift crates waiting on the asphalt.
(function (root) {
  'use strict';
  const T = root.KartTrack;
  const W = T.WORLD.w, H = T.WORLD.h;
  const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

  // ---- scenery, scattered once with a fixed seed, kept off the asphalt ----
  const deco = (function () {
    const rng = T.mulberry32(777);
    const trees = [], flowers = [], tufts = [];
    function clearOfTrack(x, y, d) {
      for (let i = 0; i < T.N; i += 6) {
        const s = T.TRACK.samples[i];
        if ((s.x - x) * (s.x - x) + (s.y - y) * (s.y - y) < d * d) return false;
      }
      return true;
    }
    let guard = 0;
    while (trees.length < 46 && guard++ < 900) {
      const x = 30 + rng() * (W - 60), y = 30 + rng() * (H - 60);
      if (clearOfTrack(x, y, 86) && Math.hypot(x - 640, y - 392) > 215) {
        trees.push({ x: x, y: y, r: 15 + rng() * 15, hue: rng() });
      }
    }
    guard = 0;
    while (flowers.length < 260 && guard++ < 2400) {
      const x = 16 + rng() * (W - 32), y = 16 + rng() * (H - 32);
      if (clearOfTrack(x, y, 58)) flowers.push({ x: x, y: y, c: ['#ffd166', '#ff8fab', '#ffffff', '#c77dff'][Math.floor(rng() * 4)] });
    }
    guard = 0;
    while (tufts.length < 180 && guard++ < 1600) {
      const x = 16 + rng() * (W - 32), y = 16 + rng() * (H - 32);
      if (clearOfTrack(x, y, 56)) tufts.push({ x: x, y: y, a: rng() * 6.28 });
    }
    return { trees: trees, flowers: flowers, tufts: tufts };
  })();

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function trackPath(ctx, lateral) {
    ctx.beginPath();
    for (let i = 0; i <= T.N; i += 3) {
      const p = T.pointAt(i % T.N, lateral || 0);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
  }

  function drawGround(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7ecb54'); g.addColorStop(0.55, '#63b844'); g.addColorStop(1, '#4da337');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Mowing stripes.
    ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#ffffff';
    for (let x = -H; x < W; x += 92) {
      ctx.beginPath();
      ctx.moveTo(x, H); ctx.lineTo(x + 46, H); ctx.lineTo(x + 46 + H * 0.35, 0); ctx.lineTo(x + H * 0.35, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Harbour pond in the infield, with a dock and two bobbing boats.
    ctx.save();
    ctx.translate(640, 392); ctx.rotate(-0.06);
    const pg = ctx.createRadialGradient(-60, -40, 30, 0, 0, 230);
    pg.addColorStop(0, '#5ec8e6'); pg.addColorStop(1, '#2a8fc4');
    ctx.fillStyle = '#e8d8a0';
    ctx.beginPath(); ctx.ellipse(0, 4, 218, 128, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(0, 0, 206, 117, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 7; i++) {
      const wy = -78 + i * 26, off = Math.sin(time * 1.3 + i * 1.7) * 9;
      ctx.beginPath();
      ctx.arc(-120 + off + (i % 3) * 74, wy, 17, 0.25, 2.6); ctx.stroke();
      ctx.beginPath();
      ctx.arc(30 - off + (i % 2) * 90, wy + 8, 13, 0.25, 2.6); ctx.stroke();
    }
    // Dock + boats.
    ctx.fillStyle = '#9a6b43'; ctx.fillRect(-14, 66, 28, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-14, 66, 6, 62);
    [[-118, -34, '#ff5a4e', 0.5], [96, 30, '#ffb020', -0.7]].forEach(function (b) {
      ctx.save(); ctx.translate(b[0], b[1] + Math.sin(time * 1.6 + b[0]) * 2.4); ctx.rotate(b[3]);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(3, 6, 30, 10, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = b[2];
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(24, -9); ctx.lineTo(34, 0); ctx.lineTo(24, 9); ctx.lineTo(-30, 0); ctx.fill();
      ctx.fillStyle = '#fff8e7';
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -30); ctx.lineTo(22, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(2, -32); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    // Sandy harbour wall along the bottom.
    ctx.fillStyle = '#ecd9a3'; ctx.fillRect(0, H - 34, W, 34);
    ctx.fillStyle = '#3aa7c9'; ctx.fillRect(0, H - 12, W, 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, H - 13 + Math.sin(x * 0.05 + time * 2.2) * 2);
    ctx.stroke();
    // Flowers and grass tufts.
    deco.flowers.forEach(function (f) {
      ctx.fillStyle = f.c;
      ctx.beginPath(); ctx.arc(f.x, f.y, 2.4, 0, 6.29); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(30,110,40,0.55)'; ctx.lineWidth = 1.6;
    deco.tufts.forEach(function (t) {
      ctx.beginPath();
      ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + Math.cos(t.a) * 5, t.y - 6);
      ctx.moveTo(t.x + 3, t.y); ctx.lineTo(t.x + 3 + Math.cos(t.a + 1) * 5, t.y - 5);
      ctx.stroke();
    });
  }

  function drawTrack(ctx) {
    const w = T.TRACK.width;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Kerbs: white underlay, red dashes over it.
    trackPath(ctx); ctx.strokeStyle = '#f4f1e8'; ctx.lineWidth = w + 17; ctx.stroke();
    trackPath(ctx); ctx.strokeStyle = '#e23b3b'; ctx.lineWidth = w + 17;
    ctx.setLineDash([30, 30]); ctx.stroke(); ctx.setLineDash([]);
    // Asphalt with a soft centre sheen.
    trackPath(ctx); ctx.strokeStyle = '#454b57'; ctx.lineWidth = w; ctx.stroke();
    trackPath(ctx); ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = w - 26; ctx.stroke();
    // Edge lines and a dashed centre line.
    [-w / 2 + 5, w / 2 - 5].forEach(function (lat) {
      trackPath(ctx, lat); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; ctx.stroke();
    });
    trackPath(ctx); ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 3;
    ctx.setLineDash([20, 26]); ctx.stroke(); ctx.setLineDash([]);
    // Direction arrows.
    [0.18, 0.42, 0.64, 0.84].forEach(function (frac) {
      const p = T.pointAt(T.TRACK.startIdx + frac * T.N, 0);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ty, p.tx));
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -13); ctx.lineTo(-2, 0); ctx.lineTo(-8, 13); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    // Grid slots behind the line.
    for (let slot = 0; slot < 6; slot++) {
      const row = Math.floor(slot / 2), col = slot % 2;
      const p = T.pointAt(T.TRACK.startIdx - 13 - row * 15, col === 0 ? -23 : 23);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ty, p.tx));
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.6;
      ctx.strokeRect(-21, -16, 42, 32);
      ctx.restore();
    }
    // Chequered start/finish line.
    const s = T.sampleAt(T.TRACK.startIdx);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.ty, s.tx));
    const sq = 8, cols = 3, rows = Math.floor(w / sq);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#20242c' : '#ffffff';
      ctx.fillRect(-cols * sq / 2 + i * sq, -w / 2 + j * sq, sq, sq);
    }
    ctx.restore();
    // Bunting gantry over the line.
    const a = T.pointAt(T.TRACK.startIdx, -w / 2 - 16);
    const b = T.pointAt(T.TRACK.startIdx, w / 2 + 16);
    ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 5;
    [a, b].forEach(function (p) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 4); ctx.stroke(); });
    const flagCols = ['#ff5a4e', '#ffb020', '#2e9be6', '#35c26e', '#b565e8'];
    for (let i = 0; i < 14; i++) {
      const t0 = i / 14, t1 = (i + 1) / 14;
      const x0 = a.x + (b.x - a.x) * t0, y0 = a.y + (b.y - a.y) * t0 + Math.sin(t0 * Math.PI) * 13;
      const x1 = a.x + (b.x - a.x) * t1, y1 = a.y + (b.y - a.y) * t1 + Math.sin(t1 * Math.PI) * 13;
      ctx.fillStyle = flagCols[i % flagCols.length];
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
      ctx.lineTo((x0 + x1) / 2, (y0 + y1) / 2 + 13); ctx.closePath(); ctx.fill();
    }
  }

  function drawScenery(ctx, time) {
    // Grandstand by the start straight, crowd dots bobbing.
    ctx.save(); ctx.translate(520, 742);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; rr(ctx, -148, -16, 300, 46, 8); ctx.fill();
    ctx.fillStyle = '#8a5a3b'; rr(ctx, -152, -22, 300, 46, 8); ctx.fill();
    ctx.fillStyle = '#c0392b'; rr(ctx, -158, -34, 312, 16, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px ' + FONT; ctx.textAlign = 'center';
    ctx.fillText('PAPER KITE KART CLUB', 0, -22);
    const crowd = ['#ffd166', '#ff8fab', '#7bd3f7', '#b8f1cc', '#e0aaff', '#ffffff'];
    for (let i = 0; i < 64; i++) {
      const cx = -140 + (i % 16) * 18.4, cy = -8 + Math.floor(i / 16) * 9;
      ctx.fillStyle = crowd[i % crowd.length];
      ctx.beginPath(); ctx.arc(cx, cy + Math.sin(time * 4 + i * 1.3) * 1.3, 3.4, 0, 6.29); ctx.fill();
    }
    ctx.restore();
    // Club tents on the meadow.
    [[612, 262, '#ff5a4e'], [700, 540, '#2e9be6'], [150, 646, '#ffb020']].forEach(function (t) {
      ctx.save(); ctx.translate(t[0], t[1]);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(4, 16, 40, 12, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff8e7';
      ctx.beginPath(); ctx.moveTo(-38, 14); ctx.lineTo(0, -30); ctx.lineTo(38, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = t[2];
      ctx.beginPath(); ctx.moveTo(-38, 14); ctx.lineTo(0, -30); ctx.lineTo(-13, 14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(38, 14); ctx.lineTo(0, -30); ctx.lineTo(13, 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -44); ctx.stroke();
      ctx.fillStyle = t[2];
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(15, -39 + Math.sin(time * 5 + t[0]) * 2); ctx.lineTo(0, -34); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    // Lighthouse on the hill corner.
    ctx.save(); ctx.translate(1206, 168);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(8, 34, 30, 10, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-17, 34); ctx.lineTo(-11, -38); ctx.lineTo(11, -38); ctx.lineTo(17, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath(); ctx.moveTo(-14.6, 8); ctx.lineTo(-12.8, -14); ctx.lineTo(12.8, -14); ctx.lineTo(14.6, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#33404f'; rr(ctx, -13, -56, 26, 20, 4); ctx.fill();
    ctx.fillStyle = '#ffe45e';
    ctx.beginPath(); ctx.arc(0, -46, 6.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,228,94,' + (0.13 + 0.07 * Math.sin(time * 1.4)) + ')';
    ctx.beginPath(); ctx.moveTo(0, -46);
    ctx.arc(0, -46, 120, Math.PI * 0.72 + Math.sin(time * 0.5) * 0.5, Math.PI * 0.94 + Math.sin(time * 0.5) * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // Trees (canopy + highlight), drawn after the track so they lean over it.
    deco.trees.forEach(function (t) {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(t.x + 6, t.y + 8, t.r, t.r * 0.72, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = t.hue < 0.1 ? '#d97b2f' : (t.hue < 0.5 ? '#2f8f3e' : '#3aa84a');
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(t.x + t.r * 0.55, t.y + t.r * 0.3, t.r * 0.66, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(t.x - t.r * 0.5, t.y + t.r * 0.42, t.r * 0.6, 0, 6.29); ctx.fill();
      ctx.fillStyle = t.hue < 0.1 ? '#e89a4e' : '#55c465';
      ctx.beginPath(); ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.32, t.r * 0.62, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(t.x - t.r * 0.42, t.y - t.r * 0.45, t.r * 0.24, 0, 6.29); ctx.fill();
    });
    // Paper kites drifting over the meadow, strings trailing.
    [[238, 84, '#ff5a4e'], [1052, 96, '#2e9be6'], [640, 58, '#ffb020']].forEach(function (k, i) {
      const kx = k[0] + Math.sin(time * 0.6 + i * 2.1) * 22;
      const ky = k[1] + Math.cos(time * 0.8 + i * 1.4) * 10;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(kx, ky + 16);
      ctx.quadraticCurveTo(kx - 26, ky + 62, kx - 8 + Math.sin(time * 2 + i) * 7, ky + 104);
      ctx.stroke();
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(Math.sin(time * 0.9 + i) * 0.24);
      ctx.fillStyle = k[2];
      ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(15, 0); ctx.lineTo(0, 25); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(15, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,30,0.7)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(0, 25); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.stroke();
      ctx.restore();
    });
  }

  function drawCrate(ctx, c, time) {
    if (!c.active) return;
    const bob = Math.sin(time * 3.2 + c.bob) * 2.6;
    ctx.save(); ctx.translate(c.x, c.y);
    // Glow ring so crates read as pickups at a glance.
    const pulse = 21 + Math.sin(time * 4 + c.bob) * 3.4;
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, pulse, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(2, 13, 15, 5.5, 0, 0, 6.29); ctx.fill();
    ctx.translate(0, bob);
    ctx.rotate(Math.sin(time * 2 + c.bob) * 0.1);
    const g = ctx.createLinearGradient(0, -15, 0, 15);
    g.addColorStop(0, '#3fd2c0'); g.addColorStop(1, '#159a8c');
    ctx.fillStyle = g; rr(ctx, -15, -15, 30, 30, 6); ctx.fill();
    ctx.strokeStyle = '#0b6e63'; ctx.lineWidth = 2.4; rr(ctx, -15, -15, 30, 30, 6); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-2.4, -15, 4.8, 30); ctx.fillRect(-15, -2.4, 30, 4.8);
    ctx.font = 'bold 19px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = '#0b6e63';
    ctx.strokeText('?', 0, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('?', 0, 1);
    ctx.restore();
  }

  function drawKart(ctx, kart, time) {
    ctx.save(); ctx.translate(kart.x, kart.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(3, 6, 24, 14, kart.angle, 0, 6.29); ctx.fill();
    // Boost flames.
    if (kart.boostT > 0) {
      ctx.save(); ctx.rotate(kart.angle);
      const fl = 26 + Math.sin(time * 46 + kart.id * 3) * 9;
      const fg = ctx.createLinearGradient(-18, 0, -18 - fl, 0);
      fg.addColorStop(0, 'rgba(255,240,170,0.95)');
      fg.addColorStop(0.45, 'rgba(255,140,40,0.9)');
      fg.addColorStop(1, 'rgba(226,59,59,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(-17, -7); ctx.lineTo(-18 - fl, 0); ctx.lineTo(-17, 7); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.rotate(kart.angle);
    // Wheels (front pair steers).
    ctx.fillStyle = '#20242c';
    [[13, -15, kart.steerVis * 0.5], [13, 15, kart.steerVis * 0.5], [-13, -16, 0], [-13, 16, 0]].forEach(function (w) {
      ctx.save(); ctx.translate(w[0], w[1]); ctx.rotate(w[2]);
      rr(ctx, -6.5, -4.2, 13, 8.4, 3); ctx.fill();
      ctx.fillStyle = '#4a5160'; rr(ctx, -2, -4.2, 4, 8.4, 2); ctx.fill();
      ctx.fillStyle = '#20242c';
      ctx.restore();
    });
    // Body: nose, side pods, cockpit, spoiler.
    const bg = ctx.createLinearGradient(0, -15, 0, 15);
    bg.addColorStop(0, kart.color); bg.addColorStop(1, kart.dark);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(24, 0); ctx.quadraticCurveTo(22, -11, 10, -12);
    ctx.lineTo(-8, -14); ctx.quadraticCurveTo(-19, -14, -19, -6);
    ctx.lineTo(-19, 6); ctx.quadraticCurveTo(-19, 14, -8, 14);
    ctx.lineTo(10, 12); ctx.quadraticCurveTo(22, 11, 24, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(15, 0, 8.5, 5.6, 0, 0, 6.29); ctx.fill(); // nose roundel
    ctx.fillStyle = kart.dark; ctx.font = 'bold 10px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(kart.id + 1), 15, 0.5);
    ctx.fillStyle = '#2b3038'; rr(ctx, -13, -9.5, 17, 19, 6); ctx.fill(); // cockpit
    // Driver: suit shoulders + helmet with visor stripe.
    ctx.fillStyle = kart.dark;
    ctx.beginPath(); ctx.ellipse(-6, 0, 7.5, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = kart.helmet;
    ctx.beginPath(); ctx.arc(-3, 0, 7.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#26303c';
    ctx.beginPath(); ctx.ellipse(1.5, 0, 3.6, 5.6, 0, 0, 6.29); ctx.fill(); // visor
    ctx.fillStyle = kart.color;
    ctx.fillRect(-10.5, -1.8, 7, 3.6); // helmet stripe
    // Steering wheel.
    ctx.strokeStyle = '#14181f'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(6.5, 0, 4.6, 0, 6.29); ctx.stroke();
    // Rear spoiler on struts.
    ctx.fillStyle = kart.dark; rr(ctx, -23, -15, 6, 30, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-22, -15, 2.2, 30);
    ctx.restore();
    // Bubble shield.
    if (kart.shieldT > 0) {
      ctx.save(); ctx.translate(kart.x, kart.y);
      const sg = ctx.createRadialGradient(-9, -11, 4, 0, 0, 31);
      sg.addColorStop(0, 'rgba(255,255,255,0.5)');
      sg.addColorStop(0.7, 'rgba(140,220,255,0.18)');
      sg.addColorStop(1, 'rgba(90,180,255,0.42)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, 30 + Math.sin(time * 5 + kart.id) * 1.6, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(-11, -14, 7, 4, -0.7, 0, 6.29); ctx.fill();
      ctx.restore();
    }
    // Spin stars.
    if (kart.spinT > 0) {
      ctx.save(); ctx.translate(kart.x, kart.y);
      ctx.fillStyle = '#ffd166'; ctx.font = '15px ' + FONT; ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const a = time * 7 + i * 2.09;
        ctx.fillText('★', Math.cos(a) * 20, -16 + Math.sin(a) * 5);
      }
      ctx.restore();
    }
    // Name tag + player marker.
    ctx.save(); ctx.translate(kart.x, kart.y);
    if (kart.isPlayer) {
      const bounce = Math.sin(time * 5) * 3;
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = 'rgba(90,60,0,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -34 + bounce); ctx.lineTo(-9, -48 + bounce); ctx.lineTo(9, -48 + bounce);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.font = 'bold 11px ' + FONT; ctx.textAlign = 'center';
    const label = kart.short + (kart.item ? ' ' + T.ITEMS[kart.item].icon : '');
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = kart.isPlayer ? 'rgba(255,209,102,0.95)' : 'rgba(20,28,38,0.72)';
    rr(ctx, -tw / 2, -66, tw, 17, 8); ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#5a3c00' : '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -57);
    ctx.restore();
  }

  function drawDart(ctx, d, time) {
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(2, 7, 15, 4.5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-13, -10); ctx.lineTo(-7, 0); ctx.lineTo(-13, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9db4c8'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(4, -3.4); ctx.lineTo(4, 3.4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function fmtTime(sec) {
    if (sec === null || sec === undefined) return '--:--.-';
    const m = Math.floor(sec / 60), s = sec - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(16,26,36,0.97)';
    rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.6;
    rr(ctx, x, y, w, h, 14); ctx.stroke();
  }

  function drawHUD(ctx, race, view) {
    const player = race.karts[0];
    ctx.textBaseline = 'middle';
    // Top-left: lap counter + position (the two numbers that matter).
    panel(ctx, 16, 14, 252, 74);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('LAP', 34, 36);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px ' + FONT;
    ctx.fillText(Math.min(player.lap, T.TOTAL_LAPS) + ' / ' + T.TOTAL_LAPS, 34, 68);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('POSITION', 158, 36);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px ' + FONT;
    const ord = ['1st', '2nd', '3rd', '4th', '5th', '6th'][player.position - 1];
    ctx.fillText(ord, 158, 68);
    // Top-right: race clock, last/best lap, live standings.
    panel(ctx, W - 216, 14, 200, 196);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('TIME  ' + fmtTime(race.time), W - 196, 36);
    ctx.fillStyle = '#cfe6f5'; ctx.font = '13px ' + FONT;
    ctx.fillText('Last lap  ' + fmtTime(player.lastLap), W - 196, 58);
    ctx.fillText('Best lap  ' + fmtTime(player.bestLap), W - 196, 78);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W - 196, 92); ctx.lineTo(W - 36, 92); ctx.stroke();
    const order = race.karts.slice().sort(function (a, b) { return a.position - b.position; });
    order.forEach(function (k, i) {
      const y = 110 + i * 17;
      ctx.fillStyle = k.color;
      ctx.beginPath(); ctx.arc(W - 188, y, 6, 0, 6.29); ctx.fill();
      ctx.fillStyle = k.isPlayer ? '#ffd166' : '#ffffff';
      ctx.font = (k.isPlayer ? 'bold ' : '') + '13.5px ' + FONT;
      ctx.fillText((i + 1) + '. ' + k.name + (k.finished ? ' 🏁' : ''), W - 176, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9fc3da'; ctx.font = '12px ' + FONT;
      ctx.fillText('L' + Math.min(k.lap, T.TOTAL_LAPS), W - 36, y);
      ctx.textAlign = 'left';
    });
    // Bottom-left: item slot.
    panel(ctx, 16, H - 118, 252, 102);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('ITEM  —  drive through a ? crate', 32, H - 96);
    if (player.item) {
      const it = T.ITEMS[player.item];
      ctx.font = '40px ' + FONT;
      ctx.fillText(it.icon, 34, H - 58);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px ' + FONT;
      ctx.fillText(it.name, 92, H - 66);
      ctx.fillStyle = '#cfe6f5'; ctx.font = '12.5px ' + FONT;
      ctx.fillText('Press SPACE to use', 92, H - 44);
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]); rr(ctx, 34, H - 80, 52, 52, 10); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#9fc3da'; ctx.font = '15px ' + FONT;
      ctx.fillText('Empty — grab a crate!', 100, H - 58);
    }
    // Bottom-right: speed.
    panel(ctx, W - 178, H - 92, 162, 76);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px ' + FONT;
    ctx.fillText(String(Math.round(Math.abs(player.speed) * 0.55)), W - 64, H - 58);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('km/h', W - 34, H - 44);
    ctx.textAlign = 'left';
    // Centre message ribbon.
    if (race.messageT > 0 && race.message) {
      ctx.font = 'bold 25px ' + FONT; ctx.textAlign = 'center';
      const tw = ctx.measureText(race.message).width + 44;
      ctx.fillStyle = 'rgba(16,26,36,0.85)';
      rr(ctx, W / 2 - tw / 2, 18, tw, 46, 23); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      rr(ctx, W / 2 - tw / 2, 18, tw, 46, 23); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(race.message, W / 2, 42);
      ctx.textAlign = 'left';
    }
    // Countdown lights + big number.
    if (race.phase === 'countdown') {
      const n = Math.max(1, Math.ceil(race.countdownT));
      ctx.textAlign = 'center';
      panel(ctx, W / 2 - 118, 128, 236, 64);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < 4 - n ? '#e23b3b' : 'rgba(255,255,255,0.22)';
        ctx.beginPath(); ctx.arc(W / 2 - 62 + i * 62, 160, 21, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(W / 2 - 69 + i * 62, 152, 6, 0, 6.29); ctx.fill();
      }
      ctx.font = 'bold 92px ' + FONT;
      ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(16,26,36,0.85)';
      ctx.strokeText(String(n), W / 2, 292);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(String(n), W / 2, 292);
      ctx.font = 'bold 21px ' + FONT; ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 5; ctx.strokeText('On the grid — hold ↑ to rev, release on GO!', W / 2, 352);
      ctx.fillText('On the grid — hold ↑ to rev, release on GO!', W / 2, 352);
      ctx.textAlign = 'left';
    }
    if (race.goFlashT > 0) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 110px ' + FONT;
      ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(16,26,36,0.85)';
      ctx.strokeText('GO!', W / 2, 300);
      ctx.fillStyle = '#7bf59a';
      ctx.fillText('GO!', W / 2, 300);
      ctx.textAlign = 'left';
    }
    // Off-track warning.
    if (player.offTrack && race.phase === 'racing' && Math.abs(player.speed) > 40) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 19px ' + FONT;
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16,26,36,0.8)';
      ctx.strokeText('🌿 On the grass — slow! Get back on the asphalt', W / 2, H - 34);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('🌿 On the grass — slow! Get back on the asphalt', W / 2, H - 34);
      ctx.textAlign = 'left';
    }
    void view;
  }

  function drawConfetti(ctx, time) {
    const rng = T.mulberry32(4242);
    const flagCols = ['#ff5a4e', '#ffb020', '#2e9be6', '#35c26e', '#b565e8', '#ffd166'];
    for (let i = 0; i < 150; i++) {
      const x = rng() * W;
      const fall = (rng() * H + time * (46 + rng() * 60)) % (H + 30);
      ctx.save();
      ctx.translate(x + Math.sin(time * 2.4 + i) * 12, fall - 15);
      ctx.rotate(time * (1.6 + rng()) + i);
      ctx.fillStyle = flagCols[i % flagCols.length];
      ctx.fillRect(-4.5, -2.6, 9, 5.2);
      ctx.restore();
    }
  }

  function drawTitle(ctx, time) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Ribbon banner across the top so the grid stays visible beneath.
    ctx.fillStyle = 'rgba(16,26,36,0.88)';
    rr(ctx, W / 2 - 440, 16, 880, 118, 22); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6;
    rr(ctx, W / 2 - 440, 16, 880, 118, 22); ctx.stroke();
    ctx.font = 'bold 52px ' + FONT;
    ctx.fillStyle = '#ffd166';
    ctx.fillText('🪁 Paper Kite Kart Club', W / 2, 58);
    ctx.font = '17.5px ' + FONT; ctx.fillStyle = '#eaf6ff';
    ctx.fillText('3 laps of Kite Meadow Circuit · 6 karts · ? crates hold Chili Boosts, Bubble Shields & Paper Darts', W / 2, 102);
    // Controls card, bottom centre.
    panel(ctx, W / 2 - 370, 322, 740, 104);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 17px ' + FONT;
    ctx.fillText('↑ / W drive    ↓ / S brake & reverse    ← → / A D steer    SHIFT drift', W / 2, 352);
    ctx.font = '15.5px ' + FONT; ctx.fillStyle = '#cfe6f5';
    ctx.fillText('SPACE use item    ·    hold the mouse to steer toward the pointer    ·    P pause    M sound', W / 2, 382);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('You start 6th in the coral kart — chase the pack and cross the chequered line first!', W / 2, 410);
    void time;
    ctx.textAlign = 'left';
  }

  function drawResults(ctx, race, results, time) {
    ctx.fillStyle = 'rgba(10,18,26,0.55)';
    ctx.fillRect(0, 0, W, H);
    drawConfetti(ctx, time);
    const pw = 560, ph = 470, px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    ctx.fillStyle = 'rgba(18,30,42,0.96)';
    rr(ctx, px, py, pw, ph, 24); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    rr(ctx, px, py, pw, ph, 24); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const player = results.find(function (r) { return r.isPlayer; });
    ctx.font = '58px ' + FONT;
    ctx.fillText(player.position === 1 ? '🏆' : player.position <= 3 ? '🏅' : '🏁', W / 2, py + 56);
    ctx.font = 'bold 40px ' + FONT; ctx.fillStyle = '#ffd166';
    const headline = player.position === 1 ? 'You win the Kite Cup!'
      : 'Finished ' + ['1st', '2nd', '3rd', '4th', '5th', '6th'][player.position - 1] + ' of 6';
    ctx.fillText(headline, W / 2, py + 116);
    ctx.font = '17px ' + FONT; ctx.fillStyle = '#cfe6f5';
    ctx.fillText('Kite Meadow Circuit · 3 laps · your best lap ' + fmtTime(player.bestLap), W / 2, py + 150);
    results.forEach(function (r, i) {
      const y = py + 196 + i * 42;
      if (r.isPlayer) {
        ctx.fillStyle = 'rgba(255,209,102,0.18)';
        rr(ctx, px + 26, y - 19, pw - 52, 38, 10); ctx.fill();
      }
      ctx.fillStyle = r.color;
      ctx.beginPath(); ctx.arc(px + 58, y, 11, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px ' + FONT;
      ctx.fillText(String(i + 1), px + 58, y + 0.5);
      ctx.textAlign = 'left';
      ctx.font = (r.isPlayer ? 'bold ' : '') + '20px ' + FONT;
      ctx.fillStyle = r.isPlayer ? '#ffd166' : '#ffffff';
      ctx.fillText(r.name, px + 86, y);
      ctx.textAlign = 'right';
      ctx.font = '18px ' + FONT; ctx.fillStyle = '#cfe6f5';
      const right = i === 0 && r.finished ? fmtTime(r.time)
        : r.gap !== null ? '+' + r.gap.toFixed(1) + 's' + (r.finished ? '' : ' (est.)')
        : 'still racing…';
      ctx.fillText(right, px + pw - 40, y);
      ctx.textAlign = 'center';
    });
    ctx.font = '16px ' + FONT; ctx.fillStyle = '#9fc3da';
    ctx.fillText('Press R or click Race Again for another run at the cup', W / 2, py + ph - 28);
    ctx.textAlign = 'left';
  }

  function draw(ctx, race, view) {
    const time = view.time;
    drawGround(ctx, time);
    drawTrack(ctx);
    race.crates.forEach(function (c) { drawCrate(ctx, c, time); });
    drawScenery(ctx, time);
    race.darts.forEach(function (d) { drawDart(ctx, d, time); });
    // Karts sorted so lower ones overlap naturally; player last (on top).
    race.karts.slice()
      .sort(function (a, b) { return (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0) || a.y - b.y; })
      .forEach(function (k) { drawKart(ctx, k, time); });
    if (view.confetti) drawConfetti(ctx, time);
    if (view.screen === 'title') drawTitle(ctx, time);
    else if (view.screen === 'results') drawResults(ctx, race, view.results, time);
    else drawHUD(ctx, race, view);
    // Paused veil.
    if (view.paused) {
      ctx.fillStyle = 'rgba(10,18,26,0.45)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 54px ' + FONT; ctx.fillStyle = '#ffffff';
      ctx.fillText('⏸ Paused', W / 2, H / 2 - 16);
      ctx.font = '19px ' + FONT; ctx.fillStyle = '#cfe6f5';
      ctx.fillText('Press P or click Resume', W / 2, H / 2 + 34);
      ctx.textAlign = 'left';
    }
  }

  root.KartRender = { draw: draw, fmtTime: fmtTime };
})(typeof window !== 'undefined' ? window : globalThis);
