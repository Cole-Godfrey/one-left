// things it picks up in the empty rooms and wears from then on
import { canvas } from './paint.js';
import { knit, feather as plume } from './items.js';

const mix = (a, b, t) => a + (b - a) * t;
const shade = ([r, g, b], L) => `rgb(${mix(r * 0.32, r, L) | 0},${mix(g * 0.36, g, L) | 0},${mix(b * 0.5, b, L) | 0})`;

export function scarf(g, m, bodyY, sy, L) {
  const red = shade([204, 58, 44], L), dark = shade([140, 32, 28], L);
  const y = bodyY + 0.34 * sy;
  const x = m.turn * 0.1;
  // loose end, hangs behind on the side it is not walking to
  const side = m.turn > 0.15 ? -1 : m.turn < -0.15 ? 1 : -1;
  g.save();
  g.translate(side * 0.62 + x, y + 0.24);
  g.rotate(m.tail.a * 0.7 + side * -0.12);
  g.fillStyle = red;
  g.beginPath();
  g.roundRect(-0.12, 0, 0.24, 0.5, 0.05);
  g.fill();
  g.strokeStyle = dark;
  g.lineWidth = 0.03;
  for (const k of [0.12, 0.25, 0.38]) { g.beginPath(); g.moveTo(-0.11, k); g.lineTo(0.11, k); g.stroke(); }
  g.strokeStyle = red;
  g.lineWidth = 0.028;
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 0.048, 0.48); g.lineTo(i * 0.055, 0.6); g.stroke(); }
  g.restore();

  g.beginPath();
  g.moveTo(-0.98, y - 0.02);
  g.bezierCurveTo(-0.6 + x, y + 0.36, 0.6 + x, y + 0.36, 0.98, y - 0.02);
  g.lineTo(0.95, y + 0.19);
  g.bezierCurveTo(0.6 + x, y + 0.6, -0.6 + x, y + 0.6, -0.95, y + 0.19);
  g.closePath();
  g.fillStyle = red;
  g.fill();
  g.strokeStyle = dark;
  g.lineWidth = 0.028;
  for (let i = -8; i <= 8; i++) {
    const t = i / 8.6, px = t * 0.96 + x * (1 - t * t), py = y + 0.265 * (1 - t * t) + 0.02;
    g.beginPath();
    g.moveTo(px - 0.02, py - 0.05);
    g.lineTo(px + 0.02, py + 0.13);
    g.stroke();
  }
  g.fillStyle = shade([222, 76, 58], L);
  g.beginPath();
  g.roundRect(side * 0.62 + x - 0.15, y + 0.13, 0.3, 0.25, 0.09);
  g.fill();
}

let wool;
export function hat(g, m, bodyY, sy, L) {
  if (!wool) {
    // once by lamplight, once in the dark
    wool = [0, 1].map((lit) => canvas(260, 190, (h) => {
      h.translate(24, 14);
      knit(h, 210, 142);
      if (!lit) { h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(12,18,34,.72)'; h.fillRect(0, 0, 260, 190); }
    }));
  }
  g.save();
  g.translate(0.06 + m.turn * 0.1, bodyY - 0.62 * sy);
  g.rotate(0.1 + m.turn * 0.08 + m.cat.a * 0.12);
  const w = 1.34, h = 0.98;
  g.globalAlpha = 1;
  g.drawImage(wool[0], -w / 2, -h * 0.86, w, h);
  g.globalAlpha = Math.min(1, L);
  g.drawImage(wool[1], -w / 2, -h * 0.86, w, h);
  g.restore();
}

export function feather(g, m, bodyY, sy, L) {
  g.save();
  g.translate(0.46 + m.turn * 0.1, bodyY - 0.78 * sy);
  g.rotate(0.42 + m.cat.a * 0.8 + m.tail.b * 0.05);
  plume(g, 0.62);
  if (L < 1) { g.globalAlpha = (1 - L) * 0.7; g.fillStyle = '#0c1222'; g.beginPath(); g.ellipse(0.01, -0.32, 0.12, 0.34, 0, 0, 7); g.fill(); }
  g.restore();
}

export function straws(g, m, bodyY, sy, L) {
  g.lineWidth = 0.04;
  g.strokeStyle = shade([230, 196, 106], L);
  for (const [x, y, a, l] of [[-0.74, -0.42, -0.7, 0.34], [-0.86, 0.02, -0.25, 0.28], [0.82, -0.16, 0.5, 0.3]]) {
    g.beginPath();
    g.moveTo(x, bodyY + y * sy);
    g.lineTo(x + Math.sin(a) * l, bodyY + y * sy - Math.cos(a) * l);
    g.stroke();
  }
}
