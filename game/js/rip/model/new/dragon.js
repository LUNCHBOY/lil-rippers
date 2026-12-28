// The dragon, drawn again in the people's style. As it is carried through the streets at a festival, only that nobody carries it: it walks, in a
// satin souvenir jacket, and it still has the hiccups. Big shape: a mane like cut flames round the face, two horns, and a long, long body.
import { T, melt, egg, twin, both, rod, curve, poly, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone, cloth } from '../ink.js';
const { hypot, abs, max, min, sin, cos, PI } = Math;
const skull = () => melt(0.16, egg(0, 0.14, -0.08, 0.88, 0.58, 0.68), rod([-0.26, -0.3, 0.46], [0.26, -0.3, 0.46], 0.4, 0.4), twin(egg(0.27, -0.14, 0.88, 0.19, 0.15, 0.17))),
  /** a brow like a flame that has been combed */
  FLAME = curve([[-1, -0.35], [-0.85, 0.5], [-0.25, 0.85], [0.35, 0.65], [0.9, 1.15], [1.0, 0.3], [0.5, -0.35], [-0.2, -0.3]], 3),
  /** a mouth in the middle of a laugh. It has just said: hic */
  LAUGH = curve([[-1, 0.8], [-0.5, 0.5], [0, 0.35], [0.5, 0.5], [1, 0.8], [0.8, -0.2], [0.35, -0.9], [-0.35, -0.9], [-0.8, -0.2]], 3);
/** a lock of the mane: broad at the root, then a long clean point that turns up */
const flame = (s, pts, r, slot, fine) =>
  s.tube(smooth(pts, fine ? 4 : 3), (t) => r * (t < 0.3 ? 0.75 + 0.25 * sin((t / 0.3) * PI * 0.5) : (1 - (t - 0.3) / 0.7) ** 0.85) + 0.01, slot, fine ? 8 : 6, { flat: 0.45, up: [0, 0, 1] }); // prettier-ignore
/** the little fire it cannot do anything about */
const fire = (s, [x, y, z], k, fine) => {
  blade(s, [[x, y - 0.1 * k, z], [x + 0.03 * k, y + 0.22 * k, z], [x - 0.12 * k, y + 0.66 * k, z]], 0.2 * k, S.x2, 0.7, [0, 0, 1], fine);
  blade(s, [[x + 0.01 * k, y - 0.06 * k, z + 0.09 * k], [x + 0.03 * k, y + 0.14 * k, z + 0.1 * k], [x - 0.04 * k, y + 0.4 * k, z + 0.07 * k]], 0.12 * k, S.x3, 0.7, [0, 0, 1], fine);
};
export const DRAGON = {
  head: {
    pupil: [0.52, 0.74, 1.9, 3],
    rest: [-0.04, -0.06],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e0 = bare ? 1 : -1;
      s.net(f, BOX(1.0, -0.8, 0.9, -0.85, 1.2), h * (bare ? 0.9 : 1.05), S.fur, [S.pale, (x, y, z) => min(3 * (z + 0.1), -0.4 + 0.16 * x * x - y)]);
      s.both((e) => {
        // horns: straight inside, round outside, one branch
        blade(s, [[0.3, 0.5, -0.1], [0.42, 0.98, -0.2], [0.72, 1.42, -0.3], [0.84, 1.78, -0.28]], 0.17, S.x1, 0.85, [0, 0, 1], bare);
        blade(s, [[0.46, 1.02, -0.2], [0.8, 1.14, -0.2], [1.06, 1.36, -0.2]], 0.12, S.x1, 0.85, [0, 0, 1], bare);
        // the mane: flames cut out of paper, all of them swept up, a second sheet of them in orange behind
        for (const [a, L, r] of [[0.72, 0.86, 0.24], [0.24, 1.0, 0.27], [-0.24, 0.94, 0.26], [-0.72, 0.7, 0.24]]) {
          const [u, v] = [cos(a), sin(a)],
            at = (k, turn, z) => [u * k - v * turn, 0.04 + v * k * 0.94 + u * turn, z];
          flame(s, [at(0.56, 0, -0.1), at(0.56 + L * 0.42, -0.1, -0.16), at(0.56 + L * 0.78, 0.04, -0.24), at(0.56 + L * 0.92, 0.42, -0.3)], r, S.mark, bare);
          if (bare) flame(s, [at(0.5, 0.18, -0.3), at(0.5 + L * 0.5, 0.16, -0.36), at(0.5 + L * 0.98, 0.52, -0.46)], r * 0.9, S.x2, false);
        }
        mark(s, f, [0.26, -0.09, 1.0], [0.075, 0.05], 0.5, S.mark, { lift: 0.012, rings: 2 });
        // whiskers, longer than sensible: out, down and up again
        const w = smooth([[0.46, -0.24, 0.76], [0.78, -0.42, 0.98], [1.24, -0.2, 0.94], [1.5, 0.2, 0.8], [1.42, 0.5, 0.74]], bare ? 4 : 3);
        s.tube(w, (t) => 0.07 * (1 - t) + 0.02, S.x1, bare ? 6 : 5);
        if (e === e0) fire(s, [1.41, 0.6, 0.74], bare ? 0.7 : 0.62, bare);
      });
      // a beard of three flames
      if (bare) for (const [x, y, r] of [[-0.18, -0.92, 0.14], [0.2, -0.96, 0.14], [0.02, -1.14, 0.18]]) blade(s, [[x * 0.7, -0.5, 0.6], [x, -0.74, 0.68], [x * 1.4 + 0.04, y, 0.76]], r, S.mark, 0.6, [0, 0, 1]); // prettier-ignore
      blush(s, f, [0.72, -0.12, 0.58], [0.2, 0.095], { snout: true, spin: 0.12 });
      s.shut(() => {
        s.decal(f, { from: [0, -0.28, 0.3], way: [0, -0.2, 0.8], size: [0.36, 0.17], out: LAUGH, slot: S.pupil, lift: 0.02, rings: 3, wrap: true });
        s.decal(f, { from: [0, -0.28, 0.3], way: [0, -0.3, 0.8], size: [0.19, 0.07], out: curve([[-1, 0], [0, 1], [1, 0], [0, -1]], 4), slot: S.mark, lift: 0.034, rings: 2, wrap: true }); // prettier-ignore
      });
      brows(s, f, [0.5, 0.84, 0.6], [0.22, 0.14], -0.3, S.mark, { out: FLAME, rings: 2 });
      inkEyes(s, f, [0.43, 0.33, 0.72], [0.28, 0.28], bare ? {} : { n: 22 });
      if (bare) return;
      cloth(s, [[-1.0, 0.86, 0.8, 0.1, S.c], [-0.74, 0.96, 0.88, 0.14, S.x2], [-0.6, 0.97, 0.89, 0.15, S.c]], 14, 0.12, S.cD);
    },
  },
  seat: [0.051, 0.13, 0.34],
  hat: [0, 0.74, 0.02, 0.62, 0.05, 0],
  coat: ['#fff0d8', '#7fdccb', '#ff5a48', '#ff7a86', '#ffffff', '#2a1838', '#17998f', '#ff9a2c', '#ffe27a'],
  factory: { a: '#ff6a55', b: '#fff1d6', c: '#1f9c9c' },
  body: {
    size: 0.07,
    head: [0, 3.02, 0.1],
    armAt: [0.4, 2.16, 0.04],
    foreAt: [0.03, -0.46, 0],
    legAt: [0.24, 0.69, 0.04],
    tailAt: [0, 0.74, -0.3],
    body(s, h) {
      // long, and it leans into every bend
      const f = melt(0.24, egg(0, 0.92, 0, 0.42, 0.44, 0.38), egg(0.07, 1.42, 0.03, 0.36, 0.42, 0.33), egg(0, 2.02, 0.0, 0.36, 0.46, 0.3)),
        way = (y) => 0.07 * max(0, 1 - abs(y - 1.42) / 0.5);
      s.net(f, [-0.6, 0.4, -0.55, 0.65, 2.6, 0.55], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.25 - max(abs(x - way(y)), (abs(y - 1.5) - 0.7)))]);
      // the plates of its belly
      for (const y of [0.78, 1.0, 1.22, 1.44]) s.tube([-0.24, -0.12, 0, 0.12, 0.24].map((x) => { let z = 1; const q = x + way(y); for (let i = 0; i < 40; i++) z -= f(q, y - 0.03 + x * x, z) * 0.6; return [q, y - 0.03 + x * x, z]; }), 0.022, S.x1, 5); // prettier-ignore
      // the jacket: satin, short, ribbed at the hem, two stripes in the rib
      cloth(s, [[1.52, 0.5, 0.44, 0.3, S.x2], [1.6, 0.53, 0.47, 0.32, S.cD], [1.7, 0.6, 0.53, 0.34, S.c], [2.1, 0.58, 0.5, 0.42, S.c], [2.34, 0.4, 0.36, 0.6, S.c]], 20, 0.06, S.cD);
      cloth(s, [[2.26, 0.36, 0.34, 0.5, S.cD], [2.38, 0.42, 0.4, 0.56, S.x2], [2.46, 0.43, 0.41, 0.6, S.x2]], 14, 0.07, S.cD);
    },
    arm: (s, h) => s.net(both(0.03, bone([[0, 0, 0], [0.04, -0.52, 0]], [0.21, 0.2]), (x, y) => -0.5 - y), [-0.35, -0.65, -0.35, 0.4, 0.3, 0.35], h * 0.85, S.cream), // prettier-ignore
    fore(s, h) {
      s.net(both(0.03, bone([[0, 0, 0], [0, -0.34, 0]], [0.19, 0.17]), (x, y) => -0.3 - y), [-0.3, -0.45, -0.3, 0.3, 0.3, 0.3], h * 0.85, S.cream, [S.cD, (x, y) => -0.18 - y]); // prettier-ignore
      s.net(melt(0.05, rod([0, -0.2, 0], [0, -0.38, 0], 0.1, 0.1), egg(0, -0.46, 0.02, 0.17, 0.15, 0.13)), [-0.3, -0.7, -0.25, 0.3, 0, 0.3], h * 0.75, S.fur); // prettier-ignore
      for (const a of [-0.75, -0.1, 0.55]) blade(s, [[sin(a) * 0.1, -0.5, 0.04], [sin(a) * 0.28, -0.52 - cos(a) * 0.16, 0.08], [sin(a) * 0.36, -0.52 - cos(a) * 0.3, 0.14]], 0.075, S.x1, 0.9, [0, 0, 1], false); // prettier-ignore
    },
    leg(s, h) {
      s.net(both(0.03, melt(0.09, rod([0, 0.02, 0], [0.04, -0.36, 0], 0.24, 0.15), egg(0.05, -0.5, 0.12, 0.23, 0.17, 0.3)), (x, y) => -0.62 - y), [-0.4, -0.72, -0.4, 0.45, 0.35, 0.55], h * 0.95, S.fur); // prettier-ignore
      for (const a of [-0.5, 0, 0.5]) blade(s, [[0.05 + sin(a) * 0.14, -0.5, 0.18 + cos(a) * 0.14], [0.05 + sin(a) * 0.28, -0.52, 0.18 + cos(a) * 0.3], [0.05 + sin(a) * 0.34, -0.59, 0.18 + cos(a) * 0.38]], 0.085, S.x1, 0.9, [0, 1, 0], false); // prettier-ignore
    },
    tail(s) {
      // the other half of it: out, round, and up, as high as its shoulders, with the last flames of the mane
      const p = smooth([[0, 0.06, 0.24], [-0.16, -0.24, -0.3], [-0.66, -0.4, -0.6], [-1.22, -0.2, -0.6], [-1.46, 0.36, -0.5], [-1.2, 0.86, -0.44], [-1.3, 1.3, -0.42]], 4),
        r = (t) => 0.32 * (1 - t) ** 0.7 + 0.06;
      s.tube(p, r, S.fur, 10);
      for (const i of [9, 12, 15, 18]) {
        const [x, y, z] = p[i],
          b = p[i + 1],
          l = hypot(b[0] - x, b[1] - y) || 1,
          n = [(b[1] - y) / l, -(b[0] - x) / l], // to the outside of the bend
          q = r(i / (p.length - 1)) * 0.15,
          o = [-1, 0.3];
        const g = n[0] * o[0] + n[1] * o[1] < 0 && i < 15 ? [-n[0], -n[1]] : n;
        blade(s, [[x + g[0] * q, y + g[1] * q, z], [x + g[0] * (q + 0.22), y + g[1] * (q + 0.22) + 0.06, z - 0.02], [x + g[0] * (q + 0.42) - 0.02, y + g[1] * (q + 0.42) + 0.24, z - 0.04]], 0.13, S.mark, 0.5, [0, 0, 1], false); // prettier-ignore
      }
      const [x, y, z] = p[p.length - 1];
      for (const [u, v, q] of [[-0.5, 0.3, 0.17], [0.42, 0.42, 0.17], [-0.12, 0.72, 0.24]]) blade(s, [[x, y - 0.14, z], [x + u * 0.62, y + v * 0.4, z], [x + u * 0.8, y + v, z]], q, S.mark, 0.6, [0, 0, 1]); // prettier-ignore
    },
    mouthAt: [0, -0.36, 0.86],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.36, 0.22, { from: [0, -0.24, 0.3], way: [0, -0.16, 0.8], lift: 0.04, tongue: S.mark });
    },
  },
  own: {
    // behold. Arms out, chin up, and please look at the back of the jacket as well
    idle: { roll: 0.07, tip: -0.12, twist: -0.12, turn: 0.18, nod: -0.08, lean: -0.03, aLz: 1.05, aLx: -0.2, fLz: 0.9, fLx: -0.4, aRz: 0.95, aRx: 0.1, fRz: -1.55, fRx: -0.25, legL: -0.12, legR: 0.1 }, // prettier-ignore
    attack: { aLz: 1.5, aRz: 1.5, aLx: -0.4, aRx: -0.4, fLz: 0.5, fRz: 0.5, lean: 0.24, nod: -0.26, twist: 0, turn: 0, up: 0.45, legL: 0.3, legR: -0.4 }, // prettier-ignore
  },
};
