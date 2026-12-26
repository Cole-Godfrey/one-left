import { createGame } from './game.js';
import { listen } from './input.js';
import { createUi, fillAbout, niceDate } from './ui.js';
import { packed, unpacked, payLink } from './plan.js';
import { story, wake, dress, atTheSlot } from './story.js';
import { ending, opens, planForm } from './ending.js';
import { HERE, framed } from './site.js';
import { NIGHTS } from './nights.js';
import { LAMP } from './wall.js';
import { centreOf } from './scene.js';

const canvas = document.getElementById('wall');
const ui = createUi();
const store = {
  get(k) { try { return localStorage.getItem(`one-left-${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`one-left-${k}`, v); } catch { /* private window */ } },
};

// has somebody opened the window yet?
const door = { now: { open: false, price: '$1.40', fee: '40 cents', pay: null, since: null } };
async function askDoor() {
  try {
    const r = await fetch(`${HERE}door.json?${Math.floor(Date.now() / 20000)}`, { cache: 'no-store' });
    if (r.ok) door.now = { ...await r.json(), mine: door.now.mine };
  } catch { /* offline, keep what we have */ }
}

await Promise.all([
  askDoor(),
  Promise.race([Promise.all([document.fonts.load('40px goudy'), document.fonts.load('40px hand')]), new Promise((r) => setTimeout(r, 2500))]),
]);

const asked = new URLSearchParams(location.search);
// sent on by a copy of the game on another site
if (asked.has('pay')) {
  const plan = unpacked(location.hash.slice(1));
  if (plan && door.now.pay && !door.now.open) {
    store.set('plan', JSON.stringify(plan));
    location.replace(payLink(door.now, plan));
    await new Promise(() => {});
  }
  history.replaceState(null, '', location.pathname);
}

const g = createGame(canvas, ui);
if (!g) {
  document.body.append(ui.el('p', { className: 'sorry', textContent: 'this game needs webgl 2, which this browser doesn’t have or has turned off.' }));
  throw new Error('no webgl2');
}
window.oneLeft = g;
g.scene.resize(innerWidth, innerHeight, 1);

g.quality = 1;
function fit() {
  // sharp on phones, but not more pixels than a laptop can fill
  const most = Math.sqrt(3.6e6 / (innerWidth * innerHeight));
  g.scene.resize(innerWidth, innerHeight, Math.max(0.75, Math.min(devicePixelRatio || 1, 2, most) * g.quality));
  const v = view?.();
  if (v) Object.assign(g.cam, v);
}

// the title: its window, with the words beside it or below
let view = () => {
  const { w, h, tall } = g.scene.view;
  const [x, y] = centreOf(LAMP);
  if (tall) {
    // window above, with its plate and price tag just clear of the title
    const free = ui.intro.getBoundingClientRect().top - 8;
    const zoom = Math.min(w * 0.88, free / 1.36);
    const mid = free - 0.82 * zoom;
    return { x, y: y + (h / 2 - mid) / zoom, zoom };
  }
  const zoom = Math.min((h * 0.74) / 0.95, (w * 0.4) / 0.95);
  return { x: x + ((0.5 - 0.31) * w) / zoom, y: y + 0.03, zoom };
};

let resizing;
addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(fit, 120); });
listen(canvas, g);
fillAbout(ui, door.now);
ui.mute = () => ui.showMute(g.sound.toggle());
ui.showMute(g.sound.muted);

g.saved = (n) => store.set('night', n);
const again = () => ui.el('button', { className: 'plain', textContent: 'play again', onclick: () => location.assign(location.pathname) });
g.finished = (d) => {
  store.set('night', 0);
  const { el } = ui;
  const name = d.name && d.name !== 'misc.' ? d.name : 'it';
  if (!d.mine) {
    ui.panel(
      el('p', { textContent: `${name} left on ${niceDate(d.on)}${d.by ? `. ${d.by} opened the window` : ''}.` }),
      el('p', { textContent: 'the next game is about a man who’s three pixels tall and hasn’t got any clothes.' }),
      el('div', { className: 'row' }, el('button', { className: 'plain', textContent: 'play a dollar short', onclick: () => window.open('https://cole-godfrey.github.io/a-dollar-short/', framed ? '_blank' : '_self') }), again()),
    );
    return;
  }
  const kept = d.how === 'home';
  ui.panel(
    el('p', { textContent: 'thank you.' }),
    el('p', { textContent: 'you opened it for everyone. give it a few hours and they’ll all see what you chose.' }),
    kept ? el('p', { textContent: `${name} has a page of its own now. keep the link, or save it as a file. it works offline.` }) : '',
    el('div', { className: 'row' },
      kept ? el('a', { className: 'plate', href: `${HERE}home.html#${packed(d)}`, target: framed ? '_blank' : '', textContent: `visit ${name}` }) : '',
      again()),
  );
};

function begin(from) {
  g.sound.start();
  ui.intro.classList.add('gone');
  setTimeout(() => { ui.intro.hidden = true; }, 600);
  view = null;
  g.canHurry = true;
  canvas.focus({ preventScroll: true });
  const end = (game) => ending(game, door);
  g.run((function* () {
    if (from === 0) yield* wake(g);
    else { g.lampTo = 1; yield* g.move(g.home, 1.6); }
    yield* story(g, from, end);
  })());
}

// sunday evening, the way the week leaves it
function lastEvening() {
  dress(g, 6);
  g.setNight(5);
  g.drums.set(NIGHTS[5].turns);
  g.drums.handles.fill(0);
  g.chains = [];
  g.setPrice('$1', '$2');
  g.setMarks(13);
  g.lampOn = g.lampTo = 1;
}

// straight to the last window
function skip() {
  g.sound.start();
  ui.intro.classList.add('gone');
  setTimeout(() => { ui.intro.hidden = true; }, 600);
  view = null;
  canvas.focus({ preventScroll: true });
  g.run((function* () {
    g.dimTo = 1;
    yield* g.wait(0.8);
    lastEvening();
    Object.assign(g.cam, atTheSlot(g));
    g.dimTo = 0;
    yield* ending(g, door, true);
  })());
}

function intro() {
  const d = door.now;
  g.lampOn = g.lampTo = 0.55;
  g.dimTo = 0;
  g.setNight(0);
  g.drums.set(NIGHTS[0].turns);
  const deal = ui.intro.querySelector('.deal');
  deal.textContent = d.open
    ? `the last window cost a dollar and could only be opened once. somebody did it on ${niceDate(d.on)}.`
    : 'at the end there’s a window that costs a dollar. it can only be opened once, by one person, for everyone.';
  const night = Math.min(6, +(store.get('night') || 0));
  const again = document.getElementById('again');
  document.getElementById('play').onclick = () => begin(0);
  dress(g, night);
  again.textContent = night > 0 ? `carry on from ${night < 6 ? NIGHTS[night].day : 'sunday'}` : 'skip to the last window';
  again.onclick = () => (night > 0 ? begin(night) : skip());
  const mine = store.get('mine');
  if (mine && unpacked(mine)?.how === 'home') again.after(ui.el('a', { href: `${HERE}home.html#${mine}`, target: framed ? '_blank' : '', textContent: `visit ${unpacked(mine).name}` }));
  fit();
  g.run((function* () {
    const c = g.critter;
    c.m.nextBlink = 1.4;
    for (;;) { yield; const p = g.pointer; c.look = p && g.time - p.at < 4 ? [p.x, p.y] : null; }
  })());
}

// back from the payment page
if (asked.has('thanks')) {
  history.replaceState(null, '', location.pathname);
  view = null;
  fit();
  lastEvening();
  g.dimTo = 0;
  ui.intro.hidden = true;
  const open = (plan) => {
    const all = { ...plan, on: new Date().toISOString().slice(0, 10) };
    store.set('mine', packed(all));
    g.sound.start();
    ui.closePanel();
    g.run(opens(g, { ...all, open: true, mine: true }));
  };
  let plan = null;
  try { plan = JSON.parse(store.get('plan')); } catch { /* asked again below */ }
  const thanks = ui.el('p', { textContent: 'thank you. it’s waiting for you.' });
  // a different browser came back than the one that left
  if (!plan) ui.panel(thanks, planForm(ui, { go: ['open the window'], done: open }));
  else ui.panel(thanks, ui.el('div', { className: 'row' }, ui.el('button', { className: 'plate', textContent: 'open the window', onclick: () => open(plan) })));
  Object.assign(g.cam, atTheSlot(g));
} else intro();

setInterval(() => { if (!document.hidden && !door.now.open) askDoor(); }, 45000);

let last = performance.now(), pace = 16, frames = 0, before = 0, settled = false;
// draws fewer pixels if this device can't keep up. phones that save battery run at 30 a second
// whatever you do, so if it didn't help it goes back
function keepUp(ms) {
  if (settled || ms > 200) return;
  frames++;
  pace += (ms - pace) * 0.04;
  if (frames < 90 || pace < 27) return;
  frames = 0;
  if (before && pace > before * 0.88) { g.quality /= 0.78; settled = true; } else { before = pace; g.quality *= 0.78; settled = g.quality < 0.5; }
  fit();
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  keepUp(now - last);
  last = now;
  g.update(Math.max(dt, 0.001));
  g.draw();
}
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { g.sound.pause(document.hidden); last = performance.now(); });
