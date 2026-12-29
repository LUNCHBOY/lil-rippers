// What is painted over the opening: rays, speed lines, impacts, rain, confetti. Drawn twelve times a second, as by hand, on a picture of 1280 x 720.
//   paint(x, k, t, { calm, soft, hits })     x: a 2d context in those measures, k: the shot, t: seconds in it. soft: gentle flashes. hits: when something
// hits something, [second, how hard]
import { dice } from '../../ui/shapes.js';
const CREAM = '#fff1d6',
  BUTTER = '#ffd56b',
  INK = '#0b0a22',
  W = 1280,
  H = 720,
  // the picture may be cut, never be too small: everything goes a good way over the edge
  OVER = 700,
  B = 60 / 126,
  { sin, cos, PI, max, min } = Math,
  TAU = PI * 2;
export const BEAT = B;
/** when the name of the game comes */
export const TITLE = { roof: 4 * B, all: B };
/** a leap, a slide, a ride: where the lines of speed run to, and none where one just stands and looks */
const DASH = { orca: -0.08 },
  BURST = /^(alleyjump|mexbus|surf|balloon)$/,
  LOOK = /^(sphinx|toe|giraffe|friends)$/;
export function paint(x, k, t, o = {}) {
  const s = Math.floor(t * 12),
    r = dice(s * 7919 + k.length * 104729 + 13),
    ran = (a, b) => a + (b - a) * r(),
    rays = (cx, cy, colour, alpha, n, from, wide) => {
      x.globalAlpha = alpha;
      x.fillStyle = colour;
      x.beginPath();
      for (let i = 0; i < n; i++) {
        const a = ((i + ran(-0.35, 0.35)) / n) * TAU,
          b = wide * ran(0.3, 1.2),
          q = from * ran(0.85, 1.5);
        x.moveTo(cx + q * cos(a), cy + q * sin(a));
        x.lineTo(cx + 1900 * cos(a - b), cy + 1900 * sin(a - b));
        x.lineTo(cx + 1900 * cos(a + b), cy + 1900 * sin(a + b));
      }
      x.fill();
      x.globalAlpha = 1;
    },
    streaks = (alpha, n, slope) => {
      x.globalAlpha = alpha;
      x.fillStyle = CREAM;
      x.beginPath();
      for (let i = 0; i < n; i++) {
        const l = ran(260, 800),
          w = ran(2, 7),
          X = ran(-OVER, W + 200),
          Y = r() < 0.5 ? ran(-120, 230) : ran(500, H + 120);
        x.moveTo(X, Y);
        x.lineTo(X + l * 0.7, Y + l * 0.7 * slope - w / 2);
        x.lineTo(X + l, Y + l * slope);
        x.lineTo(X + l * 0.7, Y + l * 0.7 * slope + w / 2);
      }
      x.fill();
      x.globalAlpha = 1;
    },
    fill = (colour, a) => {
      if (a <= 0) return;
      x.globalAlpha = min(1, a);
      x.fillStyle = colour;
      x.fillRect(-OVER, -OVER, W + 2 * OVER, H + 2 * OVER);
      x.globalAlpha = 1;
    },
    // a flash that fades. Whoever wants less gets a third of it
    flash = (a, speed, at = 0, colour = CREAM) => t >= at && fill(colour, (a - (t - at) * speed) * (o.calm ? 0 : o.soft ? 0.35 : 1));
  const storm = /^l\d$/.test(k);
  if (k === 'eyes' || k === 'wake') {
    // the dark round the first light
    const on = t >= 2 * B,
      g = x.createRadialGradient(640, 420, 60, 640, 420, on ? 720 : 560);
    // the second time it is almost morning already
    g.addColorStop(0, on ? '#0b0a2200' : k === 'wake' ? '#0b0a2266' : '#0b0a22b8');
    g.addColorStop(1, on ? '#0b0a22aa' : k === 'wake' ? '#0b0a22dd' : '#0b0a22');
    x.fillStyle = g;
    x.fillRect(-OVER, -OVER, W + 2 * OVER, H + 2 * OVER);
    fill(INK, 1 - t / 0.5);
    flash(0.55, 2.6, 2 * B, '#ffe9b0');
  } else if (DASH[k]) streaks(0.6, 26, DASH[k]), flash(0.36, 3.6);
  else if (k === 'nose') flash(0.4, 2.4, 0, '#ffe9b0');
  else if (k === 'roof') {
    if (t < TITLE.roof) rays(760, 330, CREAM, 0.3, 34, 470, 0.025);
    else rays(640, 330, CREAM, 0.42, 30, 560, 0.03), flash(0.7, 2.6, TITLE.roof);
  } else if (BURST.test(k)) rays(640, 360, CREAM, 0.26, 30, 560, 0.02), flash(0.36, 3.6);
  else if (o.hits && k !== 'rip') {
    // the hit itself is in the battle. Here only the picture jumps with it
    for (const [at, hard] of o.hits) {
      const u = t - at;
      if (u >= 0 && u < 0.32) rays(640, 360, CREAM, 0.55 * hard * (1 - u / 0.32), 34, 560, 0.026), flash(0.4 * hard, 3.4, at);
    }
  } else if (k === 'sig') {
    if (t < 0.12) fill(INK, 0.6 - t * 3);
    rays(640, 330, t % 0.17 < 0.085 ? BUTTER : CREAM, 0.42, 36, 520, 0.034);
    flash(0.6, 3, 0.1);
  } else if (k === 'sun') {
    if (t > 1.5 * B) rays(640, 330, CREAM, 0.26 * min(1, t / B - 1.5), 32, 520, 0.024);
  } else if (LOOK.test(k)) flash(0.36, 3.6);
  else if (k === 'rip') {
    if (t < B) rays(640, 380, INK, 0.3 * min(1, t / B), 30, 560, 0.03);
    else t < 1.6 * B && rays(700, 380, CREAM, 0.5, 36, 560, 0.028), flash(0.6, 4, B);
  } else if (k === 'all') {
    const q = dice(55441);
    for (let i = 0; i < 230; i++) {
      const X = -300 + q() * (W + 600),
        Y = -H + q() * H * 1.9,
        v = 70 + q() * 130,
        z = q() * 6;
      x.fillStyle = [BUTTER, CREAM, '#ff6a3c', '#4f8df0', '#ef3f7c', '#5fc48f'][i % 6];
      const X1 = X + 18 * sin(t * 3 + z),
        Y1 = Y + v * t * 1.2;
      x.beginPath();
      for (const a of [0, 1.1, 3.14, 4.2]) x.lineTo(X1 + 10 * cos(z + t * 4 + a), Y1 + 7 * sin(z + t * 4 + a));
      x.fill();
    }
    flash(0.4, 2.6);
    if (t >= TITLE.all) flash(0.6, 2.6, TITLE.all);
  }
  if (storm) {
    // lightning, once, behind whoever waits there
    if (k === 'l1') flash(0.6, 2.2, 2 * B, '#dfe6ff');
    x.strokeStyle = '#dfeaff';
    for (let i = 0; i < 190; i++) {
      const X = ran(-300, W + 400),
        Y = ran(-120, H + 60),
        l = ran(30, 95);
      x.globalAlpha = ran(0.3, 0.68);
      x.lineWidth = [1, 2, 2, 3][i % 4];
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(X - l * 0.22, Y + l);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
}
