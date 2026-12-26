// the last one. nobody knew what it was, so the label says misc.
// one unit here is half its body width. it stands on 0,0 and up is negative.
import { dice } from './paint.js';

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rgb = (a, b, t, alpha = 1) => `rgba(${mix(a[0], b[0], t) | 0},${mix(a[1], b[1], t) | 0},${mix(a[2], b[2], t) | 0},${alpha})`;

const FUR_DARK = [13, 15, 24], FUR_LIT = [35, 27, 32];
const HAIR_DARK = [24, 29, 44], HAIR_LIT = [84, 62, 60];
const EYE_DARK = [150, 172, 205], EYE_LIT = [255, 242, 214];
const FOOT_DARK = [66, 50, 58], FOOT_LIT = [240, 128, 48];

const r = dice(9);
const HAIRS = Array.from({ length: 170 }, (_, i) => {
  const a = (i / 170) * Math.PI * 2 + (r() - 0.5) * 0.08;
  const under = Math.max(0, Math.sin(a)); // short underneath, so the feet show
  return { a, l: (0.1 + r() * r() * 0.2) * (1 - under * 0.45), lean: (r() - 0.5) * 1.1, w: 0.045 + r() * 0.035 };
});
const STROKES = Array.from({ length: 110 }, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 0.9; return { x: Math.cos(a) * d, y: Math.sin(a) * d, l: 0.1 + r() * 0.16, lean: (r() - 0.5) * 0.7 }; });

export function createAnimal() {
  return {
    turn: 0,          // -1 looks left, 1 looks right, 0 looks at you
    lookX: 0, lookY: 0,
    roll: 0,          // whole body turned, for falling about
    tall: 1,          // squash and stretch
    step: 0, stride: 0,
    air: 0,           // feet dangle
    lids: 1,          // 1 open, 0 shut
    smile: 0,         // shut eyes curve up when happy
    worry: 0,
    wide: 0,          // big pupils
    mouth: 0,
    puff: 0, shiver: 0,
    lit: 1, sideX: 0, sideY: -1, // light, and where it comes from
    ear: { a: 0, v: 0, tip: 0, tv: 0 },
    cat: { a: 0, v: 0 },
    tail: { a: 0, v: 0, b: 0, bv: 0 },
    wears: [],
    nextBlink: 2, blink: 0,
  };
}

// springs for the bits that trail behind. ax, ay is how hard the body is being moved
export function settle(m, dt, ax, ay, time) {
  const spring = (o, p, v, to, k, d, push) => {
    o[v] += (-(o[p] - to) * k - o[v] * d + push) * dt;
    o[p] = clamp(o[p] + o[v] * dt, -1.9, 1.9);
  };
  dt = Math.min(dt, 1 / 30);
  spring(m.ear, 'a', 'v', -m.turn * 0.12 + Math.sin(time * 1.3) * 0.02, 90, 9, -ax * 2.2);
  spring(m.ear, 'tip', 'tv', 0.12 * Math.sin(time * 0.9), 46, 5, -ax * 3.4 + ay * 1.6 - m.ear.v * 6);
  spring(m.cat, 'a', 'v', 0, 160, 12, -ax * 1.4);
  spring(m.tail, 'a', 'v', Math.sin(time * 1.7) * 0.16, 40, 5, ax * 1.8 + ay * 1.2);
  spring(m.tail, 'b', 'bv', Math.sin(time * 1.7 - 1) * 0.35, 26, 4, ax * 2.6 + ay * 2);
  m.nextBlink -= dt;
  if (m.nextBlink < 0) { m.blink = 1; m.nextBlink = 1.6 + Math.random() * 4; }
  m.blink = Math.max(0, m.blink - dt * 7);
}

export function drawAnimal(g, m, time) {
  const L = m.lit;
  const fur = rgb(FUR_DARK, FUR_LIT, L);
  const hair = rgb(HAIR_DARK, HAIR_LIT, L);
  const foot = rgb(FOOT_DARK, FOOT_LIT, clamp(L * 1.1));
  const footShade = rgb([40, 32, 42], [178, 82, 30], L);
  const tx = m.turn;
  const sx = 1 + (1 - m.tall) * 0.75;
  const sy = m.tall;
  const jitter = m.shiver ? Math.sin(time * 62) * 0.022 * m.shiver : 0;

  g.save();
  g.translate(jitter, 0);
  g.translate(0, -1);
  g.rotate(m.roll);
  g.translate(0, 1);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const bodyY = -0.33 - 0.93 * sy - Math.abs(Math.sin(m.step)) * 0.09 * m.stride;

  tail(g, m, -tx * 0.62 - (1 - Math.abs(tx)) * 0.55, bodyY + 0.42, fur, hair, rgb(EYE_DARK, EYE_LIT, L, 0.95));

  // legs
  for (const s of [-1, 1]) {
    const p = m.step + (s > 0 ? Math.PI : 0);
    const spread = mix(0.36, 0.24, Math.abs(tx));
    let fx = s * spread + tx * 0.05 + Math.cos(p) * 0.34 * m.stride * Math.sign(tx || 1);
    let fy = -Math.max(0, Math.sin(p)) * 0.26 * m.stride;
    let tilt = Math.max(0, Math.sin(p)) * 0.5 * m.stride * -Math.sign(tx || 1);
    if (m.air) {
      fx = mix(fx, s * 0.3 - tx * 0.14, m.air);
      fy = mix(fy, -0.02 + 0.1 * Math.sin(time * 26 + s) * m.air, m.air);
      tilt = mix(tilt, 0.65 * s, m.air);
    }
    leg(g, s * spread * 0.8, bodyY + 0.7 * sy, fx, fy, tilt, tx, s, foot, footShade);
  }

  // ears sit behind the head
  longEar(g, m, -0.40 + tx * 0.16, bodyY - 0.78 * sy, fur, hair, L);
  catEar(g, m, 0.46 + tx * 0.13, bodyY - 0.74 * sy, fur, hair, L);

  // body
  g.save();
  g.translate(0, bodyY);
  g.scale(sx, sy);
  const puff = 1 + m.puff * 0.09;
  g.fillStyle = fur;
  g.beginPath();
  g.ellipse(0, 0.02, 0.98 * puff, 0.95 * puff, 0, 0, 7);
  g.fill();
  g.beginPath();
  for (const h of HAIRS) {
    const c = Math.cos(h.a), s = Math.sin(h.a);
    const len = h.l * (1 + m.puff * 1.1);
    const droop = 0.05 + 0.06 * Math.sin(time * 1.1 + h.a * 5);
    const bx = c * 0.93 * puff, by = s * 0.9 * puff + 0.02;
    g.moveTo(bx - s * h.w, by + c * h.w);
    g.lineTo(c * (0.98 + len) * puff - s * h.lean * len, s * (0.95 + len) * puff + c * h.lean * len + droop * len);
    g.lineTo(bx + s * h.w, by - c * h.w);
  }
  g.fill();
  // light catches the side that faces the lamp
  const lx = m.sideX, ly = m.sideY;
  const rim = g.createRadialGradient(lx * -0.22, ly * -0.22, 0.45, 0, 0, 1.02);
  rim.addColorStop(0, 'rgba(255,180,96,0)');
  rim.addColorStop(0.62, `rgba(255,170,90,${0.05 * L})`);
  rim.addColorStop(1, `rgba(255,190,112,${0.3 * L})`);
  g.fillStyle = rim;
  g.beginPath();
  g.ellipse(0, 0.02, 1.0 * puff, 0.97 * puff, 0, 0, 7);
  g.fill();
  // and leaves the other side dark
  const off = g.createLinearGradient(-lx, -ly, lx * 0.5, ly * 0.5);
  off.addColorStop(0, fur);
  off.addColorStop(1, rgb(FUR_DARK, FUR_LIT, L, 0));
  g.fillStyle = off;
  g.beginPath();
  g.ellipse(0, 0.02, 0.985 * puff, 0.955 * puff, 0, 0, 7);
  g.fill();
  g.strokeStyle = hair;
  for (const s of STROKES) {
    const near = clamp(0.5 + (s.x * lx + s.y * ly) * 0.8);
    g.globalAlpha = 0.1 + 0.5 * near * near;
    g.lineWidth = 0.02;
    g.beginPath();
    g.moveTo(s.x, s.y);
    g.lineTo(s.x + s.x * s.l * 0.7 + s.lean * 0.05, s.y + s.l * (0.75 + s.y * 0.4));
    g.stroke();
  }
  g.globalAlpha = 1;
  // rim hairs
  g.strokeStyle = `rgba(255,196,124,${0.5 * L})`;
  for (let i = 0; i < HAIRS.length; i += 2) {
    const h = HAIRS[i], c = Math.cos(h.a), s = Math.sin(h.a), d = c * lx + s * ly;
    if (d < 0.35) continue;
    g.globalAlpha = (d - 0.35) * 1.3;
    g.lineWidth = 0.022;
    g.beginPath();
    g.moveTo(c * 0.95 * puff, s * 0.92 * puff);
    g.lineTo(c * (0.98 + h.l) * puff - s * h.lean * h.l, s * (0.95 + h.l) * puff + c * h.lean * h.l);
    g.stroke();
  }
  g.globalAlpha = 1;
  face(g, m, L, fur);
  g.restore();

  for (const w of m.wears) w(g, m, bodyY, sy, L);
  g.restore();
}

function leg(g, hx, hy, fx, fy, tilt, tx, side, colour, shade) {
  g.strokeStyle = shade;
  g.lineWidth = 0.1;
  g.beginPath();
  g.moveTo(hx, hy);
  g.quadraticCurveTo(hx, (hy + fy) / 2, fx, fy - 0.07);
  g.stroke();
  g.save();
  g.translate(fx, fy - 0.03);
  g.rotate(tilt);
  // webbed, points where it is going. splayed when it faces you
  const point = Math.abs(tx) > 0.3 ? Math.sign(tx) : side * 0.6;
  g.scale(point || 1, 1);
  g.fillStyle = colour;
  g.beginPath();
  g.moveTo(-0.13, -0.07);
  g.quadraticCurveTo(0.1, -0.15, 0.36, -0.01);
  g.quadraticCurveTo(0.33, 0.05, 0.25, 0.03);
  g.quadraticCurveTo(0.2, 0.085, 0.12, 0.045);
  g.quadraticCurveTo(0.05, 0.095, -0.02, 0.045);
  g.quadraticCurveTo(-0.14, 0.06, -0.13, -0.07);
  g.fill();
  g.restore();
}

// a rabbit's ear that never stood up properly
function longEar(g, m, x, y, fur, hair, L) {
  g.save();
  g.translate(x, y + 0.14);
  g.rotate(-0.26 + m.ear.a);
  const inside = rgb([44, 38, 54], [178, 108, 100], L);
  const leaf = (len, w, tip) => {
    g.beginPath();
    g.moveTo(-w * 0.55, 0.06);
    g.bezierCurveTo(-w * 1.25, -len * 0.4, -w * 1.05, -len * 0.85, -w * tip, -len);
    g.quadraticCurveTo(0, -len - w * 0.5 * tip, w * tip, -len);
    g.bezierCurveTo(w * 1.05, -len * 0.85, w * 1.25, -len * 0.4, w * 0.55, 0.06);
    g.closePath();
  };
  g.fillStyle = fur;
  leaf(0.86, 0.2, 0.8);
  g.fill();
  g.fillStyle = inside;
  g.save();
  g.scale(0.5, 0.86);
  leaf(0.86, 0.2, 0.7);
  g.fill();
  g.restore();
  // the top half hangs over
  g.translate(0, -0.84);
  g.rotate(-2.05 - m.ear.tip * 0.9 - m.worry * 0.25);
  g.fillStyle = fur;
  leaf(0.66, 0.19, 0.16);
  g.fill();
  g.beginPath();
  g.arc(0, 0.0, 0.155, 0, 7);
  g.fill();
  g.strokeStyle = hair;
  g.lineWidth = 0.022;
  g.globalAlpha = 0.55;
  for (const k of [-0.07, 0.01, 0.08]) {
    g.beginPath();
    g.moveTo(k, -0.1);
    g.quadraticCurveTo(k * 1.5, -0.3, k * 0.9, -0.46);
    g.stroke();
  }
  g.restore();
}

function catEar(g, m, x, y, fur, hair, L) {
  g.save();
  g.translate(x, y + 0.14);
  g.rotate(0.22 + m.cat.a + m.worry * 0.55);
  g.fillStyle = fur;
  g.strokeStyle = fur;
  g.lineWidth = 0.09;
  g.beginPath();
  g.moveTo(-0.3, 0.08);
  g.quadraticCurveTo(-0.14, -0.34, 0.05, -0.56);
  g.quadraticCurveTo(0.24, -0.3, 0.31, 0.12);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = rgb([44, 38, 54], [172, 104, 98], L);
  g.beginPath();
  g.moveTo(-0.13, 0.0);
  g.quadraticCurveTo(-0.05, -0.26, 0.05, -0.41);
  g.quadraticCurveTo(0.15, -0.22, 0.17, 0.02);
  g.closePath();
  g.fill();
  g.restore();
}

function tail(g, m, x, y, fur, hair, tip) {
  g.save();
  const side = x < 0 ? -1 : 1;
  const pts = [[x * 0.9, y]];
  let a = side > 0 ? -0.25 : Math.PI + 0.25;
  let px = pts[0][0], py = y;
  for (let i = 0; i < 9; i++) {
    a += side * (-0.14 + (i > 3 ? -0.2 : 0.0)) + side * (m.tail.a * 0.22 + (i > 3 ? m.tail.b * 0.2 : 0));
    px += Math.cos(a) * 0.19;
    py += Math.sin(a) * 0.19;
    pts.push([px, py]);
  }
  g.strokeStyle = fur;
  g.lineWidth = 0.1;
  g.beginPath();
  g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  g.stroke();
  // pale tuft at the end
  const [ex, ey] = pts[pts.length - 1];
  const [bx, by] = pts[pts.length - 3];
  g.translate(ex, ey);
  g.rotate(Math.atan2(ey - by, ex - bx));
  g.fillStyle = tip;
  g.beginPath();
  g.moveTo(-0.14, 0);
  g.bezierCurveTo(-0.02, -0.16, 0.12, -0.1, 0.3, -0.02);
  g.lineTo(0.22, 0.02);
  g.lineTo(0.27, 0.07);
  g.bezierCurveTo(0.1, 0.13, -0.04, 0.13, -0.14, 0);
  g.fill();
  g.restore();
}

function face(g, m, L, fur) {
  const open = clamp(m.lids * (1 - m.blink));
  const fx = m.turn * 0.36 + m.lookX * 0.05;
  const fy = -0.1 + m.lookY * 0.05;
  const far = Math.abs(m.turn) * 0.24;
  for (const s of [-1, 1]) {
    const narrow = 1 - (s === -Math.sign(m.turn) ? -far * 0.05 : far);
    const w = (s < 0 ? 0.325 : 0.285) * narrow;
    const h = (s < 0 ? 0.36 : 0.32) * (1 + m.wide * 0.06);
    const ex = fx + s * 0.385 * (1 - Math.abs(m.turn) * 0.12);
    eye(g, m, ex, fy, w, h, open, s, L, fur);
  }
  // mouth
  const mx = fx + m.turn * 0.06, my = fy + 0.36;
  if (m.mouth > 0.05) {
    g.fillStyle = rgb([60, 40, 56], [206, 96, 92], L);
    g.beginPath();
    g.ellipse(mx, my + 0.04 * m.mouth, 0.075 + 0.03 * m.mouth, 0.03 + 0.1 * m.mouth, 0, 0, 7);
    g.fill();
  } else {
    g.strokeStyle = rgb([58, 62, 84], [160, 122, 112], L, 0.9);
    g.lineWidth = 0.032;
    g.beginPath();
    const curl = 0.045 - m.worry * 0.09 + m.smile * 0.03;
    g.moveTo(mx - 0.1, my - curl * 0.4);
    g.quadraticCurveTo(mx - 0.05, my + curl, mx, my);
    g.quadraticCurveTo(mx + 0.05, my + curl, mx + 0.1, my - curl * 0.4);
    g.stroke();
  }
}

function eye(g, m, x, y, w, h, open, side, L, fur) {
  if (open < 0.14) {
    g.strokeStyle = rgb([92, 104, 134], [206, 172, 146], L);
    g.lineWidth = 0.05;
    g.beginPath();
    const c = m.smile > 0.4 ? -0.17 : 0.13;
    g.moveTo(x - w * 0.8, y + 0.06 - c * 0.3);
    g.quadraticCurveTo(x, y + 0.06 + c, x + w * 0.8, y + 0.06 - c * 0.3);
    g.stroke();
    return;
  }
  g.save();
  g.beginPath();
  g.ellipse(x, y, w, h * open, 0, 0, 7);
  g.clip();
  const white = rgb(EYE_DARK, EYE_LIT, L);
  g.fillStyle = white;
  g.fillRect(x - w, y - h, w * 2, h * 2);
  const shade = g.createLinearGradient(0, y - h, 0, y + h);
  shade.addColorStop(0, 'rgba(60,30,40,.34)');
  shade.addColorStop(0.42, 'rgba(60,30,40,0)');
  g.fillStyle = shade;
  g.fillRect(x - w, y - h, w * 2, h * 2);
  const pr = w * (0.6 + m.wide * 0.16);
  const px = x + clamp(m.lookX + m.turn * 0.35, -1, 1) * (w - pr) * 0.95;
  const py = y + clamp(m.lookY, -1, 1) * (h - pr) * 0.75;
  g.fillStyle = '#0b0a10';
  g.beginPath();
  g.ellipse(px, py, pr, pr * 1.06, 0, 0, 7);
  g.fill();
  g.fillStyle = `rgba(255,250,238,${0.55 + 0.4 * L})`;
  g.beginPath();
  g.ellipse(px - pr * 0.34, py - pr * 0.42, pr * 0.3, pr * 0.32, 0, 0, 7);
  g.ellipse(px + pr * 0.36, py + pr * 0.4, pr * 0.13, pr * 0.13, 0, 0, 7);
  g.fill();
  if (m.worry > 0.02) {
    // lids slant when it is unhappy
    g.fillStyle = fur;
    g.beginPath();
    g.moveTo(x - w * 1.2, y - h * 1.2);
    g.lineTo(x + w * 1.2, y - h * 1.2);
    const inner = y - h * (1.1 - m.worry * 0.35), outer = y - h * (1.1 - m.worry * 0.95);
    g.lineTo(x + w * 1.2, side < 0 ? inner : outer);
    g.lineTo(x - w * 1.2, side < 0 ? outer : inner);
    g.fill();
  }
  g.restore();
}
