// The alley cat, drawn again in the people's style. Cheeks like two torn sheets of paper, one ear with a story, legs too long for it, and a
// neckerchief it did not pay for. Big shape: ears and cheeks, one star from far away.
import { T, melt, egg, twin, both } from '../geo.js';
import { S } from '../colours.js';
import { BOX, DROP, TAPER, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, scarf, bone } from '../ink.js';
const { hypot } = Math;
const skull = () => melt(0.26, egg(0, 0.1, -0.04, 0.84, 0.7, 0.72), twin(egg(0.36, -0.24, 0.12, 0.52, 0.42, 0.5))),
  chops = () => melt(0.09, twin(egg(0.16, -0.31, 0.66, 0.24, 0.18, 0.22)), egg(0, -0.46, 0.55, 0.22, 0.16, 0.2));
export const CAT = {
  head: {
    // lids a little low, on the outside only: it has seen everything, and it liked most of it
    pupil: [0.5, 0.7, 1.15, 2],
    rest: [0.09, -0.22],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops();
      s.net(f, BOX(1.05, -0.85, 0.95, -0.9, 0.85), h * (bare ? 0.95 : 1.1), S.fur);
      s.net(m, BOX(0.55, -0.72, 0, 0.25, 1), h * (bare ? 0.6 : 0.75), S.pale);
      s.both((e) => {
        // ears straight on the inside and round on the outside. The tip of one has given up
        const tip = e > 0 ? [[0.74, 0.86, -0.02], [0.98, 1.06, 0.06], [1.2, 0.88, 0.14]] : [[0.72, 0.9, -0.04], [0.86, 1.32, -0.08]]; // prettier-ignore
        blade(s, [[0.4, 0.14, -0.04], [0.56, 0.5, -0.02], ...tip], 0.4, S.fur, 0.3, [0, 0, 1], bare);
        blade(s, [[0.5, 0.4, 0.09], [0.6, 0.62, 0.09], e > 0 ? [0.74, 0.86, 0.07] : [0.77, 1.02, 0.03]], 0.2, S.pink, 0.22, [0, 0, 1], bare);
        // the cheeks: three locks, cut like paper
        blade(s, [[0.5, -0.02, 0.08], [0.88, -0.16, 0.06], [1.24, -0.12, -0.04]], 0.24, S.fur, 0.6, [0, 0, 1], bare);
        blade(s, [[0.5, -0.26, 0.1], [0.86, -0.44, 0.08], [1.14, -0.5, -0.02]], 0.24, S.fur, 0.6, [0, 0, 1], bare);
        blade(s, [[0.4, -0.42, 0.1], [0.66, -0.66, 0.08], [0.84, -0.82, 0]], 0.2, S.fur, 0.6, [0, 0, 1], bare);
        // two bars on each cheek, that follow the fur
        mark(s, f, [0.9, 0.02, 0.6], [0.15, 0.055], -0.18, S.mark, { out: TAPER, rings: 2, lift: 0.012 });
        mark(s, f, [0.9, -0.34, 0.6], [0.12, 0.05], -0.4, S.mark, { out: TAPER, rings: 2, lift: 0.012 });
      });
      // three strokes of a wide brush on the forehead
      mark(s, f, [0, 0.84, 0.5], [0.085, 0.27], 0, S.mark, { out: DROP, rings: 2 });
      s.both(() => mark(s, f, [0.27, 0.8, 0.46], [0.065, 0.2], -0.24, S.mark, { out: DROP, rings: 2 }));
      s.push(T().move(0, -0.17, 0.87).turn('x', -0.25));
      s.ball(0.095, 0.06, 0.06, S.pink, 12, 7);
      s.pop();
      blush(s, f, [0.62, -0.17, 0.72], [0.3, 0.125], { snout: true, spin: 0.08 });
      // the smile it always had, higher on one side. No wider than the nose is: wider, its halves are the shut eyes of a second face
      stroke(s, m, [[-0.25, -0.27], [-0.21, -0.35], [-0.12, -0.395], [-0.04, -0.37], [0, -0.3], [0.04, -0.37], [0.13, -0.39], [0.22, -0.33], [0.27, -0.23]], 0.03, S.mark); // prettier-ignore
      brows(s, f, [0.38, 0.55, 0.8], [0.17, 0.056], -0.3, S.pupil, { rings: 2 });
      inkEyes(s, f, [0.38, 0.08, 0.86], [0.28, 0.32], bare ? {} : { n: 22 });
      if (!bare) scarf(s, [0, -0.66, 0], [0.82, 0.8], 0.17, 0.04);
    },
  },
  seat: [0.054, 0.13, 0.4],
  hat: [0, 0.76, -0.08, 0.92, 0.1, 0],
  coat: ['#f5803a', '#fff1d6', '#c23f33', '#ff6f7d', '#fff6e0', '#2a1838', '#ffd56b', '#f2552c'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
  body: {
    size: 0.076,
    head: [0, 2.72, 0.08],
    armAt: [0.31, 1.84, 0.02],
    foreAt: [0.02, -0.5, 0],
    legAt: [0.2, 1.04, 0],
    tailAt: [0, 1.12, -0.26],
    body(s, h) {
      const f = melt(0.22, egg(0, 1.2, -0.01, 0.42, 0.4, 0.36), egg(0, 1.68, 0.02, 0.33, 0.42, 0.29));
      s.net(f, [-0.6, 0.7, -0.5, 0.6, 2.2, 0.5], h * 0.8, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.25 - hypot(x * 1.1, (y - 1.4) * 0.52))]); // prettier-ignore
      scarf(s, [0, 2.06, 0.03], [0.34, 0.33], 0.16, 0.2);
      // the knot, and two ends that fly
      s.push(T().move(0.2, 1.88, 0.38));
      s.ball(0.12, 0.1, 0.09, S.c, 12, 8);
      s.pop();
      // the bell, that it says is not a bell
      s.push(T().move(-0.04, 1.76, 0.47));
      s.ball(0.12, 0.12, 0.11, S.x1, 14, 9);
      s.pop();
      blade(s, [[0.2, 1.86, 0.4], [0.32, 1.62, 0.5], [0.3, 1.3, 0.5]], 0.15, S.c, 0.3, [0, 0, 1]); // prettier-ignore
      blade(s, [[0.2, 1.88, 0.38], [0.46, 1.74, 0.46], [0.66, 1.52, 0.42]], 0.13, S.cD, 0.3, [0, 0, 1]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.5, 0]], [0.15, 0.1]), [-0.3, -0.7, -0.3, 0.3, 0.25, 0.3], h * 0.7, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.36, 0.02]], [0.1, 0.12]), [-0.3, -0.6, -0.3, 0.3, 0.2, 0.3], h * 0.7, S.fur); // prettier-ignore
      s.net(melt(0.06, egg(0, -0.46, 0.04, 0.17, 0.18, 0.17), egg(0.09, -0.56, 0.1, 0.09, 0.1, 0.1), egg(-0.07, -0.57, 0.1, 0.09, 0.1, 0.1)), [-0.3, -0.75, -0.25, 0.3, -0.2, 0.35], h * 0.6, S.pale); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.4, 0.04], [0.02, -0.86, -0.04]], [0.24, 0.15, 0.1]), [-0.35, -1.1, -0.35, 0.35, 0.3, 0.35], h * 0.75, S.fur); // prettier-ignore
      s.net(both(0.03, melt(0.08, egg(0.02, -0.9, 0.06, 0.22, 0.18, 0.26), egg(0.04, -0.92, 0.3, 0.27, 0.18, 0.24)), (x, y) => -1.03 - y), [-0.35, -1.1, -0.35, 0.45, -0.65, 0.65], h * 0.65, S.pale); // prettier-ignore
    },
    tail(s) {
      const p = [[0, 0, 0.05], [0.16, -0.16, -0.26], [0.5, -0.08, -0.42], [0.66, 0.36, -0.4], [0.5, 0.82, -0.34], [0.66, 1.28, -0.3], [1.0, 1.42, -0.26]]; // prettier-ignore
      blade(s, p, 0.17, S.fur, 0.95);
      blade(s, p.slice(4), 0.19, S.mark, 0.95);
    },
    mouthAt: [0, -0.42, 0.78],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.23, 0.2, { from: [0, -0.1, 0.1], way: [0, -0.32, 0.8], lift: 0.03, tooth: true });
    },
  },
  own: {
    // all its weight on one leg, chin up, one hand on the hip: it has been waiting for you, and it does not mind
    idle: { roll: 0.11, tip: -0.2, twist: -0.16, turn: 0.22, nod: -0.06, aLz: 0.3, aLx: 0.16, fLx: -0.3, aRz: 0.86, aRx: 0.2, fRz: -1.62, fRx: -0.25, legL: -0.2, legR: 0.08 }, // prettier-ignore
    attack: { aRx: -2.0, aRz: 0.95, aLx: -1.0, aLz: 0.6, fLx: -0.9 },
  },
};
