// Paper Kite Kart Club — race simulation (pure logic, no DOM).
// Arcade kart physics, five AI rivals that follow a racing line with
// individual temperaments, item crates, laps, positions and results.
// The same code runs in the browser and in the headless self-test.
(function (root) {
  'use strict';
  const T = root.KartTrack || (typeof require !== 'undefined' ? require('./track.js') : null);
  const N = T.N, TRACK = T.TRACK;

  const MAX_SPEED = 252;        // world units / second on asphalt
  const BOOST_SPEED = 336;
  const ACCEL = 205;
  const BRAKE = 300;
  const REVERSE_MAX = 72;
  const STEER = 2.55;           // rad / second at full lock, scaled by speed
  const KART_R = 15;

  function wrapDelta(d) { // signed shortest delta around the sample loop
    d = ((d % N) + N) % N;
    return d > N / 2 ? d - N : d;
  }
  function angleWrap(a) {
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    return a;
  }

  function makeKart(i, gridSlot) {
    const r = T.RACERS[i];
    // Grid: two staggered columns behind the start line, player last.
    const row = Math.floor(gridSlot / 2), col = gridSlot % 2;
    const idx = TRACK.startIdx - 13 - row * 15;
    const lateral = col === 0 ? -23 : 23;
    const p = T.pointAt(idx, lateral);
    return {
      id: i, name: r.name, short: r.short, color: r.color, dark: r.dark,
      helmet: r.helmet, skill: r.skill, aggression: r.aggression,
      isPlayer: i === 0,
      x: p.x, y: p.y, angle: Math.atan2(p.ty, p.tx), speed: 0,
      idx: ((idx % N) + N) % N, progress: -13 - row * 15, // samples past the line
      lap: 1, lapStart: 0, lastLap: null, bestLap: null,
      item: null, boostT: 0, shieldT: 0, spinT: 0, offTrack: false,
      finished: false, finishTime: null, position: gridSlot + 1,
      steerVis: 0, wheelSpin: 0, laneBias: (i - 2.5) * 7, wobble: i * 1.7,
      itemThinkT: 1 + i, stuckT: 0, lastProgress: -13 - row * 15,
    };
  }

  function createRace(seed) {
    const rng = T.mulberry32(seed || 20261223);
    const order = [1, 2, 3, 4, 5, 0]; // grid slots: rivals ahead, player 6th
    const karts = order.map(function (racerId, slot) { return makeKart(racerId, slot); })
      .sort(function (a, b) { return a.id - b.id; });
    const crates = [];
    T.CRATE_ROWS.forEach(function (frac) {
      T.CRATE_LANES.forEach(function (lane) {
        const idx = Math.round(TRACK.startIdx + frac * N);
        const p = T.pointAt(idx, lane);
        crates.push({ x: p.x, y: p.y, idx: ((idx % N) + N) % N, lane: lane, active: true, respawnT: 0, bob: rng() * 6.28 });
      });
    });
    return {
      rng: rng, karts: karts, crates: crates, darts: [], particles: [],
      phase: 'countdown', // countdown -> racing -> finished
      countdownT: 3.6, time: 0, goFlashT: 0, message: '', messageT: 0,
      events: [], // {type, kart} drained by the audio layer each frame
      playerFinishPosition: null,
    };
  }

  function standings(race) {
    return race.karts.slice().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  function refreshPositions(race) {
    standings(race).forEach(function (k, i) { k.position = i + 1; });
  }

  function say(race, text) { race.message = text; race.messageT = 2.4; }

  function useItem(race, kart) {
    if (!kart.item || kart.finished || race.phase !== 'racing') return false;
    const item = kart.item;
    kart.item = null;
    if (item === 'boost') {
      kart.boostT = 2.3;
      race.events.push({ type: 'boost', kart: kart });
      if (kart.isPlayer) say(race, '🌶 Chili Boost!');
    } else if (kart.item === null && item === 'shield') {
      kart.shieldT = 7;
      race.events.push({ type: 'shield', kart: kart });
      if (kart.isPlayer) say(race, '🫧 Bubble Shield up!');
    } else if (item === 'dart') {
      // Homing paper dart: locks the nearest kart ahead within range.
      let target = null, bestGap = 190;
      race.karts.forEach(function (o) {
        if (o === kart || o.finished) return;
        const gap = o.progress - kart.progress;
        if (gap > 4 && gap < bestGap) { bestGap = gap; target = o; }
      });
      race.darts.push({
        x: kart.x + Math.cos(kart.angle) * 22, y: kart.y + Math.sin(kart.angle) * 22,
        angle: kart.angle, speed: 430, owner: kart.id, target: target, life: 3.2,
      });
      race.events.push({ type: 'dart', kart: kart });
      if (kart.isPlayer) say(race, target ? '✈ Paper Dart away — after ' + target.short + '!' : '✈ Paper Dart away!');
    }
    return true;
  }

  function hitKart(race, kart, byDart) {
    if (kart.shieldT > 0) {
      kart.shieldT = 0;
      race.events.push({ type: 'block', kart: kart });
      if (kart.isPlayer) say(race, '🫧 Shield blocked the hit!');
      return;
    }
    kart.spinT = 1.05;
    kart.speed *= 0.25;
    race.events.push({ type: 'hit', kart: kart });
    if (kart.isPlayer) say(race, byDart ? '💫 Spun by a Paper Dart!' : '💫 Spun out!');
  }

  // AI steering: chase a look-ahead point on a personal racing line,
  // brake for curvature, mild rubber-banding keeps the pack honest.
  function aiControl(race, kart, dt) {
    const look = 34 + Math.abs(kart.speed) * 0.16;
    const lane = kart.laneBias + Math.sin(race.time * 0.35 + kart.wobble) * 13;
    // Overtake: if a kart is just ahead, shift lane away from it.
    let laneShift = 0;
    race.karts.forEach(function (o) {
      if (o === kart) return;
      const gap = o.progress - kart.progress;
      if (gap > 0 && gap < 26) {
        const s = T.sampleAt(kart.idx);
        const side = Math.sign((o.x - kart.x) * s.nx + (o.y - kart.y) * s.ny) || 1;
        laneShift = -side * 24 * kart.aggression;
      }
    });
    const target = T.pointAt(kart.idx + look, Math.max(-34, Math.min(34, lane + laneShift)));
    const want = Math.atan2(target.y - kart.y, target.x - kart.x);
    const diff = angleWrap(want - kart.angle);
    const steer = Math.max(-1, Math.min(1, diff * 2.4));

    // Target speed from the sharpest curvature in the next stretch.
    let curve = 0;
    for (let k = 8; k < 70; k += 8) curve = Math.max(curve, T.sampleAt(kart.idx + k).curve);
    let top = MAX_SPEED * kart.skill * (1 - Math.min(0.52, curve * 0.85));
    // Rubber band: trailing rivals find a little pace, leaders ease off.
    const player = race.karts[0];
    const gapToPlayer = player.progress - kart.progress;
    top *= 1 + Math.max(-0.03, Math.min(0.04, gapToPlayer * 0.0001));
    if (kart.boostT > 0) top = BOOST_SPEED * kart.skill;
    const throttle = kart.speed < top ? 1 : 0;
    const brake = kart.speed > top + 26 ? 1 : 0;

    // Item brain: boost on straights, shield when threatened, dart when close.
    kart.itemThinkT -= dt;
    if (kart.item && kart.itemThinkT <= 0) {
      kart.itemThinkT = 0.7 + race.rng() * 1.4;
      const ahead = race.karts.some(function (o) { return o !== kart && o.progress - kart.progress > 4 && o.progress - kart.progress < 150; });
      if (kart.item === 'boost' && curve < 0.16) useItem(race, kart);
      else if (kart.item === 'shield' && kart.shieldT <= 0) useItem(race, kart);
      else if (kart.item === 'dart' && ahead && race.rng() < 0.45) useItem(race, kart);
    }
    return { steer: steer, throttle: throttle, brake: brake, drift: Math.abs(diff) > 0.85 && kart.speed > 150 };
  }

  function stepKart(race, kart, ctrl, dt) {
    if (kart.finished) { // victory cruise: keep rolling gently
      ctrl = aiControl(race, kart, dt);
      ctrl.throttle = kart.speed < 110 ? 1 : 0; ctrl.brake = kart.speed > 130 ? 1 : 0;
    }
    const near = T.nearestIdx(kart.x, kart.y, kart.idx, 70);
    kart.offTrack = near.dist > TRACK.width / 2 - 4;
    const delta = wrapDelta(near.idx - kart.idx);
    kart.idx = near.idx;
    if (race.phase === 'racing' || kart.finished) kart.progress += delta;

    const boosting = kart.boostT > 0;
    let top = boosting ? BOOST_SPEED : MAX_SPEED;
    if (kart.offTrack && !boosting) top = 118; // meadow grass is slow
    if (kart.spinT > 0) {
      kart.spinT -= dt;
      kart.angle += dt * 9;
      kart.speed *= Math.pow(0.12, dt);
    } else {
      if (ctrl.throttle) kart.speed += ACCEL * (kart.speed < 0 ? 1.6 : 1) * dt;
      if (ctrl.brake) {
        kart.speed -= (kart.speed > 8 ? BRAKE : ACCEL * 0.55) * dt;
        if (kart.speed < -REVERSE_MAX) kart.speed = -REVERSE_MAX;
      }
      // Drag toward the surface limit.
      const drag = kart.offTrack ? 1.15 : 0.32;
      kart.speed -= kart.speed * drag * dt * (ctrl.throttle ? 0.25 : 1);
      if (kart.speed > top) kart.speed = Math.max(top, kart.speed - 260 * dt);
      const grip = ctrl.drift ? 1.5 : 1;
      const speedFactor = Math.max(-1, Math.min(1, kart.speed / 90));
      kart.angle += ctrl.steer * STEER * grip * speedFactor * dt * (ctrl.drift ? 0.92 : 1);
    }
    kart.steerVis += ((ctrl.steer || 0) - kart.steerVis) * Math.min(1, dt * 10);
    kart.x += Math.cos(kart.angle) * kart.speed * dt;
    kart.y += Math.sin(kart.angle) * kart.speed * dt;
    kart.x = Math.max(24, Math.min(T.WORLD.w - 24, kart.x));
    kart.y = Math.max(24, Math.min(T.WORLD.h - 24, kart.y));
    kart.wheelSpin += kart.speed * dt * 0.09;
    if (kart.boostT > 0) kart.boostT -= dt;
    if (kart.shieldT > 0) kart.shieldT -= dt;

    // Lap counting: progress is in centreline samples past the start line.
    const lapNow = Math.floor(kart.progress / N) + 1;
    if (race.phase === 'racing' && !kart.finished && lapNow > kart.lap) {
      const lapTime = race.time - kart.lapStart;
      kart.lastLap = lapTime;
      if (!kart.bestLap || lapTime < kart.bestLap) kart.bestLap = lapTime;
      kart.lapStart = race.time;
      kart.lap = lapNow;
      if (kart.lap > T.TOTAL_LAPS) {
        kart.finished = true;
        kart.finishTime = race.time;
        race.events.push({ type: 'finish', kart: kart });
        if (kart.isPlayer) {
          refreshPositions(race);
          race.playerFinishPosition = kart.position;
          race.phase = 'finished';
          say(race, '🏁 Finished P' + kart.position + '!');
        } else if (kart.position === 1) {
          say(race, '🏁 ' + kart.name + ' takes the chequered flag!');
        }
      } else if (kart.isPlayer) {
        race.events.push({ type: 'lap', kart: kart });
        say(race, kart.lap === T.TOTAL_LAPS ? '🔔 Final lap!' : 'Lap ' + kart.lap + ' of ' + T.TOTAL_LAPS);
      }
    }

    // Stuck rescue: nudge a kart that has made no progress for a while.
    if (race.phase === 'racing' && !kart.isPlayer) {
      if (Math.abs(kart.progress - kart.lastProgress) < 2) kart.stuckT += dt; else { kart.stuckT = 0; kart.lastProgress = kart.progress; }
      if (kart.stuckT > 3.5) {
        const p = T.pointAt(kart.idx + 6, 0);
        kart.x = p.x; kart.y = p.y; kart.angle = Math.atan2(p.ty, p.tx);
        kart.speed = 60; kart.stuckT = 0;
      }
    }
  }

  function collideKarts(race) {
    const ks = race.karts;
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = KART_R * 2;
      if (d2 > 0.01 && d2 < min * min) {
        const d = Math.sqrt(d2), push = (min - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        // A shielded kart shoves harder; contact trades a little speed.
        const shove = (a.shieldT > 0 ? 26 : 0) - (b.shieldT > 0 ? 26 : 0);
        const rel = (a.speed - b.speed) * 0.18 + shove;
        a.speed -= rel; b.speed += rel;
        if (Math.abs(rel) > 14) race.events.push({ type: 'bump', kart: a.isPlayer ? a : b });
      }
    }
  }

  function stepCratesAndDarts(race, dt) {
    race.crates.forEach(function (c) {
      if (!c.active) { c.respawnT -= dt; if (c.respawnT <= 0) c.active = true; return; }
      for (const kart of race.karts) {
        if (kart.finished || kart.item) continue;
        const dx = kart.x - c.x, dy = kart.y - c.y;
        if (dx * dx + dy * dy < 26 * 26) {
          c.active = false; c.respawnT = 6;
          kart.item = T.drawItem(race.rng, kart.position, race.karts.length);
          race.events.push({ type: 'pickup', kart: kart });
          if (kart.isPlayer) say(race, '🎁 ' + T.ITEMS[kart.item].icon + ' ' + T.ITEMS[kart.item].name + ' — Space to use!');
          break;
        }
      }
    });
    race.darts = race.darts.filter(function (d) {
      d.life -= dt;
      if (d.life <= 0) return false;
      if (d.target && !d.target.finished) {
        const want = Math.atan2(d.target.y - d.y, d.target.x - d.x);
        d.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, angleWrap(want - d.angle)));
      }
      d.x += Math.cos(d.angle) * d.speed * dt;
      d.y += Math.sin(d.angle) * d.speed * dt;
      for (const kart of race.karts) {
        if (kart.id === d.owner || kart.finished) continue;
        const dx = kart.x - d.x, dy = kart.y - d.y;
        if (dx * dx + dy * dy < 24 * 24) { hitKart(race, kart, true); return false; }
      }
      return d.x > -30 && d.x < T.WORLD.w + 30 && d.y > -30 && d.y < T.WORLD.h + 30;
    });
  }

  // playerCtrl: {steer:-1..1, throttle:0/1, brake:0/1, drift:bool}
  function step(race, playerCtrl, dt) {
    dt = Math.min(dt, 0.05);
    if (race.messageT > 0) race.messageT -= dt;
    if (race.goFlashT > 0) race.goFlashT -= dt;
    if (race.phase === 'countdown') {
      const before = Math.ceil(race.countdownT);
      race.countdownT -= dt;
      const after = Math.ceil(race.countdownT);
      if (after !== before && after >= 1 && after <= 3) race.events.push({ type: 'count', n: after });
      if (race.countdownT <= 0) {
        race.phase = 'racing';
        race.goFlashT = 1.1;
        race.karts.forEach(function (k) { k.lapStart = 0; });
        race.events.push({ type: 'go' });
        say(race, '🏁 GO! Chase the pack!');
      }
      // Revving on the grid: karts tremble but do not move.
      race.karts.forEach(function (k) { k.wheelSpin += dt * 2; });
      return race;
    }
    race.time += dt;
    race.karts.forEach(function (kart) {
      const ctrl = kart.isPlayer && !kart.finished ? playerCtrl : aiControl(race, kart, dt);
      stepKart(race, kart, ctrl, dt);
    });
    collideKarts(race);
    stepCratesAndDarts(race, dt);
    refreshPositions(race);
    return race;
  }

  // Final classification with gaps: finishers by time, the rest by
  // progress with an estimated gap at their recent pace.
  function results(race) {
    return standings(race).map(function (k, i) {
      let gap = null;
      if (i > 0) {
        const winner = standings(race)[0];
        if (k.finished && winner.finished) gap = k.finishTime - winner.finishTime;
        else if (winner.finished) gap = (T.TOTAL_LAPS * N - k.progress) / N * (winner.finishTime / T.TOTAL_LAPS);
      }
      return {
        position: i + 1, name: k.name, short: k.short, color: k.color,
        isPlayer: k.isPlayer, finished: k.finished,
        time: k.finishTime, bestLap: k.bestLap, gap: gap,
      };
    });
  }

  const api = {
    createRace: createRace, step: step, useItem: useItem,
    standings: standings, results: results, refreshPositions: refreshPositions,
    MAX_SPEED: MAX_SPEED, BOOST_SPEED: BOOST_SPEED,
  };
  root.KartSim = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
