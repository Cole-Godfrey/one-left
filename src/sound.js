// every sound is made here from noise and simple waves, there are no audio files
const NOTE = { C4: 261.63, D4: 293.66, F4: 349.23, G4: 392.0, A4: 440.0, C5: 523.25, D5: 587.33, F5: 698.46 };

// auld lang syne, one line of it for each night. the last note is missing until somebody opens the door
export const TUNE = [
  [['C4', 1], ['F4', 1.5], ['F4', 0.5], ['F4', 1], ['A4', 1]],
  [['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 1]],
  [['F4', 1.5], ['F4', 0.5], ['A4', 1], ['C5', 1], ['D5', 3]],
  [['D5', 1], ['C5', 1.5], ['A4', 0.5], ['A4', 1], ['F4', 1]],
  [['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 1]],
  [['F4', 1.5], ['D4', 0.5], ['D4', 1], ['C4', 1]],
];
export const LAST_NOTE = [['F4', 3]];

export function createSound() {
  let ctx = null, out, wet, noise, wind;
  let muted = false;
  try { muted = localStorage.getItem('one-left-mute') === '1'; } catch { /* storage can be blocked */ }

  const s = {
    get muted() { return muted; },
    // browsers only allow sound after a tap
    start() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = muted ? 0 : 0.9;
      const limit = ctx.createDynamicsCompressor();
      out.connect(limit);
      limit.connect(ctx.destination);

      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      // a small room
      const hall = ctx.createConvolver();
      const ir = ctx.createBuffer(2, ctx.sampleRate * 1.9, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const b = ir.getChannelData(c);
        for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 3.4);
      }
      hall.buffer = ir;
      wet = ctx.createGain();
      wet.gain.value = 0.34;
      wet.connect(hall);
      hall.connect(out);

      wind = hiss(0, { loop: true, freq: 340, q: 0.7, gain: 0 });
      s.wind(0.035);
    },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('one-left-mute', muted ? '1' : '0'); } catch { /* fine */ }
      if (out) out.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05);
      return muted;
    },
    pause(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); },
    wind(level, freq = 340) {
      if (!ctx) return;
      wind.gain.gain.setTargetAtTime(level, ctx.currentTime, 1.2);
      wind.filter.frequency.setTargetAtTime(freq, ctx.currentTime, 1.5);
    },

    tick() { click(0, 2600, 0.16); },
    ratchet(n) {
      for (let i = 0; i < 6; i++) click(i * 0.034, 2300 - i * 90, 0.05 + 0.012 * n);
      thud(0.24, 150, 0.17 + 0.03 * n);
      click(0.24, 900, 0.1);
    },
    stuck() { thud(0, 105, 0.24); click(0.02, 420, 0.06); thud(0.09, 90, 0.1); },
    unscrew() { for (let i = 0; i < 5; i++) click(i * 0.09, 1500 + i * 160, 0.05); ping(0.55, 1870, 0.05, 0.5); ping(0.68, 2210, 0.035, 0.4); },
    lit(step) { box(0, NOTE.F4 * 2 ** ([0, 4, 7, 9, 12, 16, 19, 21, 24][step] / 12), 0.05, 1.3); },
    chill() { hiss(0, { freq: 900, q: 0.6, gain: 0.24, length: 1.3, to: 380 }); },
    hop() { voice(0, 520 + Math.random() * 120, 820, 0.07, 0.12); },
    land() { thud(0, 120, 0.2); hiss(0, { freq: 700, q: 0.8, gain: 0.07, length: 0.07 }); },
    squeeze() { rub(0, 300, 620, 0.34, 0.13); },
    yelp() { voice(0, 900, 640, 0.16, 0.18); voice(0.17, 760, 980, 0.1, 0.1); },
    chirp(p = 1) { voice(0, 620 * p, 940 * p, 0.09, 0.15); voice(0.12, 880 * p, 1160 * p, 0.1, 0.13); },
    ask() { voice(0, 560, 640, 0.16, 0.11); voice(0.2, 660, 1040, 0.2, 0.13); },
    sigh() { voice(0, 640, 390, 0.5, 0.13); },
    purr() { for (let i = 0; i < 9; i++) thud(i * 0.052, 74, 0.09); },
    snore() { hiss(0, { freq: 420, q: 2.2, gain: 0.2, length: 0.9, to: 620 }); hiss(1.15, { freq: 560, q: 2.2, gain: 0.17, length: 0.9, to: 330 }); },
    munch() { for (let i = 0; i < 3; i++) hiss(i * 0.13, { freq: 1900, q: 1.2, gain: 0.14, length: 0.05 }); },
    rustle() { for (let i = 0; i < 7; i++) hiss(i * 0.07 + Math.random() * 0.03, { freq: 3300 + Math.random() * 1500, q: 0.8, gain: 0.085, length: 0.07 }); },
    tap() { ping(0, 1350, 0.13, 0.16); thud(0, 240, 0.16); },
    bell(level = 0.2) { for (const [k, g] of [[1, 1], [2.02, 0.5], [2.98, 0.32], [4.18, 0.2]]) ping(0, 1174 * k, level * g, 1.9 / k); },
    glass() {
      hiss(0, { freq: 4800, q: 0.5, gain: 0.3, length: 0.18 });
      for (let i = 0; i < 12; i++) ping(0.03 + Math.random() * 0.5, 2400 + Math.random() * 4200, 0.045, 0.3);
      thud(0, 170, 0.3);
    },
    hammer() { thud(0, 190, 0.32); click(0, 1300, 0.2); },
    coin() {
      for (const [t, f] of [[0, 2350], [0.07, 3130]]) for (const k of [1, 1.51, 2.76]) ping(t, f * k, 0.06 / k, 0.7);
      for (let i = 0; i < 7; i++) { ping(0.5 + i * 0.12 - i * i * 0.004, 1900 + (i % 2) * 420, 0.03, 0.12); click(0.5 + i * 0.12, 1700, 0.05); }
      thud(1.35, 130, 0.25);
    },
    unlock() { click(0, 700, 0.22); thud(0.02, 95, 0.4); rub(0.2, 160, 240, 0.9, 0.05); },
    step() { hiss(0, { freq: 1500, q: 0.7, gain: 0.13, length: 0.07 }); hiss(0.05, { freq: 800, q: 0.7, gain: 0.11, length: 0.06 }); },

    // music box. returns how long it takes
    play(notes, { beat = 0.46, level = 0.15, octave = 2, chords = false } = {}) {
      let at = 0.02;
      for (const [name, beats] of notes) {
        const f = NOTE[name] * octave;
        box(at, f, level);
        if (chords) { box(at + 0.02, f / 2, level * 0.45); box(at + 0.05, f * 0.75, level * 0.22); }
        at += beats * beat;
      }
      return at;
    },
  };

  function env(node, at, level, attack, length) {
    const g = ctx.createGain();
    const t = ctx.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(level, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + length);
    node.connect(g);
    g.connect(out);
    return g;
  }
  function tone(at, type, from, to, length) {
    const o = ctx.createOscillator();
    const t = ctx.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + length);
    o.start(t);
    o.stop(t + length + 0.3);
    return o;
  }
  function hiss(at, { freq, q, gain, length = 0.1, to, loop }) {
    if (!ctx) return null;
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    const t = ctx.currentTime + at;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + length);
    n.connect(f);
    n.start(t, Math.random());
    if (loop) {
      const g = ctx.createGain();
      g.gain.value = 0;
      f.connect(g);
      g.connect(out);
      return { gain: g, filter: f };
    }
    n.stop(t + length + 0.2);
    env(f, at, gain, Math.min(0.02, length / 3), length);
    return null;
  }
  function click(at, freq, level) { if (ctx) hiss(at, { freq, q: 3, gain: level * 2.2, length: 0.018 }); }
  function thud(at, freq, level) { if (ctx) env(tone(at, 'sine', freq * 1.5, freq * 0.6, 0.12), at, level, 0.004, 0.13); }
  function ping(at, freq, level, length) { if (ctx) env(tone(at, 'sine', freq, freq, length), at, level, 0.002, length).connect(wet); }
  function rub(at, from, to, length, level) {
    if (!ctx) return;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 2;
    tone(at, 'sawtooth', from, to, length).connect(f);
    env(f, at, level, 0.05, length);
  }
  // small animal voice: a wavering tone through a mouth-like filter
  function voice(at, from, to, length, level) {
    if (!ctx) return;
    const o = tone(at, 'triangle', from, to, length);
    const wob = ctx.createOscillator();
    const depth = ctx.createGain();
    wob.frequency.value = 31;
    depth.gain.value = from * 0.035;
    wob.connect(depth);
    depth.connect(o.frequency);
    wob.start(ctx.currentTime + at);
    wob.stop(ctx.currentTime + at + length + 0.3);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(from * 1.6, ctx.currentTime + at);
    f.frequency.linearRampToValueAtTime(to * 2.1, ctx.currentTime + at + length);
    o.connect(f);
    env(f, at, level * 2, 0.015, length).connect(wet);
  }
  function box(at, freq, level, length = 1.8) {
    if (!ctx) return;
    for (const [k, g, l] of [[1, 1, 1], [2.004, 0.32, 0.6], [4.07, 0.16, 0.3], [6.9, 0.06, 0.12]]) {
      env(tone(at, 'sine', freq * k, freq * k, length * l), at, level * g, 0.003, length * l).connect(wet);
    }
    click(at, 3600, level * 0.12);
  }
  // a sound that fails must never stop the game
  for (const [name, { value }] of Object.entries(Object.getOwnPropertyDescriptors(s))) {
    if (typeof value === 'function') s[name] = (...a) => { try { return value(...a); } catch (e) { console.warn(`no ${name} sound`, e); } };
  }
  return s;
}
