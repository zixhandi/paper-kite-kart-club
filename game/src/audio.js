// Paper Kite Kart Club — synthesized sound (WebAudio, no assets).
// A puttering kart engine whose pitch follows your speed, countdown
// beeps, item chimes, a chili whoosh, dart whistle and a finish fanfare.
(function (root) {
  'use strict';
  let ctx = null, master = null, engine = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Engine: sawtooth + sub square through a lowpass, pitch set per frame.
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 55;
    const sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = 28;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 620;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter); sub.connect(filter); filter.connect(engineGain); engineGain.connect(master);
    engine.start(); sub.start();
    engine._sub = sub; engine._filter = filter;
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.18, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freqFrom, freqTo) {
    if (!ctx) return;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(freqFrom, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(freqTo, ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  function setEngine(speedRatio, racing) {
    if (!ctx || !engine) return;
    const t = ctx.currentTime;
    const f = 52 + Math.abs(speedRatio) * 165;
    engine.frequency.setTargetAtTime(f, t, 0.06);
    engine._sub.frequency.setTargetAtTime(f / 2, t, 0.06);
    engine._filter.frequency.setTargetAtTime(500 + Math.abs(speedRatio) * 1400, t, 0.08);
    engineGain.gain.setTargetAtTime(racing ? 0.055 : 0.02, t, 0.1);
  }

  function playEvent(ev) {
    if (!ctx) return;
    const mine = ev.kart && ev.kart.isPlayer;
    switch (ev.type) {
      case 'count': tone(440, 0.16, 'square', 0.14); break;
      case 'go': tone(880, 0.42, 'square', 0.16); tone(1320, 0.42, 'sine', 0.1, null, 0.02); break;
      case 'pickup': if (mine) { tone(987, 0.1, 'sine', 0.16); tone(1318, 0.14, 'sine', 0.16, null, 0.08); } break;
      case 'boost': if (mine) { noise(0.7, 0.22, 400, 2600); tone(220, 0.6, 'sawtooth', 0.07, 660); } break;
      case 'shield': if (mine) tone(660, 0.35, 'sine', 0.14, 990); break;
      case 'dart': noise(0.45, mine ? 0.16 : 0.05, 2400, 700); break;
      case 'hit': tone(160, 0.3, 'square', 0.16, 60); noise(0.25, 0.14, 900, 200); break;
      case 'block': tone(520, 0.2, 'sine', 0.16, 780); break;
      case 'bump': if (mine) tone(110, 0.12, 'square', 0.1, 70); break;
      case 'lap': tone(784, 0.14, 'triangle', 0.16); tone(1046, 0.2, 'triangle', 0.16, null, 0.12); break;
      case 'finish':
        if (mine) [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.18, null, i * 0.16); });
        break;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }

  root.KartAudio = { ensure: ensure, setEngine: setEngine, playEvent: playEvent, toggleMute: toggleMute, isMuted: function () { return muted; } };
})(typeof window !== 'undefined' ? window : globalThis);
