// The otter, drawn again in the people's style. Long, loose, and in no hurry at all. It has just come out of the water,
// and it has found the best star in the world. Look! No, only look. Big shape: a wide flat head on a body that goes on and on, and the star.
import { T, melt, egg, both, twin, curve, poly, rod } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { min, max, abs, sin, cos, PI, hypot } = Math;
const skull = () => melt(0.22, egg(0, 0.12, -0.06, 0.94, 0.62, 0.7), twin(egg(0.5, -0.22, 0.12, 0.5, 0.38, 0.5))),
  chops = () => melt(0.09, twin(egg(0.21, -0.2, 0.7, 0.28, 0.21, 0.27)), egg(0, -0.42, 0.56, 0.26, 0.17, 0.24)),
  /** one long line, heavier below: like a drop of water that takes its time */
  trunk = () => melt(0.5, egg(0, 0.92, 0, 0.54, 0.58, 0.47), rod([0, 1.5, 0.0], [0, 2.5, 0.03], 0.37, 0.33));
/** a comma, high at the nose: what, me? */
const BROW = curve([[-1, 0.2], [-0.72, 1], [-0.1, 0.72], [1, -0.7], [0.1, -0.35], [-0.75, -0.6]], 3);
/** laughing with half its mouth, the tongue in front */
const LAUGH = curve([[-1, 0.55], [-0.3, 0.5], [0.4, 0.75], [1.05, 1.25], [0.92, 0.1], [0.25, -0.95], [-0.6, -0.6]], 4);
const TONGUE = curve([[-0.55, -0.25], [0.1, 0.0], [0.75, 0.1], [0.62, -0.42], [0.16, -0.86], [-0.42, -0.6]], 3);
/** five fat arms. The light one on it is the same star, smaller: two planes and no more */
const star = (s, r) => {
  const out = (k, w) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2 + PI / 2, q = (i % 2 ? w : 1) * r * k; return [cos(a) * q, sin(a) * q, (i % 2 ? 0.1 : 0.2) * r * k]; }), 0.5); // prettier-ignore
  s.push(T().turn('x', PI / 2));
  s.plate(out(1, 0.52), { y0: -0.09, y1: 0.09, b: 0.05, bl: 0.05, top: S.x1, side: S.x1 });
  s.plate(out(0.58, 0.44), { y0: 0.05, y1: 0.115, b: 0.015, top: S.x2, side: S.x2 });
  s.pop();
};
const paw = (s, h, y) => s.net(melt(0.05, egg(0, y, 0.03, 0.16, 0.17, 0.14), egg(0.08, y - 0.1, 0.1, 0.08, 0.1, 0.08), egg(-0.07, y - 0.11, 0.1, 0.08, 0.1, 0.08)), [-0.3, y - 0.35, -0.25, 0.3, y + 0.25, 0.35], h * 0.7, S.mark); // prettier-ignore
export const OTTER = {
  head: {
    // round and close together
    pupil: [0.52, 0.7, 1.9, 3],
    rest: [0.02, -0.04],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(),
        e0 = bare ? 1 : -1;
      s.net(f, BOX(1.12, -0.75, 0.85, -0.9, 0.8), h * (bare ? 0.95 : 1.1), S.fur, [S.pale, (x, y, z) => min(3 * z, 0.42 * abs(x) - 0.34 - y)]); // prettier-ignore
      s.net(m, BOX(0.6, -0.7, 0.12, 0.25, 1.1), h * (bare ? 0.6 : 0.85), S.pale);
      s.both(() => {
        // ears like two coins
        s.push(T().move(0.78, 0.5, -0.12).turn('z', -0.7).turn('x', PI / 2));
        s.plate(curve([[-0.17, -0.1], [-0.19, 0.12], [0, 0.26], [0.19, 0.12], [0.17, -0.1]], 3), { y0: -0.07, y1: 0.05, b: 0.03, bl: 0.02, top: S.fur, side: S.fur }); // prettier-ignore
        s.plate(curve([[-0.09, -0.04], [-0.1, 0.1], [0, 0.17], [0.1, 0.1], [0.09, -0.04]], 3), { y0: 0, y1: 0.07, b: 0, top: S.mark, side: S.mark }); // prettier-ignore
        s.pop();
        // the cheeks: wet fur, cut off at an angle
        blade(s, [[0.56, -0.16, 0.2], [1.0, -0.2, 0.1], [1.4, -0.1, -0.02]], 0.25, S.pale, 0.55, [0, 0, 1], bare);
        blade(s, [[0.5, -0.36, 0.18], [0.88, -0.5, 0.1], [1.2, -0.52, 0]], 0.22, S.pale, 0.55, [0, 0, 1], bare);
      });
      // it has not dried its hair
      blade(s, [[-0.22, 0.66, 0.0], [-0.02, 0.86, 0.14], [0.34, 0.86, 0.22]], 0.13, S.mark, 0.6, [0, 0, 1], bare);
      blade(s, [[-0.16, 0.6, 0.2], [0.0, 0.76, 0.36], [0.24, 0.7, 0.5]], 0.11, S.mark, 0.6, [0, 0, 1], bare);
      s.push(T().move(0, -0.06, 0.94).turn('x', -0.2));
      s.ball(0.205, 0.125, 0.09, S.pupil, bare ? 16 : 12, 8);
      s.pop();
      blush(s, f, [0.72, -0.16, 0.6], [0.22, 0.11], { snout: true, spin: 0.2, on: S.pale });
      s.shut(() => {
        s.decal(m, { way: [0.03, -0.42, 0.7], size: [0.21, 0.13], out: LAUGH, slot: S.mark, lift: 0.02, rings: 3, wrap: true });
        s.decal(m, { way: [0.03, -0.42, 0.7], size: [0.21, 0.13], out: TONGUE, slot: S.pink, lift: 0.036, rings: 2, wrap: true });
      });
      brows(s, f, [0.32, 0.66, 0.62], [0.15, 0.075], -0.12, S.mark, { out: BROW, rings: 2 });
      inkEyes(s, f, [0.36, 0.27, 0.82], [0.27, 0.29], bare ? {} : { n: 22, bulge: 0.04 });
      if (bare) return;
      // look what it has. It does not mind
      s.push(T().move(e0 * 1.16, 0.16, 0.5).turn('x', -0.3).turn('z', e0 * -0.2));
      star(s, 0.6);
      s.pop();
      blade(s, [[e0 * 0.5, -0.5, 0.4], [e0 * 0.86, -0.52, 0.66], [e0 * 1.08, -0.3, 0.76], [e0 * 1.2, -0.06, 0.72]], 0.17, S.mark, 0.9, [0, 1, 0], false); // prettier-ignore
    },
  },
  seat: [0.054, 0.13, 0.38],
  hat: [0, 0.68, -0.12, 0.95, 0.12, 0],
  coat: ['#99694e', '#fbe3c2', '#4d2b38', '#ff6f7d', '#ffffff', '#2a1838', '#ff7f33', '#ffc46b', '#7a5ac8'],
  factory: { a: '#ff7f33', b: '#fff1d6', c: '#8fe3cf' },
  body: {
    size: 0.074,
    head: [0, 2.98, 0.08],
    armAt: [0.33, 2.24, 0.04],
    foreAt: [0.02, -0.46, 0],
    legAt: [0.23, 0.66, 0.02],
    tailAt: [0, 0.5, -0.3],
    body(s, h) {
      // the pale of its throat goes on all the way down, and gets wider where the fish is
      s.net(trunk(), [-0.75, 0.2, -0.65, 0.75, 2.9, 0.65], h * 0.95, S.fur, [S.pale, (x, y, z) => 0.21 + 0.15 * max(0, 1 - ((y - 0.95) / 0.95) ** 2) - hypot(x, max(0, 0.85 - y) * 0.85) - 2 * max(0, 0.1 - z)]); // prettier-ignore
      // it has been held since Tuesday, and likes it
      s.push(T().move(0.04, 1.72, 0.5).turn('x', -0.1).turn('z', 0.2));
      star(s, 0.5);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.46, 0]], [0.15, 0.11]), [-0.3, -0.7, -0.3, 0.3, 0.25, 0.3], h * 0.7, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.34, 0.02]], [0.11, 0.13]), [-0.3, -0.6, -0.3, 0.3, 0.2, 0.3], h * 0.7, S.fur, [S.mark, (x, y) => 0.2 * max(0, 1 - abs(x) / 0.18) - 0.36 - y]);
      paw(s, h, -0.42);
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.46, 0]], [0.24, 0.12]), [-0.35, -0.7, -0.35, 0.35, 0.35, 0.35], h * 0.75, S.fur);
      // made for water, a little too large for stairs
      const toe = (x, z) => rod([0.03, -0.55, 0.06], [x, -0.56, z], 0.12, 0.1);
      s.net(both(0.03, melt(0.1, egg(0.03, -0.52, 0, 0.16, 0.15, 0.18), toe(-0.12, 0.42), toe(0.09, 0.5), toe(0.29, 0.38)), (x, y) => -0.66 - y), [-0.35, -0.75, -0.3, 0.5, -0.3, 0.7], h * 0.75, S.mark); // prettier-ignore
    },
    tail(s) {
      blade(s, [[0, 0.05, 0.1], [-0.14, -0.2, -0.24], [-0.56, -0.24, -0.3], [-1.0, 0.04, -0.16], [-1.22, 0.5, -0.1]], 0.24, S.fur, 0.75);
    },
    mouthAt: [0, -0.4, 0.8],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.26, 0.21, { way: [0, -0.38, 0.8], lift: 0.035, tongue: S.pink, tooth: true });
    },
  },
  own: {
    // everything hangs, but not the star
    idle: { up: 0.019, roll: 0.055, lean: -0.06, tip: -0.2, turn: 0.16, nod: 0.02, twist: -0.06, aLz: 0.55, aRz: 0.42, aLx: -0.62, aRx: -0.5, fLz: -1.0, fRz: -0.75, fLx: -0.5, fRx: -0.75, legL: -0.1, legR: 0.08 }, // prettier-ignore
    // joy is holding it tighter. It never lets go
    happy: { aLz: 0.62, aRz: 0.5, aLx: -0.62, aRx: -0.5, fLz: -1.0, fRz: -0.75, fLx: -0.5, fRx: -0.75 },
    angry: { aLz: 0.55, aRz: 0.42, aLx: -0.62, aRx: -0.5, fLz: -1.0, fRz: -0.75, fLx: -0.5, fRx: -0.75 },
    attack: { aRx: -0.5, aLx: -1.7, aRz: 0.42, aLz: 0.4, fRz: -0.75, fRx: -0.75, twist: 0, turn: 0, lean: 0.46, nod: -0.4, up: 0.35, legL: 0.6, legR: 0.8 }, // prettier-ignore
  },
};
