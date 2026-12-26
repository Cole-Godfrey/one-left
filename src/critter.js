// moves the animal about inside the drums and through the tubes
import { R_IN, GAP, PITCH_X, PITCH_Y } from './shaders.js';
import { neighbour, UP, RIGHT, DOWN, LEFT } from './wall.js';
import { createAnimal, settle } from './animal.js';

export const BODY = 0.142; // half its width, in wall units
const FLOOR = R_IN - 0.004;
const centre = (i) => [((i % 3) - 1) * PITCH_X, (Math.floor(i / 3) - 1) * PITCH_Y];
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createCritter(room, sound) {
  const m = createAnimal();
  const c = {
    m, room,
    to: -1,            // other room while it is in a tube
    x: 0, y: 0,        // feet, in wall units
    lift: 0,           // standing on something
    a: 0, va: 0,       // angle on the floor of the drum, 0 is the bottom
    mode: 'stand',     // stand, tumble, dizzy, scripted
    want: 0,           // angle it would like to stand at
    look: null,        // point on the wall it looks at. null: at you
    lids: 1, sit: 0, asleep: 0, happy: 0, tilt: 0,
    enter: null,       // called when it comes out of a tube
    mood: 'calm',
    time: 0, dizzy: 0,
    bulge: null,
  };

  c.place = (i, a = 0) => {
    Object.assign(c, { room: i, to: -1, a, va: 0, want: a, mode: 'stand', look: null, mood: 'calm', lids: 1, sit: 0, asleep: 0, happy: 0, tilt: 0, bulge: null });
    m.roll = -a * 0.85;
    m.tall = 1;
    onRing();
    c.vx = c.vy = 0;
  };

  function onRing() {
    const [cx, cy] = centre(c.room);
    c.x = cx + Math.sin(c.a) * FLOOR;
    c.y = cy + Math.cos(c.a) * FLOOR - c.lift;
  }

  // speed: how fast the drum under it is turning
  c.update = (dt, speed) => {
    c.time += dt;
    const px = c.x, py = c.y;
    const look = typeof c.look === 'function' ? c.look() : c.look;
    if (c.mode === 'stand' || c.mode === 'dizzy') {
      const carried = -speed;
      const target = c.want;
      let walk = clamp((target - c.a) * 7, -1.9, 1.9);
      if (c.mode === 'dizzy') walk = 0;
      const run = clamp(-carried + walk, -3.3, 3.3);
      c.va = carried + run;
      c.a += c.va * dt;
      const effort = Math.abs(run);
      m.stride = near(m.stride, clamp(effort * 1.1, 0, 1), 18, dt);
      m.step += effort * dt * (FLOOR / BODY) * 2.1 * 1.3;
      if (effort > 0.25) m.turn = near(m.turn, Math.sign(run), 14, dt);
      else if (look) m.turn = near(m.turn, clamp((look[0] - c.x) * 2.4, -0.75, 0.75), 5, dt);
      else m.turn = near(m.turn, 0, 5, dt);
      m.roll = near(m.roll, -c.a * 0.85 + run * 0.05 + c.tilt, 12, dt);
      m.air = near(m.air, 0, 20, dt);
      if (Math.abs(c.a) > 0.95 || Math.abs(carried) > 9) {
        c.mode = 'tumble';
        c.spin = 0;
        c.va = carried * 0.8;
        sound?.yelp();
      }
      if (c.mode === 'dizzy') {
        c.dizzy -= dt;
        m.lookX = Math.cos(c.time * 13) * 0.7;
        m.lookY = Math.sin(c.time * 13) * 0.7;
        if (c.dizzy < 0) {
          c.mode = 'stand';
          m.ear.v += 14;
          m.cat.v -= 12;
          sound?.chirp(0.9);
        }
      }
      onRing();
    } else if (c.mode === 'tumble') {
      const drag = -speed - c.va;
      c.va += (-15 * Math.sin(c.a) + clamp(drag * 3.2, -9, 9)) * dt;
      c.va *= Math.exp(-0.9 * dt);
      c.a += c.va * dt;
      if (Math.abs(c.a) > Math.PI) c.a -= Math.sign(c.a) * Math.PI * 2; // went over the top
      m.roll -= c.va * dt * (FLOOR / BODY) * 0.62;
      m.stride = near(m.stride, 0, 10, dt);
      m.air = near(m.air, 1, 14, dt);
      m.wide = near(m.wide, -0.7, 10, dt);
      m.turn = near(m.turn, 0, 8, dt);
      if (Math.abs(speed) < 0.2 && Math.abs(c.va) < 0.55 && Math.abs(c.a) < 0.4) {
        // back on its feet, the short way round
        m.roll -= Math.round(m.roll / (Math.PI * 2)) * Math.PI * 2;
        c.mode = 'dizzy';
        c.dizzy = 0.75;
      }
      onRing();
    }
    if (c.mode !== 'tumble' && c.mode !== 'scripted') m.wide = near(m.wide, c.mood === 'keen' ? 1 : 0, 6, dt);
    if (c.mode === 'stand') {
      let lx = 0, ly = 0;
      if (look) {
        const dx = look[0] - c.x, dy = look[1] - (c.y - BODY * 1.4);
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / 0.35);
        lx = (dx / d) * reach;
        ly = (dy / d) * reach;
      }
      m.lookX = near(m.lookX, lx, 12, dt);
      m.lookY = near(m.lookY, ly, 12, dt);
    }
    const cold = c.mood === 'cold' ? 1 : 0;
    m.shiver = near(m.shiver, cold, 6, dt);
    m.puff = near(m.puff, cold, 5, dt);
    m.worry = near(m.worry, c.mood === 'cold' || c.mood === 'sad' ? 0.8 : 0, 5, dt);
    if (c.mode === 'stand') {
      const breath = c.asleep ? Math.sin(c.time * 1.9) * 0.03 : Math.sin(c.time * 2.1) * 0.014;
      m.tall = near(m.tall, 1 - c.sit * 0.17 + breath, c.sit ? 6 : 14, dt);
    }
    m.lids = near(m.lids, c.lids, 9, dt);
    m.smile = near(m.smile, c.happy, 8, dt);
    const vx = (c.x - px) / Math.max(dt, 0.001), vy = (c.y - py) / Math.max(dt, 0.001);
    const ax = clamp((vx - (c.vx || 0)) * 2.2, -26, 26), ay = clamp((vy - (c.vy || 0)) * 2.2, -26, 26);
    c.vx = vx;
    c.vy = vy;
    settle(m, dt, ax, ay, c.time);
  };

  // ---- scripted moves. each one is a generator that is stepped once a frame ----

  function* arc(to, height, seconds, pose = {}) {
    const from = [c.x, c.y];
    const roll0 = m.roll;
    const dir = Math.sign(to[0] - from[0]);
    for (let t = 0; t < 1;) {
      t = Math.min(1, t + (yield) / seconds);
      const px = c.x, py = c.y;
      c.x = from[0] + (to[0] - from[0]) * t;
      c.y = from[1] + (to[1] - from[1]) * t - height * 4 * t * (1 - t);
      const speed = Math.hypot(c.x - px, c.y - py) / seconds;
      m.tall = 1 + Math.min(0.2, speed * 0.9) - 0.12 * Math.max(0, 1 - Math.abs(t - 0.5) * 4) * 0;
      m.air = Math.sin(Math.PI * Math.min(1, t * 1.15));
      m.roll = roll0 + ((pose.roll ?? 0) - roll0) * ease(t);
      if (dir) m.turn += (dir * (pose.turn ?? 0.9) - m.turn) * 0.25;
      m.stride *= 0.8;
      if (pose.lookY !== undefined) m.lookY += (pose.lookY - m.lookY) * 0.2;
    }
    m.air = 0;
  }

  function* crouch(seconds = 0.14, depth = 0.22) {
    for (let t = 0; t < 1;) {
      t = Math.min(1, t + (yield) / seconds);
      m.tall = 1 - depth * Math.sin((Math.PI * t) / 1.6);
    }
  }

  function* land() {
    sound?.land();
    for (let t = 0; t < 1;) {
      t = Math.min(1, t + (yield) / 0.2);
      m.tall = 1 - 0.24 * Math.cos((Math.PI / 2) * t) * (1 - t * 0.3);
    }
  }

  // squeeze along a tube. the tube bulges where it is
  function* squeeze(from, to, seconds, a, b, flip) {
    sound?.squeeze();
    for (let t = 0; t < 1;) {
      t = Math.min(1, t + (yield) / seconds);
      const k = ease(t);
      c.x = from[0] + (to[0] - from[0]) * k;
      c.y = from[1] + (to[1] - from[1]) * k;
      const sideways = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]);
      m.tall = sideways ? 0.74 : 1.32;
      m.stride = sideways ? 0.6 : 0;
      m.step += 0.45;
      m.air = sideways ? 0 : 0.8;
      c.bulge = { a, b, at: (k - 0.5) * flip * (sideways ? 0.34 : 0.62), size: 0.34 * Math.sin(Math.PI * t) };
    }
    c.bulge = null;
    c.enter?.(c.to);
  }

  // one room further
  c.through = function* (next) {
    const here = c.room;
    const [hx, hy] = centre(here);
    const [nx, ny] = centre(next);
    const d = [UP, RIGHT, DOWN, LEFT].find((k) => neighbour(here, k) === next);
    const lip = GAP - 0.012;
    c.mode = 'scripted';
    const a = Math.min(here, next), b = Math.max(here, next);
    const flip = next > here ? 1 : -1;
    c.to = next;
    // where it comes down
    const at = d === LEFT ? -0.12 : d === RIGHT ? 0.12 : 0;
    const down = [nx + Math.sin(at) * FLOOR, ny + Math.cos(at) * FLOOR];

    if (d === RIGHT || d === LEFT) {
      const s = d === RIGHT ? 1 : -1;
      yield* crouch();
      sound?.hop();
      yield* arc([hx + s * 0.35, hy + lip], 0.12, 0.34);
      yield* squeeze([hx + s * 0.35, hy + lip], [nx - s * 0.35, ny + lip], 0.42, a, b, flip);
      yield* arc(down, 0.03, 0.26, { roll: -at * 0.85 });
    } else if (d === UP) {
      yield* crouch(0.2, 0.32);
      sound?.hop();
      yield* arc([hx, hy - 0.36 + BODY], 0.02, 0.3, { lookY: -1 });
      yield* squeeze([hx, hy - 0.36 + BODY], [nx, ny + 0.36], 0.42, a, b, flip);
      yield* arc(down, 0.2, 0.36, { roll: -at * 0.85, lookY: 0 });
    } else {
      yield* crouch(0.12, 0.15);
      sound?.hop();
      yield* arc([hx, hy + 0.36], 0.08, 0.26, { lookY: 1 });
      yield* squeeze([hx, hy + 0.36], [nx, ny - 0.34 + BODY], 0.34, a, b, flip);
      yield* arc(down, 0, 0.26, { roll: -at * 0.85, lookY: 0 });
    }
    c.room = next;
    c.to = -1;
    c.a = at;
    c.va = 0;
    yield* land();
  };

  c.travel = function* (path) {
    for (const next of path.slice(1)) yield* c.through(next);
    c.want = 0;
    c.mode = 'stand';
  };
  c.walk = function* (to) {
    c.want = to;
    while (Math.abs(c.a - to) > 0.04) yield;
  };

  c.hop = function* (times = 1, height = 0.09) {
    const mode = c.mode;
    c.mode = 'scripted';
    for (let i = 0; i < times; i++) {
      const from = [c.x, c.y];
      yield* crouch(0.1, 0.16);
      sound?.hop();
      yield* arc(from, height, 0.3, { roll: m.roll });
      yield* land();
    }
    c.mode = mode;
  };

  c.arc = arc;
  c.crouch = crouch;
  c.land = land;
  c.place(room);
  return c;
}
