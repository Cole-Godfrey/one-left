import { createGL } from './gl.js';
import * as shaders from './shaders.js';
import { PITCH_X, PITCH_Y, R_OUT, R_BEZEL } from './shaders.js';
import * as paint from './paint.js';
import { ROOMS } from './wall.js';
import { SIDES, arriving, openness } from './light.js';

export const centreOf = (i) => [((i % 3) - 1) * PITCH_X, (Math.floor(i / 3) - 1) * PITCH_Y];
const mix = (a, b, t) => a + (b - a) * t;

const TUBES = [];
for (let i = 0; i < 9; i++) {
  if (i % 3 < 2) TUBES.push({ a: i, b: i + 1, tall: false });
  if (i < 6) TUBES.push({ a: i, b: i + 3, tall: true });
}

export function createScene(canvas, { home = false } = {}) {
  const G = createGL(canvas);
  if (!G) return null;
  const prog = {};
  for (const [name, source] of Object.entries({ wall: shaders.WALL, room: shaders.ROOM, glass: shaders.GLASS, bezel: shaders.BEZEL, tube: shaders.TUBE, chain: shaders.CHAIN, sprite: shaders.SPRITE, front: shaders.FRONT })) prog[name] = G.program(source);
  const small = Math.min(screen.width, screen.height) < 600;
  const papers = G.texture(paint.wallpapers(small ? 384 : 512));
  const frost = G.texture(paint.frost(512));
  const plates = ROOMS.map((r) => G.texture(paint.plate(r.name, r.name !== 'misc.')));
  const textures = new WeakMap();
  const rooms = home ? [8] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const label = (i, image) => { G.gl.deleteTexture(plates[i]); plates[i] = G.texture(image); };

  const view = { w: 0, h: 0, dpr: 1, base: 200, wall: null, area: null, tall: false };
  let S; // what is being drawn this frame

  function resize(w, h, dpr) {
    view.w = w;
    view.h = h;
    view.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // the whole automat has to fit, with room for a line of text below
    view.tall = h > w * 1.15;
    view.base = view.tall ? Math.min(w / 3.3, h / 5.6) : Math.min(w / 3.4, h / 5.15);
    view.home = { x: 0, y: view.tall ? 0.36 : 0.165, zoom: view.base };
    const vw = Math.max(w / view.base + 0.3, view.tall ? 4.8 : 0);
    const vh = h / view.base + 0.3;
    const more = view.tall ? 0 : 1; // the last view looks a bit further to the right
    view.area = { x: -vw / 2, y: view.home.y - vh / 2, w: vw + more, h: vh + (view.tall ? 2.2 : 0) }; // the title looks further down on small phones
    if (home) {
      const zoom = view.tall ? Math.min(w / 1.12, h / 2.1) : Math.min(h / 1.66, w / 2.3);
      const [x, y] = centreOf(8);
      view.home = { x, y: y + (view.tall ? 0.24 : 0.2), zoom };
      view.area = { x: view.home.x - w / zoom / 2 - 0.1, y: view.home.y - h / zoom / 2 - 0.1, w: w / zoom + 0.2, h: h / zoom + 0.2 };
      const fine = Math.min(zoom * dpr, Math.sqrt(7e6 / (view.area.w * view.area.h)));
      if (view.wall) G.gl.deleteTexture(view.wall);
      view.wall = G.texture(paint.homeWall(view.area, fine));
      return;
    }
    const ppu = Math.min(view.base * dpr, Math.sqrt(8e6 / (view.area.w * view.area.h)));
    if (view.wall) G.gl.deleteTexture(view.wall);
    // on phones the buttons sit on the right end of the sign
    view.wall = G.texture(paint.wall(view.area, ppu, view.tall && (w / 2 - 102) / view.base < 1.15 ? -0.37 : 0));
  }

  const near = (x, y, m) => Math.abs(x - S.cam.x) < view.w / S.cam.zoom / 2 + m && Math.abs(y - S.cam.y) < view.h / S.cam.zoom / 2 + m;
  const amb = () => [mix(0.38, 0.8, S.day), mix(0.48, 0.86, S.day), mix(0.68, 0.92, S.day)];

  // light a thing gets inside a room, and out on the wall
  function roomLight(i) {
    const a = amb();
    const w = i === 8 ? S.lamp * 0.95 : S.lit[i] * 0.9;
    return [a[0] * 0.5 + w, a[1] * 0.5 + w * 0.84, a[2] * 0.5 + w * 0.62];
  }
  function wallLight(spill = 0) {
    const a = amb();
    return [a[0] * 1.12 + spill, a[1] * 1.12 + spill * 0.72, a[2] * 1.12 + spill * 0.4];
  }

  const everywhere = { clipped: 0, clipA: [0, 0, 0, 0], clipB: [0, 0, 0, 0], clipT: [0, 0, 0, 0] };
  const inRoom = (i) => { const [x, y] = centreOf(i); const c = [x, y, R_OUT - 0.004, 0]; return { clipped: 1, clipA: c, clipB: c, clipT: [x, y, 0, 0] }; };
  function inTube(i, j) {
    const [ax, ay] = centreOf(i), [bx, by] = centreOf(j);
    const flat = ay === by;
    return { clipped: 1, clipA: [ax, ay, R_OUT - 0.004, 0], clipB: [bx, by, R_OUT - 0.004, 0], clipT: [(ax + bx) / 2, (ay + by) / 2, flat ? PITCH_X / 2 - R_OUT : 0.118, flat ? 0.118 : PITCH_Y / 2 - R_OUT] };
  }

  function sprite(texture, x, y, w, h, { spin = 0, light = [1, 1, 1], alpha = 1, clip = everywhere } = {}) {
    if (!near(x, y, Math.max(Math.abs(w), h))) return;
    const place = [x, y, w / 2, h / 2];
    G.quad(prog.sprite, place, { paint: texture, at: place, turned: spin, light, alpha, ...clip }, spin);
  }

  // a drawing from items.js, standing on x, y (or hanging from it when foot is 0)
  function picture(p, x, y, o = {}) {
    if (!textures.has(p)) textures.set(p, G.texture(p.image));
    const scale = o.scale || 1;
    const up = (p.foot - 0.5) * p.h * scale;
    const s = o.spin || 0;
    sprite(textures.get(p), x + Math.sin(s) * up, y - Math.cos(s) * up, p.w * scale, p.h * scale, o);
  }

  function draw(s) {
    S = s;
    const cam = s.cam;
    const zoom = cam.zoom * view.dpr;
    G.begin({ cam: [cam.x, cam.y, zoom], screen: [canvas.width, canvas.height], px: 1 / zoom, time: s.time, day: s.day });
    const a = view.area;
    const centre = [a.x + a.w / 2, a.y + a.h / 2];
    const glowing = s.lit.map((v, i) => (i === 8 ? s.lamp : v));
    G.quad(prog.wall, [...centre, a.w / 2, a.h / 2], { paint: view.wall, centre, lit: glowing });

    for (const t of home ? [] : TUBES) {
      const [ax, ay] = centreOf(t.a);
      const [bx, by] = centreOf(t.b);
      const x = (ax + bx) / 2;
      const y = (ay + by) / 2;
      if (!near(x, y, 0.3)) continue;
      const half = (t.tall ? PITCH_Y : PITCH_X) / 2 - R_OUT;
      const da = t.tall ? 4 : 2;
      const db = t.tall ? 1 : 8;
      const oa = openness(t.a, da, s.turn[t.a]), ob = openness(t.b, db, s.turn[t.b]);
      const bulge = s.bulge && s.bulge.a === t.a && s.bulge.b === t.b ? s.bulge : null;
      G.quad(prog.tube, [x, y, t.tall ? 0.16 : half, t.tall ? half : 0.16], {
        ends: [t.tall ? -half : half, 0.1],
        light: Math.max(glowing[t.a] * oa, glowing[t.b] * ob),
        chill: Math.max(s.cold[t.a] * oa, s.cold[t.b] * ob),
        bulge: bulge ? bulge.size : 0,
        bulgeAt: bulge ? bulge.at : 0,
      });
    }

    const parallax = (i) => { const [x, y] = centreOf(i); return [(cam.x - x) * 0.014 + s.lean[0] * 0.012, (cam.y - y) * 0.014 + s.lean[1] * 0.012]; };
    const shown = rooms.filter((i) => near(...centreOf(i), 0.55));

    const [here, there] = s.passing; // the two rooms it is moving between
    const throughOf = (i) => { const j = i === here ? there : i === there ? here : -1; return j < 0 ? [0, 0] : [Math.sign((j % 3) - (i % 3)), Math.sign(Math.floor(j / 3) - Math.floor(i / 3))]; };
    const doorsOf = (i) => SIDES.map((d) => (!home && ROOMS[i].open & d ? 1 : 0));

    for (const i of shown) {
      const [x, y] = centreOf(i);
      G.quad(prog.room, [x, y, R_OUT + 0.015, R_OUT + 0.015], {
        paper: papers, cell: [i % 3, Math.floor(i / 3)], turn: s.turn[i], cold: s.cold[i], shift: parallax(i),
        bright: i === 8 ? 0 : s.lit[i], bulb: i === 8 ? s.lamp : 0,
        doors: doorsOf(i),
        beam: SIDES.map((d) => arriving(i, d, glowing, s.step, s.turn)),
      });
    }
    s.inside?.();
    for (const i of shown) {
      if (s.swing > 0.02 && i === 8) continue;
      const [x, y] = centreOf(i);
      G.quad(prog.glass, [x, y, R_OUT, R_OUT], { frost, turn: s.turn[i], doors: doorsOf(i), cold: s.cold[i], seed: i, bright: i === 8 ? 0 : s.lit[i], bulb: i === 8 ? s.lamp : 0, shift: parallax(i) });
    }
    s.onGlass?.();
    for (const i of shown) {
      const [x, y] = centreOf(i);
      // the last window swings open on its left side
      const wide = i === 8 ? Math.cos(s.swing || 0) : 1;
      G.quad(prog.bezel, [x - 0.42 * (1 - wide), y, 0.55 * wide, 0.55], {
        squash: wide, turn: s.turn[i], doors: doorsOf(i), bright: glowing[i], cold: s.cold[i], glow: s.glow[i],
        handles: s.handles[i], dull: s.dull * (1 - s.handles[i]), through: throughOf(i),
        whole: i === 8 ? Math.min(1, (s.swing || 0) * 5) : 0,
      });
    }
    for (const [from, to, slide, show] of s.chains) {
      const [ax, ay] = centreOf(from), [bx, by] = centreOf(to);
      const tall = ax === bx;
      const along = (tall ? PITCH_Y : PITCH_X) / 2;
      const long = along + R_BEZEL + 0.1, wide = R_BEZEL + 0.1;
      const w = 0.16 * (glowing[from] + glowing[to]) * show;
      G.quad(prog.chain, [(ax + bx) / 2, (ay + by) / 2, tall ? wide : long, tall ? long : wide], { along, tall: tall ? 1 : 0, way: bx + by > ax + ay ? 1 : -1, show, slide, warm: [w, w * 0.72, w * 0.4] });
    }
    for (const i of rooms) {
      const [x, y] = paint.plateAt(i);
      const spill = 0.42 * glowing[i] + (i < 6 ? 0.2 * glowing[i + 3] : 0) + s.plateGlow[i] * 0.75;
      sprite(plates[i], x, y, paint.plateSize[0] * 2, paint.plateSize[1] * 2, { light: wallLight(spill) });
    }
    s.over?.();
    const half = [view.w / cam.zoom / 2, view.h / cam.zoom / 2];
    G.quad(prog.front, [cam.x, cam.y, ...half], { view: half, snow: s.snow, dim: s.dim });
    s.atFront?.();
  }

  return { G, view, resize, label, draw, sprite, picture, roomLight, wallLight, inRoom, inTube };
}
