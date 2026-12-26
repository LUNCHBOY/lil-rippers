// What is painted over the opening: rays, speed lines, impacts, rain, confetti. Drawn twelve times a second, as by hand, on a picture of 1280 x 720.
//   paint(x, k, t, { calm, soft, colour })     x: a 2d context in those measures, k: the shot, t: seconds in it. soft: gentle flashes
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
/** when something hits something, in seconds of its shot */
const HITS = { mexclash: [B, 3 * B], clash1: [0.3], clash2: [0.3], clash3: [0.3], clash4: [0.3] };
/** when the name of the game comes */
export const TITLE = { roof: 4 * B, all: 4 * B };
/** a leap, a slide, a ride: where the lines of speed run to, and none where one just stands and looks */
const DASH = { alleyrun: -0.16, slide: 0.1, orca: -0.08 },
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
    star = (cx, cy, R) => {
      for (const [m, c] of [
        [1.25, BUTTER],
        [1, CREAM],
      ]) {
        x.fillStyle = c;
        x.beginPath();
        for (let i = 0; i < 30; i++) {
          const q = R * m * (i % 2 ? 0.42 : ran(0.8, 1.35)),
            a = (i * PI) / 15;
          x.lineTo(cx + q * cos(a), cy + q * sin(a));
        }
        x.fill();
      }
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
  if (k === 'eyes') {
    // the dark round the first light
    const on = t >= 2 * B,
      g = x.createRadialGradient(640, 420, 60, 640, 420, on ? 720 : 560);
    g.addColorStop(0, on ? '#0b0a2200' : '#0b0a22b8');
    g.addColorStop(1, on ? '#0b0a22aa' : '#0b0a22');
    x.fillStyle = g;
    x.fillRect(-OVER, -OVER, W + 2 * OVER, H + 2 * OVER);
    fill(INK, 1 - t / 0.5);
    flash(0.55, 2.6, 2 * B, '#ffe9b0');
  } else if (DASH[k]) streaks(0.6, 26, DASH[k]), flash(k === 'alleyrun' ? 0 : 0.36, 3.6);
  else if (k === 'nose') flash(0.4, 2.4, 0, '#ffe9b0');
  else if (k === 'roof') {
    if (t < TITLE.roof) rays(760, 330, CREAM, 0.3, 34, 470, 0.025);
    else rays(640, 330, CREAM, 0.42, 30, 560, 0.03), flash(0.7, 2.6, TITLE.roof);
  } else if (BURST.test(k)) rays(640, 360, CREAM, 0.26, 30, 560, 0.02), flash(0.36, 3.6);
  else if (HITS[k]) {
    const at = HITS[k].findLast((q) => t >= q),
      u = at === undefined ? -1 : t - at,
      [cx, cy] = [625, 330];
    if (u < 0) streaks(0.66, 30, 0);
    else if (u < 0.2) rays(cx, cy, BUTTER, 0.85, 26, 120, 0.05), star(cx, cy, 330 * (1.15 - u * 2)), flash(0.32, 3, at);
    else if (u < 0.75) rays(cx, cy, CREAM, 0.5 - u * 0.3, 40, 430, 0.03), star(cx, cy, 95 - 90 * (u - 0.2) + 20 * (s % 2));
    else streaks(0.4, 18, 0);
  } else if (k === 'loss') {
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
  } else if (k === 'sun') {
    if (t > 6 * B) rays(560, 330, CREAM, 0.34, 32, 480, 0.024);
    flash(0.25, 1.6, 6 * B);
  } else if (LOOK.test(k)) flash(0.36, 3.6);
  else if (k === 'row') flash(0.5, 4);
  else if (k === 'rip') {
    if (t < B) rays(520, 420, INK, 0.3 * min(1, t / B), 30, 520, 0.03);
    else rays(700, 300, CREAM, 0.6, 40, 400, 0.03), flash(0.75, 4, B);
  } else if (k === 'face') streaks(0.24, 14, -0.1), flash(0.5, 4);
  else if (k === 'all') {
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
  } else if (k === 'home') fill('#fff6e0', max(0.55 - t * 1.4, (t - 4 * B + 0.24) / 0.2));
}
