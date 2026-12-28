// The elephant, drawn again in the people's style. Careful feet, and it remembers you. Ears like two sheets of paper that somebody has folded and
// opened again; one of them has a dog-ear, at the page where you met. The trunk says hello before the rest of it does. Big shape: the ears.
// It wears dungarees, because of the pockets.
import { T, melt, egg, both, twin, rod, poly, smooth, circle } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, scarf, bone, cloth } from '../ink.js';
import { sheet } from './sealion.js';
const { min, max, abs, sin, cos, PI, hypot } = Math;
const skull = () => melt(0.22, egg(0, 0.2, -0.08, 0.78, 0.7, 0.7), twin(egg(0.34, -0.28, 0.2, 0.42, 0.36, 0.42)), rod([0, 0.06, 0.4], [0, -0.12, 0.64], 0.34, 0.3));
/** a sheet of paper, its root at 0. Straight above, a belly outside */
const EAR = [[-0.05, 0.36, 0.05], [0.34, 0.86, 0.08], [1.04, 0.98, 0.12], [1.36, 0.42, 0.25], [1.26, -0.26, 0.2], [0.86, -0.86, 0.1], [0.4, -0.66, 0.1], [0.0, -0.22, 0.05]],
  /** the same with a corner turned down */
  DOG = [EAR[0], EAR[1], [0.72, 0.93], [1.24, 0.58], ...EAR.slice(3)],
  CORNER = [[0.72, 0.93], [1.24, 0.58], [0.74, 0.42, 0.04]],
  INNER = [[0.14, 0.3, 0.05], [0.42, 0.64, 0.06], [0.92, 0.72, 0.1], [1.12, 0.34, 0.2], [1.02, -0.2, 0.2], [0.78, -0.58, 0.08], [0.46, -0.44, 0.08], [0.16, -0.12, 0.05]];
/** two folds, from the root outwards */
const bend = (x, z) => -0.2 * max(0, x - 0.55) + 0.16 * max(0, z - 0.1 - 0.35 * x) - 0.12 * max(0, -z - 0.1 - 0.3 * x),
  cuts = [[0.55, 0, 0, 1], [0, 0.1, 1, 0.35], [0, -0.1, 1, -0.3]];
/** is this side of the trunk its underside? w: how much of it, in turns */
const under = (j, side, e, w) => abs((((j + 0.5) / side - (e > 0 ? 0.75 : 0.25) + 1.5) % 1) - 0.5) < w;
/** short, soft, and always a little touched */
const BROW = poly([[-1, -0.1, 0.4], [-0.7, 0.9, 0.4], [0.3, 0.55, 0.5], [1, -0.55, 0.3], [0.2, -0.5, 0.3], [-0.7, -0.7, 0.3]]);
const TRUNK = () => melt(0.28, egg(0, 1.05, 0, 0.6, 0.54, 0.54), egg(0, 1.56, 0, 0.47, 0.4, 0.4));
export const ELEPHANT = {
  head: {
    pupil: [0.42, 0.64, 2.3, 3],
    rest: [0.1, -0.12],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -0.8, 1, -0.95, 1.1), h * (bare ? 1 : 1.12), S.fur);
      s.both((q) => {
        s.push(T().move(0.56, 0.2, -0.2).turn('y', 0.3).turn('z', q === e ? 0.12 : 0.02).turn('x', PI / 2).scale(bare ? 1 : 0.92));
        const dog = q !== e,
          paper = { lift: bend, under: bend, cuts };
        s.plate(poly(dog ? DOG : EAR, 0.6), { y0: -0.05, y1: 0.045, b: 0.02, bl: 0.02, top: S.fur, side: S.mark, edge: S.fur, low: S.mark, ...paper }); // prettier-ignore
        s.plate(poly(dog ? [INNER[0], INNER[1], [0.62, 0.68], [1.06, 0.4], ...INNER.slice(3)] : INNER, 0.6), { y0: 0.02, y1: 0.07, b: 0, top: S.x1, side: S.x1, shut: false, ...paper }); // prettier-ignore
        if (dog) s.plate(poly(CORNER, 0.6), { y0: 0.05, y1: 0.13, b: 0.015, top: S.mark, side: S.mark, shut: false, ...paper });
        s.pop();
        // one tusk each, like a cone of paper
        if (q !== e) blade(s, [[0.25, -0.24, 0.6], [0.3, -0.38, 0.8], [0.4, -0.36, 1.02]], 0.085, S.white, 0.95, [0, 1, 0], bare);
      });
      blush(s, f, [0.68, -0.1, 0.62], [0.2, 0.11], { snout: true, spin: 0.1 });
      // a smile on the side where the trunk is not
      s.push(T().scale(-e, 1, 1));
      stroke(s, f, [[0.3, -0.52], [0.43, -0.52], [0.56, -0.44], [0.66, -0.29]], 0.044, S.pupil);
      s.pop();
      // the trunk: hello
      const line = smooth(!bare ? [[0, 0.02, 0.48], [e * 0.08, -0.16, 0.84], [e * 0.36, -0.36, 1.0], [e * 0.78, -0.34, 1.02], [e * 1.1, -0.04, 1.0], [e * 1.14, 0.34, 0.96], [e * 1.02, 0.66, 0.94], [e * 1.16, 0.92, 0.98], [e * 1.38, 0.94, 1.02]] : [[0, 0.02, 0.5], [e * 0.02, -0.16, 0.92], [e * 0.2, -0.4, 1.16], [e * 0.58, -0.42, 1.28], [e * 0.92, -0.14, 1.26], [e * 0.98, 0.26, 1.18], [e * 0.86, 0.6, 1.14], [e * 1.02, 0.86, 1.16], [e * 1.24, 0.86, 1.18]], bare ? 3 : 2), // prettier-ignore
        side = bare ? 11 : 8,
        n = line.length - 1;
      s.tube(line, (t) => (0.33 - 0.2 * t ** 0.7) * (bare ? 1 : 0.86), (i, j) => (i > n * 0.36 && under(j, side, e, i < n * 0.46 ? 0.1 : i < n * 0.56 ? 0.17 : bare ? 0.24 : 0.3) ? S.pale : S.fur), side); // prettier-ignore
      s.push(T().move(...line[n]));
      s.ball(0.07, 0.125, 0.125, S.x1, 8, 6);
      s.pop();
      brows(s, f, [0.44, 0.74, 0.56], [0.19, 0.085], -0.42, S.mark, { out: BROW, rings: 2 });
      inkEyes(s, f, [0.44, 0.24, 0.74], [0.27, 0.3], bare ? {} : { n: 22 });
      // one lock. It was combed this morning
      blade(s, [[0.0, 0.8, 0.06], [0.06, 1.0, 0.1], [0.24, 1.1, 0.16]], 0.1, S.mark, 0.6, [0, 0, 1], false);
      if (!bare) scarf(s, [0, -0.68, 0], [0.84, 0.8], 0.16, 0.02);
    },
  },
  seat: [0.051, 0.132, 0.34],
  hat: [0, 0.86, -0.1, 0.88, 0.1, 0],
  coat: ['#a5b0d8', '#dfe2f2', '#6d6fae', '#ff6f7d', '#ffffff', '#2a1838', '#ffb09c', '#e0a458', '#7fbf5a'],
  factory: { a: '#f2552c', b: '#fff1d6', c: '#ffbe3d' },
  body: {
    size: 0.081,
    head: [0, 2.42, 0.06],
    armAt: [0.48, 1.62, 0.05],
    foreAt: [0.02, -0.4, 0],
    legAt: [0.3, 0.86, 0],
    tailAt: [0, 0.9, -0.5],
    body(s, h) {
      const f = TRUNK();
      s.net(f, [-0.8, 0.4, -0.7, 0.8, 2.1, 0.65], h * 1.0, S.fur);
      // dungarees: wide, up to under the arms, a bib and two straps
      cloth(s, [[0.5, 0.5, 0.4, 0, S.c], [0.7, 0.62, 0.55, 0, S.c], [0.98, 0.67, 0.62, 0, S.c], [1.2, 0.59, 0.55, 0, S.c]], 20, 0.06, S.cD);
      sheet(s, f, (u, v) => [[(u - 0.5) * (0.92 - 0.24 * v), 1.1 + 0.5 * v, 0], [(u - 0.5) * 0.5, 0, 1]], 6, 3, () => S.c, { lift: (u, v) => 0.11 - 0.03 * v, n: S.cD }); // prettier-ignore
      s.both(() => {
        sheet(s, f, (u, v) => {
          const a = u * PI;
          return [[0.26 + (v - 0.5) * 0.15, 1.42, 0], [0, sin(a), cos(a)]];
        }, 9, 1, () => S.cD, { lift: 0.08 }); // prettier-ignore
        s.push(T().move(0.26, 1.5, 0.5).turn('x', PI / 2 - 0.2));
        s.plate(circle(0.085, 12), { y0: -0.02, y1: 0.06, b: 0.02, top: S.cream, side: S.cream });
        s.pop();
      });
      // the big pocket, for everything it keeps
      const o = (x, y, z) => f(x, y, z) - 0.09;
      s.decal(o, { from: [0, 1.28, 0], way: [0, 0, 1], out: poly([[-0.23, 0.13], [-0.23, -0.1, 0.06], [0, -0.2, 0.04], [0.23, -0.1, 0.06], [0.23, 0.13]]), slot: S.cD, lift: 0.03, rings: 3 }); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.4, 0]], [0.19, 0.14]), [-0.35, -0.65, -0.35, 0.35, 0.3, 0.35], h * 0.8, S.fur),
    fore(s, h) {
      s.net(both(0.03, bone([[0, 0, 0], [0, -0.4, 0.02]], [0.14, 0.2]), (x, y) => -0.5 - y), [-0.35, -0.65, -0.35, 0.35, 0.25, 0.35], h * 0.8, S.fur);
      nails(s, -0.42, 0.19, 0.85);
    },
    leg(s, h) {
      // trouser legs like two buckets, turned up once
      s.net(both(0.03, (x, y, z) => (hypot(x - 0.02, z) - (0.27 - 0.14 * y)) * 0.96, (x, y) => max(-0.6 - y, y - 0.1)), [-0.5, -0.75, -0.5, 0.5, 0.25, 0.5], h * 1.0, S.c, [S.cL, (x, y) => -0.4 - y]); // prettier-ignore
      s.net(both(0.03, rod([0.02, -0.4, 0], [0.02, -0.7, 0.03], 0.24, 0.27), (x, y) => -0.85 - y), [-0.45, -1.0, -0.45, 0.45, -0.2, 0.5], h, S.fur);
      s.push(T().move(0.02, 0, 0.03));
      nails(s, -0.78, 0.26, 1);
      s.pop();
    },
    tail(s) {
      s.tube(smooth([[0, 0, 0.1], [0.05, -0.16, -0.14], [0.18, -0.34, -0.2]], 2), 0.045, S.fur, 6);
      blade(s, [[0.15, -0.28, -0.19], [0.24, -0.44, -0.22], [0.36, -0.56, -0.22]], 0.09, S.mark, 0.8, undefined, false);
    },
    mouthAt: [0, -0.52, 0.58],
    mouth(s) {
      // under the trunk, where nobody looks, it has been smiling all along
      shout(s, melt(0.2, egg(0, -0.1, 0, 0.8, 0.66, 0.68), egg(0, -0.34, 0.26, 0.6, 0.32, 0.4)), this.mouthAt, 0.42, 0.2, { way: [0, -0.52, 0.7], lift: 0.04, tongue: S.pink }); // prettier-ignore
    },
  },
  own: {
    // a little pigeon-toed, one hand on the pocket: is that you? It is you!
    idle: { roll: -0.05, tip: 0.12, turn: 0.12, nod: 0.04, twist: -0.04, aLz: 0.42, aLx: -0.1, fLz: -0.2, fLx: -0.3, aRz: 0.55, aRx: -0.35, fRz: -1.0, fRx: -0.5, legL: 0.05, legR: -0.12 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, nod: -0.26 },
    attack: { aRx: -1.5, aLx: -1.2, aRz: 0.3, aLz: 0.4, twist: 0.1, turn: 0, lean: 0.3, nod: -0.36, legL: 0.5, legR: -0.5 },
  },
};
/** three pale nails round a foot like a drum */
function nails(s, y, r, k) {
  for (const a of [-0.55, 0, 0.55]) {
    s.push(T().move(sin(a) * r, y, cos(a) * r).turn('y', a));
    s.ball(0.07 * k, 0.075 * k, 0.045 * k, S.white, 8, 5);
    s.pop();
  }
}
