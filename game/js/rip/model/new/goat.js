// The goat, drawn again in the people's style. It has made up its mind, whatever it was about. Big shape: two horns rolled up like snails, ears that
// stick straight out, and a beard cut in points. Somebody's sock is still in its mouth, and it is not giving it back.
import { T, FLAG, melt, egg, poly, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, DROP, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, blush, blade, bone } from '../ink.js';
const { hypot, max, min } = Math;
/** broad above, narrow below: a wedge */
const skull = () => melt(0.24, egg(0, 0.26, -0.08, 0.84, 0.52, 0.62), egg(0, -0.14, 0.1, 0.56, 0.46, 0.54)),
  chops = () => melt(0.2, egg(0, -0.26, 0.62, 0.4, 0.25, 0.3), egg(0.08, -0.5, 0.52, 0.32, 0.2, 0.3)),
  /** a barrel on legs */
  trunk = () => melt(0.3, egg(0, 1.02, 0.02, 0.64, 0.52, 0.55), egg(0, 1.5, 0.02, 0.48, 0.38, 0.42)),
  /** the patch over one eye */
  patch = (e) => (x, y, z) => min(z * 2 + 0.6, 0.4 - hypot((x * e - 0.54) * 0.95, (y - 0.24) * 0.9)),
  /** thick, level, and torn at the end: no */
  NO = poly([[-1, -0.6, 0.2], [-0.95, 0.75, 0.25], [0.2, 0.95, 0.3], [1.2, 0.5], [0.8, 0.0], [0.95, -0.75], [0.1, -0.6, 0.2]]),
  /** the other one goes up: go on, then, try it */
  WELL = curve([[-1, -0.6], [-0.9, 0.35], [-0.2, 1], [0.6, 0.7], [1.1, -0.5], [0.45, -0.2], [-0.2, -0.05], [-0.65, -0.65]], 3);
/** out of the corner of the mouth, over and down, with the foot of it dangling. Broad stripes */
function sock(s, fine) {
  const line = smooth([[-0.14, 0.03, -0.12], [0.12, 0.04, 0.12], [0.4, 0.0, 0.24], [0.56, -0.24, 0.28], [0.58, -0.54, 0.28], [0.64, -0.74, 0.28], [0.86, -0.8, 0.28], [1.1, -0.72, 0.28]], fine ? 3 : 2), // prettier-ignore
    n = line.length - 1;
  s.tube(line, (t) => (t > 0.97 ? 0.13 : t < 0.14 ? 0.12 : 0.18 + 0.03 * Math.sin(max(0, t - 0.5) * 6)), (i) => { const t = i / n; return t > 0.82 || (t > 0.54 && t < 0.68) ? S.x3 : (t * 7.4) % 2 < 1 ? S.x2 : S.white; }, 8, { flat: 0.5, up: [0, 0, 1] }); // prettier-ignore
}
export const GOAT = {
  head: {
    pupil: [0.52, 0.72, 1.9, 3],
    rest: [0, -0.03],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.05, -0.8, 0.95, -0.85, 0.85), h * (bare ? 0.92 : 1.1), S.fur, [S.mark, patch(-e)]);
      s.push(T().scale(e, 1, 1));
      s.net(m, BOX(0.6, -0.85, 0.1, 0.1, 1.05), h * (bare ? 0.7 : 0.9), S.pale);
      s.pop();
      s.both((q) => {
        // rolled up like a snail, and as thick as its head
        const p = smooth([[0.3, 0.52, -0.12], [0.42, 0.98, -0.2], [0.8, 1.26, -0.24], [1.24, 1.12, -0.18], [1.36, 0.76, -0.06], [1.12, 0.52, 0.06], [0.88, 0.7, 0.12], [0.98, 0.86, 0.14]], bare ? 4 : 3); // prettier-ignore
        s.tube(p, (t) => 0.27 * (1 - t) ** 0.7 + 0.035, (i) => (i % (bare ? 6 : 5) > (bare ? 3 : 2) ? S.white : S.x1), bare ? 10 : 7, { flat: 0.85, up: [0, 0, 1] }); // prettier-ignore
        // ears: one says no, the other one says no as well
        blade(s, [[0.6, 0.2, -0.08], [0.96, 0.2, -0.04], [1.32, 0.08, 0], [1.6, -0.1, 0.02]], 0.22, S.mark, 0.35, [0, 0.3, 1], bare);
        blade(s, [[0.84, 0.17, 0.03], [1.08, 0.14, 0.05], [1.42, 0, 0.05]], 0.11, S.pink, 0.25, [0, 0.3, 1], false);
        mark(s, m, [0.15, -0.16, 0.94], [0.036, 0.075], -0.7, S.pupil, { out: DROP, lift: 0.014, rings: 2 });
        const own = q === -e;
        s.decal(f, { way: [0.5, own ? 0.8 : 0.66, 0.6], out: own ? WELL : NO, size: [0.22, own ? 0.11 : 0.08], spin: -0.2, slot: own ? S.white : S.mark, lift: 0.042, sink: 0.085, rings: 2, flag: FLAG.brow }); // prettier-ignore
      });
      // a fringe
      blade(s, [[-0.06, 0.7, 0.1], [0.0, 0.86, 0.36], [0.06, 0.62, 0.62]], 0.17, S.white, 0.5, [0, 0, 1], bare);
      blade(s, [[0.1, 0.72, 0.08], [0.2, 0.82, 0.32], [0.26, 0.64, 0.54]], 0.12, S.white, 0.5, [0, 0, 1], bare);
      blush(s, f, [0.66, -0.12, 0.5], [0.18, 0.1], { snout: true, spin: 0.1, on: (q) => (q === -e ? S.mark : S.fur) });
      s.push(T().scale(e, 1, 1));
      stroke(s, m, [[-0.27, -0.33], [-0.2, -0.42], [-0.08, -0.44], [0.06, -0.41], [0.2, -0.4], [0.3, -0.36]], 0.032, S.pupil);
      // the beard: three points
      for (const [x, y, z, r] of bare ? [[0.2, -1.36, 0.7, 0.22], [-0.12, -1.12, 0.66, 0.16], [0.42, -1.1, 0.6, 0.15]] : [[0.18, -0.92, 1.22, 0.22]]) blade(s, [[0.09 + x * 0.2, -0.52, bare ? 0.46 : 0.66], [x * 0.7 + 0.03, (y - 0.6) / 2 - (bare ? 0.02 : -0.14), z * (bare ? 0.95 : 0.84)], [x, y, z]], r, S.white, 0.5, [0, 0, 1], bare); // prettier-ignore
      s.push(T().move(0.26, -0.38, 0.8));
      sock(s, bare);
      s.pop();
      s.pop();
      inkEyes(s, f, [0.52, 0.2, 0.6], [0.235, 0.275], { lid: e > 0 ? S.fur : S.mark, lidR: e > 0 ? S.mark : S.fur, n: bare ? 28 : 22 });
    },
  },
  seat: [0.053, 0.137, 0.36],
  hat: [0, 0.74, -0.04, 0.72, 0.04, 0],
  coat: ['#d3d6ea', '#fff8ee', '#8570a4', '#ff6f8d', '#ffffff', '#2a1838', '#eba43c', '#f0423e', '#2fa89c'],
  factory: { a: '#1f9c94', b: '#fff1d6', c: '#1f9c94' },
  body: {
    size: 0.088,
    head: [0, 2.24, 0.2],
    armAt: [0.52, 1.5, 0.02],
    foreAt: [0.02, -0.4, 0],
    legAt: [0.3, 0.734, 0],
    tailAt: [0, 1.0, -0.46],
    body(s, h) {
      const f = trunk();
      s.net(f, [-0.85, 0.35, -0.75, 0.85, 2.05, 0.75], h, S.fur, [S.pale, (x, y, z) => min(2 * (z - 0.05), 0.46 - hypot(x * 0.95, (y - 0.98) * 0.9))]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.4, 0]], [0.2, 0.14]), [-0.35, -0.65, -0.35, 0.35, 0.35, 0.35], h * 0.8, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.28, 0.02]], [0.14, 0.17]), [-0.3, -0.5, -0.3, 0.3, 0.2, 0.3], h * 0.8, S.fur);
      cloven(s, [0, -0.36, 0.02], 0.9);
    },
    leg(s, h) {
      // a thigh that could push a cart, a knee, and hardly anything below it
      s.net(melt(0.1, egg(0.05, -0.08, 0.0, 0.29, 0.32, 0.31), bone([[0.05, -0.2, 0.02], [0.05, -0.36, 0.02], [0.05, -0.5, 0.02]], [0.18, 0.13, 0.13])), [-0.4, -0.72, -0.45, 0.5, 0.35, 0.45], h * 0.85, S.fur); // prettier-ignore
      cloven(s, [0.05, -0.47, 0.05], 1.15);
    },
    tail(s) {
      blade(s, [[0, 0, 0.1], [0, 0.2, -0.16], [0.04, 0.5, -0.24]], 0.17, S.white, 0.6);
    },
    /** always busy with something */
    chew: true,
    mouthAt: [0, -0.4, 0.9],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.27, 0.19, { from: [0, -0.3, 0.4], way: [0.02, -0.12, 0.6], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // both hooves on its hips, legs apart, chin out. No
    idle: { up: 0.014, roll: -0.03, lean: 0.1, tip: 0.1, turn: 0.12, nod: -0.14, ahead: 0.03, aLz: 1.0, aLx: 0.12, fLz: -1.7, fLx: -0.3, aRz: 1.0, aRx: 0.12, fRz: -1.7, fRx: -0.3, legL: 0.02, legR: -0.12 }, // prettier-ignore
    attack: { lean: 0.5, nod: -0.24, ahead: 0.4, aLx: 0.8, aRx: 0.8, aLz: 0.3, aRz: 0.3, fLz: 0, fRz: 0, twist: 0, turn: 0, legL: 0.7, legR: -0.7 }, // prettier-ignore
  },
};
/** a hoof in two halves, its top at `at` */
function cloven(s, [x, y, z], k) {
  s.push(T().move(x, y, z).scale(k));
  for (const e of [-1, 1]) {
    s.push(T().move(e * 0.085, 0, 0.02).turn('y', e * 0.14));
    s.plate(poly([[-0.075, 0.13, 0.05], [0.075, 0.13, 0.05], [0.1, -0.12, 0.05], [0.04, -0.25, 0.03], [-0.06, -0.22, 0.03], [-0.09, -0.1]]), { y0: -0.23, y1: 0.03, b: 0.045, h: 0.14, top: S.mark, side: S.mark, edge: S.mark }); // prettier-ignore
    s.pop();
  }
  s.pop();
}
