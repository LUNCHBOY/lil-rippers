// The macaque, drawn again in the people's style. It has been sitting in warm water since the morning and has nothing against anybody. Big
// shape: a pale ruff like a sun, with a small pink face in the middle. The butterfly came to look, and stayed.
import { T, poly, melt, both, egg, rod } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone } from '../ink.js';
import { sheet } from './panda.js';
const { PI, hypot, min, sin, cos } = Math;
const skull = () => melt(0.22, egg(0, 0.14, -0.06, 0.8, 0.72, 0.68), egg(0, -0.28, 0.06, 0.66, 0.46, 0.6)),
  chops = () => melt(0.14, egg(0, -0.32, 0.54, 0.42, 0.26, 0.32), egg(0, -0.1, 0.68, 0.13, 0.12, 0.14)),
  /** the bare face: a heart, wide at the eyes, narrow at the chin */
  bare0 = (x, y, z) => min(4 * (z - 0.05), melt(0.05, egg(0.29, 0.13, 0, 0.36, 0.4, 9), egg(-0.29, 0.13, 0, 0.36, 0.4, 9), egg(0, -0.3, 0, 0.46, 0.42, 9))(x, y, 0) * -1);
/** wings half open, cut out of paper with a dark rim */
const butterfly = (s) => {
  const up = [[0.02, 0.04], [0.12, 0.56, 0.08], [0.66, 0.74, 0.14], [0.66, 0.3, 0.12], [0.3, 0.02, 0.04]],
    low = [[0.02, 0.02], [0.4, 0.0, 0.08], [0.5, -0.28, 0.1], [0.26, -0.46, 0.06], [0.05, -0.2]],
    small = (p, k, x, y) => p.map(([a, b, r]) => [x + (a - x) * k, y + (b - y) * k, (r || 0) * k]);
  s.both(() => {
    s.push(T().turn('y', -0.42));
    for (const [p, x, y] of [[up, 0.34, 0.36], [low, 0.27, -0.17]]) {
      sheet(s, poly(p, 0.5), S.mark, { y0: -0.025, y1: 0.02, b: 0.008, bl: 0.008 });
      sheet(s, poly(small(p, 0.78, x, y), 0.5), S.x2, { y0: 0, y1: 0.036, b: 0.006, bl: 0 });
    }
    sheet(s, poly([[0.36, 0.3, 0.05], [0.34, 0.5, 0.06], [0.54, 0.58, 0.07], [0.56, 0.36, 0.06]], 0.6), S.x3, { y0: 0.02, y1: 0.05, b: 0.006, bl: 0 }); // prettier-ignore
    s.pop();
    s.tube([[0.02, 0.2, 0.02], [0.08, 0.38, 0.08], [0.18, 0.46, 0.1]], 0.02, S.mark, 4); // prettier-ignore
  });
  s.tube([[0, -0.24, 0.02], [0, 0, 0.05], [0, 0.24, 0.02]], (t) => 0.03 + 0.035 * sin(PI * t), S.mark, 6); // prettier-ignore
};
const trunk = () => melt(0.3, egg(0, 1.0, 0.02, 0.6, 0.5, 0.52), egg(0, 1.56, 0, 0.47, 0.42, 0.38));
export const MACAQUE = {
  head: {
    // lids low and level: nothing is urgent
    pupil: [0.44, 0.76, 1.9, 3],
    rest: [0.1, -0.26],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(),
        e0 = bare ? 1 : -1;
      s.net(f, BOX(0.98, -0.86, 0.98, -0.85, 0.8), h * (bare ? 0.95 : 1.05), S.fur, [S.x1, bare0]);
      s.net(m, BOX(0.6, -0.7, 0.15, 0.15, 1.0), h * (bare ? 0.75 : 0.95), S.x1);
      s.both(() => {
        // the ruff: a wheel of locks, the pale ones in front, the brown ones look out behind
        for (const [a, L, r, slot, z, toy] of [
          [0.5, 1.42, 0.34, S.fur, -0.22, 1], [-0.02, 1.62, 0.36, S.fur, -0.24, 1], [-0.5, 1.6, 0.34, S.fur, -0.22, 0],
          [0.26, 1.36, 0.32, S.pale, 0.02, 1], [-0.2, 1.46, 0.35, S.pale, 0.08, 1], [-0.66, 1.42, 0.34, S.pale, 0.12, 1], [-1.14, 1.34, 0.32, S.pale, 0.16, 0],
        ]) if (bare || toy) {
          const at = (R, dz, da = 0) => [cos(a + da) * R * 0.98, sin(a + da) * R - 0.04, z + dz];
          blade(s, [at(0.5, 0.06), at(0.95, 0.04, 0.03), at(L, -0.12, -0.1)], r, slot, 0.5, [0, 0, 1], bare);
        } // prettier-ignore
        // hair parted in the middle, combed with wet hands
        blade(s, [[0.02, 0.84, 0.2], [0.42, 0.8, 0.36], [0.82, 0.52, 0.3], [1.02, 0.2, 0.14]], 0.24, S.fur, 0.5, [0, 0.6, 1], bare); // prettier-ignore
        mark(s, m, [0.07, -0.05, 0.9], [0.032, 0.02], 0.6, S.mark, { from: [0, -0.1, 0.3], lift: 0.01, rings: 1 });
        brows(s, f, [0.33, 0.56, 0.72], [0.15, 0.085], -0.16, S.mark, { out: BROWS.thin, rings: 2 });
      });
      blush(s, f, [0, -0.08, 0.8], [0.5, 0.11], { on: S.x1 });
      // one long line, and it is level: that is a smile if you know it
      stroke(s, m, [[-0.31, -0.25], [-0.22, -0.33], [-0.08, -0.365], [0.08, -0.365], [0.22, -0.33], [0.31, -0.25]], 0.034, S.mark); // prettier-ignore
      inkEyes(s, f, [0.31, 0.13, 0.84], [0.22, 0.28], { lid: S.x1, n: bare ? 30 : 22 });
      s.push(T().move(e0 * 1.04, 0.84, 0.3).scale(e0, 1, 1).turn('z', -0.34).turn('y', -0.4));
      butterfly(s);
      s.pop();
    },
  },
  seat: [0.053, 0.132, 0.4],
  hat: [0, 0.82, -0.1, 0.88, 0.1, 0],
  coat: ['#8f6650', '#fbe6bc', '#54303a', '#f0506a', '#ffffff', '#2a1838', '#ffb8a0', '#3fb6d8', '#ffe07a'],
  factory: { a: '#e8447a', b: '#fff1d6', c: '#7a5ac8' },
  body: {
    size: 0.08,
    head: [0, 2.44, 0.08],
    armAt: [0.44, 1.68, 0.02],
    foreAt: [0.04, -0.42, 0],
    legAt: [0.26, 0.8, 0],
    tailAt: [0, 0.96, -0.4],
    body(s, h) {
      // the warm water has been good to it: one long pale belly, up into the ruff
      s.net(trunk(), [-0.8, 0.4, -0.7, 0.8, 2.1, 0.7], h, S.fur, [S.pale, (x, y, z) => min(2 * (z - 0.05), 0.4 - hypot(x * 1.0, (y - 1.2) * 0.6))]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[-0.02, 0.02, 0], [0.04, -0.42, 0]], [0.22, 0.15]), [-0.4, -0.65, -0.35, 0.35, 0.35, 0.35], h * 0.85, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.34, 0.02]], [0.15, 0.13]), [-0.3, -0.6, -0.3, 0.3, 0.25, 0.3], h * 0.8, S.fur); // prettier-ignore
      const hand = melt(0.05, egg(0, -0.44, 0.02, 0.15, 0.15, 0.1), ...[-0.3, 0.05, 0.4].map((a) => rod([sin(a) * 0.1, -0.5, 0.02], [sin(a) * 0.36, -0.5 - cos(a) * 0.24, 0.04], 0.065, 0.055)), rod([0, -0.42, 0.04], [-0.2, -0.5, 0.12], 0.065, 0.055)); // prettier-ignore
      s.net(hand, [-0.4, -0.9, -0.22, 0.35, -0.22, 0.3], h * 0.72, S.x1);
      // the fur runs out on the back of the hand
      blade(s, [[0.03, -0.24, -0.02], [0.05, -0.4, -0.05], [0.04, -0.56, -0.06]], 0.13, S.fur, 0.6, [0, 0, 1], false);
    },
    leg(s, h) {
      s.net(bone([[0, 0.02, 0], [0.02, -0.34, 0.03], [0.02, -0.6, 0]], [0.29, 0.19, 0.13]), [-0.4, -0.88, -0.4, 0.4, 0.4, 0.4], h * 0.85, S.fur); // prettier-ignore
      // feet that are hands as well: three toes, and one that stands off
      const foot = melt(0.04, egg(0.02, -0.68, 0.08, 0.2, 0.18, 0.22), ...[-0.3, 0.12, 0.54].map((a) => rod([0.03 + sin(a) * 0.12, -0.68, 0.22], [0.03 + sin(a) * 0.36, -0.7, 0.18 + cos(a) * 0.3], 0.105, 0.09)), rod([-0.06, -0.68, 0.1], [-0.27, -0.7, 0.22], 0.1, 0.085)); // prettier-ignore
      s.net(both(0.02, foot, (x, y) => -0.8 - y), [-0.45, -0.9, -0.25, 0.45, -0.48, 0.68], h * 0.75, S.x1);
      blade(s, [[0.02, -0.42, 0.06], [0.03, -0.54, 0.17], [0.03, -0.6, 0.27]], 0.13, S.fur, 0.6, [0, 0.8, 0.6], false);
    },
    tail: (s) => blade(s, [[0, 0, 0.1], [0, -0.04, -0.2], [0.04, 0.12, -0.38]], 0.18, S.fur, 0.8),
    mouthAt: [0, -0.42, 0.82],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.28, 0.2, { from: [0, -0.1, 0.05], way: [0, -0.32, 0.8], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // one hand held out for whoever wants to land on it, the other one on its belly
    idle: { roll: 0.04, tip: -0.12, turn: 0.1, nod: 0.02, twist: -0.06, aLz: 0.62, aLx: -0.45, fLz: 1.25, fLx: -0.5, aRz: 0.44, aRx: -0.35, fRz: -1.15, fRx: -0.9, legL: 0, legR: 0 }, // prettier-ignore
    happy: { aLz: 1.2, aRz: 1.2, fLz: 0.6, fRz: 0.6, aLx: -0.5, aRx: -0.5 },
    attack: { aRx: -1.7, aLx: -1.2, aRz: 0.6, aLz: 0.8, twist: 0.14, turn: -0.1, lean: 0.34, up: 0.4 },
  },
};
