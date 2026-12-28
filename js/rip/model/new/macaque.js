// The macaque, drawn again in the people's style. It has been sitting in warm water since the morning and has nothing against anybody. Big
// shape: a pale ruff like a sun, with a small pink face in the middle. The butterfly came to look, and stayed.
import { T, poly, melt, both, egg, rod } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone, cloth, scarf } from '../ink.js';
import { sheet } from './panda.js';
const { PI, abs, hypot, min, sin, cos } = Math;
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
const trunk = () => melt(0.26, egg(0, 1.0, 0, 0.5, 0.42, 0.42), egg(0, 1.5, 0.0, 0.46, 0.42, 0.36));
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
      if (!bare) scarf(s, [0, -0.72, 0], [0.84, 0.82], 0.15, 0.02);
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
    legAt: [0.23, 0.86, 0],
    tailAt: [0, 0.96, -0.4],
    body(s, h) {
      const f = trunk();
      s.net(f, [-0.7, 0.5, -0.6, 0.7, 2.05, 0.6], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.3 - abs(x))]);
      // the coat from the bath house: straight, short, a pale border all the way down, tied with one belt
      cloth(s, [[0.72, 0.68, 0.56, 0.16, S.c], [1.14, 0.58, 0.48, 0.12, S.c], [1.26, 0.57, 0.47, 0.14, S.c], [1.74, 0.6, 0.42, 0.42, S.c], [1.98, 0.36, 0.32, 0.7, S.c]], 20, 0.06, S.cD); // prettier-ignore
      s.both((e) => {
        // the border: from the neck across the chest and down to the hem
        s.tube([[0.27, 2.0, 0.12], [0.28, 1.84, 0.36], [0.17, 1.5, 0.49], [0.05, 1.24, 0.56], [0.08, 0.96, 0.59], [0.12, 0.72, 0.62]].map(([x, y, z]) => [x, y, z + (e > 0 ? 0.02 : 0)]), 0.045, S.cream, 6, { flat: 2, up: [1, 0, 0] }); // prettier-ignore
      });
      const ring = Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * PI * 2;
        return [sin(a) * 0.61, 1.18, cos(a) * 0.53];
      });
      s.tube(ring, 0.05, S.cD, 6, { loop: true, flat: 2, up: [0, 1, 0] });
      blade(s, [[0.1, 1.2, 0.6], [0.2, 0.98, 0.66], [0.3, 0.66, 0.68]], 0.1, S.cD, 0.35, [0, 0, 1]);
      blade(s, [[0.1, 1.2, 0.6], [0.02, 0.98, 0.68], [0.0, 0.76, 0.7]], 0.1, S.cD, 0.35, [0, 0, 1]);
      s.push(T().move(0.1, 1.2, 0.6));
      s.ball(0.12, 0.1, 0.08, S.cD, 9, 6);
      s.pop();
    },
    // a sleeve as wide as a bucket
    arm: (s, h) => s.net(both(0.03, bone([[0, 0.02, 0], [0.05, -0.56, 0]], [0.19, 0.34]), (x, y) => -0.46 - y), [-0.45, -0.6, -0.45, 0.55, 0.3, 0.45], h * 0.9, S.c, [S.cream, (x, y) => -0.34 - y]), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.34, 0.02]], [0.13, 0.13]), [-0.3, -0.6, -0.3, 0.3, 0.25, 0.3], h * 0.8, S.fur); // prettier-ignore
      const hand = melt(0.05, egg(0, -0.44, 0.02, 0.15, 0.15, 0.1), ...[-0.3, 0.05, 0.4].map((a) => rod([sin(a) * 0.1, -0.5, 0.02], [sin(a) * 0.36, -0.5 - cos(a) * 0.24, 0.04], 0.065, 0.055)), rod([0, -0.42, 0.04], [-0.2, -0.5, 0.12], 0.065, 0.055)); // prettier-ignore
      s.net(hand, [-0.4, -0.9, -0.22, 0.35, -0.22, 0.3], h * 0.72, S.x1);
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.02, -0.34, 0.03], [0.02, -0.66, 0]], [0.25, 0.17, 0.12]), [-0.35, -0.85, -0.35, 0.35, 0.35, 0.35], h * 0.85, S.fur); // prettier-ignore
      s.net(both(0.03, melt(0.06, egg(0.02, -0.66, 0.04, 0.17, 0.14, 0.2), egg(0.03, -0.68, 0.24, 0.2, 0.12, 0.2)), (x, y) => -0.74 - y), [-0.3, -0.85, -0.3, 0.35, -0.42, 0.55], h * 0.8, S.x1); // prettier-ignore
      // wooden sandals
      s.push(T().move(0.03, -0.77, 0.12));
      s.plate(poly([[-0.2, -0.36, 0.1], [0.2, -0.36, 0.1], [0.2, 0.28, 0.1], [-0.2, 0.28, 0.1]]), { y0: -0.03, y1: 0.05, b: 0.015, top: S.x3, side: S.mark, edge: S.x3 }); // prettier-ignore
      s.pop();
      for (const z of [-0.02, 0.28]) (s.push(T().move(0.03, -0.82, z)), s.box(0.36, 0.1, 0.09, 0.01, S.mark), s.pop());
    },
    tail: (s) => blade(s, [[0, 0, 0.1], [0, -0.04, -0.2], [0.04, 0.12, -0.38]], 0.18, S.fur, 0.8),
    mouthAt: [0, -0.42, 0.82],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.28, 0.2, { from: [0, -0.1, 0.05], way: [0, -0.32, 0.8], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // one hand held out for whoever wants to land on it, the other one in the belt
    idle: { roll: 0.04, tip: -0.12, turn: 0.1, nod: 0.02, twist: -0.06, aLz: 0.62, aLx: -0.45, fLz: 1.25, fLx: -0.5, aRz: 0.44, aRx: -0.35, fRz: -1.15, fRx: -0.9, legL: 0, legR: 0 }, // prettier-ignore
    happy: { aLz: 1.2, aRz: 1.2, fLz: 0.6, fRz: 0.6, aLx: -0.5, aRx: -0.5 },
    attack: { aRx: -1.7, aLx: -1.2, aRz: 0.6, aLz: 0.8, twist: 0.14, turn: -0.1, lean: 0.34, up: 0.4 },
  },
};
