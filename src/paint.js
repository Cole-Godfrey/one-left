// everything that is drawn once with a 2d canvas and then used as a texture
import { PITCH_Y } from './shaders.js';
import { ROOMS } from './wall.js';

export const SERIF = 'goudy, Georgia, serif';
export const HAND = 'hand, "Comic Sans MS", cursive';

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  if (draw) draw(c.getContext('2d'), c);
  return c;
}

// repeatable random numbers, so the wall looks the same every time
export function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const grainTile = (() => {
  let tile;
  return () => {
    if (tile) return tile;
    tile = canvas(256, 256, (g) => {
      const d = g.createImageData(256, 256);
      const r = dice(5);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = d.data[i + 1] = d.data[i + 2] = r() * 255;
        d.data[i + 3] = 255;
      }
      g.putImageData(d, 0, 0);
    });
    return tile;
  };
})();

export function grain(g, x, y, w, h, amount, scale = 1) {
  g.save();
  g.globalAlpha = amount;
  g.globalCompositeOperation = 'overlay';
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = g.createPattern(grainTile(), 'repeat');
  g.fillRect(0, 0, w / scale, h / scale);
  g.restore();
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function brassLine(g, x, y, w, h) {
  const tall = h > w;
  const f = tall ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
  f.addColorStop(0, '#e9c489');
  f.addColorStop(0.35, '#b98645');
  f.addColorStop(1, '#5c3d1c');
  g.fillStyle = f;
  g.fillRect(x, y, w, h);
}

// the automat's front. `area` is in wall units, `ppu` is pixels per unit
export function wall(area, ppu, signAt = 0) {
  return canvas(area.w * ppu, area.h * ppu, (g) => {
    g.scale(ppu, ppu);
    g.translate(-area.x, -area.y);
    const { x, y, w, h } = area;

    g.fillStyle = '#17423c';
    g.fillRect(x, y, w, h);
    const r = dice(11);
    // enamel sheets
    for (let i = -4; i < 4; i++) {
      const px = i * 1.62 + (i >= 0 ? 0.02 : -0.02) - (i < 0 ? 0 : 0);
      const shade = r() * 10 - 5;
      g.fillStyle = `rgb(${24 + shade}, ${68 + shade}, ${61 + shade})`;
      g.fillRect(px, y, 1.6, h);
      const s = g.createLinearGradient(px, 0, px + 1.6, 0);
      s.addColorStop(0, 'rgba(255,255,255,.05)');
      s.addColorStop(0.5, 'rgba(255,255,255,0)');
      s.addColorStop(1, 'rgba(0,0,0,.16)');
      g.fillStyle = s;
      g.fillRect(px, y, 1.6, h);
    }
    for (const bx of [-6.48, -4.86, -3.24, 3.24, 4.86, 6.48]) {
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(bx - 0.02, y, 0.075, h);
      brassLine(g, bx - 0.02, y, 0.045, h);
    }

    // panel around the nine windows
    const P = { x: -1.6, y: -1.7, w: 3.2, h: 3.72 };
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 0.12 * ppu;
    g.shadowOffsetY = 0.04 * ppu;
    g.fillStyle = '#1e554c';
    roundRect(g, P.x, P.y, P.w, P.h, 0.07);
    g.fill();
    g.restore();
    const sheen = g.createLinearGradient(P.x, P.y, P.x + P.w, P.y + P.h);
    sheen.addColorStop(0, 'rgba(255,255,255,.12)');
    sheen.addColorStop(0.4, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(0,0,0,.2)');
    g.fillStyle = sheen;
    roundRect(g, P.x, P.y, P.w, P.h, 0.07);
    g.fill();
    g.lineWidth = 0.036;
    g.strokeStyle = '#6d4a22';
    roundRect(g, P.x + 0.004, P.y + 0.008, P.w, P.h, 0.07);
    g.stroke();
    g.lineWidth = 0.026;
    g.strokeStyle = '#c8954f';
    roundRect(g, P.x, P.y, P.w, P.h, 0.07);
    g.stroke();
    g.lineWidth = 0.007;
    g.strokeStyle = 'rgba(214,166,96,.65)';
    roundRect(g, P.x + 0.055, P.y + 0.055, P.w - 0.11, P.h - 0.11, 0.045);
    g.stroke();

    // chips and scratches in the enamel
    for (let i = 0; i < 46; i++) {
      const cx = x + r() * w;
      const cy = y + r() * h;
      const s = 0.004 + r() * r() * 0.02;
      g.fillStyle = r() > 0.4 ? 'rgba(8,16,15,.5)' : 'rgba(190,214,200,.16)';
      g.beginPath();
      g.ellipse(cx, cy, s, s * (0.4 + r() * 0.6), r() * 3, 0, 7);
      g.fill();
    }

    sign(g, signAt);
    howTo(g);
    ledge(g, x, w, y + h);
    g.setTransform(1, 0, 0, 1, 0, 0);
    grain(g, 0, 0, g.canvas.width, g.canvas.height, 0.1, Math.max(1, ppu / 200));
  });
}

// a wall at home, round the window it brought along
export function homeWall(area, ppu) {
  return canvas(area.w * ppu, area.h * ppu, (g) => {
    g.scale(ppu, ppu);
    g.translate(-area.x, -area.y);
    const { x, y, w, h } = area;
    const [cx, cy] = [1, PITCH_Y];
    g.fillStyle = '#b98f73';
    g.fillRect(x, y, w, h);
    const r = dice(41);
    // wallpaper: rows of small sprigs
    for (let row = Math.floor(y / 0.17); row * 0.17 < y + h; row++) {
      for (let col = Math.floor(x / 0.2); col * 0.2 < x + w; col++) {
        g.save();
        g.translate(col * 0.2 + (row % 2 ? 0.1 : 0), row * 0.17);
        g.rotate((r() - 0.5) * 0.3);
        g.strokeStyle = 'rgba(120,72,56,.55)';
        g.lineWidth = 0.005;
        g.beginPath(); g.moveTo(0, 0.045); g.quadraticCurveTo(0.008, 0.01, 0, -0.03); g.stroke();
        g.fillStyle = 'rgba(120,72,56,.5)';
        for (const [lx, ly, a] of [[-0.016, 0.018, -0.7], [0.017, 0.004, 0.7], [-0.014, -0.012, -0.6]]) { g.beginPath(); g.ellipse(lx, ly, 0.016, 0.007, a, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(238,208,172,.75)';
        g.beginPath(); g.arc(0, -0.036, 0.0095, 0, 7); g.fill();
        g.restore();
      }
    }
    // a photo of where it used to live
    const F = { x: cx + 0.72, y: cy - 0.42, w: 0.4, h: 0.5 };
    g.save();
    g.translate(F.x + F.w / 2, F.y); g.rotate(0.03); g.translate(-F.w / 2, 0);
    g.shadowColor = 'rgba(30,10,5,.5)'; g.shadowBlur = 0.05 * ppu; g.shadowOffsetY = 0.02 * ppu;
    g.fillStyle = '#5b3420'; g.fillRect(0, 0, F.w, F.h);
    g.shadowColor = 'transparent';
    g.fillStyle = '#eadfc6'; g.fillRect(0.03, 0.03, F.w - 0.06, F.h - 0.06);
    g.fillStyle = '#1e554c'; g.fillRect(0.075, 0.075, F.w - 0.15, F.h - 0.17);
    for (let i = 0; i < 9; i++) {
      g.beginPath(); g.arc(0.125 + (i % 3) * 0.075, 0.135 + Math.floor(i / 3) * 0.095, 0.027, 0, 7);
      g.fillStyle = i === 8 ? '#ffd98a' : '#12302b'; g.fill();
      g.lineWidth = 0.007; g.strokeStyle = '#c8954f'; g.stroke();
    }
    g.restore();
    // shelf under it
    const top = cy + 0.8;
    const wood = (sx, sy, sw, sh, a, b) => { const f = g.createLinearGradient(0, sy, 0, sy + sh); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(sx, sy, sw, sh); };
    const thing = (sx, sw, sh, colour, band) => {
      g.fillStyle = colour; g.fillRect(sx, top - sh, sw, sh);
      const f = g.createLinearGradient(sx, 0, sx + sw, 0); f.addColorStop(0, 'rgba(255,240,210,.2)'); f.addColorStop(0.5, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(20,5,0,.35)');
      g.fillStyle = f; g.fillRect(sx, top - sh, sw, sh);
      if (band) { g.fillStyle = band; g.fillRect(sx, top - sh * 0.84, sw, 0.012); g.fillRect(sx, top - sh * 0.2, sw, 0.012); }
    };
    let at = cx - 1.15;
    for (const [bw, bh, colour, band] of [[0.075, 0.36, '#7b2f28', '#e0b872'], [0.055, 0.31, '#2f4f4a', '#d9c79b'], [0.09, 0.4, '#3b3d63', '#e0b872'], [0.05, 0.33, '#c08a3e', null], [0.07, 0.29, '#56372a', '#d9c79b']]) { thing(at, bw - 0.004, bh, colour, band); at += bw; }
    // a plant on the other side
    const px = cx + 0.93;
    g.fillStyle = '#a4553a';
    g.beginPath(); g.moveTo(px - 0.1, top - 0.17); g.lineTo(px + 0.1, top - 0.17); g.lineTo(px + 0.075, top); g.lineTo(px - 0.075, top); g.fill();
    g.fillStyle = '#b9674a'; g.fillRect(px - 0.115, top - 0.2, 0.23, 0.045);
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.3, l = 0.16 + r() * 0.12;
      g.save(); g.translate(px, top - 0.19); g.rotate(a);
      g.fillStyle = i % 2 ? '#55753f' : '#6b8c4c';
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.055, -l * 0.55, 0, -l); g.quadraticCurveTo(-0.055, -l * 0.55, 0, 0); g.fill();
      g.restore();
    }
    g.fillStyle = 'rgba(30,10,5,.3)'; g.fillRect(x, top + 0.06, w, 0.07);
    wood(x, top, w, 0.065, '#9b6a40', '#5a3820');
    g.setTransform(1, 0, 0, 1, 0, 0);
    grain(g, 0, 0, g.canvas.width, g.canvas.height, 0.1, Math.max(1, ppu / 200));
  });
}

function sign(g, at) {
  const S = { x: -1.6, y: -2.36, w: 3.2, h: 0.52 };
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = 14;
  g.fillStyle = '#0f2f2b';
  roundRect(g, S.x, S.y, S.w, S.h, 0.05);
  g.fill();
  g.restore();
  g.lineWidth = 0.024;
  g.strokeStyle = '#c8954f';
  roundRect(g, S.x, S.y, S.w, S.h, 0.05);
  g.stroke();
  g.lineWidth = 0.006;
  g.strokeStyle = 'rgba(214,166,96,.6)';
  roundRect(g, S.x + 0.045, S.y + 0.045, S.w - 0.09, S.h - 0.09, 0.03);
  g.stroke();
  text(g, 'pet automat', at, S.y + S.h * 0.56, 0.36, '#f0dfb6', SERIF, 0.05);
}

// canvas text gets blurry below a few px, so it is set large and scaled down
export function text(g, words, x, y, size, colour, font, spacing = 0, align = 'center') {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  g.font = `100px ${font}`;
  g.fillStyle = colour;
  g.textBaseline = 'middle';
  if (!spacing) {
    g.textAlign = align;
    g.fillText(words, 0, 0);
  } else {
    g.textAlign = 'left';
    const gap = (spacing / size) * 100;
    const total = [...words].reduce((n, c) => n + g.measureText(c).width + gap, -gap);
    let at = align === 'center' ? -total / 2 : 0;
    for (const c of words) {
      g.fillText(c, at, 0);
      at += g.measureText(c).width + gap;
    }
  }
  g.restore();
}

function howTo(g) {
  const S = { x: -2.98, y: -0.78, w: 1.12, h: 1.5 };
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = 16;
  g.shadowOffsetY = 5;
  g.fillStyle = '#e6d8b8';
  roundRect(g, S.x, S.y, S.w, S.h, 0.05);
  g.fill();
  g.restore();
  g.lineWidth = 0.02;
  g.strokeStyle = '#7d2a22';
  roundRect(g, S.x + 0.045, S.y + 0.045, S.w - 0.09, S.h - 0.09, 0.03);
  g.stroke();
  const mid = S.x + S.w / 2;
  text(g, 'how it works', mid, S.y + 0.2, 0.15, '#7d2a22', SERIF);
  const lines = ['first, put your', 'money in the slot.', 'then the window', 'opens.', 'then look after it.'];
  const at = [0.45, 0.6, 0.82, 0.97, 1.19];
  lines.forEach((l, i) => text(g, l, mid, S.y + at[i], 0.122, '#23201c', SERIF));
  for (const [cx, cy] of [[0.1, 0.1], [S.w - 0.1, 0.1], [0.1, S.h - 0.1], [S.w - 0.1, S.h - 0.1]]) {
    g.fillStyle = '#5e564a';
    g.beginPath();
    g.arc(S.x + cx, S.y + cy, 0.016, 0, 7);
    g.fill();
  }
}

function ledge(g, x, w, bottom) {
  const top = 2.14;
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.fillRect(x, top + 0.07, w, 0.1);
  brassLine(g, x, top, w, 0.075);
  // small tiles below
  const r = dice(23);
  const s = 0.2;
  for (let ty = top + 0.17; ty < bottom; ty += s) {
    for (let tx = Math.floor(x / s) * s; tx < x + w; tx += s) {
      const v = r() * 16;
      g.fillStyle = `rgb(${150 + v}, ${142 + v}, ${120 + v})`;
      g.fillRect(tx + 0.005, ty + 0.005, s - 0.01, s - 0.01);
    }
  }
  // snow lying on the ledge
  g.fillStyle = '#e9f1f6';
  g.beginPath();
  g.moveTo(x, top + 0.012);
  let h = 0.05;
  for (let sx = x; sx <= x + w; sx += 0.09) {
    h += (r() - 0.5) * 0.035;
    h = Math.min(0.09, Math.max(0.028, h));
    g.lineTo(sx, top - h);
  }
  g.lineTo(x + w, top + 0.012);
  g.fill();
}

const PAPERS = {
  rabbit: ['#86a866', (g, r) => scatter(g, r, 34, (g) => leaf(g, '#5d8046', 3))],
  canary: ['#efc65a', (g, r) => scatter(g, r, 26, (g) => cloud(g, '#fbe7ae'))],
  tortoise: ['#cf9457', (g) => hexagons(g, '#a86d38')],
  goldfish: ['#58b3b3', (g) => scales(g, '#3a8d92', '#7cc9c6')],
  parrot: ['#c9553f', (g, r) => scatter(g, r, 22, (g) => frond(g, '#7f2a26'))],
  kitten: ['#e0a0a2', (g) => stripes(g, '#c67d86')],
  mouse: ['#8b97b4', (g) => checks(g, '#717e9f')],
  duck: ['#a5cfd2', (g, r) => scatter(g, r, 24, (g) => reeds(g, '#6fa2a4'))],
  'misc.': ['#cdbd9d', () => {}],
};

export function wallpapers(size) {
  return canvas(size * 3, size * 3, (g) => {
    ROOMS.forEach((room, i) => {
      const [base, pattern] = PAPERS[room.name];
      g.save();
      g.translate((i % 3) * size, Math.floor(i / 3) * size);
      g.beginPath();
      g.rect(0, 0, size, size);
      g.clip();
      g.scale(size / 512, size / 512);
      g.fillStyle = base;
      g.fillRect(0, 0, 512, 512);
      pattern(g, dice(i + 40));
      g.restore();
      grain(g, (i % 3) * size, Math.floor(i / 3) * size, size, size, 0.13, size / 380);
    });
  });
}

function scatter(g, r, n, draw) {
  // rows with a half step, like printed paper
  const step = 512 / Math.sqrt(n);
  for (let row = 0, y = 0; y < 560; row++, y += step * 0.86) {
    for (let x = row % 2 ? step / 2 : 0; x < 560; x += step) {
      g.save();
      g.translate(x + (r() - 0.5) * 5, y + (r() - 0.5) * 5);
      g.rotate((r() - 0.5) * 0.3 + (row % 2 ? 0.25 : -0.25));
      draw(g);
      g.restore();
    }
  }
}

function leaf(g, colour, n) {
  g.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate((i / n) * 6.283);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-20, -12, -13, -32, 0, -27);
    g.bezierCurveTo(13, -32, 20, -12, 0, 0);
    g.fill();
    g.restore();
  }
}

function cloud(g, colour) {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(-14, 2, 17, 11, 0, 0, 7);
  g.ellipse(6, -7, 18, 15, 0, 0, 7);
  g.ellipse(23, 3, 14, 10, 0, 0, 7);
  g.fill();
}

function frond(g, colour) {
  g.strokeStyle = colour;
  g.lineCap = 'round';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, 40);
  g.quadraticCurveTo(8, 0, 0, -40);
  g.stroke();
  for (let i = -3; i < 4; i++) {
    for (const s of [-1, 1]) {
      g.lineWidth = 7 - Math.abs(i);
      g.beginPath();
      g.moveTo(3, i * 11);
      g.quadraticCurveTo(s * 18, i * 11 - 10, s * (32 - Math.abs(i) * 4), i * 11 - 2);
      g.stroke();
    }
  }
}

function reeds(g, colour) {
  g.strokeStyle = colour;
  g.fillStyle = colour;
  g.lineCap = 'round';
  for (const [x, h] of [[-14, 48], [0, 66], [13, 42]]) {
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x * 0.4, 34);
    g.quadraticCurveTo(x * 0.6, 0, x, 34 - h);
    g.stroke();
    g.beginPath();
    g.ellipse(x, 30 - h, 5, 14, x * 0.01, 0, 7);
    g.fill();
  }
}

function hexagons(g, colour) {
  g.strokeStyle = colour;
  g.lineWidth = 5;
  const s = 46;
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 8; col++) {
      const x = col * s * 1.732 + (row % 2 ? s * 0.866 : 0);
      const y = row * s * 1.5;
      for (const k of [1, 0.52]) {
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * 6.283 + 0.5236;
          g.lineTo(x + Math.cos(a) * (s - 5) * k, y + Math.sin(a) * (s - 5) * k);
        }
        g.closePath();
        g.stroke();
      }
    }
  }
}

function scales(g, dark, light) {
  for (let row = 13; row > -2; row--) {
    for (let col = -1; col < 9; col++) {
      const x = col * 64 + (row % 2 ? 32 : 0);
      const y = row * 40;
      for (const [r, c] of [[38, dark], [30, '#58b3b3'], [19, light], [12, '#58b3b3']]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
    }
  }
}

function stripes(g, colour) {
  g.fillStyle = colour;
  for (let x = 6; x < 512; x += 64) {
    g.fillRect(x, 0, 26, 512);
    g.fillRect(x + 34, 0, 4, 512);
  }
}

function checks(g, colour) {
  g.fillStyle = colour;
  g.globalAlpha = 0.55;
  for (let i = 4; i < 512; i += 58) {
    g.fillRect(i, 0, 29, 512);
    g.fillRect(0, i, 512, 29);
  }
  g.globalAlpha = 1;
}

// red: when the frost gets there (0 first), green: how thick it is
export function frost(size = 512) {
  const early = canvas(size, size);
  const thick = canvas(size, size);
  const a = early.getContext('2d');
  const b = thick.getContext('2d');
  const c = size / 2;
  const back = a.createRadialGradient(c, c, 0, c, c, c);
  back.addColorStop(0, 'rgb(250,0,0)');
  back.addColorStop(0.5, 'rgb(205,0,0)');
  back.addColorStop(1, 'rgb(40,0,0)');
  a.fillStyle = back;
  a.fillRect(0, 0, size, size);
  a.globalCompositeOperation = 'darken';
  b.fillStyle = '#4d4d4d';
  b.fillRect(0, 0, size, size);
  grain(b, 0, 0, size, size, 0.6, 1.5);
  b.globalCompositeOperation = 'lighten';
  a.lineCap = b.lineCap = 'round';
  const r = dice(77);

  function grow(x, y, angle, length, width, t) {
    const steps = 9;
    const bend = (r() - 0.5) * 0.09;
    for (let i = 0; i < steps; i++) {
      const nx = x + (Math.cos(angle) * length) / steps;
      const ny = y + (Math.sin(angle) * length) / steps;
      const when = t + (i / steps) * length * 0.0021;
      const w = width * (1 - (i / steps) * 0.7);
      a.strokeStyle = `rgb(${Math.min(255, when * 255)},0,0)`;
      a.lineWidth = w + 1.5;
      b.strokeStyle = `rgba(255,255,255,${0.35 + 0.5 * (1 - i / steps)})`;
      b.lineWidth = w;
      for (const g of [a, b]) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
      }
      if (width > 0.9 && i > 0) {
        for (const s of [-1, 1]) grow(nx, ny, angle + s * (0.95 + r() * 0.2), length * 0.36 * (1 - (i / steps) * 0.75), width * 0.52, when);
      }
      x = nx;
      y = ny;
      angle += bend;
    }
  }
  for (let i = 0; i < 34; i++) {
    const at = (i / 34) * 6.283 + r() * 0.2;
    const inward = at + Math.PI + (r() - 0.5) * 1.1;
    grow(c + Math.cos(at) * c * 1.02, c + Math.sin(at) * c * 1.02, inward, size * (0.2 + r() * r() * 0.36), 2.6, r() * 0.12);
  }
  return canvas(size, size, (g) => {
    const da = a.getImageData(0, 0, size, size);
    const db = b.getImageData(0, 0, size, size);
    for (let i = 0; i < da.data.length; i += 4) da.data[i + 1] = db.data[i];
    g.putImageData(da, 0, 0);
  });
}

// enamel name plate under each window
export function plate(name, sold, hand = false) {
  return canvas(400, 104, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 104);
    f.addColorStop(0, '#d9a865');
    f.addColorStop(1, '#7c5527');
    g.fillStyle = f;
    roundRect(g, 0, 0, 400, 104, 18);
    g.fill();
    g.fillStyle = '#efe4c9';
    roundRect(g, 8, 8, 384, 88, 12);
    g.fill();
    const s = g.createLinearGradient(0, 8, 0, 96);
    s.addColorStop(0, 'rgba(255,255,255,.5)');
    s.addColorStop(0.45, 'rgba(255,255,255,0)');
    s.addColorStop(1, 'rgba(90,60,20,.18)');
    g.fillStyle = s;
    roundRect(g, 8, 8, 384, 88, 12);
    g.fill();
    if (hand) {
      g.font = `100px ${HAND}`;
      const size = Math.min(84, (320 / g.measureText(name).width) * 100);
      text(g, name, 200, 54, size, '#1d1a33', HAND);
    } else text(g, name, 200, 48, 82, sold ? '#544c40' : '#17140f', SERIF, 2);
    for (const x of [24, 376]) {
      g.fillStyle = '#8f6a3a';
      g.beginPath();
      g.arc(x, 52, 6, 0, 7);
      g.fill();
    }
    if (sold) {
      g.strokeStyle = 'rgba(165,40,29,.82)';
      g.lineWidth = 6;
      g.lineCap = 'round';
      const r = dice(name.length * 31 + name.charCodeAt(0));
      const w = Math.min(168, 60 + name.length * 13);
      g.beginPath();
      g.moveTo(200 - w, 58 + r() * 8);
      g.bezierCurveTo(200 - w / 3, 44 + r() * 8, 200 + w / 3, 62 + r() * 6, 200 + w, 44 + r() * 8);
      g.stroke();
    }
    grain(g, 0, 0, 400, 104, 0.1);
  });
}

export const plateSize = [0.265, 0.0689];
export const plateAt = (i) => [(i % 3) - 1, (Math.floor(i / 3) - 1) * PITCH_Y + 0.6];
