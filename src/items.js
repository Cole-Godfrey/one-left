// what the others left behind. drawn once, then slid and rolled about with the drums
import { canvas, dice, grain, text, SERIF, HAND } from './paint.js';
import { R_IN } from './shaders.js';

const FLOOR = R_IN - 0.004;
const S = 1000; // pixels per wall unit while drawing

// each picture says how big it is and where it touches the floor
function picture(w, h, draw, foot = 1) {
  return { w, h, foot, image: canvas(w * S, h * S, (g) => { g.scale(S, S); g.lineCap = 'round'; g.lineJoin = 'round'; draw(g, w, h); }) };
}

function yarn() {
  return picture(0.2, 0.2, (g) => {
    const f = g.createRadialGradient(0.075, 0.065, 0.01, 0.1, 0.1, 0.095);
    f.addColorStop(0, '#e8604c');
    f.addColorStop(0.7, '#c23a2c');
    f.addColorStop(1, '#7c1f1b');
    g.fillStyle = f;
    g.beginPath();
    g.arc(0.1, 0.1, 0.09, 0, 7);
    g.fill();
    g.save();
    g.clip();
    const r = dice(3);
    for (let k = 0; k < 5; k++) {
      g.save();
      g.translate(0.1, 0.1);
      g.rotate(k * 1.27 + 0.4);
      for (let i = -5; i < 6; i++) {
        g.strokeStyle = i % 2 ? 'rgba(255,170,140,.38)' : 'rgba(90,14,14,.42)';
        g.lineWidth = 0.0042;
        g.beginPath();
        g.ellipse(i * 0.008, 0.052 * (r() - 0.5), 0.022 + Math.abs(i) * 0.003, 0.1, 0, -1.35, 1.35);
        g.stroke();
      }
      g.restore();
    }
    g.restore();
  }, 0.5);
}

function matchbox(front) {
  return picture(0.34, 0.2, (g) => {
    const x = 0.03, w = 0.28, top = 0.105, bottom = 0.192;
    if (!front) {
      g.fillStyle = '#8f7a58';
      g.fillRect(x, top - 0.022, w, 0.05);
      g.fillStyle = '#5a4a35';
      g.fillRect(x + 0.008, top - 0.012, w - 0.016, 0.04);
      // pillow
      g.fillStyle = '#f2ead8';
      g.beginPath();
      g.roundRect(x + 0.012, top - 0.038, 0.09, 0.05, 0.022);
      g.fill();
      g.strokeStyle = '#8fa4c4';
      g.lineWidth = 0.004;
      for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + 0.012 + i * 0.018, top - 0.034); g.lineTo(x + 0.012 + i * 0.018, top + 0.008); g.stroke(); }
    } else {
      const f = g.createLinearGradient(0, top, 0, bottom);
      f.addColorStop(0, '#d9b36a');
      f.addColorStop(1, '#a67b3e');
      g.fillStyle = f;
      g.beginPath();
      g.roundRect(x, top + 0.008, w, bottom - top - 0.008, 0.006);
      g.fill();
      g.fillStyle = '#a5281d';
      g.fillRect(x + 0.02, top + 0.022, w - 0.04, 0.05);
      text(g, 'matches', x + w / 2, top + 0.0485, 0.042, '#f6e7c8', SERIF, 0.004);
      // blanket hanging over the side
      g.fillStyle = '#6f8fae';
      g.beginPath();
      g.moveTo(x + 0.13, top - 0.014);
      g.lineTo(x + w + 0.004, top - 0.014);
      g.lineTo(x + w + 0.002, top + 0.034);
      g.quadraticCurveTo(x + 0.2, top + 0.046, x + 0.135, top + 0.03);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.4)';
      g.lineWidth = 0.004;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 0.15 + i * 0.024, top - 0.012); g.lineTo(x + 0.15 + i * 0.024, top + 0.034); g.stroke(); }
    }
  }, 0.96);
}

// the hat is drawn both on the floor and on the animal's head
export function knit(g, w, h) {
  g.beginPath();
  g.moveTo(0, h);
  g.bezierCurveTo(w * 0.02, h * 0.1, w * 0.3, 0, w / 2, 0);
  g.bezierCurveTo(w * 0.7, 0, w * 0.98, h * 0.1, w, h);
  g.closePath();
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, '#8fae5b');
  f.addColorStop(1, '#5d7d3a');
  g.fillStyle = f;
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = '#d9b36a';
  g.lineWidth = w * 0.032;
  const s = w * 0.17;
  for (let row = -1; row < 4; row++) {
    for (let col = -1; col < 5; col++) {
      const x = col * s * 1.732 + (row % 2 ? s * 0.866 : 0) + w * 0.04;
      const y = row * s * 1.5 + h * 0.06;
      g.beginPath();
      for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * 1.0472 + 0.5236) * s * 0.86, y + Math.sin(i * 1.0472 + 0.5236) * s * 0.86);
      g.closePath();
      g.stroke();
    }
  }
  g.strokeStyle = 'rgba(40,60,20,.3)';
  g.lineWidth = w * 0.008;
  for (let y = h * 0.08; y < h; y += h * 0.075) {
    for (let x = 0; x < w; x += w * 0.05) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.025, y + h * 0.05); g.lineTo(x + w * 0.05, y); g.stroke(); }
  }
  g.restore();
  g.fillStyle = '#c9773b';
  g.beginPath();
  g.roundRect(-w * 0.03, h * 0.82, w * 1.06, h * 0.22, h * 0.09);
  g.fill();
  g.strokeStyle = 'rgba(90,40,10,.4)';
  g.lineWidth = w * 0.012;
  for (let x = 0; x <= w; x += w * 0.06) { g.beginPath(); g.moveTo(x, h * 0.84); g.lineTo(x, h * 1.02); g.stroke(); }
}

function hat() {
  return picture(0.24, 0.17, (g) => { g.translate(0.02, 0.025); knit(g, 0.2, 0.135); }, 0.97);
}

export function feather(g, len) {
  g.fillStyle = '#f3c743';
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-len * 0.24, -len * 0.3, -len * 0.2, -len * 0.8, len * 0.04, -len);
  g.bezierCurveTo(len * 0.26, -len * 0.7, len * 0.2, -len * 0.25, 0, 0);
  g.fill();
  g.strokeStyle = '#c08a1e';
  g.lineWidth = len * 0.035;
  g.beginPath();
  g.moveTo(0, len * 0.16);
  g.quadraticCurveTo(-len * 0.02, -len * 0.4, len * 0.03, -len * 0.86);
  g.stroke();
  g.lineWidth = len * 0.018;
  g.strokeStyle = 'rgba(160,110,20,.55)';
  for (let i = 1; i < 7; i++) {
    const y = -len * (0.1 + i * 0.11);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.lineTo(s * len * 0.13, y - len * 0.09); g.stroke(); }
  }
}

function lyingFeather() {
  return picture(0.16, 0.07, (g) => { g.translate(0.145, 0.055); g.rotate(-1.42); feather(g, 0.125); }, 0.95);
}

function swing() {
  // hangs from the axle at the top middle
  return picture(0.24, 0.3, (g) => {
    g.strokeStyle = '#6b563a';
    g.lineWidth = 0.004;
    for (const x of [0.045, 0.195]) { g.beginPath(); g.moveTo(0.12, 0.004); g.lineTo(x, 0.158); g.stroke(); }
    g.strokeStyle = '#a9743c';
    g.lineWidth = 0.015;
    g.beginPath();
    g.moveTo(0.028, 0.16);
    g.lineTo(0.212, 0.16);
    g.stroke();
    g.strokeStyle = 'rgba(255,220,160,.5)';
    g.lineWidth = 0.004;
    g.beginPath();
    g.moveTo(0.03, 0.156);
    g.lineTo(0.21, 0.156);
    g.stroke();
  }, 0);
}

function bell() {
  return picture(0.1, 0.12, (g) => {
    g.strokeStyle = '#6b563a';
    g.lineWidth = 0.004;
    g.beginPath();
    g.moveTo(0.05, 0);
    g.lineTo(0.05, 0.03);
    g.stroke();
    g.fillStyle = '#6d4a22';
    g.beginPath();
    g.arc(0.05, 0.1, 0.012, 0, 7);
    g.fill();
    const f = g.createLinearGradient(0.01, 0, 0.09, 0);
    f.addColorStop(0, '#fbe3a0');
    f.addColorStop(0.35, '#dba64a');
    f.addColorStop(1, '#7d5424');
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(0.05, 0.022);
    g.bezierCurveTo(0.088, 0.026, 0.07, 0.075, 0.094, 0.094);
    g.quadraticCurveTo(0.05, 0.106, 0.006, 0.094);
    g.bezierCurveTo(0.03, 0.075, 0.012, 0.026, 0.05, 0.022);
    g.fill();
  }, 0);
}

function straw(front) {
  return picture(0.6, 0.2, (g) => {
    const r = dice(front ? 8 : 4);
    const tones = ['#e6c46a', '#d1a64a', '#f1d98f', '#b98a35'];
    const n = front ? 120 : 190;
    for (let i = 0; i < n; i++) {
      const t = r() * 2 - 1;
      const x = 0.3 + t * 0.27;
      const hump = (1 - t * t) * (front ? 0.075 : 0.125);
      const y = 0.175 - r() * hump - t * t * 0.004;
      const a = (r() - 0.5) * 1.5 + t * 0.5;
      const l = 0.035 + r() * 0.055;
      g.strokeStyle = tones[(r() * 4) | 0];
      g.lineWidth = 0.0045 + r() * 0.003;
      g.beginPath();
      g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
      g.quadraticCurveTo(x, y - 0.012 * r(), x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  }, 0.94);
}

function bowl(front) {
  return picture(0.32, 0.3, (g) => {
    const cx = 0.16, cy = 0.155, R = 0.128;
    const inside = () => { g.beginPath(); g.arc(cx, cy, R, -0.95, Math.PI + 0.95); g.closePath(); };
    if (!front) {
      g.save();
      inside();
      g.clip();
      g.fillStyle = 'rgba(180,220,225,.25)';
      g.fillRect(0, 0, 1, 1);
      const w = g.createLinearGradient(0, cy - 0.05, 0, cy + R);
      w.addColorStop(0, 'rgba(92,176,188,.75)');
      w.addColorStop(1, 'rgba(34,104,124,.9)');
      g.fillStyle = w;
      g.fillRect(0, cy - 0.055, 1, 1);
      const r = dice(6);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = ['#d8c7a0', '#b79f78', '#e8dcc0', '#9c7f63'][(r() * 4) | 0];
        g.beginPath();
        g.ellipse(cx + (r() - 0.5) * 0.24, cy + R - 0.004 - r() * 0.026, 0.008, 0.006, r() * 3, 0, 7);
        g.fill();
      }
      g.strokeStyle = '#3f7f4a';
      g.lineWidth = 0.007;
      for (const [x, h] of [[-0.075, 0.1], [-0.06, 0.13], [0.083, 0.085]]) {
        g.beginPath();
        g.moveTo(cx + x, cy + R - 0.02);
        g.bezierCurveTo(cx + x + 0.02, cy + R - h * 0.5, cx + x - 0.018, cy + R - h * 0.8, cx + x + 0.006, cy + R - h);
        g.stroke();
      }
      g.restore();
    } else {
      g.strokeStyle = 'rgba(225,245,248,.75)';
      g.lineWidth = 0.0055;
      g.beginPath();
      g.arc(cx, cy, R, -0.95, Math.PI + 0.95);
      g.stroke();
      const lip = R * Math.cos(0.95), top = cy - R * Math.sin(0.95);
      g.lineWidth = 0.007;
      g.beginPath();
      g.ellipse(cx, top, lip + 0.006, 0.012, 0, 0, 7);
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)';
      g.lineWidth = 0.009;
      g.beginPath();
      g.arc(cx, cy, R - 0.021, Math.PI * 0.86, Math.PI * 1.13);
      g.stroke();
      g.strokeStyle = 'rgba(210,240,245,.6)';
      g.lineWidth = 0.004;
      g.beginPath();
      g.ellipse(cx, cy - 0.055, Math.sqrt(R * R - 0.055 * 0.055) - 0.004, 0.009, 0, 0, 7);
      g.stroke();
    }
  }, 0.945);
}

function boots() {
  return picture(0.2, 0.15, (g) => {
    for (const x of [0.012, 0.1]) {
      const f = g.createLinearGradient(x, 0, x + 0.08, 0);
      f.addColorStop(0, '#ffd75a');
      f.addColorStop(1, '#d99a1c');
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(x + 0.006, 0.022);
      g.lineTo(x + 0.05, 0.022);
      g.lineTo(x + 0.05, 0.085);
      g.quadraticCurveTo(x + 0.09, 0.092, x + 0.088, 0.132);
      g.lineTo(x + 0.004, 0.132);
      g.closePath();
      g.fill();
      g.fillStyle = '#7d4f12';
      g.beginPath();
      g.roundRect(x, 0.13, 0.092, 0.012, 0.004);
      g.fill();
      g.fillStyle = '#5b3a10';
      g.beginPath();
      g.ellipse(x + 0.028, 0.022, 0.022, 0.006, 0, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 0.005;
      g.beginPath();
      g.moveTo(x + 0.014, 0.04);
      g.lineTo(x + 0.014, 0.1);
      g.stroke();
    }
  }, 0.95);
}

function snowdrift() {
  return picture(0.56, 0.2, (g) => {
    const f = g.createLinearGradient(0, 0.05, 0, 0.2);
    f.addColorStop(0, '#ffffff');
    f.addColorStop(1, '#a9c3dd');
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(0.02, 0.12);
    g.bezierCurveTo(0.12, 0.09, 0.17, 0.055, 0.27, 0.06);
    g.bezierCurveTo(0.36, 0.065, 0.42, 0.1, 0.54, 0.12);
    g.quadraticCurveTo(0.42, 0.2, 0.28, 0.2);
    g.quadraticCurveTo(0.14, 0.2, 0.02, 0.12);
    g.fill();
    g.fillStyle = 'rgba(200,230,240,.9)';
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = 0.003;
    for (const [x, y, s, a] of [[0.17, 0.085, 0.04, 0.4], [0.33, 0.075, 0.05, -0.5], [0.42, 0.105, 0.03, 0.9]]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(-s * 0.35, 0.01);
      g.lineTo(0, -s);
      g.lineTo(s * 0.4, 0.012);
      g.closePath();
      g.globalAlpha = 0.55;
      g.fill();
      g.globalAlpha = 1;
      g.stroke();
      g.restore();
    }
  }, 0.985);
}

function tin() {
  return picture(0.17, 0.08, (g) => {
    const f = g.createLinearGradient(0, 0, 0.17, 0);
    f.addColorStop(0, '#c7ccd0');
    f.addColorStop(0.4, '#8b949b');
    f.addColorStop(1, '#4b5359');
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(0.01, 0.018);
    g.lineTo(0.16, 0.018);
    g.lineTo(0.138, 0.07);
    g.lineTo(0.032, 0.07);
    g.closePath();
    g.fill();
    g.fillStyle = '#2c3136';
    g.beginPath();
    g.ellipse(0.085, 0.018, 0.075, 0.011, 0, 0, 7);
    g.fill();
    g.strokeStyle = '#dfe4e7';
    g.lineWidth = 0.004;
    g.stroke();
  }, 0.9);
}

// a hole in the glass
function crack() {
  return picture(0.76, 0.76, (g) => {
    const r = dice(14), cx = 0.33, cy = 0.3;
    const pts = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.283; const d = 0.055 + r() * 0.06; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; });
    g.fillStyle = 'rgba(6,10,18,.93)';
    g.beginPath();
    pts.forEach((p) => g.lineTo(...p));
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(232,244,255,.95)';
    g.lineWidth = 0.005;
    g.stroke();
    pts.forEach(([x, y], i) => {
      if (i % 2) return;
      let a = Math.atan2(y - cy, x - cx);
      let px = x, py = y;
      g.lineWidth = 0.0032;
      g.beginPath();
      g.moveTo(px, py);
      const n = 4 + ((r() * 4) | 0);
      for (let k = 0; k < n; k++) {
        a += (r() - 0.5) * 0.5;
        px += Math.cos(a) * 0.06;
        py += Math.sin(a) * 0.06;
        g.lineTo(px, py);
      }
      g.stroke();
    });
  }, 0.5);
}

function planks() {
  return picture(1.08, 1.0, (g) => {
    const r = dice(21);
    for (const [a, y] of [[-0.32, 0.42], [0.24, 0.6], [-0.06, 0.24]]) {
      g.save();
      g.translate(0.54, y + 0.06);
      g.rotate(a);
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 30;
      g.shadowOffsetY = 12;
      const f = g.createLinearGradient(0, -0.065, 0, 0.065);
      f.addColorStop(0, '#c49a63');
      f.addColorStop(1, '#8a6337');
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(-0.5, -0.06);
      g.lineTo(0.49, -0.064);
      g.lineTo(0.5, 0.058);
      g.lineTo(-0.495, 0.064);
      g.closePath();
      g.fill();
      g.shadowColor = 'transparent';
      g.strokeStyle = 'rgba(80,46,18,.35)';
      g.lineWidth = 0.004;
      for (let i = 0; i < 6; i++) {
        const gy = -0.05 + i * 0.02;
        g.beginPath();
        g.moveTo(-0.49, gy);
        g.bezierCurveTo(-0.2, gy + (r() - 0.5) * 0.03, 0.2, gy + (r() - 0.5) * 0.03, 0.49, gy);
        g.stroke();
      }
      g.fillStyle = '#3b3f44';
      for (const x of [-0.45, 0.45]) for (const ny of [-0.03, 0.03]) { g.beginPath(); g.arc(x, ny, 0.009, 0, 7); g.fill(); }
      g.restore();
    }
  }, 0.5);
}

function tag(write) {
  return picture(0.34, 0.42, (g) => {
    g.strokeStyle = '#c9b48c';
    g.lineWidth = 0.006;
    g.beginPath();
    g.moveTo(0.17, 0.004);
    g.quadraticCurveTo(0.15, 0.07, 0.17, 0.135);
    g.stroke();
    g.save();
    g.translate(0.17, 0.115);
    g.rotate(0.05);
    g.shadowColor = 'rgba(0,0,0,.5)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 8;
    g.fillStyle = '#efe0b9';
    g.beginPath();
    g.moveTo(-0.07, 0);
    g.lineTo(0.07, 0);
    g.lineTo(0.135, 0.06);
    g.lineTo(0.135, 0.275);
    g.lineTo(-0.135, 0.275);
    g.lineTo(-0.135, 0.06);
    g.closePath();
    g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#7d2a22';
    g.beginPath();
    g.arc(0, 0.028, 0.019, 0, 7);
    g.fill();
    g.fillStyle = '#1a1512';
    g.beginPath();
    g.arc(0, 0.028, 0.0095, 0, 7);
    g.fill();
    write(g);
    g.restore();
  }, 0);
}

export const priceTag = (price, old) => tag((g) => {
  if (old) {
    text(g, old, -0.058, 0.084, 0.07, 'rgba(58,44,34,.75)', HAND, 0.004);
    g.strokeStyle = '#a5281d';
    g.lineWidth = 0.007;
    g.beginPath();
    g.moveTo(-0.112, 0.093);
    g.lineTo(-0.002, 0.076);
    g.stroke();
  }
  text(g, price, old ? 0.012 : 0.004, old ? 0.199 : 0.165, old ? 0.142 : 0.18, '#201712', HAND, 0.013);
});

// what the tag says once somebody has put a dollar in
export const openedTag = (by, on) => tag((g) => {
  const fit = (words, y, most, colour) => {
    g.font = `1px ${HAND}`;
    const size = () => 0.235 / g.measureText(words).width;
    while (size() < 0.06 && words.endsWith('__')) words = words.slice(0, -1); // the first one put a long line after their name
    text(g, words, 0, y, Math.min(most, size()), colour, HAND);
  };
  fit(by ? 'opened by' : 'opened', by ? 0.088 : 0.12, by ? 0.062 : 0.09, '#6b4a34');
  if (by) fit(by, 0.158, 0.105, '#201712');
  fit(on, by ? 0.234 : 0.21, by ? 0.062 : 0.08, '#6b4a34');
});

export function coinSlot() {
  return picture(0.2, 0.28, (g) => {
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    const f = g.createLinearGradient(0, 0.02, 0, 0.26);
    f.addColorStop(0, '#e2b673');
    f.addColorStop(0.5, '#b07c3d');
    f.addColorStop(1, '#6f4a20');
    g.fillStyle = f;
    g.beginPath();
    g.roundRect(0.025, 0.02, 0.15, 0.235, 0.03);
    g.fill();
    g.restore();
    g.strokeStyle = 'rgba(255,230,180,.6)';
    g.lineWidth = 0.004;
    g.beginPath();
    g.roundRect(0.033, 0.028, 0.134, 0.219, 0.024);
    g.stroke();
    g.fillStyle = '#5c3a18';
    g.beginPath();
    g.roundRect(0.074, 0.06, 0.052, 0.13, 0.024);
    g.fill();
    g.fillStyle = '#070504';
    g.beginPath();
    g.roundRect(0.092, 0.074, 0.016, 0.102, 0.008);
    g.fill();
    g.fillStyle = '#6f4a20';
    for (const [x, y] of [[0.047, 0.043], [0.153, 0.043], [0.047, 0.232], [0.153, 0.232]]) { g.beginPath(); g.arc(x, y, 0.006, 0, 7); g.fill(); }
    text(g, 'coin', 0.1, 0.218, 0.036, '#3a2410', SERIF);
  }, 0);
}

export function coin() {
  return picture(0.12, 0.12, (g) => {
    const f = g.createLinearGradient(0.02, 0.01, 0.1, 0.11);
    f.addColorStop(0, '#fff0b8');
    f.addColorStop(0.5, '#e0b04c');
    f.addColorStop(1, '#93641f');
    g.fillStyle = f;
    g.beginPath();
    g.arc(0.06, 0.06, 0.054, 0, 7);
    g.fill();
    g.strokeStyle = '#8a5d1e';
    g.lineWidth = 0.004;
    g.beginPath();
    g.arc(0.06, 0.06, 0.044, 0, 7);
    g.stroke();
    text(g, '1', 0.06, 0.063, 0.075, '#7a4f16', SERIF);
  }, 0.5);
}

export function tallies(n) {
  return picture(0.3, 0.2, (g) => {
    const r = dice(2);
    g.strokeStyle = 'rgba(70,48,34,.75)';
    g.lineWidth = 0.0055;
    for (let i = 0; i < n; i++) {
      const group = Math.floor(i / 5), k = i % 5;
      const x = 0.02 + (group % 3) * 0.095, y = 0.02 + Math.floor(group / 3) * 0.062;
      g.beginPath();
      if (k < 4) { g.moveTo(x + k * 0.016 + r() * 0.004, y + r() * 0.004); g.lineTo(x + k * 0.016 + r() * 0.004, y + 0.042 + r() * 0.006); } else { g.moveTo(x - 0.012, y + 0.034); g.lineTo(x + 0.062, y + 0.01); }
      g.stroke();
    }
  }, 0.5);
}

// things lying in the drums slide down again when the drum is turned.
// `roll` things roll, `flat` things tip with the floor, `hang` things swing from the axle
export function createItems() {
  const thing = (room, kind, back, front, extra) => ({ room, kind, back, front, a: 0, v: 0, spin: 0, x: 0, y: 0, show: 1, ...extra });
  const list = {
    yarn: thing(5, 'roll', yarn(), null, { a: 0.35, r: 0.09 }),
    bed: thing(6, 'flat', matchbox(false), matchbox(true)),
    hat: thing(2, 'flat', hat(), null, { a: -0.1 }),
    swing: thing(1, 'hang', swing(), null),
    bell: thing(1, 'hang', bell(), null, { drop: 0.163 }),
    feather: thing(1, 'flat', lyingFeather(), null, { a: 0.28 }),
    straw: thing(0, 'flat', straw(false), straw(true)),
    bowl: thing(3, 'flat', bowl(false), bowl(true), { heavy: 1, rest: -0.4, a: -0.4, upright: 1 }),
    boots: thing(7, 'flat', boots(), null, { a: 0.1 }),
    drift: thing(4, 'flat', snowdrift(), null, { show: 0 }),
    tin: thing(8, 'flat', tin(), null, { a: -0.8, rest: -0.8 }),
  };
  function update(dt, speeds) {
    for (const k in list) {
      const t = list[k];
      const carried = -speeds[t.room];
      if (t.held) continue;
      if (t.kind === 'hang') {
        t.v += (-Math.sin(t.a) * 34 - t.v * 1.5 - (carried - (t.was || 0)) * 3) * dt;
        t.was = carried;
        t.a += t.v * dt;
        continue;
      }
      const grip = t.heavy ? 2 : 3;
      const rest = t.rest || 0;
      const moving = Math.abs(carried) > 0.05 || Math.abs(t.v) > 0.03 || Math.abs(Math.sin((t.a - rest) / 2)) > 0.25;
      if (moving) {
        t.v += (-14 * Math.sin(t.a - rest) + Math.max(-8, Math.min(8, (carried - t.v) * grip))) * dt;
        t.v *= Math.exp(-(t.kind === 'roll' ? 0.5 : 2.2) * dt);
      } else t.v = 0;
      t.a += t.v * dt;
      if (t.kind === 'roll') t.spin -= (t.v * dt * FLOOR) / t.r;
    }
  }
  return { list, update, crack: crack(), planks: planks() };
}
