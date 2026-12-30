import { ink, blue, teal, gold, red, white, paint, sign } from './hall.js';
import { arc, cloth, dice, flat, floorOn, rect, tone } from '../kit/draw.js';
import { NEON, glow } from './festival.js';
import { ground, paving } from '../kit/ground.js';
import { parasol, bench, bush, lampPost } from '../kit/things.js';
import { palm } from '../kit/palm.js';
import { PALMS } from './plan.js';

const { PI, sin, cos, abs, min, max } = Math;
const LIT = ['#ffd98a', '#ffc36a', '#ffe9b8', '#8fd0ff', '#ff9ac0'];
/** one tower of the far bank, its front to +z. kind: offices with rows of windows, flats with balconies, long bands, a crown of ribs, a round one */
function tower(o, h, kind, i, r) {
  const c = ['#34508e', '#3d4488', '#4a5a9c', '#5a4284', '#46407c', '#2f5f92'][(i * 5) % 6],
    dark = '#232a5e',
    w = [6, 5.4, 6, 4.8, 5.2][kind],
    Z = w / 2 + 0.07,
    pane = (a, b, y0, y1, k) => flat(o, rect(a, y0, b, y1), Z, k, glow(k)),
    box = (y, H, W, k) => o.box([0, y, 0], [W, H, W], paint(k));
  if (kind === 4) {
    // round, with a ring of light on every other floor
    o.lathe([0, -1, 0], [[w / 2, 0], [w / 2, h], [w * 0.36, h + 1.4], [w * 0.3, h + 1.4], [w * 0.3, h + 2.6], [0, h + 2.6]], paint(c)); // prettier-ignore
    for (let y = 1.4; y < h - 2; y += 3.1) {
      const n = 14, a0 = 0.2 + r() * 5, m = 5 + ((r() * 8) | 0), k = r.of(LIT); // prettier-ignore
      for (let j = 0; j < m; j++) {
        const p = (u, v) => { const a = a0 + (u / n) * 2 * PI; return [sin(a) * (w / 2 + 0.09), v, cos(a) * (w / 2 + 0.09)]; }; // prettier-ignore
        o.poly([p(j, y), p(j + 0.8, y), p(j + 0.8, y + 1.2), p(j, y + 1.2)], glow(k));
      }
    }
    return;
  }
  o.span([-w / 2, -1.5, -w / 2], [w / 2, h, w / 2], { ...paint(c), skip: 'y' });
  if (kind === 0) {
    // offices: a grid, and whoever is still up
    for (let y = 1; y < h - 1; y += 2.2) {
      o.box([0, y, 0], [w + 0.1, 0.5, w + 0.1], { ...paint(dark), skip: 'yYz' });
      for (let k = 0; k < 4; k++) if (r() < 0.5) pane(-2.7 + k * 1.45, -1.72 + k * 1.45, y + 0.5, y + 1.5, r.of(LIT));
    }
    box(h + 0.9, 1.8, 3.4, tone(c, 0.12)), o.rod([0.8, h + 1.8, 0], [0.8, h + 5, 0], 0.07, paint(dark));
  } else if (kind === 1) {
    // flats: balconies on one side, curtains in all colours on the other
    for (let y = 0.8; y < h - 1.4; y += 2.6) {
      o.span([-w / 2, y, w / 2], [0.3, y + 0.55, w / 2 + 0.55], { ...paint(tone(c, 0.2)), skip: 'z' });
      if (r() < 0.62) pane(-2.2, -0.2, y + 0.55, y + 1.8, r.of(LIT));
      if (r() < 0.5) pane(0.95, 1.95, y + 0.3, y + 1.8, r.of(LIT));
    }
    o.span([-w / 2, h, -w / 2], [0.3, h + 2.4, w / 2], { ...paint(tone(c, 0.1)), skip: 'y' });
  } else if (kind === 2) {
    // a bank: long bands of light, broken where a floor has gone home, and a roof that slants
    for (let y = 1.2; y < h - 1; y += 1.9) {
      const a = r.in(-2.7, -0.6), b = r.in(0.2, 2.7); // prettier-ignore
      if (r() < 0.72) pane(a, b, y, y + 0.8, LIT[i % 3]);
    }
    const [a, b] = [w / 2, h + 3]; // prettier-ignore
    o.poly([[-a, h, a], [a, h, a], [a, b, a]], paint(c)), o.poly([[-a, h, a], [a, b, a], [a, b, -a], [-a, h, -a]], paint(tone(c, 0.25))), o.poly([[a, h, a], [a, h, -a], [a, b, -a], [a, b, a]], paint(tone(c, -0.1))); // prettier-ignore
    o.rod([-a, h + 0.05, a + 0.05], [a, b + 0.05, a + 0.05], 0.12, glow(NEON[i % 6], { seg: 4 }));
  } else {
    // ribs from the foot to the crown, light between them
    for (const x of [-2.2, -0.75, 0.75, 2.2]) o.span([x - 0.2, -1, w / 2], [x + 0.2, h + 1.2, w / 2 + 0.3], { ...paint(tone(c, 0.28)), skip: 'yz' });
    for (let y = 1; y < h - 1; y += 2.9) for (const x of [-1.95, -0.5, 0.95]) if (r() < 0.55) pane(x, x + 1.0, y, y + 1.9, LIT[(i + (y | 0)) % 5]);
    box(h + 0.5, 1, w * 0.72, tone(c, 0.1)), o.lathe([0, h + 1, 0], [[1.3, 0], [0.7, 1.6], [0.1, 2], [0.06, 6]], paint(tone(c, 0.2))), o.ball([0, h + 7.1, 0], 0.22, glow('#ff5a5a', { seg: 5, rings: 3 })); // prettier-ignore
  }
}

export function harbour(o) {
  const r = dice(324);
  floorOn(o, rect(-180, -180, 180, 180), '#1a2a6c', -1.12);
  // the lights of both banks lie in the water, drawn out long
  for (let i = 0; i < 1300; i++) {
    const x = r() * 160 - 80,
      z = r() * 160 - 80,
      lamp = r() < 0.34;
    floorOn(o, rect(x, z, x + 0.5 + r() * (lamp ? 2 : 3), z + 0.07 + r() * (lamp ? 0.3 : 0.19)), lamp ? r.of([...NEON, '#ffd98a', '#ffd98a']) : r.of(['#2c4a9c', '#3f63b8', '#14205a']), -1.09 + (i % 24) * 0.005, lamp ? { m: 'glow' } : undefined); // prettier-ignore
  }
  // A double steel bow over the ferry channel, with a suspended road.
  o.in(-48, 0, 4, Math.PI / 2, (q) => {
    for (const s of [-1, 1]) {
      // the towers: sandstone, three steps narrower towards the top, with a tall niche on every side one sees
      const X = s * 42, stone = '#dcab8b'; // prettier-ignore
      q.box([X, 1, 0], [6.4, 5, 12.6], paint(tone(stone, -0.12)));
      q.box([X, 9.6, 0], [5.4, 12.2, 11.2], paint(stone));
      q.box([X, 15.9, 0], [6.1, 0.8, 11.9], paint(white));
      q.box([X, 17.3, 0], [4.7, 2, 9.8], paint(tone(stone, 0.1)));
      q.box([X, 18.5, 0], [5.1, 0.5, 10.3], paint(white));
      for (const y of [6.4, 9.1, 11.8]) q.box([X, y, 0], [5.52, 0.22, 11.32], paint(tone(stone, -0.2)));
      for (const [yaw, d, w] of [[0, 5.66, 1.05], [PI, 5.66, 1.05], [PI / 2, 2.76, 1.7], [-PI / 2, 2.76, 1.7]])
        q.in(X, 0, 0, yaw, (f) => {
          const niche = (x, k, z, c) => flat(f, [[x - k, 4.4], [x + k, 4.4], ...arc(x, 12.4, k, 0, PI, 9)], d + z, c); // prettier-ignore
          for (const x of yaw % PI ? [-2.7, 2.7] : [0]) niche(x, w + 0.3, 0.02, tone(stone, 0.22)), niche(x, w, 0.06, '#3d2f5e'), flat(f, [[x - 0.28, 7.2], [x + 0.28, 7.2], ...arc(x, 10, 0.28, 0, PI, 6)], d + 0.1, '#ffd98a', glow('#ffd98a')); // prettier-ignore
        });
      const p = (i, h = 0) => [i * 3, 4 + (1 - (i / 14) ** 2) * (22 + h), s * 4.3];
      for (let i = -14; i < 14; i++) {
        for (const h of [0, 3.8]) q.rod(p(i, h), p(i + 1, h), 0.38, paint(ink));
        if (i > -14 && i < 13) q.rod(p(i, i % 2 ? 0 : 3.8), p(i + 1, i % 2 ? 3.8 : 0), 0.19, paint(blue));
        if (Math.abs(i) < 13) q.rod(p(i), [i * 3, 9, s * 4.3], 0.11, paint(ink));
        if (i % 2 === 0) q.rod(p(i, 3.8), [i * 3, p(i, 3.8)[1], -s * 4.3], 0.19, paint(ink));
        // the whole bow is lit, from one colour to the next
        const a = p(i, 4.3), b = p(i + 1, 4.3), c = NEON[Math.floor(((i + 14) / 28) * 6) % 6]; // prettier-ignore
        q.rod(a, b, 0.26, glow(c, { seg: 5 }));
        q.ball([a[0], a[1] + 0.35, a[2]], 0.34, glow('#fff0c0', { seg: 6, rings: 4 }));
      }
    }
    q.box([0, 8.5, 0], [155, 1.4, 9], paint(ink));
    q.box([0, 9.35, 0], [154.7, 0.32, 9.3], glow('#ffc65a'));
  });
  // Towers and the needle on the far bank.
  for (let i = 0; i < 44; i++) {
    const north = i < 23,
      x = north ? i * 6 - 62 : 51 + r() * 12,
      z = north ? -56 - r() * 14 : (i - 23) * 6 - 54,
      h = 8 + r() * 34;
    o.in(x, 0, z, north ? 0 : -PI / 2, (q) => tower(q, h, (i * 7) % 5, i, r));
  }
  o.lathe(
    [33, 0, -45],
    [
      [1, 0],
      [0.6, 40],
      [3, 43],
      [3, 46],
      [0.4, 47],
      [0.12, 54],
    ],
    paint(gold),
  );
  for (const y of [43.5, 44.5, 45.5]) o.box([33, y, -45], [5.5, 0.45, 5.5], glow(y === 44.5 ? '#ffe7a8' : NEON[0]));
  o.ball([33, 54.2, -45], 0.5, glow('#ff5a5a', { seg: 8, rings: 5 }));
  // far out the other shore: two lines of hills, a small town along the water, and on the last rock a lighthouse
  const hills = (z, H, seed, c) => {
      const top = (x) => H * (0.5 + 0.28 * sin(x * 0.034 + seed) + 0.16 * sin(x * 0.081 + seed * 2.3)) * min(1, max(0, 1.12 - (abs(x - 8) / 118) ** 4));
      for (let i = 0; i < 40; i++) { const [a, b] = [-112 + i * 6, -106 + i * 6]; o.poly([[b, -1.1, z], [a, -1.1, z], [a, top(a), z], [b, top(b), z]], paint(c)); } // prettier-ignore
      return top;
    };
  hills(158, 17, 1, '#54398f');
  const near = hills(140, 9.5, 4, '#33307c');
  for (let i = 0; i < 46; i++) {
    const x = -88 + i * 4 + r() * 2.4, y = 0.1 + r() ** 2 * max(0, near(x) - 1.6), w = 0.5 + r() * 0.5, c = r.of(['#ffd98a', '#ffc36a', '#ffe9b8', '#ff9ac0']); // prettier-ignore
    if (abs(x - 52) < 9) continue; // the rock is dark: only its lamp
    o.poly([[x + w, y, 139.8], [x, y, 139.8], [x, y + 0.75, 139.8], [x + w, y + 0.75, 139.8]], glow(c));
    if (y < 1.4) floorOn(o, rect(x, 116 - w * 9, x + w, 138), tone(c, -0.3), -0.96, glow(tone(c, -0.3))); // and its light in the water
  }
  o.lathe([52, 0, 134], [[9, -1.1], [7.4, 0.9], [4.6, 2.4], [1.4, 3.1], [0, 3.1]], { ...paint('#2a2566'), seg: 9 });
  for (const [y, h, a, b, c] of [[3, 2.6, 1.15, 1.0, white], [5.6, 2.2, 1.0, 0.88, red], [7.8, 2.4, 0.88, 0.76, white]]) o.lathe([52, y, 134], [[a, 0], [b, h]], { ...paint(tone(c, -0.25)), seg: 10 }); // prettier-ignore
  o.lathe([52, 10.2, 134], [[1.15, 0], [1.15, 0.3], [0.6, 0.3]], { ...paint(ink), seg: 10 }), o.lathe([52, 10.5, 134], [[0.66, 0], [0.66, 1.3]], glow('#fff3c4', { seg: 8 })), o.lathe([52, 11.8, 134], [[0.95, 0], [0, 1.0]], { ...paint(red), seg: 10 }); // prettier-ignore
  floorOn(o, rect(51.2, 88, 52.8, 124), '#ffe7a8', -0.955, glow('#ffe7a8'));
  // They all came by boat, with a lamp at the masthead and lights down to the deck.
  for (let i = 0; i < 18; i++) {
    const x = i < 8 ? -30 - r() * 10 : 30 + r() * 13,
      z = r() * 75 - 29;
    const hull = [
      [-0.84, -1.82],
      [0.84, -1.82],
      [0.85, 0.68],
      [0, 2.35],
      [-0.85, 0.68],
    ];
    const deck = hull.map(([dx, dz]) => [x + dx, -0.45, z + dz]);
    o.poly(deck, { ...paint(white), two: 1 });
    const stripe = paint(r.of([red, blue, teal]));
    for (let j = 0; j < hull.length; j++) {
      const a = deck[j],
        b = deck[(j + 1) % hull.length],
        below = ([u, , v], d) => [u, d, v];
      o.poly([a, b, below(b, -0.74), below(a, -0.74)], { ...paint(white), two: 1 });
      o.poly([below(a, -0.74), below(b, -0.74), below(b, -1.18), below(a, -1.18)], { ...stripe, two: 1 });
    }
    o.rod([x, -0.5, z], [x, 5, z], 0.048, paint(ink));
    o.ball([x, 5.1, z], 0.16, glow('#ffe7a8', { seg: 6, rings: 4 }));
    for (let j = 1; j < 9; j++) for (const s of [-1, 1]) o.ball([x, 5.1 - j * 0.6, z + s * j * 0.235], 0.07, glow(NEON[(i + j) % 6], { seg: 5, rings: 3 })); // prettier-ignore
    o.poly(
      [
        [x, 4.9, z],
        [x, -0.4, z + 0.16],
        [x, -0.4, z + 2],
      ],
      { ...paint(r.of([white, red, gold])), two: 1 },
    );
    o.poly(
      [
        [x, 4, z - 0.12],
        [x, -0.4, z - 0.17],
        [x, -0.4, z - 1.8],
      ],
      { ...paint(white), two: 1 },
    );
  }
}

/** a harbour ferry, green and cream, that need not turn round: pointed at both ends, with a wheelhouse for each way */
export function ferry(o) {
  const green = '#127768',
    // the line of a deck, l long and w wide to each side
    P = (l, w, y, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, u = cos(t), v = sin(t); return [Math.sign(u) * abs(u) ** 0.7 * l, y, -Math.sign(v) * abs(v) ** 0.62 * w]; }), // prettier-ignore
    side = (A, B, c) => A.forEach((a, i) => { const j = (i + 1) % A.length; o.poly([a, A[j], B[j], B[i]], paint(c)); }), // prettier-ignore
    top = (A, c) => o.poly(A, paint(c));
  side(P(4.5, 1.35, -0.62), P(5.15, 1.72, 0.42), green);
  side(P(5.17, 1.74, 0.42), P(5.2, 1.76, 0.6), gold), side(P(5.2, 1.76, 0.6), P(5.2, 1.76, 0.92), white);
  top(P(5.2, 1.76, 0.92), '#c98a5c');
  // two decks, all windows
  side(P(4.35, 1.42, 0.92), P(4.35, 1.42, 2.42), white);
  side(P(4.75, 1.72, 2.42), P(4.75, 1.72, 2.58), green), top(P(4.75, 1.72, 2.58), tone(white, -0.12)), o.poly(P(4.75, 1.72, 2.42).reverse(), paint(tone(green, -0.2))); // prettier-ignore
  side(P(2.55, 1.05, 2.58), P(2.55, 1.05, 3.55), white), side(P(2.8, 1.3, 3.55), P(2.8, 1.3, 3.7), green), top(P(2.8, 1.3, 3.7), tone(white, -0.12)); // prettier-ignore
  for (const s of [-1, 1])
    o.in(0, 0, 0, s > 0 ? 0 : PI, (q) => {
      for (let i = -3; i <= 3; i++) {
        const c = i % 3 ? '#ffd98a' : '#ffe9b8'; // prettier-ignore
        flat(q, [[i * 0.98 - 0.36, 1.2], [i * 0.98 + 0.36, 1.2], [i * 0.98 + 0.36, 1.85], ...arc(i * 0.98, 1.85, 0.36, 0, PI, 5, 0.26).slice(1)], 1.5, c, glow(c)); // prettier-ignore
        if (abs(i) < 3) flat(q, rect(i * 0.8 - 0.28, 2.84, i * 0.8 + 0.28, 3.3), 1.12, c, glow(c));
      }
    });
  for (const s of [-1, 1]) {
    // the wheelhouse
    o.lathe([s * 3.5, 2.58, 0], [[0.62, 0], [0.62, 0.42], [0.6, 0.42, '#ffd98a'], [0.6, 0.86], [0.76, 0.86, green], [0.7, 0.98], [0, 1.08]], paint(white)); // prettier-ignore
    o.rod([s * 3.5, 3.6, 0], [s * 3.5, 4.5, 0], 0.03, paint(ink)), o.ball([s * 3.5, 4.55, 0], 0.09, glow(s > 0 ? '#ff5a5a' : '#3fe0b4', { seg: 6, rings: 4 }));
  }
  // the funnel, with a band round it
  o.lathe([0, 3.7, 0], [[0.36, 0], [0.34, 0.42], [0.36, 0.42, gold], [0.35, 0.72], [0.33, 0.72, green], [0.32, 1.05], [0.38, 1.05, ink], [0.38, 1.2], [0, 1.15]], paint(green)); // prettier-ignore
  for (let i = 0; i < 17; i++) for (const s of [-1, 1]) o.ball([-3.9 + i * 0.4875, 2.72, s * 1.66], 0.075, glow(NEON[i % 6], { seg: 5, rings: 3 })); // prettier-ignore
}

/** a trough of glazed clay, shells all round it, for what grows on the quay */
function trough(o, x, z, i) {
  o.hardBox([x, 0.29, z], [3.2, 0.58, 1.8], { s: 'stone' });
  const c = ['#1f8f94', '#2f6fb0', '#c9603f'][i % 3],
    [a, b, e, f] = [1.42, 0.72, 1.55, 0.85];
  o.box([x, 0.04, z], [2.7, 0.08, 1.3], paint(ink));
  for (let k = 0; k < 4; k++)
    o.in(x, 0, z, (k * PI) / 2, (q) => {
      const [u0, z0, u1, z1] = k % 2 ? [b, a, f, e] : [a, b, e, f],
        at = (u, y, l) => { const t = (y - 0.08) / 0.42; return [u, y, z0 + (z1 - z0) * t + l]; }; // prettier-ignore
      q.poly([at(-u0, 0.08, 0), at(u0, 0.08, 0), at(u1, 0.5, 0), at(-u1, 0.5, 0)], paint(c));
      const n = k % 2 ? 3 : 6, w = (u0 * 2 - 0.06) / n; // prettier-ignore
      for (let j = 0; j < n; j++)
        for (const [r, col, l] of [[0.47, white, 0.008], [0.33, tone(c, 0.3), 0.016], [0.17, white, 0.024]]) q.poly(arc(-u0 + 0.03 + (j + 0.5) * w, 0.13, w * r, 0, PI, 8, 0.3 * (r / 0.47)).map(([u, y]) => at(u, y, l)), { ...paint(col), m: 'mark' }); // prettier-ignore
    });
  o.box([x, 0.545, z], [3.24, 0.09, 1.84], paint(white));
  floorOn(o, rect(x - 1.5, z - 0.8, x + 1.5, z + 0.8), '#4a3040', 0.594);
}

export function quay(o) {
  ground(o, { x0: -24, x1: 24, z0: -24, z1: 36, c: '#d49a83' });
  paving(o, -24, -24, 24, 36, { w: 1.65, gap: 0.029, half: 1, cs: ['#ffdfae', '#edc097', '#f3c69d', '#f4cca4'] });
  PALMS.forEach(([x, z, h, lean], i) => {
    trough(o, x, z, i >> 1);
    [[-1, 0.62], [0, 0.72], [1, 0.66]].forEach(([u, k], j) => bush(o, x + u, 0.7, z + (j - 1) * 0.08, k, { bloom: [red, gold, '#ff8fb8', white][(i + j) % 4], c: ['#369470', '#2f8068', '#4a9c62'][(i + j) % 3], flat: 0.85 })); // prettier-ignore
    palm(o, x, 0.55, z, h - 0.55, { lean, seed: i + 3, k: 2.15, nuts: i % 3 === 1 ? gold : 0, r: 0.16 });
  });
  for (const s of [-1, 1]) {
    bench(o, s * 4.2, -21.5, Math.PI);
    parasol(o, s * 4.2, -20.9, { cols: [gold, white], r: 1.7 });
    for (const z of [20, 28]) {
      parasol(o, 16 * s, z, { cols: [s > 0 ? red : teal, white], r: 1.8 });
      bench(o, 16 * s, z + 0.75, 0);
      bench(o, 16 * s, z - 0.75, Math.PI);
    }
    for (let z = -20; z <= 32; z += 8) lampPost(o, s * 21.5, z);
    for (const z of [20, 25, 30]) {
      o.rod([s * 3.4, 0, z], [s * 3.4, 3.5, z], 0.07, paint(ink, 'metal'));
      o.ball([s * 3.4, 3.5, z], 0.19, glow('#ffe7a8'));
      const X = s * 3.4,
        edge = X + s * 1.25;
      o.rod([X, 3.28, z], [edge, 3.28, z], 0.044, paint(ink));
      cloth(o, [[X, 3.26, z], [edge, 3.26, z], [edge, 1.43, z], [X, 1.43, z]], blue, { sign: 'pennant' + (z / 5 - 4), amp: 0.13, n: [4, 5] }); // prettier-ignore
    }
  }
  for (const [x, z, yaw, w] of [
    [0, -23.75, 0, 48],
    [0, 35.75, 0, 48],
    [23.75, 6, Math.PI / 2, 60],
    [-23.75, 6, Math.PI / 2, 60],
  ]) {
    o.in(x, 0, z, yaw, (q) => {
      q.box([0, -0.705, 0], [w, 1.39, 0.35], paint(blue));
      q.box([0, 0.12, 0], [w, 0.26, 0.4], paint(white, 'stone'));
      q.box([0, 0.91, 0], [w, 0.09, 0.1], paint(ink, 'metal'));
      for (let j = -w / 2; j <= w / 2; j += 2) q.box([j, 0.5, 0], [0.1, 0.94, 0.1], paint(ink));
    });
  }
  o.in(0, 0, 35.3, Math.PI, (q) => {
    for (const x of [-2, 2]) q.box([x, 1.36, 0], [0.14, 2.72, 0.14], paint(blue, 'metal'));
    sign(q, 'ferry', 0, 2.45, 0.1, 4.4, { board: blue });
  });
}
