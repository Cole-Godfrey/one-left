// where it lives if somebody took it home
import { createGame } from './game.js';
import { dress } from './story.js';
import { unpacked } from './plan.js';
import { plate } from './paint.js';
import { centreOf } from './scene.js';
import { LAMP } from './wall.js';
import { TUNE, LAST_NOTE } from './sound.js';
import { niceDate } from './ui.js';

const saved = document.getElementById('pet')?.textContent.trim(); // filled in when it is saved as a file
const code = saved || location.hash.slice(1);
const pet = unpacked(code) || { name: 'misc.', by: '', on: '' };
const canvas = document.getElementById('wall');
const [X, Y] = centreOf(LAMP);

document.title = pet.name;
document.getElementById('since').textContent = pet.on ? `home since ${niceDate(pet.on)}, ${pet.on.slice(0, 4)}` : 'home';

await Promise.race([Promise.all([document.fonts.load('40px goudy'), document.fonts.load('40px hand')]), new Promise((r) => setTimeout(r, 2500))]);
const g = createGame(canvas, {}, { home: true });
window.oneLeft = g;
g.scene.label(LAMP, pet.name === 'misc.' ? plate('misc.', false) : plate(pet.name, false, true));
dress(g, 6);
g.snow = 0;
g.drums.handles[LAMP] = 1;
const { yarn, straw, tin, boots } = g.items.list;
Object.assign(yarn, { room: LAMP, show: 1, a: 0.6 });
Object.assign(straw, { room: LAMP, a: -0.05 });
tin.show = boots.show = 0;
// the duck's boots, they fit it quite well
g.extras.push({ where: 'over', draw: () => g.scene.picture(boots.back, X - 0.42, Y + 0.803, { light: g.scene.wallLight(0.12 * g.lampOn) }) });
g.critter.m.wears.splice(1, 1); // the loose straws are on the floor again

const fit = () => { g.scene.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.6e6 / (innerWidth * innerHeight)))); Object.assign(g.cam, g.scene.view.home); };
fit();
addEventListener('resize', fit);

// tap the glass to say hello, drag the ring to turn it
let down = null, touched = -99, tap = null;
const spot = (e) => { const [x, y] = g.toWall(e.clientX, e.clientY); return { x, y, sx: e.clientX, sy: e.clientY, at: g.time, r: Math.hypot(x - X, y - Y), angle: Math.atan2(y - Y, x - X) }; };
canvas.addEventListener('pointerdown', (e) => {
  g.sound.start();
  const p = spot(e);
  g.pointer = p;
  touched = g.time;
  down = { ...p, turning: p.r > 0.3 && p.r < 0.6 && g.drums.grab(LAMP, p.angle) };
  if (p.r < 0.38) tap = p;
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => { const p = spot(e); g.pointer = p; if (down?.turning) { g.drums.drag(p.angle); touched = g.time; if (Math.hypot(p.sx - down.sx, p.sy - down.sy) > 12) tap = null; } });
const up = () => { if (down?.turning) g.drums.release(); down = null; };
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);

function* life() {
  const c = g.critter, s = g.sound;
  let next = 3;
  for (;;) {
    yield;
    const hour = new Date().getHours();
    const night = hour >= 21 || hour < 7;
    const asleep = night && g.time - touched > 20;
    g.dayTo = night ? 0.12 : 0.85;
    g.lampTo = asleep ? 0.16 : 1;
    if (c.mode !== 'stand') continue;
    if (tap) {
      tap = null;
      const wasAsleep = c.asleep;
      Object.assign(c, { asleep: 0, sit: 0, lids: 1, happy: 0 });
      s.tap();
      yield* g.wait(wasAsleep ? 0.8 : 0.15);
      if (Math.random() < 0.35) { c.happy = 1; c.lids = 0; s.purr(); yield* g.wait(1.4); c.happy = 0; c.lids = 1; } else { yield* c.hop(1 + (Math.random() < 0.3), 0.09); s.chirp(0.9 + Math.random() * 0.3); }
      next = g.time + 4;
      continue;
    }
    if (asleep) {
      if (!c.asleep) { c.look = null; c.want = -0.05; Object.assign(c, { asleep: 1, sit: 1, lids: 0 }); next = g.time + 4; }
      if (g.time > next) { s.snore(); next = g.time + 7 + Math.random() * 5; }
      continue;
    }
    if (c.asleep) Object.assign(c, { asleep: 0, sit: 0, lids: 1 });
    const p = g.pointer;
    if (p && g.time - p.at < 3) c.look = [p.x, p.y];
    else if (g.time > next) {
      next = g.time + 2.5 + Math.random() * 5;
      const what = Math.random();
      c.sit = 0;
      if (what < 0.3) { c.want = (Math.random() - 0.5) * 1; c.look = null; }
      else if (what < 0.5) c.look = [X + (Math.random() - 0.5) * 3, Y - Math.random()];
      else if (what < 0.65) { c.sit = 1; c.look = null; }
      else if (what < 0.85 && c.a < yarn.a) { c.look = () => [X + Math.sin(yarn.a) * 0.26, Y + Math.cos(yarn.a) * 0.26]; c.want = Math.min(0.45, yarn.a - 0.42); yield* g.wait(0.7); c.tilt = 0.2; yarn.v += 2.6; s.hop(); yield* g.wait(0.3); c.tilt = 0; }
      else { c.look = null; yield* c.hop(1, 0.07); }
    } else if (!p || g.time - p.at > 3) { if (Array.isArray(c.look) && c.look[1] > Y) c.look = null; }
  }
}
g.run(life());

document.getElementById('music').onclick = () => { g.sound.start(); g.sound.play([...TUNE.flat(), ...LAST_NOTE], { beat: 0.6, level: 0.16, chords: true }); touched = g.time; };

// the saved version is one file with everything inside. it is built by build-keep.mjs
const save = document.getElementById('save');
if (saved) save.remove();
else save.onclick = async () => {
  const page = (await (await fetch('keep.html')).text()).replace('<!--pet-->', code);
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([page], { type: 'text/html' })), download: `${pet.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'home'}.html` });
  a.click();
};

let last = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  g.update(Math.max(0.001, Math.min(0.05, (now - last) / 1000)));
  last = now;
  g.draw();
});
document.addEventListener('visibilitychange', () => { g.sound.pause(document.hidden); last = performance.now(); });
