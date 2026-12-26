// the wall is 3x3 drums, numbered left to right, top to bottom.
// openings are bits: 1 up, 2 right, 4 down, 8 left.
export const UP = 1, RIGHT = 2, DOWN = 4, LEFT = 8;
export const LAMP = 8;

export const ROOMS = [
  { name: 'rabbit', open: UP | RIGHT },
  { name: 'canary', open: UP | RIGHT | LEFT },
  { name: 'tortoise', open: UP | RIGHT },
  { name: 'goldfish', open: UP | RIGHT | LEFT },
  { name: 'parrot', open: UP | RIGHT | DOWN | LEFT },
  { name: 'kitten', open: UP | RIGHT | LEFT },
  { name: 'mouse', open: UP | RIGHT },
  { name: 'duck', open: UP | DOWN },
  { name: 'misc.', open: UP | RIGHT },
];

const DX = { 1: 0, 2: 1, 4: 0, 8: -1 };
const DY = { 1: -1, 2: 0, 4: 1, 8: 0 };

export const opposite = (d) => (d > 2 ? d >> 2 : d << 2);
export const mod4 = (n) => ((n % 4) + 4) % 4;

export function turned(mask, quarter) {
  const q = mod4(quarter);
  return ((mask << q) | (mask >> (4 - q))) & 15;
}

export function neighbour(i, d) {
  const x = (i % 3) + DX[d];
  const y = Math.floor(i / 3) + DY[d];
  return x < 0 || y < 0 || x > 2 || y > 2 ? -1 : y * 3 + x;
}

// which rooms can be reached from `from`, and how many doors away they are.
// boarded rooms let nothing through.
export function reach(from, turns, boarded = []) {
  const dist = new Array(9).fill(-1);
  const prev = new Array(9).fill(-1);
  dist[from] = 0;
  const queue = [from];
  for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
    const mask = turned(ROOMS[i].open, turns[i]);
    for (const d of [UP, RIGHT, DOWN, LEFT]) {
      if (!(mask & d)) continue;
      const j = neighbour(i, d);
      if (j < 0 || dist[j] >= 0 || boarded.includes(j)) continue;
      if (!(turned(ROOMS[j].open, turns[j]) & opposite(d))) continue;
      dist[j] = dist[i] + 1;
      prev[j] = i;
      queue.push(j);
    }
  }
  return { dist, prev };
}

export function route(from, to, turns, boarded) {
  const { dist, prev } = reach(from, turns, boarded);
  if (dist[to] < 0) return null;
  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);
  return path;
}

export function isSolved(night, turns) {
  const { dist } = reach(LAMP, turns, night.boarded);
  if (dist[night.goal] < 0) return false;
  return night.cold === undefined || dist[night.cold] < 0;
}

// chains pull one way, like on a bicycle: [5, 2] means drum 5 turns drum 2,
// but drum 2 spins freely
export function turnedWith(night, i) {
  const all = [i];
  for (const drum of all) {
    for (const [from, to] of night.chains || []) if (from === drum && !all.includes(to)) all.push(to);
  }
  return all;
}

// how far a window is from the lamp
const far = (i) => 2 - (i % 3) + 2 - Math.floor(i / 3);

// fewest clicks that solve the night from here: [{ drum, by }], starting at the lamp.
// a click is a quarter turn clockwise
export function solve(night, start) {
  const key = (t) => t.reduce((n, q) => n * 4 + q, 0);
  const first = start.map(mod4);
  if (isSolved(night, first)) return [];
  const seen = new Map([[key(first), null]]);
  let edge = [first];
  while (edge.length) {
    const next = [];
    for (const turns of edge) {
      for (const drum of night.handles) {
        const t = turns.slice();
        for (const j of turnedWith(night, drum)) t[j] = mod4(t[j] + 1);
        const k = key(t);
        if (seen.has(k)) continue;
        seen.set(k, { from: key(turns), drum, by: 1 });
        if (isSolved(night, t)) {
          const steps = [];
          for (let s = seen.get(k); s; s = seen.get(s.from)) steps.unshift({ drum: s.drum, by: 1 });
          return steps.sort((a, b) => far(a.drum) - far(b.drum));
        }
        next.push(t);
      }
    }
    edge = next;
  }
  return null;
}
