// The hippo, drawn again in the people's style. Two ears, no larger than two thumbs. Then a great deal more: a muzzle like a sofa, and in the
// middle of it the smallest smile there is. And all of that on tiptoe, in a sailor's collar. Big shape: the muzzle. Its bird goes where it goes.
import { T, melt, egg, both, twin, rod, slab, poly, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke, DROP } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, scarf, bone, cloth } from '../ink.js';
import { sheet } from './sealion.js';
const { min, max, abs, sin, cos, PI, hypot } = Math;
const skull = () => melt(0.2, egg(0, 0.36, -0.2, 0.62, 0.52, 0.56), slab(0, -0.28, 0.36, 1.04, 0.42, 0.66, 0.4), twin(egg(0.84, -0.42, 0.34, 0.44, 0.44, 0.62)), twin(egg(0.3, 0.02, 0.86, 0.27, 0.19, 0.2)));
/** what the skin of the muzzle is thrown on from */
const FROM = [0, -0.26, 0.36];
/** a very small bird, all one stroke, looking the way its big friend looks */
const bird = (s, fine) => {
  s.net(melt(0.1, egg(0, 0.24, 0, 0.2, 0.19, 0.25), egg(0, 0.48, 0.08, 0.18, 0.17, 0.18)), [-0.3, -0.05, -0.4, 0.3, 0.75, 0.4], fine ? 0.08 : 0.12, S.mark, [S.x3, (x, y, z) => 0.24 - y + 0.4 * (z - 0.1)]); // prettier-ignore
  blade(s, [[0, 0.47, 0.18], [0, 0.45, 0.33], [0, 0.4, 0.48]], 0.085, S.x2, 0.8, [0, 1, 0], false);
  blade(s, [[0, 0.24, -0.12], [0, 0.3, -0.38], [0, 0.42, -0.62]], 0.12, S.mark, 0.35, [0, 1, 0], false);
  s.both(() => {
    s.push(T().move(0.1, 0.53, 0.21));
    s.ball(0.055, 0.065, 0.04, S.x3, 8, 5);
    s.push(T().move(0.0, 0, 0.022));
    s.ball(0.033, 0.045, 0.03, S.pupil, 7, 4);
    s.pop();
    s.pop();
    s.tube([[0.07, 0.1, 0.02], [0.08, -0.08, 0.05]], 0.024, S.x1, 5);
  });
};
const TOP = () => melt(0.25, egg(0, 1.18, -0.04, 0.58, 0.48, 0.5), egg(0, 1.64, 0, 0.48, 0.42, 0.4));
export const HIPPO = {
  head: {
    // narrow, high up, long lashes
    pupil: [0.42, 0.74, 1.9, 2],
    rest: [0.12, -0.16],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.32, -0.9, 0.98, -0.9, 1.2), h * (bare ? 1.05 : 1.12), S.fur, [S.pale, (x, y, z) => 0.24 * z - y - 0.62 + 0.1 * x * x]);
      s.both(() => {
        s.push(T().move(0.48, 0.74, -0.28).turn('z', -0.62).turn('x', PI / 2));
        s.plate(curve([[-0.08, -0.08], [-0.14, 0.12], [0, 0.26], [0.14, 0.12], [0.08, -0.08]], 3), { y0: -0.06, y1: 0.05, b: 0.03, bl: 0.02, top: S.fur, side: S.fur }); // prettier-ignore
        s.plate(curve([[-0.04, 0.0], [-0.07, 0.11], [0, 0.18], [0.07, 0.11], [0.04, 0.0]], 3), { y0: 0, y1: 0.07, b: 0, top: S.pink, side: S.pink });
        s.pop();
        // nostrils like two drops, upright: lying down they would be two shut eyes
        s.decal(f, { from: [0.3, 0.02, 0.6], way: [-0.1, 0.3, 1], out: DROP, size: [0.045, 0.085], spin: 0.3, slot: S.mark, lift: 0.014, rings: 2 });
      });
      blush(s, f, [0.62, 0.34, 0.8], [0.24, 0.12], { from: FROM, snout: true, spin: -0.1 });
      // that is all of it, for now
      stroke(s, f, [[-0.13, -0.36], [-0.05, -0.43], [0.06, -0.43], [0.16, -0.34]], 0.042, S.pupil);
      brows(s, f, [0.12, 0.98, 1], [0.15, 0.07], -0.42, S.mark, { from: [0.25, 0.42, -0.1], out: BROWS.thin, rings: 2 });
      inkEyes(s, f, [0.05, 0.06, 1], [0.235, 0.265], { from: [0.25, 0.46, -0.1], ...(bare ? {} : { n: 22 }) });
      s.push(T().move(e * 0.98, 0.1, 0.12).turn('y', e * -0.35).scale(e, 1, 1));
      bird(s, bare);
      s.pop();
      if (!bare) scarf(s, [0, -0.74, 0], [0.9, 0.86], 0.16, 0.02);
    },
  },
  seat: [0.051, 0.138, 0.34],
  hat: [0, 0.84, -0.22, 0.74, 0.18, 0],
  coat: ['#b58ac6', '#ffc6bd', '#6a4182', '#ff6f8d', '#ffffff', '#2a1838', '#ffc93f', '#ee4a34', '#fbe6b8'],
  factory: { a: '#ff7a59', b: '#fff1d6', c: '#1f9c94' },
  body: {
    size: 0.082,
    head: [0, 2.58, 0.0],
    armAt: [0.5, 1.68, 0.06],
    foreAt: [0.02, -0.34, 0],
    legAt: [0.24, 0.94, 0],
    tailAt: [0, 1.04, -0.5],
    body(s, h) {
      const f = TOP();
      s.net(f, [-0.8, 0.5, -0.7, 0.8, 2.2, 0.65], h * 1.0, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.34 - hypot(x, (y - 1.08) * 0.8))]); // prettier-ignore
      // a short top, and the collar: square behind, a deep V in front, two white lines, a knot
      cloth(s, [[1.24, 0.7, 0.62, 0, S.c], [1.32, 0.7, 0.62, 0, S.cream], [1.5, 0.69, 0.6, 0, S.cream], [1.8, 0.58, 0.52, 0, S.cream], [2.0, 0.44, 0.4, 0, S.cream]], 20, 0.06, S.cD); // prettier-ignore
      const V = [0, 0.14, 0.26, 1],
        box = (x, y, z) => (hypot(abs(x) ** 1.3, abs(z * 1.12) ** 1.3) ** (1 / 1.3) - 0.72 + 0.62 * max(0, y - 1.5) ** 1.3) * 0.86;
      sheet(s, box, (u, v) => {
        const a = u * PI * 2,
          c = cos(a),
          low = 1.66 - (c > 0 ? 0.4 * c ** 5 : 0.24 * (-c) ** 0.5),
          high = 2.0 - (c > 0 ? 0.42 * c ** 9 : 0);
        return [[0, low + (high - low) * V[Math.round(v * 3)], 0], [sin(a), 0, c]];
      }, 32, 3, (i, j) => (j === 1 ? S.cream : S.c), { loop: true, lift: 0.05, n: S.cD }); // prettier-ignore
      // the knot
      s.push(T().move(0, 1.3, 0.72));
      for (const [x, y] of [[-0.2, -0.32], [0.22, -0.4]]) blade(s, [[0, 0, 0], [x * 0.7, y * 0.5, 0.05], [x, y, 0.02]], 0.12, S.cD, 0.35, [0, 0, 1], false); // prettier-ignore
      s.ball(0.1, 0.085, 0.08, S.cL, 10, 7);
      s.pop();
    },
    arm(s, h) {
      s.net(bone([[0, 0, 0], [0.02, -0.36, 0]], [0.18, 0.13]), [-0.35, -0.6, -0.35, 0.35, 0.3, 0.35], h * 0.8, S.fur);
      s.net(both(0.03, bone([[0, 0.02, 0], [0.02, -0.3, 0]], [0.22, 0.26]), (x, y) => -0.2 - y), [-0.4, -0.35, -0.4, 0.4, 0.35, 0.4], h * 0.85, S.cream, [S.c, (x, y) => -0.1 - y]); // prettier-ignore
    },
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.3, 0.02]], [0.13, 0.14]), [-0.3, -0.55, -0.3, 0.3, 0.25, 0.3], h * 0.75, S.fur);
      s.net(melt(0.05, egg(0, -0.4, 0.02, 0.18, 0.19, 0.16), rod([-0.02, -0.4, 0.05], [-0.15, -0.5, 0.16], 0.09, 0.075)), [-0.35, -0.8, -0.25, 0.4, -0.15, 0.35], h * 0.65, S.fur); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.38, 0.04], [0, -0.7, -0.03]], [0.28, 0.2, 0.1]), [-0.38, -0.95, -0.35, 0.4, 0.35, 0.4], h * 0.85, S.fur);
      // on tiptoe. It hardly touches the ground at all
      s.net(both(0.02, melt(0.05, rod([0, -0.68, -0.02], [0.01, -0.84, 0.1], 0.12, 0.12), egg(0.01, -0.87, 0.18, 0.15, 0.09, 0.13)), (x, y) => -0.93 - y), [-0.3, -1.0, -0.25, 0.35, -0.45, 0.45], h * 0.65, S.pale); // prettier-ignore
    },
    tail: (s) => blade(s, [[0, 0, 0.1], [0.06, 0.02, -0.12], [0.18, 0.16, -0.24]], 0.09, S.mark, 0.9, undefined, false),
    mouthAt: [0, -0.42, 1.02],
    mouth(s) {
      // there is more of it than one thought
      const f = skull(),
        o = { from: FROM, lift: 0.04 };
      shout(s, f, this.mouthAt, 0.86, 0.34, { ...o, way: [0, -0.14, 0.66], tongue: S.pink });
      s.push(T().move(...this.mouthAt.map((v) => -v)));
      for (const e of [-1, 1]) s.decal(f, { ...o, way: [e * 0.4, -0.32, 0.66], out: poly([[-0.7, -0.9], [0.7, -0.9], [0.6, 0.8, 0.4], [-0.6, 0.8, 0.4]]), size: [0.12, 0.12], slot: S.white, lift: 0.09, rings: 2, wrap: true }); // prettier-ignore
      s.pop();
    },
  },
  own: {
    // on the tip of one toe, a hand in the air, as if it weighed nothing
    idle: { roll: 0.06, lean: -0.04, tip: -0.1, turn: 0.1, nod: 0.02, twist: -0.12, aLz: 0.95, aLx: -0.1, fLz: 0.6, fLx: -0.2, aRz: 0.75, aRx: 0.05, fRz: 0.5, fRx: 0, legL: 0.02, legR: 0.5 }, // prettier-ignore
    happy: { aLz: 1.15, aRz: 1.15, fLz: 0.8, fRz: 0.8, nod: -0.24 },
    angry: { aLz: 0.6, aRz: 0.6, lean: 0.12, nod: 0 },
    attack: { aRx: -0.9, aLx: -0.9, aRz: 1.0, aLz: 1.0, twist: 0, turn: 0, lean: 0.26, nod: -0.36, up: 0.15, legL: 0.3, legR: -0.3 }, // prettier-ignore
  },
};
