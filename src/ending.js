// sunday night: the window either stays shut, or somebody has opened it
import { LAST_NOTE, TUNE } from './sound.js';
import { coin as coinPicture, openedTag } from './items.js';
import { canvas, dice, plate } from './paint.js';
import { centreOf } from './scene.js';
import { howLong, niceDate, shortDate } from './ui.js';
import { packed, payLink, clean } from './plan.js';
import { SITE, HERE, framed } from './site.js';
import { atTheSlot } from './story.js';
import { LAMP } from './wall.js';

const [WX, WY] = centreOf(LAMP);
const LEDGE = 2.118;

export function* ending(g, door, skipped) {
  if (!door.now.open) yield* shut(g, door, skipped);
  yield* opens(g, door.now);
}

// it sits there and keeps you company. leaves when the door has been opened
function* shut(g, door, skipped) {
  const c = g.critter;
  g.canHurry = false;
  g.sound.play(TUNE.flat(), { beat: 0.62, level: 0.1 });
  g.ui.say('');
  askForADollar(g, door.now, skipped);
  let tapped = g.tapped, blink = 0;
  for (;;) {
    const dt = yield;
    blink += dt;
    // make room when the form is open on a phone
    const to = atTheSlot(g), k = 1 - Math.exp(-5 * dt);
    for (const v of ['x', 'y', 'zoom']) g.cam[v] += (to[v] - g.cam[v]) * k;
    g.slotGlow = 0.32 + 0.24 * Math.sin(blink * 2.2);
    const p = g.pointer;
    c.look = p && g.time - p.at < 2.5 ? [p.x, p.y] : null;
    if (p?.down) c.want = Math.max(-0.75, Math.min(0.75, (p.x - WX) * 2.2));
    else c.want += (0 - c.want) * dt * 0.8;
    if (g.tapped !== tapped) {
      tapped = g.tapped;
      const d = tapped.x === undefined ? 0 : Math.hypot(tapped.x - WX, tapped.y - WY);
      if (d < 0.42 && c.mode === 'stand') {
        g.sound.tap();
        yield* g.wait(0.18);
        yield* c.hop(1, 0.08);
        if (Math.random() < 0.4) { c.happy = 1; c.lids = 0; g.sound.purr(); yield* g.wait(1); c.lids = 1; c.happy = 0; } else g.sound.chirp(0.9 + Math.random() * 0.3);
      }
    }
    if (door.now.open) break;
  }
  g.ui.closePanel();
  yield* g.wait(0.6);
}

function askForADollar(g, door, skipped) {
  const { ui } = g;
  const { el } = ui;
  const waiting = door.since ? ` it has been waiting for ${howLong(door.since)}.` : '';

  const fromMonday = () => el('button', { className: 'plain', textContent: 'play from monday', onclick: () => location.assign(location.pathname) });
  const pitch = skipped ? [
    'everyone else has been sold. nobody knows what this one is, and the shop closes tonight.',
    `the window takes a dollar, ${door.price} with card fees, and it opens once. whoever opens it names the animal and picks the ending that everyone will see.`,
  ] : [
    `it takes a dollar. with card fees that’s ${door.price}.`,
    'this window opens once. whoever opens it names the animal, and decides if it goes home with them or goes free. everyone who plays after that will see what happened.',
  ];
  const first = () => ui.panel(
    ...pitch.map((textContent) => el('p', { textContent })),
    el('div', { className: 'row' },
      door.pay ? el('button', { className: 'plate', onclick: choose }, 'open the window ', el('b', { textContent: door.price })) : el('span', { className: 'small', textContent: 'the slot isn’t taking coins yet. come back soon.' }),
      skipped ? fromMonday() : el('button', { className: 'plain', textContent: 'not me', onclick: notMe })),
    el('p', { className: 'small', textContent: `nobody has opened it yet.${waiting}` }),
  );

  function notMe() {
    // on computers the share menu is slow and easy to miss
    const menu = navigator.share && matchMedia('(pointer: coarse)').matches;
    const share = el('button', { className: 'plate', textContent: menu ? 'tell somebody' : 'copy the link' });
    share.onclick = async () => {
      const url = SITE;
      try {
        if (menu) await navigator.share({ title: 'one left', text: 'the last window costs $1 and only opens once, for everyone. it’s still shut.', url });
        else { await navigator.clipboard.writeText(url); share.textContent = 'copied'; }
      } catch { /* closed the share sheet */ }
    };
    ui.panel(
      el('p', { textContent: 'that’s all right. it’s warm in there, and you can stay as long as you like. it likes it when you tap on the glass.' }),
      el('p', { textContent: 'maybe you know somebody who would.' }),
      el('div', { className: 'row' }, share, fromMonday(), el('button', { className: 'plain', textContent: 'back', onclick: first })),
    );
  }

  function choose() {
    ui.panel(planForm(ui, {
      go: ['put in ', el('b', { textContent: door.price })],
      small: 'you pay on stripe’s page and come straight back. if somebody else gets there first, you don’t pay. the money goes to cole godfrey, who put this online.',
      back: first,
      done(plan) {
        if (!HERE && !framed) {
          try { localStorage.setItem('one-left-plan', JSON.stringify(plan)); } catch { /* asked again afterwards */ }
          location.href = payLink(door, plan);
          return;
        }
        // stripe comes back to our own site, so that is where the choice has to be kept
        open(`${SITE}?pay#${packed(plan)}`, '_blank');
        ui.panel(el('p', { textContent: 'stripe’s page is open in another tab. it brings you to the game when you’ve paid.' }), el('div', { className: 'row' }, el('button', { className: 'plain', textContent: 'back', onclick: first })));
      },
    }));
  }
  first();
}

// what happens to it, and the two names
export function planForm(ui, { go, small, back, done }) {
  const { el } = ui;
  const pick = (value, text, more, checked) => el('label', { className: 'pick' }, el('input', { type: 'radio', name: 'how', value, checked }), el('span', {}, text, el('small', { textContent: more })));
  const name = el('input', { maxLength: 20, placeholder: 'misc.', autocomplete: 'off', spellcheck: false });
  const by = el('input', { maxLength: 24, placeholder: 'if you like', autocomplete: 'off', spellcheck: false });
  const form = el('form', {},
    el('fieldset', {}, el('legend', { textContent: 'what happens to it?' }), pick('home', 'it comes home with me', 'it gets its own page with a music box, yours to keep', true), pick('free', 'it goes free', 'it walks off into the snow to find the others')),
    el('label', { className: 'field' }, 'its name', name),
    el('label', { className: 'field' }, 'your name, for the tag', by),
    el('div', { className: 'row' }, el('button', { className: 'plate' }, ...go), back ? el('button', { className: 'plain', type: 'button', textContent: 'back', onclick: back }) : ''),
    small ? el('p', { className: 'small', textContent: small }) : '',
  );
  form.onsubmit = (e) => {
    e.preventDefault();
    done({ how: form.elements.how.value, name: clean(name.value, 20) || 'misc.', by: clean(by.value, 24) });
  };
  return form;
}

// two cupped mittens. the back half is drawn behind the animal, the front half over its feet
let mittens;
function cupped() {
  if (mittens) return mittens;
  const w = 1.5, h = 1.5, S = 460, mid = w / 2, rim = 0.42;
  const both = (g, half) => { half(g); g.translate(w, 0); g.scale(-1, 1); half(g); };
  const wool = (g, fill, path, { shade = [0.1, 0.4], from = 0.1, to = 1 } = {}) => {
    g.save();
    g.beginPath();
    path();
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.clip();
    g.lineWidth = 0.0065;
    for (let y = 0; y < h; y += 0.03) {
      for (let x = 0; x < w; x += 0.034) {
        g.strokeStyle = 'rgba(70,44,24,.26)';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.017, y + 0.022); g.lineTo(x + 0.034, y); g.stroke();
        g.strokeStyle = 'rgba(255,250,235,.16)';
        g.beginPath(); g.moveTo(x, y + 0.01); g.lineTo(x + 0.017, y + 0.032); g.lineTo(x + 0.034, y + 0.01); g.stroke();
      }
    }
    const s = g.createLinearGradient(0, from, 0, to);
    s.addColorStop(0, `rgba(255,246,226,${shade[0]})`);
    s.addColorStop(0.35, 'rgba(60,40,40,0)');
    s.addColorStop(1, `rgba(24,16,34,${shade[1]})`);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.restore();
  };
  const back = canvas(w * S, h * S, (g) => {
    g.scale(S, S);
    // inside of the bowl, and the thumbs
    wool(g, '#a58c68', () => { g.moveTo(mid - 0.34, rim - 0.02); g.bezierCurveTo(mid - 0.2, rim - 0.1, mid + 0.2, rim - 0.1, mid + 0.34, rim - 0.02); g.lineTo(mid + 0.24, rim + 0.2); g.lineTo(mid - 0.24, rim + 0.2); }, { shade: [0, 0.75], from: rim - 0.1, to: rim + 0.12 });
    both(g, () => wool(g, '#cdb68c', () => { g.moveTo(mid - 0.42, rim + 0.06); g.bezierCurveTo(mid - 0.47, rim - 0.08, mid - 0.44, rim - 0.2, mid - 0.36, rim - 0.2); g.bezierCurveTo(mid - 0.27, rim - 0.2, mid - 0.27, rim - 0.06, mid - 0.3, rim + 0.08); }, { from: rim - 0.2, to: rim + 0.2 }));
  });
  const front = canvas(w * S, h * S, (g) => {
    g.scale(S, S);
    both(g, () => {
      // coat sleeve, cuff, mitten
      wool(g, '#3d4a63', () => { g.moveTo(mid - 0.4, 0.98); g.bezierCurveTo(mid - 0.46, 1.15, mid - 0.56, 1.35, mid - 0.62, 1.5); g.lineTo(mid - 0.2, 1.5); g.bezierCurveTo(mid - 0.15, 1.3, mid - 0.1, 1.12, mid - 0.09, 0.98); }, { shade: [0.02, 0.5], from: 0.95, to: 1.5 });
      wool(g, '#d8c39a', () => {
        g.moveTo(mid - 0.004, rim + 0.075);
        g.bezierCurveTo(mid - 0.1, rim + 0.075, mid - 0.26, rim + 0.045, mid - 0.36, rim - 0.03);
        g.bezierCurveTo(mid - 0.43, rim - 0.07, mid - 0.5, rim - 0.01, mid - 0.48, rim + 0.1);
        g.bezierCurveTo(mid - 0.46, rim + 0.3, mid - 0.4, rim + 0.4, mid - 0.37, rim + 0.5);
        g.lineTo(mid - 0.1, rim + 0.5);
        g.bezierCurveTo(mid - 0.05, rim + 0.38, mid - 0.004, rim + 0.3, mid - 0.004, rim + 0.075);
      }, { from: rim - 0.05, to: rim + 0.6 });
      // a row of little hearts round the back of the hand
      g.fillStyle = '#b0402f';
      for (let i = 0; i < 4; i++) {
        const x = mid - 0.075 - i * 0.092, y = rim + 0.2 - i * i * 0.006;
        g.save();
        g.translate(x, y);
        g.rotate(0.06 * i);
        for (const [dx, dy] of [[-1, 0], [1, 0], [-1.5, 0.8], [-0.5, 0.8], [0.5, 0.8], [1.5, 0.8], [-1, 1.6], [0, 1.6], [1, 1.6], [-0.5, 2.4], [0.5, 2.4], [0, 3.2]]) g.fillRect(dx * 0.0135 - 0.0066, dy * 0.0125, 0.0132, 0.0122);
        g.restore();
      }
      // ribbed cuff
      g.save();
      g.beginPath();
      g.roundRect(mid - 0.42, rim + 0.47, 0.35, 0.15, 0.05);
      g.fillStyle = '#b0402f';
      g.fill();
      g.clip();
      for (let x = mid - 0.44; x < mid; x += 0.024) {
        g.fillStyle = 'rgba(40,8,10,.34)';
        g.fillRect(x, 0.8, 0.008, 0.4);
        g.fillStyle = 'rgba(255,200,170,.13)';
        g.fillRect(x + 0.01, 0.8, 0.007, 0.4);
      }
      const s = g.createLinearGradient(0, rim + 0.47, 0, rim + 0.62);
      s.addColorStop(0, 'rgba(20,8,20,.36)');
      s.addColorStop(0.4, 'rgba(20,8,20,0)');
      s.addColorStop(1, 'rgba(20,8,20,.4)');
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
      g.restore();
    });
  });
  // `foot` is where the animal's feet go
  const foot = (rim + 0.1) / h;
  mittens = { back: { w, h, foot, image: back }, front: { w, h, foot, image: front } };
  return mittens;
}

let dot, print;
const puffs = (g, x, y, n = 14) => {
  dot ||= { w: 0.05, h: 0.05, foot: 0.5, image: canvas(32, 32, (k) => { const f = k.createRadialGradient(16, 16, 0, 16, 16, 15); f.addColorStop(0, '#fff'); f.addColorStop(0.5, 'rgba(240,247,255,.8)'); f.addColorStop(1, 'rgba(240,247,255,0)'); k.fillStyle = f; k.fillRect(0, 0, 32, 32); }) };
  const r = dice(Math.round(x * 1000) + n);
  const bits = Array.from({ length: n }, () => ({ x, y, vx: (r() - 0.5) * 1.1, vy: -0.25 - r() * 0.75, s: 0.7 + r() * 1.5 }));
  const e = { where: 'over', t: 0, draw: () => bits.forEach((b) => g.scene.picture(dot, b.x + b.vx * e.t, b.y + b.vy * e.t + 1.6 * e.t * e.t, { scale: b.s, alpha: Math.max(0, 1 - e.t * 1.5), light: [0.85, 0.92, 1] })) };
  g.extras.push(e);
  return (function* () { for (e.t = 0; e.t < 0.7;) e.t += yield; g.extras.splice(g.extras.indexOf(e), 1); })();
};
const footprint = (g, x) => {
  print ||= { w: 0.09, h: 0.03, foot: 0.5, image: canvas(90, 30, (k) => { k.fillStyle = 'rgba(70,96,134,.85)'; k.beginPath(); k.ellipse(45, 15, 38, 10, 0, 0, 7); k.fill(); }) };
  g.extras.unshift({ where: 'over', keep: true, draw: () => g.scene.picture(print, x, LEDGE - 0.012, { light: [0.8, 0.9, 1] }) });
};

// the end. somebody put in a dollar
export function* opens(g, door) {
  const c = g.critter, m = c.m, s = g.sound, { view } = g.scene;
  const name = door.name && door.name !== 'misc.' ? door.name : '';
  g.canHurry = false;
  g.slotGlow = 0.2;
  yield* g.move(() => atTheSlot(g), 0.8);
  c.look = null;
  c.want = 0;
  g.ui.say(door.mine ? 'you put in a dollar.' : `on ${niceDate(door.on)}, somebody put in a dollar.`);
  yield* g.wait(1.4);

  // the coin
  const penny = coinPicture();
  const flying = { where: 'over', x: WX + 0.9, y: WY + 1.1, turn: 0, a: 1, draw: () => g.scene.picture(penny, flying.x, flying.y, { scale: 1, alpha: flying.a, spin: flying.turn, light: [1, 0.95, 0.85] }) };
  g.extras.push(flying);
  c.look = () => [flying.x, flying.y];
  const slot = [WX + 0.42, WY + 0.575];
  yield* g.tween(1.1, (k, t) => { flying.x = WX + 0.9 + (slot[0] - WX - 0.9) * k; flying.y = WY + 1.1 + (slot[1] - WY - 1.1) * k - Math.sin(Math.PI * t) * 0.12; flying.turn = (1 - k) * 5; });
  yield* g.wait(0.25);
  s.coin();
  yield* g.tween(0.2, (k) => { flying.a = 1 - k; flying.y = slot[1] + 0.02 * k; });
  g.extras.splice(g.extras.indexOf(flying), 1);
  g.slotGlow = 0;
  c.look = [WX + 0.42, WY + 0.6];
  c.mood = 'keen';
  yield* g.wait(1.5);
  g.ui.say('');
  s.unlock();
  yield* g.tween(0.12, (k) => { g.swing = 0.12 * k; });
  yield* c.hop(1, 0.12);
  c.look = null;
  yield* g.wait(0.5);
  yield* g.tween(1.3, (k) => { g.swing = 0.12 + 1.18 * k; });
  s.wind(0.07, 480);
  yield* g.wait(0.9);
  c.tilt = 0.14;
  s.ask();
  yield* g.wait(1);
  c.tilt = 0;

  // up on the rim, then down into the snow
  c.mode = 'scripted';
  yield* c.crouch(0.18, 0.28);
  g.outside = { size: 1, lit: 1 };
  s.hop();
  yield* c.arc([WX + 0.02, WY + 0.4], 0.16, 0.42, { roll: 0, turn: 0 });
  yield* c.land();
  const low = () => (view.tall ? { x: 0.72, y: 1.92, zoom: view.w / 1.75 } : { x: 0.75, y: 1.62, zoom: view.h / 1.95 });
  yield* g.together(g.move(low, 1.9), g.tween(1.9, () => { m.turn += (0 - m.turn) * 0.05; m.lookY += (0.8 - m.lookY) * 0.05; m.lids = 1; }));
  yield* g.wait(0.5);
  yield* c.crouch(0.2, 0.3);
  s.hop();
  yield* g.together(c.arc([WX - 0.12, LEDGE], 0.2, 0.55, { roll: 0, turn: 0 }), g.tween(0.55, (k) => { g.outside.size = 1 + 0.45 * k; g.outside.lit = 1 - 0.3 * k; }));
  s.play(LAST_NOTE, { level: 0.2, chords: true });
  yield* g.together(c.land(), puffs(g, WX - 0.12, LEDGE));
  const stay = function* (seconds, lx, ly, turn = 0) { yield* g.tween(seconds, () => { m.lookX += (lx - m.lookX) * 0.14; m.lookY += (ly - m.lookY) * 0.14; m.turn += (turn - m.turn) * 0.1; m.tall = 1 + Math.sin(g.time * 2.4) * 0.016; m.lids += (1 - m.lids) * 0.2; m.stride *= 0.9; }); };
  yield* stay(0.8, 0, -0.9);
  g.ui.say('it had only ever seen snow through the glass.');
  yield* stay(1.6, 0.5, -1);
  yield* stay(1.2, -0.5, -0.9);
  yield* stay(1.4, 0, 0);
  g.ui.say('');
  const song = [...TUNE.flat(), ...LAST_NOTE];
  const songEnds = g.time + 1 + s.play(song, { beat: 0.5, level: 0.15, chords: true });

  if (door.how === 'free') yield* goesFree(g, stay, name);
  else yield* goesHome(g, stay, name, door);

  g.outside = null;
  c.place(LAMP);
  c.room = LAMP;
  g.gone = true;
  g.ui.say('');
  // the label gets its name, and then it is crossed out like the others
  yield* g.move(() => { const to = g.close(LAMP, 0.86); return view.tall ? { ...to, x: to.x - 0.07, zoom: Math.min(to.zoom, view.w / 1.26) } : to; }, 1.6); // with the tag beside it
  const write = (sold, old) => { g.scene.label(LAMP, old ? plate('misc.', sold) : plate(name, sold, true)); s.rustle(); };
  if (name) { write(false); yield* g.wait(1.3); }
  write(true, !name);
  yield* g.wait(0.7);
  g.tag.now = openedTag(door.by, shortDate(door.on));
  g.tag.v += 6;
  s.tick();
  yield* g.wait(1.5);
  s.tick();
  g.lampTo = 0;
  // leave room for the last words
  yield* g.move(() => (view.tall ? { ...g.home(), y: g.home().y + 0.22 } : { ...g.home(), x: 0.95 }), 3);
  yield* g.wait(0.6);
  g.ui.say('none left.');
  yield* g.until(() => g.time > songEnds);
  yield* g.wait(1);
  g.ui.say('');
  g.finished(door);
}

function* goesHome(g, stay, name, door) {
  const c = g.critter, m = c.m;
  // your hands
  const x = c.x + 0.7, up = LEDGE + 0.03, down = up + 1.75;
  const hands = { y: down };
  const layer = (where, part) => g.extras.push({ where, draw: () => g.scene.picture(cupped()[part], x, hands.y, { light: [0.86, 0.9, 1] }) });
  layer('glass', 'back');
  layer('over', 'front');
  // on a phone the view has to follow
  const { cam } = g, tall = g.scene.view.tall;
  const beside = () => (tall ? { x: x - 0.4, y: cam.y, zoom: g.scene.view.w / 1.95 } : { ...cam });
  yield* g.together(g.move(beside, 1.6), g.tween(1.7, (k) => { hands.y = down + (up - down) * k; }), stay(1.7, 0.75, 0.75, 0.6));
  yield* stay(1, 0.85, 0.5, 0.8);
  // it looks at you, to be sure
  yield* stay(1.3, 0, -0.1, 0);
  g.sound.ask();
  yield* g.tween(0.5, (k) => { m.roll = 0.14 * k; });
  yield* g.wait(0.5);
  yield* g.tween(0.3, (k) => { m.roll = 0.14 * (1 - k); });
  yield* stay(0.5, 0.7, 0.3, 0.7);
  yield* c.crouch(0.18, 0.26);
  g.sound.hop();
  yield* c.arc([x, hands.y], 0.27, 0.6, { roll: 0, turn: 0 });
  g.sound.rustle();
  yield* g.together(c.land(), g.tween(0.36, (k, t) => { hands.y = up + Math.sin(Math.PI * t) * 0.05; c.y = hands.y; }));
  g.sound.purr();
  g.ui.say(door.mine ? `${name || 'it'} is coming home with you.` : `${name || 'it'} went home with ${door.by || 'them'}.`);
  const content = () => { m.smile += (1 - m.smile) * 0.1; m.lids += (0 - m.lids) * 0.1; m.turn *= 0.9; m.lookX *= 0.9; m.stride *= 0.8; m.tall += (0.93 - m.tall) * 0.06; };
  yield* g.tween(1.6, content);
  g.sound.purr();
  yield* g.tween(1.2, content);
  yield* g.tween(3, (k) => { content(); hands.y = up + (down - up) * k; c.y = hands.y; });
}

function* goesFree(g, stay, name) {
  const c = g.critter, m = c.m;
  const half = g.scene.view.w / g.cam.zoom / 2;
  g.ui.say(`${name || 'it'} went to find the others.`);
  const walkTo = function* (x, seconds) {
    const from = c.x;
    let feet = 0;
    yield* g.tween(seconds, (k) => {
      c.x = from + (x - from) * k;
      m.turn += (1 - m.turn) * 0.12;
      m.lookX += (0.6 - m.lookX) * 0.1;
      m.stride += ((k > 0.02 && k < 0.97 ? 0.9 : 0) - m.stride) * 0.2;
      m.step = (c.x - from) * 15;
      const f = Math.floor((c.x - from) / 0.1);
      if (f > feet) { feet = f; footprint(g, c.x - 0.03); g.sound.step(); }
    });
    m.stride = 0;
  };
  yield* walkTo(c.x + half * 0.5, 2);
  yield* stay(0.7, 0.6, 0, 0.8);
  // one look back
  yield* stay(1.7, -0.7, -0.3, -0.7);
  yield* stay(1.3, 0, 0, 0);
  g.sound.chirp(1.05);
  yield* g.wait(0.7);
  yield* walkTo(g.cam.x + half + 0.4, 1.9);
}
