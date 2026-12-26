// the week, one scene after another
import { NIGHTS } from './nights.js';
import { WORDS } from './words.js';
import { LAMP } from './wall.js';
import { centreOf } from './scene.js';
import { people } from './people.js';
import * as clothes from './clothes.js';
import { R_IN } from './shaders.js';
import { BODY } from './critter.js';
import { MOON } from './game.js';

const FLOOR = R_IN - 0.004;

export function* story(g, start, ending) {
  if (start > 0) {
    // picking up later in the week: the wall as it was left the night before
    const was = NIGHTS[start - 1];
    g.setNight(start - 1);
    g.drums.set(was.turns);
    g.setMarks(g.marks = 7 + start);
    g.setPrice(was.price, start > 1 ? NIGHTS[start - 2].price : null);
  }
  for (let n = start; n < NIGHTS.length; n++) {
    // the first evening starts right away, so there is something to do
    if (n > 0) yield* day(g, n);
    yield* night(g, n);
    yield* VISITS[n](g);
    g.saved(n + 1);
    yield* backHome(g);
  }
  yield* sunday(g);
  yield* ending(g);
}

// what it has put on by the start of night n
export function dress(g, n) {
  const w = [];
  if (n > 0) w.push(clothes.scarf);
  if (n > 4) w.push(clothes.straws);
  if (n > 2) w.push(clothes.hat);
  if (n > 3) w.push(clothes.feather);
  g.critter.m.wears = w;
  g.items.list.yarn.show = n > 0 ? 0 : 1;
  g.items.list.hat.show = n > 2 ? 0 : 1;
  g.items.list.feather.show = n > 3 ? 0 : 1;
}

export function* wake(g) {
  const c = g.critter;
  g.dimTo = 0;
  g.lampTo = 0;
  yield* g.move(() => g.close(LAMP, g.scene.view.tall ? 1 : 0.8), 1.1);
  g.sound.tick();
  g.lampTo = 1;
  c.lids = 0.3;
  yield* g.wait(0.5);
  g.ui.say(WORDS.wake[0]);
  yield* g.wait(0.3);
  c.lids = 1;
  yield* g.wait(0.3);
  c.tilt = 0.16;
  g.sound.ask();
  yield* g.wait(2);
  c.tilt = 0;
  g.ui.say(WORDS.wake[1]);
  yield* g.move(g.home, 1.7);
  c.look = [-0.4, -0.6];
  yield* g.wait(1.2);
  c.look = null;
}

function* backHome(g) {
  g.dimTo = 1;
  yield* g.wait(1.1);
  g.ui.say('');
  g.extras.length = 0;
  g.critter.place(LAMP);
  Object.assign(g.cam, g.home());
  g.setMarks(g.marks = (g.marks || 7) + 1);
  yield* g.wait(0.2);
  g.dimTo = 0;
}

// somebody walks past. with `stop` they stand in front of it for a moment
function* pass(g, who, { back = false, seconds = 4.2, stop = 0, size = 1 } = {}) {
  const p = people()[who];
  const half = g.scene.view.w / g.cam.zoom / 2 + 1.4;
  const from = back ? half : -half, to = -from;
  const me = { where: 'over', x: from, step: 0, draw: () => g.scene.picture(p, me.x, 2.5 - Math.abs(Math.sin(me.step)) * 0.05, { alpha: 0.5, scale: size, light: [1, 1, 1] }) };
  g.extras.push(me);
  g.critter.look = () => [me.x, 0.6];
  const speed = (to - from) / seconds;
  let waited = 0, feet = 0;
  while ((to - me.x) * Math.sign(speed) > 0) {
    const dt = yield;
    if (stop && !waited && (me.x - 1) * Math.sign(speed) > 0) {
      waited = 1;
      g.critter.look = [1, 0.2];
      yield* g.wait(0.35);
      g.sound.chirp();
      yield* g.together(g.critter.hop(3, 0.11), g.wait(stop));
      g.critter.look = () => [me.x, 0.6];
      continue;
    }
    me.x += speed * dt;
    me.step += dt * 5.4;
    if (Math.floor(me.step / Math.PI) !== feet) { feet = Math.floor(me.step / Math.PI); g.sound.step(); }
  }
  g.extras.splice(g.extras.indexOf(me), 1);
}

const EVENTS = [
  function* () { /* monday starts in the evening */ },
  function* (g) {
    yield* g.together(pass(g, 'plain', { back: true, seconds: 2.4, stop: 0.9 }), (function* () { yield* g.wait(0.5); yield* pass(g, 'umbrella', { seconds: 2.4 }); })());
  },
  function* (g) {
    yield* g.together(pass(g, 'child', { back: true, seconds: 3.2 }), (function* () {
      yield* g.wait(1.6);
      g.sound.glass();
      g.items.list.drift.show = 1;
      g.night = { ...NIGHTS[2], boarded: [] };
      g.critter.m.wide = 1;
      yield* g.critter.hop(1, 0.13);
    })());
  },
  function* (g) {
    yield* pass(g, 'hat', { back: true, seconds: 2.5, stop: 1.2 });
  },
  function* (g) {
    yield* g.together(pass(g, 'plain', { seconds: 2.3 }), (function* () { yield* g.wait(0.5); yield* pass(g, 'umbrella', { back: true, seconds: 2.4 }); })());
  },
  function* (g) {
    g.critter.look = centreOf(7);
    for (let i = 0; i < 3; i++) {
      yield* g.wait(0.42);
      g.sound.hammer();
      g.planks = 1;
      g.critter.m.ear.v += 9;
      g.shake = 0.01;
    }
    yield* g.wait(0.3);
    yield* pass(g, 'hat', { seconds: 2.3 });
  },
];

function* day(g, n) {
  const c = g.critter;
  dress(g, n);
  c.place(LAMP);
  g.dayTo = 1;
  g.glowGoal = -1;
  g.sound.wind(0.02, 420);
  yield* g.wait(0.4);
  g.ui.say(WORDS.days[n]);
  g.setPrice(NIGHTS[n].price, n ? NIGHTS[n - 1].price : null);
  yield* g.wait(0.5);
  yield* EVENTS[n](g);
  c.look = null;
  c.mood = 'sad';
  g.sound.sigh();
  // another handle comes off
  if (n) yield* unscrew(g, g.drums.handles.map((h, i) => (h && !NIGHTS[n].handles.includes(i) ? i : -1)).filter((i) => i >= 0));
  g.dayTo = MOON;
  g.ui.say('');
  g.sound.wind(NIGHTS[n].cold === undefined ? 0.035 : 0.06, 330);
  yield* g.wait(0.5);
}

function* unscrew(g, which) {
  for (const i of which) {
    g.sound.unscrew();
    yield* g.tween(0.28, (k) => { g.drums.handles[i] = 1 - k; });
  }
}

function* night(g, n) {
  const c = g.critter;
  const night = NIGHTS[n];
  c.mood = 'calm';
  g.setNight(n);
  g.sound.ratchet(3);
  yield* g.wait(0.9);
  const more = { 0: WORDS.how, 2: WORDS.cold, 3: WORDS.chain }[n] || '';
  g.ui.say(WORDS.wants[n], more);
  g.glowGoal = night.goal;
  g.turnsMade = 0;
  g.lastTurn = g.playingSince = g.time;
  g.stuckAt = 0;
  g.playing = true;
  let told = 0;
  for (;;) {
    yield;
    // say why nothing happened, for a few seconds
    if (g.stuckAt > told) { told = g.stuckAt; g.ui.say(WORDS.wants[n], WORDS.stuck); }
    if (told && g.time > told + 4) { told = g.stuckAt = 0; g.ui.say(WORDS.wants[n], more); }
    if (g.chill > 0.45) {
      if (c.mood !== 'cold') { c.mood = 'cold'; g.sound.chill(); g.sound.sigh(); }
    } else c.mood = g.lit[night.goal] > 0.6 ? 'keen' : 'calm';
    if (!g.drums.moving() && g.solved() && c.mode === 'stand' && g.chill < 0.2) break;
  }
  g.playing = false;
  g.drums.glow.fill(0);
  c.look = centreOf(night.goal);
  c.mood = 'keen';
  g.ui.say('');
  g.sound.chirp(1.1);
  yield* c.hop(2, 0.1);
  g.glowGoal = -1;
  const path = g.path();
  c.enter = (room) => { if (room === night.goal) ARRIVE[n]?.(g); };
  yield* g.together(c.travel(path), g.move(() => g.close(night.goal), 0.8 + path.length * 0.95));
  c.enter = null;
}

// things that happen the moment it comes through the door
const ARRIVE = {
  1: (g) => { g.critter.want = 0.55; },
  2: (g) => {
    // it comes up right under the hat
    g.items.list.hat.show = 0;
    g.critter.m.wears.push(clothes.hat);
    g.sound.rustle();
  },
};

const VISITS = [
  // the kitten's yarn
  function* (g) {
    const c = g.critter, ball = g.items.list.yarn, s = g.sound;
    const [cx, cy] = centreOf(5);
    const r = FLOOR - ball.r;
    const roll = function* (to, seconds, shape = (k) => k) {
      const from = ball.a;
      ball.held = true;
      let last = ball.a;
      yield* g.tween(seconds, (k, t) => {
        ball.a = from + (to - from) * shape(t);
        ball.spin -= ((ball.a - last) * r) / ball.r;
        last = ball.a;
      });
    };
    ball.held = true;
    yield* roll(0.66, 0.35);
    c.look = () => [cx + Math.sin(ball.a) * r, cy + Math.cos(ball.a) * r];
    g.ui.say(WORDS.visits[0][0]);
    g.tune(0);
    yield* g.wait(1.3);
    // push it up the side, it comes back
    c.tilt = 0.2;
    s.hop();
    yield* roll(1.5, 0.95, (t) => Math.sin(Math.PI * t));
    ball.a = 0.66;
    c.tilt = -0.12;
    c.m.ear.v += 8;
    s.chirp();
    yield* c.hop(1, 0.08);
    c.tilt = 0.26;
    s.hop();
    // this time it goes all the way round
    yield* g.together(roll(Math.PI * 2 - 0.66, 1.15, (t) => t * (1.25 - 0.25 * t)), (function* () { yield* g.wait(0.6); c.tilt = 0; c.look = [cx + 0.3, cy - 0.2]; })());
    s.yelp();
    c.look = null;
    c.mode = 'tumble';
    c.va = 5.6;
    ball.a = -0.66;
    yield* g.tween(0.7, (k) => { ball.a = c.a - 0.4; ball.spin -= 0.3; ball.show = 1 - k; });
    ball.show = 0;
    ball.held = false;
    c.m.wears.push(clothes.scarf);
    yield* g.until(() => c.mode === 'stand');
    c.happy = 1;
    g.ui.say(WORDS.visits[0][1]);
    yield* g.wait(0.4);
    s.chirp(1.15);
    yield* c.hop(1, 0.08);
    yield* g.wait(2.2);
  },

  // the mouse's bed
  function* (g) {
    const c = g.critter, bed = g.items.list.bed, s = g.sound;
    const [cx, cy] = centreOf(6);
    bed.held = true;
    yield* g.together(c.walk(0.62), g.tween(0.5, (k) => { bed.a += (-0.12 - bed.a) * k; }));
    c.look = [cx - 0.05, cy + 0.3];
    g.ui.say(WORDS.visits[1][0]);
    g.tune(1);
    yield* g.wait(1.2);
    c.look = null;
    c.tilt = 0.14;
    s.ask();
    yield* g.wait(1);
    c.tilt = 0;
    c.look = [cx - 0.05, cy + 0.3];
    yield* g.wait(0.5);
    // in it goes
    c.mode = 'scripted';
    const seat = [cx + Math.sin(bed.a) * FLOOR + 0.005, cy + Math.cos(bed.a) * FLOOR - 0.045];
    yield* c.crouch(0.16);
    s.hop();
    yield* c.arc(seat, 0.12, 0.42, { roll: 0 });
    c.a = c.want = bed.a;
    c.lift = 0.045;
    s.squeeze();
    yield* c.land();
    c.mode = 'stand';
    for (const side of [-1, 1, -1]) {
      c.look = [cx + side, cy];
      c.tilt = side * 0.1;
      s.rustle();
      yield* g.wait(0.42);
    }
    c.look = null;
    c.tilt = 0;
    c.sit = 1;
    yield* g.wait(0.7);
    c.lids = 0;
    c.asleep = 1;
    g.ui.say(WORDS.visits[1][1]);
    yield* g.wait(0.6);
    s.snore();
    yield* g.wait(2.6);
    c.lift = 0;
    bed.held = false;
  },

  // the tortoise's winter coat
  function* (g) {
    const c = g.critter, s = g.sound;
    const [cx, cy] = centreOf(2);
    c.mood = 'cold';
    c.look = [cx + 0.05, cy - 0.5];
    g.ui.say(WORDS.visits[2][0]);
    g.tune(2);
    yield* g.wait(1.5);
    c.tilt = 0.12;
    yield* g.wait(0.5);
    c.tilt = -0.12;
    yield* g.wait(0.6);
    c.tilt = 0;
    c.look = null;
    c.mood = 'calm';
    yield* g.wait(0.7);
    c.happy = 1;
    c.lids = 0;
    s.purr();
    g.ui.say(WORDS.visits[2][1]);
    yield* g.wait(1);
    c.lids = 1;
    s.chirp(1.1);
    yield* c.hop(1, 0.07);
    c.lids = 0;
    yield* g.wait(2.2);
  },

  // the canary's bell
  function* (g) {
    const c = g.critter, bell = g.items.list.bell, swing = g.items.list.swing, s = g.sound;
    const [cx, cy] = centreOf(1);
    yield* c.walk(0.66);
    const ring = function* () {
      c.look = [cx, cy + 0.22];
      yield* g.wait(0.5);
      c.tilt = -0.42;
      yield* g.wait(0.13);
      s.bell();
      bell.v -= 7;
      swing.v -= 3;
      yield* g.wait(0.16);
      c.tilt = 0;
    };
    g.ui.say(WORDS.visits[3][0]);
    g.tune(3);
    yield* g.wait(1.4);
    yield* ring();
    yield* g.wait(1);
    c.m.ear.v += 6;
    c.look = [cx - 1, cy + 1.2];
    yield* g.wait(1.1);
    yield* ring();
    c.look = [cx - 1, cy];
    // step back and listen
    yield* g.together(g.move(() => ({ ...g.home(), zoom: g.home().zoom * 1.12, y: g.home().y - 0.25 }), 3.4), (function* () {
      yield* g.wait(1.6);
      c.look = [cx + 1, cy + 1.2];
      yield* g.wait(1.4);
      g.ui.say(WORDS.visits[3][1]);
      c.look = null;
      c.mood = 'sad';
    })());
    yield* g.wait(1.7);
    c.mood = 'calm';
    yield* g.move(() => g.close(1), 1.5);
    // it keeps the feather
    yield* c.walk(0.36);
    c.look = [cx + 0.1, cy + 0.34];
    yield* g.wait(0.4);
    c.tilt = 0.35;
    yield* g.wait(0.25);
    g.items.list.feather.show = 0;
    c.m.wears.push(clothes.feather);
    s.rustle();
    c.tilt = 0;
    c.look = null;
    yield* g.wait(1.5);
  },

  // the rabbit's straw
  function* (g) {
    const c = g.critter, straw = g.items.list.straw, s = g.sound;
    const [cx, cy] = centreOf(0);
    g.ui.say(WORDS.visits[4][0]);
    g.tune(4);
    s.rustle();
    yield* g.tween(0.4, (k) => { c.lift = -0.03 * k; });
    yield* g.wait(0.6);
    for (const side of [1, -1, 1, -1]) {
      c.look = [cx + side, cy + 0.2];
      c.tilt = side * 0.16;
      s.rustle();
      straw.tip = side * 0.02;
      yield* g.wait(0.36);
    }
    c.look = null;
    c.tilt = 0;
    straw.tip = 0;
    c.happy = 1;
    c.sit = 1;
    yield* g.wait(0.8);
    yield* g.tween(0.8, (k) => { c.lift = -0.03 - 0.045 * k; });
    s.rustle();
    c.lids = 0;
    c.happy = 0;
    c.asleep = 1;
    c.m.wears.splice(1, 0, clothes.straws);
    yield* g.wait(0.6);
    s.snore();
    g.ui.say(WORDS.visits[4][1]);
    yield* g.wait(3);
    c.lift = 0;
  },

  // somebody in the goldfish bowl
  function* (g) {
    const c = g.critter, bowl = g.items.list.bowl, s = g.sound;
    const [cx, cy] = centreOf(3);
    const bx = cx + Math.sin(bowl.a) * FLOOR, by = cy + Math.cos(bowl.a) * FLOOR;
    const face = { where: 'behind', a: 0, draw: () => {
      const clip = { clipped: 1, clipA: [bx, by - 0.145, 0.126, 0], clipB: [bx, by - 0.145, 0.126, 0], clipT: [bx, by, 0, 0] };
      g.drawAnimalAt(bx + 0.012 - (c.x - (cx + 0.2)) * 0.3, by - 0.02 + (c.y - (cy + 0.29)) * 0.55, 0.62, { clip, alpha: face.a * 0.62, light: [0.72, 0.95, 1], flip: true });
    } };
    g.extras.push(face);
    yield* g.together(c.walk(0.62), g.tween(1, (k) => { face.a = k; }));
    c.look = [bx, by - 0.15];
    g.tune(5);
    yield* g.wait(0.9);
    s.ask();
    c.m.ear.v -= 8;
    g.ui.say(WORDS.visits[5][0]);
    yield* g.wait(1);
    for (const t of [0.24, -0.16, 0.2]) { c.tilt = t; yield* g.wait(0.5); }
    c.tilt = 0;
    s.chirp(1.1);
    yield* c.hop(3, 0.1);
    c.happy = 1;
    yield* g.wait(0.5);
    yield* c.walk(0.42);
    c.look = [bx, by - 0.12];
    c.sit = 1;
    yield* g.wait(0.9);
    g.ui.say(WORDS.visits[5][1]);
    c.lids = 0;
    c.happy = 0;
    c.asleep = 1;
    c.tilt = -0.1;
    yield* g.wait(1);
    s.snore();
    yield* g.wait(3.2);
  },
];

function* sunday(g) {
  const c = g.critter;
  dress(g, 6);
  c.place(LAMP);
  g.dayTo = 1;
  g.sound.wind(0.03, 400);
  yield* g.wait(0.6);
  g.ui.say(WORDS.sunday[0]);
  g.setPrice('$1', '$2');
  yield* g.wait(0.7);
  // it looks up and down the street. nobody
  for (const x of [-3, 4, -3]) { c.look = [x, 0.6]; yield* g.wait(0.85); }
  c.look = null;
  const chains = g.chains;
  yield* g.together(unscrew(g, [2, 1, 5, 8]), g.tween(1.2, (k) => { chains.forEach((l) => { l[2] = 1 - k; }); }));
  g.chains = [];
  g.dayTo = MOON;
  yield* g.wait(0.6);
  g.ui.say(WORDS.sunday[1]);
  yield* g.wait(2.6);
  g.ui.say('');
  yield* g.move(() => atTheSlot(g), 2.4);
  g.ui.say(WORDS.sunday[2]);
  c.look = null;
  yield* g.wait(2.4);
  for (let i = 0; i < 2; i++) {
    c.tilt = -0.08;
    g.sound.tap();
    yield* g.wait(0.1);
    c.tilt = 0;
    yield* g.wait(0.22);
  }
  yield* g.wait(0.8);
}

// the last window with its slot and price beside it
export function atTheSlot(g) {
  const { view } = g.scene;
  const [x, y] = centreOf(LAMP);
  if (view.tall) {
    // window and plate go above whatever is open in the panel
    const free = g.ui.slot.hidden ? view.h * 0.56 : Math.max(view.h * 0.3, (g.ui.slot.firstElementChild || g.ui.slot).getBoundingClientRect().top - 6);
    const zoom = Math.min(view.w / 1.32, (free - 10) / 1.37);
    return { x: x - 0.02, y: y - 0.5 + (view.h / 2 - 10) / zoom, zoom };
  }
  return { x: x + 0.62, y: y + 0.13, zoom: Math.min(view.h / 1.36, view.w / 2.6) };
}
export { pass, BODY, FLOOR };
