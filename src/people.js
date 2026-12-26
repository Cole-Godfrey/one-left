// people in the street are only ever seen as shadows on the wall
import { canvas } from './paint.js';

const S = 90;
function shadow(w, h, draw) {
  const away = 4000;
  const image = canvas(w * S, h * S, (g) => {
    g.shadowColor = '#04070d';
    g.shadowBlur = 16;
    g.shadowOffsetX = away;
    g.translate(-away, 0);
    g.scale(S, S);
    g.fillStyle = '#000';
    draw(g);
    draw(g);
  });
  return { w, h, foot: 1, image };
}

function body(g, x, base, tall, wide, hat) {
  const top = base - tall;
  const head = tall * 0.075;
  g.beginPath();
  g.arc(x, top + head * 1.1, head, 0, 7);
  g.fill();
  if (hat) {
    g.beginPath();
    g.roundRect(x - head * 1.7, top + head * 0.25, head * 3.4, head * 0.34, head * 0.1);
    g.roundRect(x - head * 0.95, top - head * 0.8, head * 1.9, head * 1.2, head * 0.3);
    g.fill();
  }
  // coat
  g.beginPath();
  g.moveTo(x - wide * 0.3, top + head * 2);
  g.quadraticCurveTo(x - wide * 0.62, top + head * 2.6, x - wide * 0.58, top + tall * 0.5);
  g.lineTo(x - wide * 0.62, top + tall * 0.72);
  g.lineTo(x + wide * 0.62, top + tall * 0.72);
  g.lineTo(x + wide * 0.58, top + tall * 0.5);
  g.quadraticCurveTo(x + wide * 0.62, top + head * 2.6, x + wide * 0.3, top + head * 2);
  g.fill();
  g.fillRect(x - wide * 0.34, top + tall * 0.7, wide * 0.26, tall * 0.3);
  g.fillRect(x + wide * 0.08, top + tall * 0.7, wide * 0.26, tall * 0.3);
}

let cast;
export function people() {
  if (!cast) {
    cast = {
      hat: shadow(2.2, 4.1, (g) => body(g, 1.1, 4, 3.6, 0.86, true)),
      plain: shadow(2.2, 4.1, (g) => { body(g, 1.1, 4, 3.4, 0.8, false); g.fillRect(1.5, 2.3, 0.42, 0.55); }),
      child: shadow(2.6, 4.1, (g) => { body(g, 0.85, 4, 3.5, 0.8, false); body(g, 1.85, 4, 2.1, 0.6, false); g.save(); g.translate(1.4, 2.35); g.rotate(-0.5); g.fillRect(-0.4, -0.05, 0.8, 0.1); g.restore(); }),
      umbrella: shadow(3, 4.6, (g) => { body(g, 1.5, 4.5, 3.3, 0.8, false); g.beginPath(); g.moveTo(0.2, 1.3); g.quadraticCurveTo(1.5, -0.7, 2.8, 1.3); g.quadraticCurveTo(1.5, 0.95, 0.2, 1.3); g.fill(); g.fillRect(1.47, 0.6, 0.06, 1.8); }),
    };
  }
  return cast;
}
