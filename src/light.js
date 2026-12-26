// how lamp light and cold air spread through the drums.
// works on real angles, so it changes smoothly while a drum is being turned.
import { ROOMS, neighbour, opposite, LAMP } from './wall.js';

const SIDES = [1, 2, 4, 8];
const ANGLE = { 1: -Math.PI / 2, 2: 0, 4: Math.PI / 2, 8: Math.PI };
const WIDTH = 0.54;

// 0 closed .. 1 lined up, for the side `d` of drum i
export function openness(i, d, turn) {
  let best = 0;
  for (const door of SIDES) {
    if (!(ROOMS[i].open & door)) continue;
    let off = (ANGLE[door] + turn - ANGLE[d]) % (Math.PI * 2);
    if (off > Math.PI) off -= Math.PI * 2;
    if (off < -Math.PI) off += Math.PI * 2;
    best = Math.max(best, 1 - Math.abs(off) / WIDTH);
  }
  return best;
}

// level: how much gets to each room, step: how many rooms it passed through
export function spread(from, turns, blocked = []) {
  const level = new Array(9).fill(0);
  const step = new Array(9).fill(99);
  level[from] = 1;
  step[from] = 0;
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (let i = 0; i < 9; i++) {
      if (level[i] < 0.004) continue;
      for (const d of SIDES) {
        const j = neighbour(i, d);
        if (j < 0 || blocked.includes(j)) continue;
        const v = level[i] * openness(i, d, turns[i]) * openness(j, opposite(d), turns[j]);
        if (v > level[j] + 0.001) {
          level[j] = v;
          step[j] = step[i] + 1;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return { level, step };
}

// light standing in the tube on side `d` of room i, if it comes from the other end
export function arriving(i, d, level, step, turns) {
  const j = neighbour(i, d);
  if (j < 0 || step[j] >= step[i]) return 0;
  return level[j] * openness(j, opposite(d), turns[j]);
}

export { SIDES, LAMP };
