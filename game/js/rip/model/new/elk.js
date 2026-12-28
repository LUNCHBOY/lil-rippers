// The elk, a Riplord, drawn again in the people's style. An old king who likes visitors. Big shape: the crown it grew itself, two sheets cut out of
// paper with snow on every point, and a mantle down to the ground. Behind one ear the pencil, for the book on the summit.
import { T, melt, egg, both, rod, poly } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone, cloth, cut } from '../ink.js';
const { hypot, PI, min, abs, sin, cos } = Math;
/** a wedge that comes towards you, with the nose at its end */
const skull = () => melt(0.2, egg(0, 0.22, -0.1, 0.7, 0.56, 0.6), egg(0, 0.14, 0.16, 0.62, 0.42, 0.5), rod([0, 0.0, 0.3], [0, -0.2, 0.86], 0.4, 0.27)),
  /** toy: seen from above, so there the chin comes further forward, or nobody would see it smile */
  chops = (toy = false) => melt(0.12, egg(0, -0.34, 0.66, 0.36, 0.2, 0.36), toy ? egg(0, -0.55, 0.66, 0.36, 0.2, 0.32) : egg(0, -0.5, 0.46, 0.3, 0.17, 0.26));
/** half of the crown, [x, up]: the beam goes out and up, and every branch ends in a point. Third number 9: a point, with snow */
const HALF = [[0.13, -0.1], [0.24, 0.3, 0.2], [0.52, 0.52, 0.2], [1.3, 0.56, 9], [0.86, 0.84, 0.12], [1.02, 1.0, 0.2], [1.72, 1.2, 9], [1.16, 1.36, 0.12], [1.3, 2.06, 9], [0.84, 1.46, 0.1], [0.66, 1.92, 9], [0.56, 1.16, 0.1], [0.24, 1.5, 9], [0.27, 0.8, 0.1], [-0.1, 1.0, 9], [0.03, 0.42, 0.2], [-0.13, -0.1]]; // prettier-ignore
function antler(s, k, out) {
  s.push(T().move(0.25, 0.62, -0.1).turn('z', -out).turn('y', 0.3).turn('x', -0.12).scale(k).turn('x', PI / 2));
  s.plate(poly(HALF.map(([x, y, r]) => [x, y, r === 9 ? 0 : r || 0]), 0.45), { y0: -0.08, y1: 0.07, b: 0.045, bl: 0.02, top: S.x1, side: S.x1, edge: S.white, low: S.x1, lift: (x, y) => -0.1 * abs(y * 0.86 - x * 1.0 - 0.1), cuts: [[0, 0.116, 0.86, 1]] }); // prettier-ignore
  HALF.forEach(([x, y, r], i) => {
    if (r !== 9) return;
    const to = ([a, b], t) => [x + (a - x) * t, y + (b - y) * t];
    s.plate([[x + (x - 0.7) * 0.03, y + 0.03], to(HALF[i + 1], 0.46), to(HALF[i - 1], 0.4)].map(([a, b]) => [a, b]), { y0: -0.13, y1: 0.09, b: 0.02, top: S.x2, side: S.x2, edge: S.x2 }); // prettier-ignore
  });
  s.pop();
}
/** a yellow pencil, its point at +y */
const pencil = (s) => s.lathe([[0, -0.5, S.pink], [0.08, -0.5, S.pink], [0.08, -0.38, S.white], [0.086, -0.3, S.x3], [0.084, 0.36, S.pale], [0.03, 0.52, S.pupil], [0, 0.6, S.pupil]], 6);
/** a long tuft that rises and falls outside: a kind old man's */
const OLD = poly([[-1, -0.55, 0.2], [-0.8, 0.5, 0.3], [-0.1, 1, 0.4], [0.75, 0.45, 0.3], [1.2, -0.6], [0.35, -0.1, 0.3], [-0.4, -0.15, 0.3]]);
export const ELK = {
  head: {
    pupil: [0.45, 0.74, 2.5, 3],
    rest: [0, -0.06],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(!bare);
      s.net(f, BOX(0.95, -0.7, 0.95, -0.9, 1.25), h * (bare ? 0.9 : 1), S.fur, [S.pale, (x, y, z) => min(z * 2, 0.33 - hypot((abs(x) - 0.4) * 1.05, (y - 0.17) * 0.8))]);
      s.net(m, BOX(0.55, bare ? -0.8 : -0.9, 0, 0.1, 1.15), h * (bare ? 0.7 : 0.85), S.fur, [S.pale, (x, y) => (bare ? -0.45 : -0.34) - y]);
      // the nose: large, dark, right at the end
      s.push(T().move(0, -0.1, 1.03).turn('x', -0.45));
      s.ball(0.29, 0.16, 0.14, S.mark, 14, 9);
      s.both(() => {
        s.push(T().move(0.14, 0.0, 0.115).turn('y', 0.4).turn('z', 0.5));
        s.ball(0.07, 0.04, 0.025, S.pupil, 8, 5);
        s.pop();
      });
      s.pop();
      s.both((e) => {
        antler(s, bare ? 1.08 : 0.76, bare ? 0 : 0.28);
        blade(s, [[0.56, 0.3, -0.16], [0.9, 0.36, -0.14], [1.24, 0.24, -0.1], [1.5, 0.02, -0.04]], 0.23, S.fur, 0.36, [0, 0.2, 1], bare);
        blade(s, [[0.78, 0.33, -0.04], [1.02, 0.28, -0.03], [1.34, 0.1, -0.01]], 0.12, S.pale, 0.25, [0, 0.2, 1], false);
        // whiskers under the nose, turned up at the ends: brushed for the visit
        // in the toy you look at them from above: there they are slimmer and sit higher, so that the smile shows under them
        blade(s, bare ? [[-0.02, -0.24, 1.02], [0.24, -0.36, 1.02], [0.52, -0.38, 0.88], [0.78, -0.2, 0.72]] : [[0.0, -0.2, 1.03], [0.2, -0.27, 1.05], [0.44, -0.27, 0.96], [0.66, -0.1, 0.82]], bare ? 0.13 : 0.12, S.white, 0.6, [0, 0.2, 1], bare);
        // cheeks and chin in the long dark mane, cut in points
        blade(s, [[0.46, -0.16, 0.1], [0.84, -0.36, 0.1], [1.08, -0.72, 0.1]], 0.28, S.mark, 0.6, [0, 0, 1], bare);
        blade(s, [[0.34, -0.3, 0.2], [0.56, -0.62, 0.24], [0.6, -0.98, 0.26]], 0.28, S.mark, 0.6, [0, 0, 1], bare);
        if (bare) blade(s, [[0.14, -0.4, 0.26], [0.2, -0.76, 0.36], [0.16, -1.14, 0.42]], 0.27, S.mark, 0.6, [0, 0, 1]);
      });
      blush(s, f, [0.56, -0.07, 0.6], [0.13, 0.08], { snout: true, spin: 0.1, on: S.pale });
      if (bare) stroke(s, m, [[-0.17, -0.44], [-0.09, -0.49], [0.0, -0.505], [0.09, -0.49], [0.17, -0.44]], 0.036, S.pupil);
      else stroke(s, m, [[-0.24, -0.47], [-0.13, -0.555], [0.0, -0.585], [0.13, -0.555], [0.24, -0.47]], 0.042, S.pupil);
      brows(s, f, [0.42, 0.64, 0.66], [0.23, 0.105], -0.3, S.mark, { out: OLD, rings: 2 });
      inkEyes(s, f, [0.4, 0.17, 0.72], [0.255, 0.31], { lid: S.pale, n: bare ? 28 : 22 });
      // to sign the book on the summit with
      s.push(T().move(0.74, 0.54, 0.06).turn('z', -1.05).turn('x', 0.3));
      pencil(s);
      s.pop();
      if (!bare) {
        // the ruff in the blue of the mantle, low: white belongs to the whiskers alone
        collar(s, -0.94, 0.74, 0.72, 0.26, 10, false, S.c);
      }
    },
  },
  seat: [0.053, 0.136, 0.32],
  coat: ['#c08a56', '#ffe9c6', '#5e3440', '#ff7a80', '#ffffff', '#2a1838', '#f0cf98', '#c4e8fa', '#ffc02e'],
  factory: { a: '#e2b878', b: '#a9dcf2', c: '#3d6a94' },
  body: {
    size: 0.064,
    head: [0, 2.92, 0.26],
    armAt: [0.5, 1.92, 0.12],
    foreAt: [0.02, -0.5, 0],
    legAt: [0.25, 1.0, 0],
    tailAt: [0, 1.32, -0.42],
    body(s, h) {
      s.net(melt(0.26, egg(0, 1.3, 0, 0.5, 0.52, 0.42), egg(0, 1.78, 0.02, 0.56, 0.44, 0.4), rod([0, 1.9, 0.04], [0, 2.7, 0.16], 0.34, 0.32)), [-0.75, 0.6, -0.6, 0.75, 3.05, 0.7], h, S.fur, [S.mark, (x, y) => y - 1.86 + 0.5 * abs(x)]); // prettier-ignore
      // the mantle: to the ground behind, open in front
      cloth(s, [[0.06, 1.5, 1.06, 0.86, S.cD], [0.3, 1.4, 1.0, 0.84, S.c], [1.0, 1.06, 0.78, 0.82, S.c], [1.7, 0.8, 0.6, 0.82, S.c], [2.16, 0.6, 0.48, 0.8, S.c], [2.3, 0.4, 0.36, 0.7, S.c]], 24, 0.07, S.cL); // prettier-ignore
      collar(s, 2.16, 0.66, 0.5, 0.36, 11, true);
      // held by one golden button
      s.push(T().move(0, 1.72, 0.74).turn('x', PI / 2 - 0.2));
      s.lathe([[0.19, -0.05, S.x3], [0.19, 0.03, S.x3], [0.12, 0.08, S.x3], [0, 0.08, S.x3]], 10);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.5, 0]], [0.19, 0.13]), [-0.35, -0.75, -0.35, 0.35, 0.35, 0.35], h * 0.85, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.4, 0.02]], [0.13, 0.14]), [-0.3, -0.65, -0.3, 0.3, 0.2, 0.3], h * 0.85, S.fur, [S.mark, (x, y) => -0.16 - y]);
      cloven(s, [0, -0.46, 0.02], 0.85);
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.4, 0.05], [0.02, -0.8, -0.03]], [0.26, 0.15, 0.11]), [-0.4, -1.0, -0.35, 0.4, 0.35, 0.35], h * 0.85, S.fur, [S.mark, (x, y) => -0.34 - y]);
      cloven(s, [0.02, -0.76, 0.03], 1.1);
    },
    tail: (s) => blade(s, [[0, 0, 0.1], [0, 0.04, -0.12], [0, -0.16, -0.26]], 0.16, S.pale, 0.7),
    mouthAt: [0, -0.4, 0.98],
    mouth(s, h) {
      shout(s, chops(h > 0.1), this.mouthAt, 0.24, 0.19, { from: [0, -0.34, 0.5], way: [0, -0.2, 0.5], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // come in, come in: one arm wide open, the other one on its heart
    idle: { roll: -0.03, lean: -0.03, tip: 0.1, twist: -0.06, turn: 0.12, nod: 0.02, aLz: 0.95, aLx: -0.55, fLz: 0.35, fLx: -0.5, aRz: 0.3, aRx: -0.5, fRz: -0.6, fRx: -1.35, legL: -0.08, legR: 0.05 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, aLx: -0.4, aRx: -0.4, fLz: 0.5, fRz: 0.5 },
    attack: { lean: 0.4, nod: 0.04, ahead: 0.3, aLx: 0.7, aRx: 0.7, aLz: 0.3, aRz: 0.3, twist: 0, turn: 0, legL: 0.7, legR: -0.6 }, // prettier-ignore
  },
};
/** a collar of winter fur: points all round, one over the other */
function collar(s, y, rx, rz, r, n, fine, slot = S.white) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * PI * 2,
      [x, z] = [sin(a), cos(a)];
    blade(s, [[x * rx * 0.75, y + 0.12, z * rz * 0.75], [x * (rx + 0.2), y - 0.02, z * (rz + 0.2)], [x * (rx + 0.36), y - 0.34, z * (rz + 0.3)]], r, slot, 0.5, [x, 0.6, z], fine && i % 2 === 0); // prettier-ignore
  }
}
/** a hoof in two halves, its top at `at` */
function cloven(s, at, k) {
  s.push(T().move(...at).scale(k));
  for (const e of [-1, 1]) {
    s.push(T().move(e * 0.085, 0, 0.02).turn('y', e * 0.14));
    s.plate(poly([[-0.075, 0.13, 0.05], [0.075, 0.13, 0.05], [0.1, -0.12, 0.05], [0.04, -0.25, 0.03], [-0.06, -0.22, 0.03], [-0.09, -0.1]]), { y0: -0.23, y1: 0.03, b: 0.045, h: 0.14, top: S.pupil, side: S.pupil, edge: S.pupil }); // prettier-ignore
    s.pop();
  }
  s.pop();
}
