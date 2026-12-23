// Paper Kite Kart Club — input, game loop, screens and screenshot poses.
// Keyboard: arrows/WASD drive, Shift drift, Space item, P pause, M sound,
// R race again. Mouse: buttons for start/item/pause/sound/restart, or hold
// the pointer on the track to steer toward it.
(function () {
  'use strict';
  const T = window.KartTrack, Sim = window.KartSim;
  const Render = window.KartRender, Audio = window.KartAudio;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot'); // grid | race | finish | podium (maker poses)
  const seed = parseInt(params.get('seed') || '20261223', 10);

  let race = Sim.createRace(seed);
  let screen = 'title'; // title | race | results
  let paused = false;
  let viewTime = 0;
  let resultsShownAt = 0;

  const keys = {};
  let mouseDrive = null; // {x, y} in world units while pointer held

  const buttons = {
    start: document.getElementById('btn-start'),
    item: document.getElementById('btn-item'),
    pause: document.getElementById('btn-pause'),
    sound: document.getElementById('btn-sound'),
    restart: document.getElementById('btn-restart'),
  };
  if (shot) document.body.classList.add('shot');

  function refreshButtons() {
    buttons.start.style.display = screen === 'title' ? '' : 'none';
    buttons.restart.style.display = screen === 'results' ? '' : 'none';
    buttons.item.style.display = screen === 'race' ? '' : 'none';
    buttons.pause.style.display = screen === 'race' ? '' : 'none';
    buttons.pause.textContent = paused ? '▶ Resume' : '⏸ Pause';
    buttons.sound.textContent = Audio.isMuted() ? '🔇 Sound off' : '🔊 Sound on';
    const player = race.karts[0];
    buttons.item.textContent = player.item
      ? T.ITEMS[player.item].icon + ' Use ' + T.ITEMS[player.item].name
      : '🎁 No item yet';
    buttons.item.disabled = !player.item;
  }

  function startRace() {
    Audio.ensure();
    race = Sim.createRace(seed + Math.floor(viewTime * 10) % 997);
    screen = 'race';
    paused = false;
    refreshButtons();
  }

  // Simple autopilot used only to stage the maker's screenshot poses:
  // steer for a point up the racing line, brake for sharp curvature.
  function autopilot(kart) {
    const target = T.pointAt(kart.idx + 30 + Math.abs(kart.speed) * 0.13, 0);
    let diff = Math.atan2(target.y - kart.y, target.x - kart.x) - kart.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    let curve = 0;
    for (let k = 8; k < 70; k += 8) curve = Math.max(curve, T.sampleAt(kart.idx + k).curve);
    const top = 260 * (1 - Math.min(0.48, curve * 0.78));
    return {
      steer: Math.max(-1, Math.min(1, diff * 3.0)),
      throttle: kart.speed < top ? 1 : 0,
      brake: kart.speed > top + 24 ? 1 : 0,
      drift: Math.abs(diff) > 0.8 && kart.speed > 150,
    };
  }

  // Stage a deterministic pose by really simulating the race with the
  // autopilot at the player's wheel, then freeze on that frame.
  function stageShot(name) {
    race = Sim.createRace(seed);
    screen = 'race';
    viewTime = 12.4;
    if (name === 'grid') { screen = 'title'; return; }
    const dt = 1 / 60;
    let guard = 0;
    const player = race.karts[0];
    while (guard++ < 60 * 240) {
      // In the staged run the player uses items promptly and well.
      if (player.item && race.phase === 'racing') Sim.useItem(race, player);
      Sim.step(race, autopilot(player), dt);
      race.events.length = 0;
      if (name === 'race' && race.time > 19 && player.lap >= 2) break;
      if ((name === 'finish' || name === 'podium') && race.phase === 'finished') break;
    }
    if (name === 'race') {
      // Freeze mid-action: boost flames on, a fresh item in hand, ribbon up.
      player.boostT = Math.max(player.boostT, 1.6);
      if (!player.item) player.item = 'dart';
      race.message = player.position > 1 ? '🌶 Chili Boost! Lap 2 — hunt down the leader!' : '🌶 Chili Boost! Lap 2 — leading the pack!';
      race.messageT = 99;
      Sim.refreshPositions(race);
    }
    if (name === 'finish') {
      race.message = '🏁 Chequered flag — P' + race.playerFinishPosition + '!';
      race.messageT = 99;
      // Let the field bunch up behind the line for the photo.
      for (let i = 0; i < 42; i++) { Sim.step(race, autopilot(player), dt); race.events.length = 0; }
    }
    if (name === 'podium') screen = 'results';
    refreshButtons();
  }

  function playerControl() {
    const left = keys.ArrowLeft || keys.KeyA;
    const right = keys.ArrowRight || keys.KeyD;
    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    let throttle = (keys.ArrowUp || keys.KeyW) ? 1 : 0;
    let brake = (keys.ArrowDown || keys.KeyS) ? 1 : 0;
    if (mouseDrive) {
      const player = race.karts[0];
      let diff = Math.atan2(mouseDrive.y - player.y, mouseDrive.x - player.x) - player.angle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      steer = Math.max(-1, Math.min(1, diff * 2.2));
      throttle = 1;
      if (Math.abs(diff) > 2.4) { throttle = 0; brake = 1; }
    }
    return { steer: steer, throttle: throttle, brake: brake, drift: !!(keys.ShiftLeft || keys.ShiftRight) };
  }

  let lastTs = null;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (lastTs === null) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (shot) { // frozen pose, still a live render of the game's own code
      Render.draw(ctx, race, {
        screen: screen, time: viewTime, paused: false,
        confetti: shot === 'finish' || shot === 'podium',
        results: screen === 'results' ? Sim.results(race) : null,
      });
      return;
    }
    viewTime += dt;
    if (screen === 'race' && !paused) {
      const ctrl = playerControl();
      Sim.step(race, ctrl, dt);
      race.events.forEach(function (ev) {
        Audio.playEvent(ev);
        if (ev.type === 'go' && ctrl.throttle) race.karts[0].boostT = 0.85; // clean rev start
      });
      race.events.length = 0;
      if (race.phase === 'finished' && screen === 'race') {
        resultsShownAt = viewTime + 2.6; // savour the flag, then the podium
        screen = 'finishing';
      }
      refreshButtons();
    } else if (screen === 'finishing') {
      Sim.step(race, autopilot(race.karts[0]), dt);
      race.events.forEach(function (ev) { Audio.playEvent(ev); });
      race.events.length = 0;
      if (viewTime >= resultsShownAt) { screen = 'results'; refreshButtons(); }
    }
    const player = race.karts[0];
    Audio.setEngine(player.speed / Sim.BOOST_SPEED, screen === 'race' || screen === 'finishing');
    Render.draw(ctx, race, {
      screen: screen === 'finishing' ? 'race' : screen,
      time: viewTime, paused: paused,
      confetti: screen === 'finishing' || screen === 'results',
      results: screen === 'results' ? Sim.results(race) : null,
    });
  }

  // ---- input wiring ----
  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    Audio.ensure();
    if (e.code === 'Space' && screen === 'race' && !paused) Sim.useItem(race, race.karts[0]);
    if (e.code === 'Enter' && screen === 'title') startRace();
    if (e.code === 'KeyR' && (screen === 'results' || screen === 'race')) startRace();
    if (e.code === 'KeyP' && screen === 'race') { paused = !paused; refreshButtons(); }
    if (e.code === 'KeyM') { Audio.toggleMute(); refreshButtons(); }
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });

  function toWorld(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * T.WORLD.w, y: (e.clientY - r.top) / r.height * T.WORLD.h };
  }
  canvas.addEventListener('pointerdown', function (e) {
    Audio.ensure();
    if (screen === 'race' && !paused) mouseDrive = toWorld(e);
  });
  canvas.addEventListener('pointermove', function (e) { if (mouseDrive) mouseDrive = toWorld(e); });
  window.addEventListener('pointerup', function () { mouseDrive = null; });

  buttons.start.addEventListener('click', startRace);
  buttons.restart.addEventListener('click', startRace);
  buttons.item.addEventListener('click', function () { Audio.ensure(); Sim.useItem(race, race.karts[0]); refreshButtons(); });
  buttons.pause.addEventListener('click', function () { paused = !paused; refreshButtons(); });
  buttons.sound.addEventListener('click', function () { Audio.ensure(); Audio.toggleMute(); refreshButtons(); });

  if (shot) stageShot(shot);
  refreshButtons();
  requestAnimationFrame(frame);
})();
