// mouse, touch and keys. tap a window to turn it clockwise, or drag the ring either way
import { centreOf } from './scene.js';

export function listen(canvas, g) {
  let down = null;
  let picked = -1; // window chosen with the arrow keys
  const { drums, sound } = g;

  function windowAt(x, y) {
    let best = -1, gap = 0.56;
    for (let i = 0; i < 9; i++) {
      const [cx, cy] = centreOf(i);
      const d = Math.hypot(x - cx, y - cy);
      if (d < gap) { gap = d; best = i; }
    }
    return best;
  }
  const spot = (e) => {
    const b = canvas.getBoundingClientRect();
    const sx = e.clientX - b.left, sy = e.clientY - b.top;
    const [x, y] = g.toWall(sx, sy);
    return { sx, sy, x, y };
  };

  canvas.addEventListener('pointerdown', (e) => {
    sound.start();
    if (e.button > 0) return;
    const p = spot(e);
    g.pointer = { ...p, down: true, at: g.time };
    g.tapped = { ...p, at: g.time };
    if (!g.playing) { g.hurry = 0.6; return; }
    const i = windowAt(p.x, p.y);
    if (i < 0) return;
    const [cx, cy] = centreOf(i);
    down = { i, ...p, cx, cy, angle: Math.atan2(p.y - cy, p.x - cx), dragging: false, id: e.pointerId };
    canvas.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = spot(e);
    g.pointer = { ...p, down: g.pointer?.down, at: g.time };
    if (!down) {
      const i = g.playing ? windowAt(p.x, p.y) : -1;
      canvas.style.cursor = i >= 0 ? (drums.handles[i] ? 'grab' : 'default') : '';
      return;
    }
    if (e.pointerId !== down.id) return;
    const angle = Math.atan2(p.y - down.cy, p.x - down.cx);
    if (!down.dragging && Math.hypot(p.sx - down.sx, p.sy - down.sy) > 9 && g.playing) {
      down.dragging = drums.grab(down.i, down.angle);
      if (!down.dragging) { drums.nudge(down.i, 1); g.stuckAt = g.time; down = null; return; }
      canvas.style.cursor = 'grabbing';
    }
    if (down.dragging) drums.drag(angle);
  });

  function up(e) {
    if (g.pointer) g.pointer.down = false;
    if (e.pointerType === 'touch') g.pointer = null;
    if (!down) return;
    if (down.dragging) {
      if (drums.release()) g.turnsMade++;
    } else if (g.playing && e.type === 'pointerup') {
      if (drums.nudge(down.i, 1)) g.turnsMade++; else g.stuckAt = g.time;
    }
    down = null;
    canvas.style.cursor = '';
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!down) g.pointer = null; });

  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input')) return; // typing a name
    if (e.target.closest?.('button, a, dialog') && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (g.playing && steps[e.key]) {
      const [dx, dy] = steps[e.key];
      if (picked < 0) picked = 8;
      else {
        const x = Math.min(2, Math.max(0, (picked % 3) + dx)), y = Math.min(2, Math.max(0, Math.floor(picked / 3) + dy));
        picked = y * 3 + x;
      }
      e.preventDefault();
    } else if (e.key === 'Enter' || e.key === ' ') {
      sound.start();
      g.tapped = { at: g.time };
      if (!g.playing) g.hurry = 0.6;
      if (g.playing && picked >= 0) { if (drums.nudge(picked, e.shiftKey ? -1 : 1)) g.turnsMade++; else g.stuckAt = g.time; }
      e.preventDefault();
    } else if (e.key === 'm') g.ui.mute();
    else return;
    g.picked = g.playing ? picked : -1;
  });
}
