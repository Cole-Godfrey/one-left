import { createScene, centreOf } from './scene.js';
import { createDrums } from './drums.js';
import { createCritter, BODY } from './critter.js';
import { drawAnimal } from './animal.js';
import { createItems, priceTag, coinSlot, tallies } from './items.js';
import { createSound, TUNE } from './sound.js';
import { spread } from './light.js';
import { canvas as makeCanvas } from './paint.js';
import { NIGHTS } from './nights.js';
import { isSolved, solve, route, mod4, LAMP } from './wall.js';
import { R_IN } from './shaders.js';

const FLOOR = R_IN - 0.004;
const ZERO = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (t) => t * t * (3 - 2 * t);

// how light the nights are, 1 is daytime
export const MOON = 0.3;

// `home` is the version for whoever took it home: one window and no automat
export function createGame(canvas, ui, { home = false } = {}) {
  const scene = createScene(canvas, { home });
  if (!scene) return null;
  const sound = createSound();
  const drums = createDrums(sound);
  const items = createItems();
  const critter = createCritter(LAMP, sound);
  const { view, picture, sprite, roomLight, wallLight, inRoom, inTube } = scene;

  const g = {
    scene, sound, drums, items, critter, ui,
    time: 0,
    night: null,
    playing: false,        // the drums react to the player
    pointer: null,
    cam: { x: 0, y: 0, zoom: 200 },
    day: home ? 0 : MOON, dayTo: home ? 0 : MOON,
    dim: 1, dimTo: 0,
    dull: 0,               // 1 while you play: stuck windows lose their shine
    lampOn: 1, lampTo: 1,
    snow: 1,
    lit: ZERO.slice(), step: ZERO.map(() => 99), cold: ZERO.slice(), chill: 0,
    plateGlow: ZERO.slice(), glowGoal: -1,
    chains: [],
    planks: 0,
    tag: { now: priceTag('$20'), swing: 0, v: 0, show: 1 },
    lean: [0, 0],
    turnsMade: 0,
    stuckAt: 0,            // when a window without handles was last tried
    extras: [],            // things a scene wants to draw: { where, draw }
  };
  const slot = coinSlot();
  g.slotGlow = 0;
  let marks = tallies(7);

  // the animal is drawn on its own small canvas every frame
  const cell = { w: 4.6, h: 4.5, fx: 2.3, fy: 3.75 };
  const fur = makeCanvas(64, 64);
  const furG = fur.getContext('2d');
  const furT = scene.G.texture(fur, { mipmap: false });
  let furScale = 0;

  function paintAnimal() {
    const want = Math.min(1100 / cell.w, Math.max(16, BODY * g.cam.zoom * view.dpr * (g.outside ? g.outside.size : 1)));
    const scale = Math.ceil(want / 4) * 4;
    if (scale !== furScale) {
      furScale = scale;
      fur.width = Math.ceil(cell.w * scale);
      fur.height = Math.ceil(cell.h * scale);
    }
    furG.setTransform(1, 0, 0, 1, 0, 0);
    furG.clearRect(0, 0, fur.width, fur.height);
    furG.setTransform(scale, 0, 0, scale, cell.fx * scale, cell.fy * scale);
    drawAnimal(furG, critter.m, g.time);
    scene.G.update(furT, fur);
  }
  g.drawAnimalAt = (x, y, size, o = {}) => {
    const u = BODY * size;
    sprite(furT, x, y + (cell.h / 2 - cell.fy) * u, cell.w * u * (o.flip ? -1 : 1), cell.h * u, o);
  };

  const on = {
    inside() {
      const L = items.list;
      const put = (t, p, extra = {}) => {
        if (!p || t.show <= 0) return;
        const [cx, cy] = centreOf(t.room);
        const o = { light: roomLight(t.room), clip: inRoom(t.room), alpha: t.show, ...extra };
        if (t.kind === 'hang') {
          const d = t.drop || 0;
          const a = t.a + (t.extra || 0);
          picture(p, cx + Math.sin(t.a) * d, cy + Math.cos(t.a) * d, { ...o, spin: -a });
        } else if (t.kind === 'roll') {
          // rolls about its middle
          const r = FLOOR - t.r;
          picture(p, cx + Math.sin(t.a) * r + t.x, cy + Math.cos(t.a) * r + t.y, { ...o, spin: t.spin });
        } else picture(p, cx + Math.sin(t.a) * FLOOR + t.x, cy + Math.cos(t.a) * FLOOR + t.y, { ...o, spin: t.upright ? 0 : -t.a + (t.tip || 0) });
      };
      if (!home) picture(marks, centreOf(8)[0] - 0.02, centreOf(8)[1] - 0.14, { light: roomLight(8), clip: inRoom(8), alpha: 0.8 });
      for (const k in L) put(L[k], L[k].back);
      for (const e of g.extras) if (e.where === 'behind') e.draw(g);
      if (!g.outside) {
        const clip = critter.to >= 0 ? inTube(critter.room, critter.to) : inRoom(critter.room);
        if (!g.gone) g.drawAnimalAt(critter.x, critter.y, 1, { clip });
      }
      for (const k in L) put(L[k], L[k].front);
      for (const e of g.extras) if (e.where === 'inside') e.draw(g);
    },
    onGlass() {
      if (items.list.drift.show > 0) {
        const [x, y] = centreOf(4);
        picture(items.crack, x, y, { light: wallLight(0.1), clip: inRoom(4), alpha: items.list.drift.show });
      }
      for (const e of g.extras) if (e.where === 'glass') e.draw(g);
    },
    over() {
      if (g.planks > 0) {
        const [x, y] = centreOf(7);
        picture(items.planks, x, y, { light: wallLight(), alpha: g.planks });
      }
      const [mx, my] = centreOf(8);
      if (!home) picture(slot, mx + 0.42, my + 0.45, { light: wallLight(0.25 * g.lampOn + g.slotGlow) });
      if (g.outside && !g.outside.front) g.drawAnimalAt(critter.x, critter.y, g.outside.size);
      if (g.tag.show && !home) picture(g.tag.now, mx - 0.5, my + 0.44, { light: wallLight(0.3 * g.lampOn), spin: g.tag.swing });
      for (const e of g.extras) if (e.where === 'over') e.draw(g);
    },
    atFront() {
      if (g.outside?.front) g.drawAnimalAt(critter.x, critter.y, g.outside.size);
      for (const e of g.extras) if (e.where === 'front') e.draw(g);
    },
  };

  // ---- the story runs as nested generators, one step per frame ----
  let script = null;
  g.run = (gen) => { script = gen; gen.next(); };
  g.wait = function* (seconds) { for (let t = 0; t < seconds;) t += yield; };
  g.until = function* (test) { while (!test()) yield; };
  g.move = function* (to, seconds) {
    const from = { ...g.cam };
    for (let t = 0; t < 1;) {
      t = Math.min(1, t + (yield) / seconds);
      const k = ease(t);
      const goal = typeof to === 'function' ? to() : to;
      g.cam.zoom = Math.exp(Math.log(from.zoom) + (Math.log(goal.zoom) - Math.log(from.zoom)) * k);
      // keep the target steady on screen while zooming
      const z = Math.abs(goal.zoom - from.zoom) < 1 ? k : (1 / from.zoom - 1 / g.cam.zoom) / (1 / from.zoom - 1 / goal.zoom);
      g.cam.x = from.x + (goal.x - from.x) * z;
      g.cam.y = from.y + (goal.y - from.y) * z;
    }
  };
  g.home = () => view.home;
  g.close = (i, k = 1) => {
    const [x, y] = centreOf(i);
    // the name plate stays clear of the words at the bottom
    const zoom = (Math.min(view.w * 0.92, view.h * (view.tall ? 0.6 : 0.665)) / 0.94) * k;
    return { x, y: y + (view.h * (view.tall ? 0.06 : 0.082)) / zoom, zoom };
  };
  g.together = function* (...gens) {
    const live = gens.filter((x) => !x.next().done);
    while (live.length) {
      const dt = yield;
      for (let i = live.length - 1; i >= 0; i--) if (live[i].next(dt).done) live.splice(i, 1);
    }
  };
  g.tween = function* (seconds, f) {
    for (let t = 0; t < 1;) { t = Math.min(1, t + (yield) / seconds); f(ease(t), t); }
  };

  g.setPrice = (now, old) => { g.tag.now = priceTag(now, old); g.tag.v += 5; };
  g.setMarks = (n) => { marks = tallies(n); };
  g.quarters = () => drums.quarter.map(mod4);
  g.solved = () => g.night && isSolved(g.night, g.quarters());
  let known = '', nextOne = null;
  g.nextTurn = () => {
    if (!g.night) return null;
    const now = NIGHTS.indexOf(g.night) + g.quarters().join('');
    if (now !== known) { known = now; nextOne = (solve(g.night, g.quarters()) || [])[0]; }
    return nextOne;
  };
  // seconds until it helps you. sooner on the first night, or if you've been at it for a while
  const patience = () => (g.night === NIGHTS[0] ? 4 : g.turnsMade > 14 || g.time - g.playingSince > 75 ? 3 : 10);
  g.path = () => route(LAMP, g.night.goal, g.quarters(), g.night.boarded);

  // where it looks while you play: at your finger, at you, and after a while
  // at the window you should turn next
  let glance = 0, glanceAt = null;
  function lookAbout() {
    const p = g.pointer;
    if (p && g.time - p.at < 2.2) return [p.x, p.y];
    const stuck = g.time - Math.max(g.lastTurn || 0, g.nightAt || 0);
    if (stuck > patience()) {
      const next = g.nextTurn();
      if (next) return centreOf(next.drum);
    }
    if (g.time > glance) {
      glance = g.time + 1.2 + Math.random() * 2.4;
      glanceAt = Math.random() < 0.55 ? null : [critter.x + (Math.random() - 0.5) * 3, critter.y - Math.random() * 1.6];
    }
    return glanceAt;
  }

  // ---- every frame ----
  const wasLit = ZERO.slice();
  g.update = (dt) => {
    if (g.hurry > 0 && g.canHurry && !g.playing) { g.hurry -= dt; dt = Math.min(0.05, dt * 3.2); }
    g.time += dt;
    if (g.playing) {
      critter.look = lookAbout();
      const next = g.time - (g.lastTurn || 0) > patience() * 1.8 ? g.nextTurn() : null;
      for (let i = 0; i < 9; i++) {
        const wanted = (next && next.drum === i ? 0.35 + 0.3 * Math.sin(g.time * 4) : 0) + (g.picked === i ? 0.45 : 0);
        drums.glow[i] = near(drums.glow[i], wanted, 6, dt);
      }
    }
    if (script && script.next(dt).done) script = null;
    drums.update(dt);
    items.update(dt, drums.speed);

    const turns = drums.turn;
    const blocked = g.night?.boarded || [];
    const flow = spread(LAMP, turns, blocked);
    const cold = g.night?.cold !== undefined ? spread(g.night.cold, turns, blocked).level : ZERO;
    g.chill = near(g.chill, cold[LAMP], cold[LAMP] > g.chill ? 3 : 1.6, dt);
    g.lampOn = near(g.lampOn, g.lampTo, 5, dt);
    const flicker = 1 - 0.035 * (Math.sin(g.time * 9.1) * Math.sin(g.time * 5.3) + 1) * 0.5;
    const guttering = 1 - g.chill * (0.62 + 0.3 * Math.max(0, Math.sin(g.time * 31) * Math.sin(g.time * 17.3)));
    const lamp = g.lampOn * flicker * guttering;
    g.step = flow.step;
    for (let i = 0; i < 9; i++) {
      const to = flow.level[i] * lamp;
      g.lit[i] = near(g.lit[i], to, to > g.lit[i] ? 9 : 14, dt);
      g.cold[i] = near(g.cold[i], cold[i] > 0.5 ? 1 : 0, cold[i] > g.cold[i] ? 1.5 : 1.1, dt);
      if (g.playing && i !== LAMP) {
        if (g.lit[i] > 0.6 && !wasLit[i]) { wasLit[i] = 1; if (flow.step[i] < 9) sound.lit(flow.step[i]); }
        if (g.lit[i] < 0.3) wasLit[i] = 0;
      }
      g.plateGlow[i] = near(g.plateGlow[i], g.glowGoal === i ? 0.65 + 0.35 * Math.sin(g.time * 2.6) : 0, 4, dt);
    }
    g.day = near(g.day, g.dayTo, 1.8, dt);
    g.dim = near(g.dim, g.dimTo, 3, dt);
    g.dull = near(g.dull, g.playing ? 1 : 0, 2.5, dt);

    const c = critter;
    const m = c.m;
    m.lit = g.outside ? g.outside.lit : Math.min(1, near(m.lit, 0.12 + 0.55 * g.day + 0.95 * Math.max(g.lit[c.room], c.to >= 0 ? g.lit[c.to] : 0), 10, dt));
    const [cx, cy] = centreOf(c.room);
    const lx = cx - c.x, ly = cy - (c.y - BODY);
    const ll = Math.hypot(lx, ly) || 1;
    m.sideX = near(m.sideX, lx / ll, 8, dt);
    m.sideY = near(m.sideY, ly / ll, 8, dt);
    c.update(dt, drums.speed[c.room]);

    g.tag.v += (-g.tag.swing * 46 - g.tag.v * 2.2 + Math.sin(g.time * 0.8) * 0.12) * dt;
    g.tag.swing += g.tag.v * dt;
    const p = g.pointer;
    g.lean[0] = near(g.lean[0], p ? (p.sx / view.w - 0.5) * 2 : 0, 5, dt);
    g.lean[1] = near(g.lean[1], p ? (p.sy / view.h - 0.5) * 2 : 0, 5, dt);
  };

  g.draw = () => {
    paintAnimal();
    scene.draw({
      ...on, cam: g.cam, time: g.time, day: g.day, lit: g.lit, step: g.step, cold: g.cold, lamp: g.lit[LAMP], turn: drums.seen(g.time),
      handles: drums.handles, glow: drums.glow, dull: g.dull, passing: critter.to >= 0 ? [critter.room, critter.to] : [-1, -1], lean: g.lean, snow: g.snow, dim: g.dim, plateGlow: g.plateGlow, bulge: critter.bulge,
      chains: g.chains.map(([a, b, show]) => [a, b, drums.slide[a], show]), swing: g.swing || 0,
    });
  };

  g.toWall = (sx, sy) => [(sx - view.w / 2) / g.cam.zoom + g.cam.x, (sy - view.h / 2) / g.cam.zoom + g.cam.y];

  drums.onRest = () => { g.lastTurn = g.time; };

  g.setNight = (n) => {
    const night = NIGHTS[n];
    g.night = night;
    g.nightAt = g.time;
    drums.night = night;
    drums.spinTo(night.turns);
    for (let i = 0; i < 9; i++) drums.handles[i] = night.handles.includes(i) ? 1 : 0;
    items.list.drift.show = night.cold === undefined ? 0 : 1;
    g.planks = night.boarded ? 1 : 0;
    g.chains = (night.chains || []).map(([a, b]) => [a, b, 1]);
  };
  g.tune = (n, o) => sound.play(TUNE[n], o);
  return g;
}
