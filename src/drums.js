// turning the drums: by tap (a quarter turn) or by dragging the ring round
import { turnedWith, mod4 } from './wall.js';

const Q = Math.PI / 2;

export function createDrums(sound) {
  const d = {
    turn: new Array(9).fill(0),     // what you see, in radians
    quarter: new Array(9).fill(0),  // where it is or will be at rest, in quarter turns
    speed: new Array(9).fill(0),
    handles: new Array(9).fill(1),
    glow: new Array(9).fill(0),
    night: { chains: [] },
    slide: new Array(9).fill(0),    // how far each chain has run
    held: null,
    onRest: null,
  };
  const v = new Array(9).fill(0);
  const shake = new Array(9).fill(0);
  let busy = false;

  d.set = (quarters) => {
    d.quarter = quarters.slice();
    for (let i = 0; i < 9; i++) { d.turn[i] = quarters[i] * Q; v[i] = 0; }
  };

  // spin everything to new places, used when a new day starts
  d.spinTo = (quarters) => {
    for (let i = 0; i < 9; i++) {
      const by = mod4(quarters[i] - d.quarter[i]);
      d.quarter[i] += by > 2 ? by - 4 : by;
    }
    busy = true;
  };

  d.nudge = (i, by) => {
    if (!d.handles[i]) {
      shake[i] = by * 0.05;
      sound?.stuck();
      return false;
    }
    for (const j of turnedWith(d.night, i)) d.quarter[j] += by;
    busy = true;
    sound?.ratchet(turnedWith(d.night, i).length);
    return true;
  };

  d.grab = (i, angle) => {
    if (!d.handles[i]) return false;
    const group = turnedWith(d.night, i);
    d.held = { i, group, last: angle, moved: 0, from: group.map((j) => d.turn[j]), tick: 0 };
    return true;
  };
  d.drag = (angle) => {
    const h = d.held;
    let by = angle - h.last;
    if (by > Math.PI) by -= Math.PI * 2;
    if (by < -Math.PI) by += Math.PI * 2;
    h.last = angle;
    h.moved += by;
    const tick = Math.round(h.moved / 0.2);
    if (tick !== h.tick) { h.tick = tick; sound?.tick(); }
    busy = true;
  };
  // returns how many quarter turns it was moved
  d.release = () => {
    const h = d.held;
    d.held = null;
    if (!h) return 0;
    const by = Math.round(h.moved / Q + Math.sign(h.moved) * 0.12);
    h.group.forEach((j) => { d.quarter[j] += by; });
    busy = true;
    return by;
  };

  d.moving = () => busy;

  d.update = (dt) => {
    let still = !d.held;
    for (let i = 0; i < 9; i++) {
      const before = d.turn[i];
      const k = d.held ? d.held.group.indexOf(i) : -1;
      if (k >= 0) {
        const to = d.held.from[k] + d.held.moved;
        d.turn[i] += (to - d.turn[i]) * (1 - Math.exp(-28 * dt));
        v[i] = (d.turn[i] - before) / dt;
      } else {
        const to = d.quarter[i] * Q;
        const n = Math.max(1, Math.ceil(dt / 0.008));
        for (let s = 0; s < n; s++) {
          v[i] += ((to - d.turn[i]) * 170 - v[i] * 17.5) * (dt / n);
          d.turn[i] += v[i] * (dt / n);
        }
        if (Math.abs(to - d.turn[i]) < 0.004 && Math.abs(v[i]) < 0.06) { d.turn[i] = to; v[i] = 0; } else still = false;
      }
      d.speed[i] = (d.turn[i] - before) / Math.max(dt, 0.001);
      d.slide[i] += (d.turn[i] - before) * 0.459;
      shake[i] *= Math.exp(-9 * dt);
    }
    if (busy && still) {
      busy = false;
      d.onRest?.();
    }
  };

  // stuck ones only rattle
  d.seen = (time) => d.turn.map((t, i) => t + shake[i] * Math.sin(time * 48));
  return d;
}
