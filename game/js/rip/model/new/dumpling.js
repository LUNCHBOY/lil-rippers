// The dumpling, drawn again in the people's style. It lies in its steamer as others lie in a hot bath, both arms over the edge. Big shape: an
// onion with a twisted top that has tipped over, in a round basket. Still hot.
import { T, poly, circle, curve, melt, both, egg, rod, smooth, unit } from '../geo.js';
import { S } from '../colours.js';
import { BOX, DROP, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade } from '../ink.js';
const { PI, sin, cos, min } = Math;
const skull = () => melt(0.3, egg(0, -0.16, 0, 1.0, 0.62, 0.88), egg(0, 0.32, -0.06, 0.54, 0.44, 0.5));
/** a brow like a grain of rice */
const BEAN = curve([[-1, 0], [-0.6, 0.85], [0.3, 0.8], [1, 0.1], [0.6, -0.7], [-0.4, -0.8]], 3);
/** the steamer, and the cloth it lies on: that hangs over the edge in points */
const basket = (s, r, y0, y1, bare) => {
  const n = bare ? 28 : 20,
    H = y1 - y0,
    at = (a, R, y) => [sin(a) * R, y, cos(a) * R];
  s.lathe([[0, y0, S.x2], [r, y0, S.x2], [r + 0.04, y0 + 0.02, S.x1], [r + 0.04, y0 + H * 0.36, S.x2], [r + 0.01, y0 + H * 0.38, S.x2], [r + 0.01, y0 + H * 0.46, S.x1], [r + 0.04, y0 + H * 0.48, S.x1], [r + 0.04, y1, S.x2], [r - 0.06, y1, S.x2], [r - 0.08, y1 - 0.2, S.x2]], n); // prettier-ignore
  const ring = Array.from({ length: n }, (_, i) => at((i / n) * PI * 2, r - 0.01, y1 + 0.01));
  s.tube(ring, 0.085, S.c, bare ? 7 : 5, { loop: true });
  const pts = bare ? 7 : 7;
  for (let i = 0; i < pts; i++) {
    const a = ((i + 0.5) / pts) * PI * 2,
      w = PI / pts,
      L = H * (i % 2 ? 0.62 : 0.8);
    s.g++;
    const p = [-1, -0.5, 0, 0.5, 1].map((k) => at(a + k * w, r + 0.085, y1 + 0.01)),
      q = [-0.45, 0, 0.45].map((k) => at(a + k * w, r + 0.1, y1 - L * 0.55)),
      t = at(a + 0.05, r + 0.095, y1 - L);
    const slot = i % 2 ? S.cD : S.c;
    for (const [A, B, C] of [[p[0], q[0], p[1]], [p[1], q[0], q[1]], [p[1], q[1], p[2]], [p[2], q[1], p[3]], [p[3], q[1], q[2]], [p[3], q[2], p[4]], [q[0], t, q[1]], [q[1], t, q[2]]]) s.tri(A, B, C, slot); // prettier-ignore
  }
};
/** steam, cut out of paper */
const steam = (s, x, y, z, k, m, fine) =>
  s.tube(smooth([[x, y, z], [x + 0.2 * m * k, y + 0.24 * k, z], [x - 0.12 * m * k, y + 0.56 * k, z], [x + 0.14 * m * k, y + 0.9 * k, z], [x + 0.06 * m * k, y + 1.12 * k, z]], fine ? 4 : 3), (t) => 0.012 + 0.12 * k * sin(PI * min(1, t * 0.86 + 0.06)), S.white, 6, { flat: 0.4, up: [0, 0, 1] }); // prettier-ignore
export const DUMPLING = {
  head: {
    // small and far apart, with a very large face between them
    pupil: [0.5, 0.74, 1.9, 3],
    rest: [0, -0.08],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      s.net(f, BOX(1.15, -0.95, 0.9, -1.0, 1.0), h * (bare ? 1.05 : 1.15), S.fur);
      // the folds: wedges that all start at the twist and go round with it
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 2 + 0.2;
        s.decal(f, { way: [cos(a) * 0.62, 0.8, sin(a) * 0.62], up: [0, 1, 0], out: DROP.map(([x, y]) => [x * (y > 0 ? 1 : 1 + y * 0.8), y]), size: [0.07, i % 2 ? 0.26 : 0.33], spin: -0.38, slot: S.mark, lift: 0.014, rings: 2, wrap: true }); // prettier-ignore
      }
      // the twist
      blade(s, [[0.02, 0.56, -0.04], [-0.08, 0.84, -0.04], [0.06, 1.06, -0.02], [0.34, 1.12, 0.06], [0.56, 0.98, 0.12]], 0.25, S.fur, 0.9, [0, 0, 1], bare); // prettier-ignore
      blade(s, [[0.1, 0.58, 0.06], [0.24, 0.78, 0.12], [0.2, 0.96, 0.1], [0.02, 1.08, 0.04]], 0.16, S.fur, 0.8, [0, 0, 1], bare); // prettier-ignore
      blade(s, [[-0.1, 0.58, 0.06], [-0.28, 0.74, 0.06], [-0.36, 0.94, 0.02]], 0.16, S.fur, 0.8, [0, 0, 1], bare); // prettier-ignore
      blush(s, f, [0.7, -0.17, 0.7], [0.28, 0.13], { snout: true });
      // the smallest mouth of all
      stroke(s, f, [[-0.1, -0.08], [-0.06, -0.14], [0, -0.16], [0.06, -0.14], [0.1, -0.08]], 0.034, S.x2, { out: 0.006 }); // prettier-ignore
      brows(s, f, [0.45, 0.44, 0.72], [0.115, 0.055], -0.36, S.x2, { out: BEAN, rings: 3, lift: bare ? 0.04 : 0.05, wrap: true });
      inkEyes(s, f, [0.44, 0.09, 0.82], [0.2, 0.225], { n: bare ? 26 : 20 });
      steam(s, -0.74, bare ? 0.5 : 0.44, -0.12, bare ? 1 : 0.84, 1, bare);
      steam(s, 0.82, bare ? 0.62 : 0.52, -0.2, bare ? 1.1 : 0.86, -1, bare);
      if (!bare) basket(s, 0.98, -0.82, -0.46, false);
    },
  },
  seat: [0.053, 0.144, 0.28],
  hat: [0, 0.84, 0.0, 0.86, 0.02, 0],
  coat: ['#fff0d4', '#ffffff', '#e3b887', '#ff7a80', '#ffffff', '#2a1838', '#e0a552', '#96603c', '#7fbf5a'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#f2552c' },
  body: {
    size: 0.098,
    head: [0, 1.5, 0],
    armAt: [0.86, 1.14, 0.3],
    foreAt: [0, -0.3, 0],
    legAt: [0.34, 0.36, 0.08],
    body(s) {
      basket(s, 1.0, 0.34, 0.92, true);
    },
    arm: (s, h) => s.net(rod([0, 0.04, 0], [0, -0.28, 0], 0.17, 0.13), [-0.35, -0.55, -0.35, 0.35, 0.35, 0.35], h * 0.9, S.fur), // prettier-ignore
    fore: (s, h) => s.net(melt(0.06, rod([0, 0, 0], [0, -0.16, 0], 0.13, 0.12), egg(0, -0.24, 0.02, 0.17, 0.15, 0.14), egg(-0.1, -0.2, 0.12, 0.07, 0.08, 0.07)), [-0.32, -0.5, -0.3, 0.32, 0.25, 0.32], h * 0.8, S.fur), // prettier-ignore
    leg: (s, h) => s.net(both(0.04, melt(0.08, rod([0, 0.1, 0], [0, -0.16, 0], 0.16, 0.14), egg(0.02, -0.24, 0.1, 0.21, 0.15, 0.27)), (x, y) => -0.35 - y), [-0.35, -0.45, -0.35, 0.4, 0.35, 0.5], h * 0.9, S.fur), // prettier-ignore
    mouthAt: [0, -0.18, 0.86],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.2, 0.18, { way: [0, -0.18, 0.9], lift: 0.04, tongue: S.pink });
    },
  },
  own: {
    // up to its chin in its bath
    idle: { aLz: 1.15, aLx: -0.5, fLz: -0.5, fLx: -0.9, aRz: 1.15, aRx: -0.5, fRz: -0.5, fRx: -0.9, tip: 0.14, turn: 0.04, roll: 0.03, nod: -0.06, legL: -0.12, legR: 0.1 }, // prettier-ignore
    happy: { aLz: 2.1, aRz: 2.1, fat: 0.04 },
    angry: { aLz: 1.0, aRz: 1.0, fat: 0.08, lean: 0.1 },
    attack: { aLz: 1.8, aRz: 1.8, fat: 0.14, twist: 0, turn: 0, lean: 0.12, up: 0.35, legL: 0.4, legR: -0.4 },
  },
};
