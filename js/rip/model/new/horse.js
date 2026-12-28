// The horse, drawn again in the people's style. There is always wind where it stands, and it stands where the wind is good for its hair. Big shape:
// a long face that hangs straight down, and over it one blond wave that belongs to a pop star. Under it a proud chest,
// and white feathers of hair over its hooves.
import { T, melt, egg, rod, slab, poly, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, DROP, mark } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone, cut } from '../ink.js';
const { hypot, abs, max, min, sin, cos } = Math;
const skull = () => melt(0.2, egg(0, 0.3, -0.12, 0.7, 0.6, 0.62), rod([0, 0.2, 0.16], [0, -0.34, 0.5], 0.5, 0.36)),
  /** the end of the long nose: a box with round corners */
  chops = () => melt(0.1, slab(0, -0.5, 0.62, 0.43, 0.27, 0.36, 0.24), egg(0, -0.78, 0.56, 0.27, 0.16, 0.26)),
  /** a lighter brown round the eyes, down into the nose */
  light = (x, y, z) => min(z * 3, 0.33 - hypot((abs(x) - 0.42) * 0.95, max(0, y - 0.2) * 0.8 + min(0, y - 0.1) * 0.3));
/** a white stroke down the nose, from under the hair: broad, and once in the middle it takes a breath */
const BLAZE = [[-0.62, 1], [0.62, 1], [0.95, 0.5, 0.2], [0.42, -0.05, 0.3], [0.62, -1], [-0.62, -1], [-0.42, -0.05, 0.3], [-0.95, 0.5, 0.2]];
/** the corner of a lip that goes up */
const LIFTS = curve([[-1.35, 0.42], [-0.9, 0.12], [-0.3, 0.2], [0.4, 0.62], [1, 1.6], [0.78, -0.1], [0.15, -0.95], [-0.5, -0.5]], 3);
/** a soft arch, thick at the nose: a brow that never had to worry */
const ARCH = curve([[-1, -0.35], [-0.85, 0.5], [-0.2, 1], [0.5, 0.75], [1.05, -0.6], [0.45, -0.1], [-0.2, 0.05], [-0.7, -0.5]], 3);
/** a lock of hair: one half in the light, one in the shade */
const hair = (s, pts, r, fine, flat = 0.5, up = [0, 0, 1]) => blade(s, pts, r, (i, j) => (j < (fine ? 4 : 3) ? S.x2 : S.x1), flat, up, fine);
export const HORSE = {
  head: {
    pupil: [0.44, 0.74, 2.3, 3],
    rest: [0, -0.05],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops();
      s.net(f, BOX(1, -0.85, 1.05, -0.9, 1), h * (bare ? 0.9 : 1.05), S.fur, [S.x3, light]);
      s.net(m, BOX(0.6, -1.05, -0.1, 0.1, 1.1), h * (bare ? 0.72 : 0.9), S.pale);
      s.decal(f, { way: [0, 0.3, 0.7], out: cut(BLAZE, 0.25), size: [0.15, 0.5], slot: S.white, lift: 0.02, rings: 4, wrap: true });
      s.both(() => {
        // ears that stand
        blade(s, [[0.4, 0.5, -0.16], [0.5, 0.86, -0.14], [0.6, 1.2, -0.14], [0.56, 1.44, -0.16]], 0.25, S.fur, 0.42, [0, 0, 1], bare);
        blade(s, [[0.47, 0.8, -0.05], [0.56, 1.02, -0.04], [0.56, 1.28, -0.08]], 0.13, S.pink, 0.25, [0, 0, 1], false);
        mark(s, m, [0.24, -0.3, 0.98], [0.055, 0.105], -0.5, S.mark, { out: DROP, lift: 0.014, rings: 2 });
      });
      blush(s, f, [0.6, -0.12, 0.52], [0.17, 0.1], { snout: true, spin: 0.2, on: S.x3 });
      // half a smile, on the side where the camera is
      // and under it two honest front teeth: it is a horse after all
      s.shut(() => {
        s.decal(m, { from: [0.13, -0.655, 0.4], way: [0, 0, 1], size: [0.24, 0.13], out: LIFTS, slot: S.pupil, lift: 0.018, rings: 3 });
        for (const [x, y] of [[0.09, -0.655], [0.222, -0.615]]) s.decal(m, { from: [x, y, 0.4], way: [0, 0, 1], size: [0.06, 0.07], spin: 0.28, out: poly([[-1, 1], [-1, -0.8, 0.4], [1, -0.8, 0.4], [1, 1]]), slot: S.white, lift: 0.036, rings: 2 });
      });
      brows(s, f, [0.42, 0.7, 0.6], [0.2, 0.09], -0.16, S.x1, { out: ARCH, rings: 2 });
      inkEyes(s, f, [0.42, 0.19, 0.66], [0.25, 0.33], { lid: S.x3, n: bare ? 30 : 22 });
      // the hair. It goes up, thinks about it, and leaves with the wind. One lock came down over the brow and knows it
      hair(s, [[-0.26, 0.56, -0.04], [-0.24, 1.04, 0.06], [0.18, 1.3, 0.14], [0.74, 1.34, 0.12], [1.26, 1.62, 0.02]], 0.28, bare, 0.5);
      hair(s, [[-0.3, 0.58, 0.12], [-0.28, 0.98, 0.3], [0.14, 1.24, 0.4], [0.7, 1.16, 0.4], [1.3, 1.24, 0.24]], 0.3, bare, 0.5);
      hair(s, [[-0.28, 0.6, 0.24], [-0.08, 0.94, 0.48], [0.34, 0.98, 0.56], [0.7, 0.72, 0.54], [0.86, 0.26, 0.46], [1.04, 0.1, 0.4]], 0.25, bare, 0.5);
      hair(s, [[-0.2, 0.66, 0.24], [-0.4, 0.88, 0.42], [-0.62, 0.74, 0.44], [-0.76, 0.42, 0.36]], 0.17, bare, 0.5);
      // and behind, it is still blowing
      hair(s, [[0, 0.6, -0.5], [0.4, 0.78, -0.72], [0.9, 0.74, -0.74], [1.44, 0.94, -0.7]], 0.3, bare, 0.5);
      hair(s, [[0, 0.24, -0.6], [0.5, 0.3, -0.76], [1.0, 0.18, -0.74], [1.5, 0.3, -0.66]], 0.3, bare, 0.5);
      if (bare) hair(s, [[0, -0.14, -0.5], [0.44, -0.2, -0.64], [0.86, -0.36, -0.6], [1.26, -0.3, -0.54]], 0.26, bare, 0.5);
    },
  },
  seat: [0.054, 0.138, 0.4],
  hat: [0.02, 1.46, 0.1, 0.8, 0.12, -0.16],
  coat: ['#8a4632', '#ffdcb4', '#4d2436', '#ff6f7d', '#ffffff', '#2a1838', '#ffd873', '#f0a848', '#c9804f'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
  body: {
    size: 0.071,
    head: [0, 3.0, 0.14],
    armAt: [0.5, 2.06, 0.02],
    foreAt: [0.03, -0.5, 0],
    legAt: [0.24, 1.241, 0],
    tailAt: [0, 1.36, -0.3],
    body(s, h) {
      // a deep chest, a round belly low down, and a neck it can be proud of
      const f = melt(0.3, egg(0, 1.38, 0.02, 0.56, 0.47, 0.48), egg(0, 1.94, 0.07, 0.52, 0.42, 0.45), rod([0, 2.05, 0.02], [0, 2.62, 0.08], 0.36, 0.32)); // prettier-ignore
      s.net(f, [-0.75, 0.75, -0.65, 0.75, 2.9, 0.75], h * 0.95, S.fur, [S.pale, (x, y, z) => 0.62 - hypot(x * 1.62, (y - 1.42) * (y > 1.42 ? 0.72 : 1.25)) - max(0, 0.22 - z) * 2]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[-0.02, 0.02, 0], [0.04, -0.26, 0], [0.03, -0.52, 0]], [0.2, 0.18, 0.13]), [-0.4, -0.75, -0.35, 0.35, 0.35, 0.35], h * 0.8, S.fur), // prettier-ignore
    fore(s, h) {
      // white from the wrist down, and it runs up the outside to a point
      s.net(bone([[0, 0.0, 0], [0, -0.36, 0.02]], [0.13, 0.155]), [-0.35, -0.6, -0.35, 0.35, 0.25, 0.35], h * 0.75, S.fur, [S.white, (x, y, z) => -0.3 - y + POINT(x, z) * 0.26]); // prettier-ignore
      HOOF(s, -0.46, 0.02, 0.92);
    },
    leg(s, h) {
      s.net(bone([[-0.02, 0.02, 0], [0.03, -0.46, 0.05], [0.03, -0.92, -0.02]], [0.29, 0.17, 0.14]), [-0.45, -1.15, -0.4, 0.45, 0.4, 0.4], h * 0.8, S.fur, [S.white, (x, y, z) => -0.72 - y + POINT(x, z) * 0.3]); // prettier-ignore
      // long hair that falls over the hoof
      for (const [a, L] of [[-2.3, 0.05], [-1.2, 0], [-0.15, -0.09], [0.95, 0.02], [2.1, 0.05]]) {
        const [p, q] = [sin(a + 0.35), cos(a + 0.35)];
        blade(s, [[0.03 + p * 0.06, -0.72, q * 0.06], [0.03 + p * 0.2, -0.92, 0.04 + q * 0.2], [0.04 + p * 0.32, -1.02 - L, 0.07 + q * 0.36]], 0.17, S.white, 0.5, [p, 0.3, q], false); // prettier-ignore
      }
      s.push(T().move(0.04, -0.95, 0.07).scale(1.5, 1.22, 1.75));
      HOOF(s, 0, 0, 0.92);
      s.pop();
    },
    tail(s) {
      hair(s, [[0, 0, 0.1], [0.2, 0.12, -0.3], [0.7, -0.1, -0.5], [1.0, -0.6, -0.5], [1.44, -0.72, -0.46]], 0.24, true, 0.6);
      hair(s, [[0, 0, 0.1], [0.12, 0.02, -0.3], [0.44, -0.34, -0.46], [0.6, -0.86, -0.44], [0.96, -1.1, -0.4]], 0.2, true, 0.6);
    },
    mouthAt: [0, -0.62, 0.96],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.3, 0.22, { from: [0, -0.5, 0.5], way: [0, -0.16, 0.6], lift: 0.03, tongue: S.pink, tooth: true });
    },
  },
  own: {
    // hip out, one hoof at its hair, the other one on its hip. Somebody is taking a picture, surely
    idle: { up: 0.028, roll: 0.07, tip: -0.16, twist: -0.12, turn: 0.04, nod: -0.02, aLz: 0.55, aLx: 0.1, fLz: -0.9, fLx: -0.3, aRz: 2.1, aRx: -0.45, fRz: 1.5, fRx: -0.2, legL: -0.2, legR: 0.06 }, // prettier-ignore
    attack: { aRx: -1.9, aLx: -1.4, aRz: 0.3, aLz: 0.3, fRx: -0.6, fLx: -0.6, lean: -0.12, nod: 0.02, twist: 0.1, turn: 0, up: 0.45, legL: -0.5, legR: 0.4 }, // prettier-ignore
  },
};
/** where the white on its legs runs up to a point: 1 there, in front and a little outside */
function POINT(x, z) {
  return max(0, sin(0.5) * x + cos(0.5) * z) / (hypot(x, z) || 1);
}
/** a hoof, its top at y: a cut cone, broad below */
function HOOF(s, y, z, k = 1) {
  s.push(T().move(0, y, z).scale(k));
  s.lathe([[0, -0.26, S.mark], [0.2, -0.26, S.mark], [0.215, -0.2, S.mark], [0.15, 0.02, S.mark], [0, 0.03, S.mark]], 12);
  s.pop();
}
