import { ink, blue, teal, gold, red, white, paint, sign } from './hall.js';
import { cloth, dice, floorOn, rect } from '../kit/draw.js';
import { NEON, glow } from './festival.js';
import { ground, paving } from '../kit/ground.js';
import { parasol, bench, bush, lampPost } from '../kit/things.js';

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
      q.box([s * 42, 8, 0], [5, 19, 11], paint('#dcab8b'));
      q.box([s * 42, 17, 0], [5.6, 1.5, 11.5], paint(white));
      const p = (i, h = 0) => [i * 3, 4 + (1 - (i / 14) ** 2) * (22 + h), s * 4.3];
      for (let i = -14; i < 14; i++) {
        for (const h of [0, 3.8]) q.rod(p(i, h), p(i + 1, h), 0.38, paint(ink));
        q.rod(p(i, i % 2 ? 0 : 3.8), p(i + 1, i % 2 ? 3.8 : 0), 0.19, paint(blue));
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
  // Glass towers and the needle on the far bank.
  for (let i = 0; i < 44; i++) {
    const x = i < 23 ? i * 6 - 62 : 51 + r() * 12,
      z = i < 23 ? -56 - r() * 14 : (i - 23) * 6 - 54,
      h = 8 + r() * 34,
      c = r.of(['#34508e', '#3d4488', '#4a5a9c', '#5a4284', '#46407c']);
    o.box([x, h / 2 - 1, z], [6, h + 1, 6], paint(c));
    for (let j = 1; j < h - 1; j += 2.2) {
      o.box([x, j, z], [6.1, 0.52, 6.1], paint('#232a5e'));
      // whoever is still up, on the sides one sees from the quay
      for (let k = 0; k < 4; k++) {
        const u = -2.2 + k * 1.47;
        if (r() < 0.5) o.poly([[x + u - 0.5, j + 0.5, z + 3.06], [x + u + 0.5, j + 0.5, z + 3.06], [x + u + 0.5, j + 1.5, z + 3.06], [x + u - 0.5, j + 1.5, z + 3.06]], glow(r.of(['#ffd98a', '#ffc36a', '#ffe9b8', '#8fd0ff']))); // prettier-ignore
        if (i > 22 && r() < 0.5) o.poly([[x - 3.06, j + 0.5, z + u - 0.5], [x - 3.06, j + 0.5, z + u + 0.5], [x - 3.06, j + 1.5, z + u + 0.5], [x - 3.06, j + 1.5, z + u - 0.5]], glow(r.of(['#ffd98a', '#ffc36a', '#ffe9b8', '#ff9ac0']))); // prettier-ignore
      }
    }
    if (i % 2) o.box([x, h - 0.35, z], [6.2, 0.3, 6.2], glow(NEON[i % 6]));
    if (i % 3 === 1) o.box([x, h, z], [3, 3, 3], paint(c));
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

export function ferry(o) {
  o.box([0, 0, 0], [10, 1.16, 3.4], paint('#127768'));
  o.box([0, 0.68, 0], [10.2, 0.22, 3.5], paint(white));
  o.box([0, 1.6, 0], [8.5, 1.7, 2.9], paint(gold));
  for (let i = -4; i <= 4; i++) o.box([i * 0.91, 1.65, 0], [0.76, 1, 3], glow(i % 3 ? '#ffd98a' : '#ffe9b8'));
  o.box([0, 2.5, 0], [9.7, 0.24, 3.45], paint(white));
  for (let i = 0; i < 17; i++) for (const s of [-1, 1]) o.ball([-4.7 + i * 0.5875, 2.7, s * 1.7], 0.075, glow(NEON[i % 6], { seg: 5, rings: 3 })); // prettier-ignore
  o.box([-2.7, 3, 0], [2, 1, 2.3], paint(blue));
  o.box([-2.7, 3.55, 0], [2.3, 0.16, 2.6], paint(gold));
  o.rod([0.5, 2.4, 0], [0.5, 4.65, 0], 0.16, paint(ink));
}

export function quay(o) {
  ground(o, { x0: -24, x1: 24, z0: -24, z1: 36, c: '#d49a83' });
  paving(o, -24, -24, 24, 36, { w: 1.65, gap: 0.029, half: 1, cs: ['#ffdfae', '#edc097', '#f3c69d', '#f4cca4'] });
  for (const s of [-1, 1]) {
    for (const z of [-21, 21, 28, 33]) {
      const x = s * (z === 33 ? 14 : 7.7);
      o.box([x, 0.29, z], [3.2, 0.58, 1.8], paint(white, 'stone'));
      for (let i = -1; i <= 1; i++) bush(o, x + i, 0.76, z, 0.76, { bloom: i === 0 ? red : gold, c: '#369470' });
      const p = [x, 4.6, z];
      o.rod([x, 0, z], p, 0.16, paint('#b67755', 'wood'));
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          end = [x + Math.cos(a) * 2.35, 4.2 + Math.sin(i * 7), z + Math.sin(a) * 2.35],
          mid = [x + Math.cos(a) * 1.1, 5.5, z + Math.sin(a) * 1.1];
        for (const k of [-1, 1])
          o.poly([p, [mid[0] + k * 0.38 * Math.sin(a), mid[1], mid[2] - k * 0.38 * Math.cos(a)], end], {
            ...paint(k === 1 ? '#52a467' : '#327a68'),
            two: 1,
          });
      }
    }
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
      cloth(
        o,
        [
          [X, 3.26, z],
          [edge, 3.26, z],
          [edge, 1.62, z],
          [X, 1.62, z],
        ],
        z === 25 ? teal : blue,
        { amp: 0.15 },
      );
      // The silhouette of the top over the gate, repeated on the six pennants.
      const mid = (X + edge) * 0.5;
      for (const side of [-1, 1]) {
        const face = z + side * 0.11;
        o.poly(
          [
            [mid - 0.43, 2.52, face],
            [mid + 0.43, 2.52, face],
            [mid + 0.27, 2.24, face],
            [mid, 2.06, face],
            [mid - 0.27, 2.24, face],
          ],
          { ...paint(white), two: 1 },
        );
        o.box([mid, 2.62, face], [0.84, 0.09, 0.012], paint(gold));
        o.box([mid, 2.77, face], [0.2, 0.23, 0.012], paint(gold));
      }
      cloth(
        o,
        [
          [X, 1.62, z],
          [edge, 1.62, z],
          [edge, 1.43, z],
          [X, 1.43, z],
        ],
        gold,
        { amp: 0.16 },
      );
    }
  }
  for (const [x, z, yaw, w] of [
    [0, -23.75, 0, 48],
    [0, 35.75, 0, 48],
    [23.75, 6, Math.PI / 2, 60],
    [-23.75, 6, Math.PI / 2, 60],
  ]) {
    o.in(x, 0, z, yaw, (q) => {
      q.box([0, -0.7, 0], [w, 1.4, 0.35], paint(blue));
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
