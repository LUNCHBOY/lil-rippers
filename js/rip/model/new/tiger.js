// The keeper's tiger, drawn again in the people's style. The largest laugh in Cincinnati. Big shape: a face as wide as a drum, and a grand collar
// of pointed flags. Its stripes are painted with one big brush, few and fat, and on its forehead somebody wrote: king.
import { T, melt, egg, twin, both, rod, poly, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout } from '../limbs.js';
import { upright } from '../boss-heads.js';
import { inkEyes, brows, blush, blade, bone, cut } from '../ink.js';
const { sin, abs, min, max, PI, hypot } = Math;
const skull = () => melt(0.24, egg(0, 0.12, -0.08, 1.0, 0.72, 0.7), twin(egg(0.58, -0.26, 0.02, 0.56, 0.44, 0.52))),
  chops = (up = 0) => melt(0.12, twin(egg(0.25, -0.24 + up, 0.6, 0.33, 0.22, 0.28)), egg(0, -0.5 + up, 0.52, 0.42, 0.24, 0.26));
/** the whole face sits this much higher, so that no collar hides the laugh */
const UP = 0.08;
/** one stroke of a wet brush: put down hard, lifted slowly */
const SWEEP = cut([[-1, 0.0, 0.05], [-0.4, 0.62, 0.4], [0.5, 0.9, 0.3], [1, 0.55, 0.15], [0.95, -0.65, 0.2], [0.3, -0.75, 0.3]], 0.5);
const BAR = cut([[-1, 0.1, 0.1], [-0.6, 0.75, 0.3], [0, 1, 0.3], [0.6, 0.75, 0.3], [1, 0.1, 0.1], [0.6, -0.35, 0.2], [0, -0.1, 0.3], [-0.6, -0.35, 0.2]], 0.5); // prettier-ignore
const EAR = (k) => curve([[-0.32, -0.12], [-0.34, 0.16], [-0.16, 0.42], [0.14, 0.42], [0.33, 0.16], [0.3, -0.12]], 3).map(([x, y]) => [x * k, y * k]);
/** light round and over the eye */
const LIGHT = [[-0.24, -0.16, 0.16], [-0.24, 0.26, 0.14], [0.02, 0.44, 0.12], [0.4, 0.2, 0.05], [0.26, -0.22, 0.16], [0, -0.3, 0.16]];
/** the brow: a stroke too, fat at the nose */
const BROW = curve([[-1, -0.1], [-0.8, 0.9], [-0.1, 1], [0.7, 0.35], [1.15, -0.8], [0.4, -0.25], [-0.3, -0.35], [-0.8, -0.75]], 3);
/** and the laugh: a half moon */
const LAUGH = curve([[-1, 0.75], [-0.5, 0.5], [0, 0.42], [0.5, 0.5], [1, 0.75], [0.82, -0.3], [0, -1], [-0.82, -0.3]], 4);
/** flags round a neck, one paint and the shade of it by turns */
const flags = (s, n, y, r, w, L, tilt, a0 = 0, dip = 0) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * PI * 2,
      c = i % 2 ? S.cD : S.c;
    s.push(T().turn('y', a).move(0, y - (i % 2 ? 0.02 : 0) - dip * (0.5 + 0.5 * Math.cos(a)), r).turn('x', tilt + dip * (1 + Math.cos(a))));
    s.plate([[-w, 0.12], [w, 0.12], [w * 1.12, -L * 0.6], [0, -L], [-w * 1.12, -L * 0.6]].reverse(), { y0: -0.03, y1: 0.035, b: 0.015, top: c, side: c, edge: i % 2 ? S.c : S.cL }); // prettier-ignore
    s.pop();
  }
};
export const TIGER = {
  head: {
    pupil: [0.5, 0.7, 1.9, 3],
    rest: [-0.02, -0.08],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        up = UP,
        m = chops(up),
        fine = bare ? 0.14 : 0.24;
      s.net(f, BOX(1.25, -0.85, 0.92, -0.9, 0.8), h * (bare ? 1 : 1.12), S.fur, [S.pale, (x, y, z) => min(4 * z, -0.42 - y + 0.1 * abs(x))]);
      s.net(m, BOX(0.7, -0.85, 0.1, 0.15, 1), h * (bare ? 0.75 : 0.95), S.pale);
      const stroke = (way, size, spin) => s.decal(f, { way, size, spin, out: SWEEP, slot: S.mark, lift: 0.025, rings: 3 });
      s.both(() => {
        s.push(T().move(0.72, 0.62, -0.1).turn('z', -0.62).turn('y', 0.25));
        upright(s, EAR(1.05), S.mark, { y0: -0.12, y1: 0.05, b: 0.035 });
        upright(s, EAR(0.66), S.pale, { y0: 0, y1: 0.066, b: 0.01, bl: 0 });
        s.pop();
        // whiskers of a king: two broad sheets on each side, striped at the end
        blade(s, [[0.72, -0.08, 0.02], [1.14, -0.16, -0.06], [1.46, -0.12, -0.2]], 0.3, S.fur, 0.5, [0, 0, 1], bare);
        blade(s, [[0.62, -0.38, 0.08], [1.14, -0.52, 0.02], [1.56, -0.5, -0.12]], 0.3, S.pale, 0.5, [0, 0, 1], bare);
        s.decal(f, { way: [0.43, 0.2 + up, 0.8], out: cut(LIGHT, fine), slot: S.pale, lift: 0.02, rings: 3 });
        stroke([1, 0.24, 0.26], [0.26, 0.1], -0.12);
        stroke([1, -0.13, 0.36], [0.28, 0.11], -0.2);
      });
      // king: three strokes, and one through all of them
      const y = [0.74, 0.84, 0.92],
        z = [0.6, 0.42, 0.24];
      for (const i of [0, 1, 2]) s.decal(f, { way: [0, y[i], z[i]], size: [[0.13, 0.19, 0.24][i], 0.055], out: BAR, slot: S.mark, lift: 0.024, rings: 3 }); // prettier-ignore
      s.decal(f, { way: [0, 0.84, 0.44], size: [0.05, 0.27], out: curve([[-0.7, 1], [0.7, 1], [1, 0], [0.2, -1], [-0.2, -1], [-1, 0]], 3), slot: S.mark, lift: 0.024, rings: 3 }); // prettier-ignore
      s.push(T().move(0, -0.08 + up, 0.86).turn('x', -0.3));
      s.ball(0.21, 0.125, 0.1, S.x1, 14, 7);
      s.pop();
      blush(s, f, [0.78, -0.24, 0.62], [0.18, 0.1], { snout: true, spin: 0.1 });
      s.shut(() => {
        s.decal(m, { way: [0, -0.4 + up * 1.4, 0.72], size: [0.36, bare ? 0.2 : 0.19], out: LAUGH, slot: S.pupil, lift: 0.03, rings: 4, wrap: true });
        s.decal(m, { way: [0, -0.5 + up * 1.4, 0.7], size: [0.21, 0.085], out: curve([[-1, 0], [0, 1], [1, 0], [0.6, -0.8], [-0.6, -0.8]], 4), slot: S.pink, lift: 0.045, rings: 2, wrap: true }); // prettier-ignore
      });
      brows(s, f, [0.5, 0.68 + up, 0.58], [0.2, 0.085], -0.2, S.pupil, { out: BROW, rings: 2 });
      inkEyes(s, (x, y2, z2) => f(x, y2, z2) - 0.03, [0.43, 0.14 + up, 0.82], [0.25, 0.26], { lid: S.pale, n: bare ? 26 : 22 });
      if (bare) return;
      s.push(T().move(0, -0.7, 0));
      s.lathe([[0.7, -0.15, S.cD], [0.95, -0.15, S.cD], [0.94, 0.0, S.cD], [0.7, 0.1, S.cD]], 20);
      s.pop();
      flags(s, 11, -0.6, 0.76, 0.24, 0.5, 0.1, 0, 0.12);
    },
  },
  seat: [0.054, 0.134, 0.32],
  coat: ['#ff8a2e', '#fff1cd', '#3d1f42', '#ff6f7d', '#ffffff', '#24162d', '#f0567a', '#fac568', '#fff4de'],
  factory: { a: '#f2552c', b: '#1e1b45', c: '#2f55c8' },
  body: {
    size: 0.086,
    head: [0, 2.44, 0.14],
    armAt: [0.7, 1.62, 0.02],
    foreAt: [0.04, -0.46, 0],
    legAt: [0.29, 0.74, 0],
    tailAt: [0, 0.86, -0.34],
    body(s, h) {
      const f = melt(0.36, egg(0, 1.44, 0, 0.74, 0.48, 0.48), egg(0, 0.94, 0, 0.46, 0.42, 0.42));
      s.net(f, [-0.95, 0.4, -0.65, 0.95, 2.1, 0.65], h, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.38 - hypot(x * 1.0, (y - 1.2) * 0.62))]); // prettier-ignore
      s.both(() => {
        for (const [y, a] of [[0.3, 0.2], [-0.18, -0.15]]) s.decal(f, { from: [0, 1.2, 0], way: [0.85, y, 0.35], size: [0.26, 0.11], spin: a, out: SWEEP, slot: S.mark, lift: 0.02, rings: 3 }); // prettier-ignore
      });
      // the grand collar
      flags(s, 9, 1.98, 0.36, 0.25, 0.78, 0.86);
      s.push(T().move(0, 1.98, 0));
      s.lathe([[0.3, -0.05, S.cD], [0.48, -0.05, S.cD], [0.5, 0.06, S.cL], [0.42, 0.13, S.cL], [0.3, 0.13, S.cL]], 18);
      s.pop();
      s.push(T().move(0, 1.72, 0.66).turn('x', PI / 2 - 0.4));
      s.lathe([[0, -0.05, S.x2], [0.17, -0.05, S.x2], [0.18, 0.02, S.x2], [0.15, 0.06, S.x3], [0.1, 0.06, S.x2], [0, 0.09, S.x2]], 14);
      s.pop();
    },
    arm(s, h) {
      const f = bone([[0, 0, 0], [0.05, -0.2, 0], [0.04, -0.46, 0]], [0.26, 0.24, 0.17]);
      s.net(f, [-0.4, -0.75, -0.4, 0.45, 0.35, 0.4], h * 0.9, S.fur, [S.mark, (x, y) => max(0.075 - 0.12 * max(0, -x) - abs(y + 0.08 + 0.3 * x), 0.07 - abs(y + 0.38 + 0.3 * x))]); // prettier-ignore
    },
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.38, 0.02]], [0.18, 0.21]), [-0.4, -0.7, -0.4, 0.4, 0.3, 0.4], h * 0.9, S.fur, [S.mark, (x, y) => 0.07 - abs(y + 0.18 + 0.2 * x)]); // prettier-ignore
      s.net(melt(0.05, egg(0, -0.5, 0.03, 0.26, 0.22, 0.22), ...[-0.13, 0.13].map((x) => egg(x, -0.6, 0.08, 0.14, 0.14, 0.16)), egg(-0.2, -0.5, 0.18, 0.09, 0.12, 0.1)), [-0.45, -0.9, -0.35, 0.45, -0.2, 0.45], h * 0.8, S.pale); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.08, -0.26, 0.04], [0.05, -0.54, -0.02]], [0.29, 0.22, 0.16]), [-0.45, -0.8, -0.4, 0.45, 0.35, 0.4], h * 0.9, S.fur, [S.mark, (x, y) => 0.075 - abs(y + 0.3 + 0.25 * x)]); // prettier-ignore
      s.net(both(0.03, melt(0.08, egg(0.04, -0.58, 0.05, 0.25, 0.19, 0.28), egg(0.07, -0.61, 0.28, 0.31, 0.19, 0.26)), (x, y) => -0.74 - y), [-0.4, -0.84, -0.4, 0.55, -0.3, 0.7], h * 0.85, S.pale); // prettier-ignore
    },
    tail(s) {
      const p = smooth([[0, 0, 0.1], [0.3, -0.2, -0.3], [0.86, -0.14, -0.5], [1.14, 0.3, -0.48], [1.02, 0.8, -0.4], [1.2, 1.24, -0.36], [1.5, 1.34, -0.3]], 4); // prettier-ignore
      s.tube(p, (t) => 0.13 + 0.05 * t - (t > 0.97 ? 0.1 : 0), (i) => (i > 20 || i % 6 > 3 ? S.mark : S.fur), 9);
    },
    mouthAt: [0, -0.42 + UP, 0.8],
    mouth(s) {
      shout(s, chops(UP), this.mouthAt, 0.36, 0.24, { from: [0, -0.2 + UP, 0.1], way: [0, -0.24, 0.7], lift: 0.065, tongue: S.pink });
    },
  },
  own: {
    // feet apart, both fists on the hips, laughs with all of it
    idle: { roll: 0.03, lean: -0.08, nod: -0.1, tip: -0.09, turn: 0.1, aLz: 0.95, aLx: 0.12, fLz: -1.62, fLx: -0.2, aRz: 0.95, aRx: 0.12, fRz: -1.62, fRx: -0.2, legL: 0.1, legR: -0.12 }, // prettier-ignore
    happy: { aLz: 2.0, aRz: 2.0, fLz: 0.4, fRz: 0.4 },
    attack: { aLx: -1.8, aRx: -1.8, aLz: 0.5, aRz: 0.5, fLx: -0.3, up: 0.32, lean: 0.3 },
  },
};
