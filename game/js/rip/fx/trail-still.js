// The trails as small still pictures for lists and cards: a curved run of the real pieces, the newest at the upper right. Plain canvas.
//
//   drawTrail(ctx, id, size, { a, b })     into a square of size × size at 0,0. Clear behind it. An unknown one draws nothing
import { P } from '../../throwfx/ink.js';
import { DRAW } from './shapes.js';
const TAU = Math.PI * 2;
let sheet = null;
/** one drawing of shapes.js in three colours, s from its middle to its edge */
function drawn(x, name, X, Y, s, turn, lit, body, ink = body, wide = 1) {
  const n = 128,
    c = (sheet ||= Object.assign(document.createElement('canvas'), { width: n, height: n })),
    y = c.getContext('2d', { willReadFrequently: true });
  y.setTransform(1, 0, 0, 1, 0, 0);
  y.fillStyle = '#000';
  y.fillRect(0, 0, n, n);
  y.setTransform(n / 216, 0, 0, n / 216, n / 2, n / 2);
  y.lineJoin = y.lineCap = 'round';
  DRAW[name](y);
  // red: the lit plane, green: all of it, blue: the details
  const im = y.getImageData(0, 0, n, n),
    d = im.data,
    [L, B, I] = [lit, body, ink].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  for (let i = 0; i < d.length; i += 4) {
    const c = d[i + 2] > 127 ? I : d[i] > 127 ? L : B;
    d[i + 3] = d[i + 1];
    for (let j = 0; j < 3; j++) d[i + j] = c[j];
  }
  y.setTransform(1, 0, 0, 1, 0, 0);
  y.putImageData(im, 0, 0);
  x.save();
  x.translate(X, Y);
  x.rotate(turn);
  x.drawImage(c, -s * wide, -s, 2 * s * wide, 2 * s);
  x.restore();
}
const blob = (x, c, l) => {
  x.fillStyle = c;
  x.beginPath();
  l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.fill();
};
const disc = (x, c, a, b, r, s = r) => {
  x.fillStyle = c;
  x.beginPath();
  x.ellipse(a, b, r, s, 0, 0, TAU);
  x.fill();
};
const star = (x, c, a, b, r, k, turn) =>
  blob(x, c, Array.from({ length: 10 }, (_, i) => {
    const q = (i * Math.PI) / 5 + turn, z = i % 2 ? r * k : r;
    return [a + Math.sin(q) * z, b - Math.cos(q) * z];
  })); // prettier-ignore
/** t 0 the oldest .. 1 the newest: its place on the way, and which way that goes */
const way = (t) => ({
  x: 0.13 + 0.66 * t,
  y: 0.84 - 0.64 * t + 0.1 * Math.sin(t * Math.PI),
  a: Math.atan2(-0.64 + 0.314 * Math.cos(t * Math.PI), 0.66),
});
/** n of them, in turns to both sides, so far off the way */
const run = (n, off, f) => {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      w = way(t),
      s = i % 2 ? 1 : -1;
    f(w.x - Math.sin(w.a) * off * s, w.y + Math.cos(w.a) * off * s, t, s, i, w.a);
  }
};
const LEAF = [
  ['#d9793a', '#b3532f'],
  ['#c9a13f', '#93732f'],
  ['#8f9445', '#666b32'],
];
const STILL = {
  sparks: (x) =>
    run(9, 0.07, (X, Y, t, s, i, a) => {
      const q = a + s * (0.35 + 0.1 * (i % 3)),
        l = 0.08 + 0.09 * t,
        w = 0.016 + 0.018 * t,
        c = Math.cos(q),
        d = Math.sin(q),
        dia = (k) => [[X + c * l * k, Y + d * l * k], [X - d * w * k, Y + c * w * k], [X - c * l * k, Y - d * l * k], [X + d * w * k, Y - c * w * k]]; // prettier-ignore
      blob(x, '#e88a3c', dia(1));
      blob(x, '#f6c866', dia(0.5));
    }),
  stars: (x) =>
    run(5, 0.05, (X, Y, t, s, i) => {
      star(x, '#dd9a40', X, Y, 0.07 + 0.1 * t, 0.5, i * 0.7);
      star(x, '#f9e2a4', X, Y, 0.035 + 0.05 * t, 0.5, i * 0.7);
    }),
  petals: (x) => run(5, 0.07, (X, Y, t, s, i) => drawn(x, 'petal', X, Y, 0.08 + 0.09 * t, i * 1.3, '#f3b1c4', '#dd7f9b', '#c4597b')), // prettier-ignore
  paint: (x, { a, b }) =>
    run(5, 0.05, (X, Y, t, s, i) => {
      const c = i % 3 === 2 ? b : a,
        r = 0.05 + 0.06 * t;
      disc(x, c, X, Y, r * 1.2, r * 0.85);
      disc(x, c, X + r * 1.5, Y - r * 0.7, r * 0.3);
      disc(x, c, X - r * 1.2, Y + r * 0.9, r * 0.24);
    }),
  snow: (x) => run(5, 0.05, (X, Y, t, s, i) => drawn(x, 'snow', X, Y, 0.09 + 0.09 * t, i * 0.4, '#e6eef4', '#b4cbe0', '#e6eef4')), // prettier-ignore
  bubbles: (x) => run(6, 0.08, (X, Y, t, s, i) => drawn(x, 'bubble', X, Y, 0.05 + 0.03 * (i % 3) + 0.05 * t, 0, '#e4f2f4', '#8cc7d8')), // prettier-ignore
  ribbon: (x, { a, b }) => {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const p = way(i / n),
        q = way((i + 1) / n),
        c = i % 2 ? a : b,
        s = 0.06 + 0.03 * (i / n),
        l = Math.hypot(q.x - p.x, q.y - p.y) / 2;
      drawn(x, 'twist', (p.x + q.x) / 2, (p.y + q.y) / 2, s, Math.atan2(q.y - p.y, q.x - p.x), c, c, c, (l * 1.12) / s); // prettier-ignore
    }
  },
  leaves: (x) => run(5, 0.06, (X, Y, t, s, i) => drawn(x, 'leaf', X, Y, 0.09 + 0.09 * t, i * 1.1 - 0.6, LEAF[i % 3][0], LEAF[i % 3][1])), // prettier-ignore
  mist: (x) =>
    run(4, 0.03, (X, Y, t) => {
      const r = 0.07 + 0.05 * t;
      for (const [c, k, u] of [['#94a8bd', 1, 0.18], ['#b7c6d4', 0.86, -0.06]]) for (const [p, q, z] of [[-0.8, 0.12, 0.62], [0.05, -0.2, 0.8], [0.85, 0.15, 0.58]]) disc(x, c, X + p * r, Y + (q + u) * r, z * r * k); // prettier-ignore
    }),
  notes: (x) => run(5, 0.09, (X, Y, t, s, i) => drawn(x, 'note', X, Y - 0.03, 0.1 + 0.08 * t, s * 0.2, ['#ffd56b', '#ff8a6a', '#8fe0c8'][i % 3], ['#ffd56b', '#ff8a6a', '#8fe0c8'][i % 3], ['#ffd56b', '#ff8a6a', '#8fe0c8'][i % 3])), // prettier-ignore
  fireflies: (x) => run(4, 0.08, (X, Y, t, s) => drawn(x, 'firefly', X, Y, 0.11 + 0.06 * t, s * 0.35, '#f2dc6a', '#b9cf5a', '#4a4a3a')), // prettier-ignore
  spray: (x) => run(9, 0.09, (X, Y, t, s, i, a) => drawn(x, 'drop', X, Y, 0.06 + 0.06 * t, a + 0.4 * s - 1.57, '#cfe8f0', '#6fb4d2')), // prettier-ignore
  rain: (x) =>
    run(6, 0.04, (X, Y, t, s, i) => {
      const w = 0.026,
        y = Y - 0.04;
      blob(x, '#79a9c9', [[X, y - 0.13], [X + w, y + 0.05], [X, y + 0.1], [X - w, y + 0.05]]); // prettier-ignore
      if (i % 2) return;
      x.strokeStyle = '#8fb9d4';
      x.lineWidth = 0.026;
      x.beginPath();
      x.ellipse(X, Math.min(0.94, Y + 0.13), 0.085, 0.036, 0, 0, TAU);
      x.stroke();
    }),
};
const PAPER = ['#f2552c', '#ffd56b', '#4fc3c9', '#fff1d6'];
Object.assign(STILL, {
  confetti: (x) =>
    run(13, 0.1, (X, Y, t, s, i) => {
      const r = 0.032 + 0.03 * t,
        w = 0.45 + 0.55 * ((i * 0.37) % 1),
        q = i * 1.9,
        [c, d] = [Math.cos(q) * r, Math.sin(q) * r],
        k = (i % 3) * 0.035 - 0.035;
      blob(x, PAPER[i % 4], [[X - c - d * w, Y + k - d + c * w], [X + c - d * w, Y + k + d + c * w], [X + c + d * w, Y + k + d - c * w], [X - c + d * w, Y + k - d - c * w]]); // prettier-ignore
    }),
  lightning: (x) => run(4, 0.05, (X, Y, t, s, i) => drawn(x, 'bolt', X, Y + 0.03, 0.13 + 0.07 * t, (i % 3) * 0.3 - 0.2, '#fff1a8', '#f5b92e')), // prettier-ignore
});
export function drawTrail(ctx, id, size, { a = P.vermilion, b = P.cream } = {}) {
  if (typeof id !== 'string' || !Object.hasOwn(STILL, id)) return;
  ctx.save();
  ctx.scale(size, size);
  STILL[id](ctx, { a, b });
  ctx.restore();
}
