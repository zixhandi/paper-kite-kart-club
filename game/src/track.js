// Paper Kite Kart Club — track geometry, racers and items (pure data + maths).
// The whole Kite Meadow Circuit fits on one screen: a harbour-meadow loop
// drawn top-down, so the grid, the item crates, the lap counter and the
// chequered finish are all visible at a glance.
(function (root) {
  'use strict';

  // Deterministic RNG so screenshot poses and self-tests are reproducible.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const WORLD = { w: 1280, h: 800 };
  const TRACK_WIDTH = 96;          // asphalt width in world units
  const SAMPLES = 720;             // centreline samples around the loop
  const TOTAL_LAPS = 3;

  // Control points of the closed loop, clockwise from the start straight
  // along the harbour wall (bottom), up the lighthouse hill (right),
  // across the kite meadow (top) and down through the orchard esses (left).
  const CONTROL = [
    [250, 628], [520, 656], [800, 648], [1010, 584], [1108, 452],
    [1006, 330], [1046, 196], [900, 118], [690, 168], [520, 112],
    [336, 132], [196, 232], [300, 366], [196, 492],
  ];

  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    ];
  }

  // Build the sampled centreline with tangent, normal, curvature and length.
  function buildTrack() {
    const pts = [];
    const n = CONTROL.length;
    const per = Math.floor(SAMPLES / n);
    for (let i = 0; i < n; i++) {
      const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
      const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
      for (let j = 0; j < per; j++) pts.push(catmull(p0, p1, p2, p3, j / per));
    }
    while (pts.length > SAMPLES) pts.pop();
    const m = pts.length;
    const samples = pts.map(function (p, i) {
      const q = pts[(i + 1) % m], r = pts[(i - 1 + m) % m];
      let tx = q[0] - r[0], ty = q[1] - r[1];
      const len = Math.hypot(tx, ty) || 1;
      tx /= len; ty /= len;
      return { x: p[0], y: p[1], tx: tx, ty: ty, nx: -ty, ny: tx, curve: 0, dist: 0 };
    });
    let total = 0;
    for (let i = 0; i < m; i++) {
      const a = samples[i], b = samples[(i + 1) % m];
      total += Math.hypot(b.x - a.x, b.y - a.y);
      a.dist = total;
      const c = samples[(i + 14) % m];
      a.curve = Math.abs(Math.atan2(c.ty, c.tx) - Math.atan2(a.ty, a.tx));
      if (a.curve > Math.PI) a.curve = 2 * Math.PI - a.curve;
    }
    // The start/finish line sits mid-way along the harbour straight (x=560),
  // so the whole six-kart grid fits on the straight behind it.
    let startIdx = 0, best = 1e9;
    samples.forEach(function (s, i) {
      const d = Math.hypot(s.x - 560, s.y - 652);
      if (d < best) { best = d; startIdx = i; }
    });
    return { samples: samples, length: total, startIdx: startIdx, width: TRACK_WIDTH };
  }

  const TRACK = buildTrack();
  const N = TRACK.samples.length;

  function sampleAt(idx) { return TRACK.samples[((idx % N) + N) % N]; }

  // Point at centreline index + lateral offset (positive = left of travel).
  function pointAt(idx, lateral) {
    const s = sampleAt(Math.round(idx));
    return { x: s.x + s.nx * lateral, y: s.y + s.ny * lateral, tx: s.tx, ty: s.ty, nx: s.nx, ny: s.ny };
  }

  // Nearest centreline index to (x,y), searching a window around `near`.
  function nearestIdx(x, y, near, window) {
    let bestI = near, bestD = Infinity;
    const w = window || 60;
    for (let k = -w; k <= w; k++) {
      const i = (((near + k) % N) + N) % N;
      const s = TRACK.samples[i];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    return { idx: bestI, dist: Math.sqrt(bestD) };
  }

  // Six club racers. The player is Pip in the coral kart, starting 6th so
  // there is a field to chase; the five rivals have distinct temperaments.
  const RACERS = [
    { name: 'Pip (you)', short: 'PIP', color: '#ff5a4e', dark: '#c73a30', helmet: '#fff3d6', skill: 1.0, aggression: 0.5 },
    { name: 'Milo', short: 'MIL', color: '#2e9be6', dark: '#1c6fa8', helmet: '#ffe45e', skill: 0.972, aggression: 0.7 },
    { name: 'Juno', short: 'JUN', color: '#ffb020', dark: '#c97e0a', helmet: '#7c3aed', skill: 0.982, aggression: 0.45 },
    { name: 'Theo', short: 'THE', color: '#35c26e', dark: '#1f8a4c', helmet: '#ffffff', skill: 0.962, aggression: 0.55 },
    { name: 'Wren', short: 'WRE', color: '#b565e8', dark: '#8340b8', helmet: '#ffd1ec', skill: 0.977, aggression: 0.8 },
    { name: 'Bram', short: 'BRA', color: '#17b8a6', dark: '#0d8577', helmet: '#ffb020', skill: 0.952, aggression: 0.35 },
  ];

  // Item crates sit in rows across the track at these lap fractions.
  const CRATE_ROWS = [0.10, 0.30, 0.52, 0.72, 0.90];
  const CRATE_LANES = [-26, 0, 26];

  // The three club items. Odds tilt by position: leaders mostly draw the
  // shield, the back of the field draws boosts and darts (catch-up spice,
  // never a guaranteed win).
  const ITEMS = {
    boost:  { id: 'boost',  name: 'Chili Boost',  icon: '🌶', blurb: 'A fiery burst of speed' },
    shield: { id: 'shield', name: 'Bubble Shield', icon: '🫧', blurb: 'Blocks one hit, shoves rivals' },
    dart:   { id: 'dart',   name: 'Paper Dart',   icon: '✈', blurb: 'A homing dart that spins the kart ahead' },
  };

  function drawItem(rng, position, fieldSize) {
    const backness = fieldSize > 1 ? (position - 1) / (fieldSize - 1) : 0; // 0 leader, 1 last
    const r = rng();
    const pShield = 0.55 - 0.25 * backness;
    const pBoost = 0.27 + 0.30 * backness;
    if (r < pShield) return 'shield';
    if (r < pShield + pBoost) return 'boost';
    return 'dart';
  }

  const api = {
    mulberry32: mulberry32, WORLD: WORLD, TRACK: TRACK, N: N,
    TOTAL_LAPS: TOTAL_LAPS, RACERS: RACERS, CRATE_ROWS: CRATE_ROWS,
    CRATE_LANES: CRATE_LANES, ITEMS: ITEMS, drawItem: drawItem,
    sampleAt: sampleAt, pointAt: pointAt, nearestIdx: nearestIdx,
  };
  root.KartTrack = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
