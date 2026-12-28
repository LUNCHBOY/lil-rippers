// The red panda, drawn again in the people's style. It was on its way up a tree and forgot why. Big shape: white flashes that sweep up like
// wings, round pale ears, and a tail as long as all the rest. The tip of its tongue is still out from the last thought.
import { T, poly, curve, melt, both, egg, twin, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, scarf, bone, cut } from '../ink.js';
import { sheet, band } from './panda.js';
const { hypot, min, max } = Math;
const skull = () => melt(0.24, egg(0, 0.12, -0.04, 0.92, 0.66, 0.7), twin(egg(0.46, -0.22, 0.12, 0.52, 0.4, 0.5))),
  chops = () => melt(0.1, egg(0, -0.29, 0.62, 0.36, 0.2, 0.26), egg(0, -0.2, 0.78, 0.17, 0.12, 0.16)),
  /** from the cheek: white from the nose, under the eye and out. Straight below, one step above */
  FLASH = [[-0.34, -0.2, 0.05], [0.18, -0.24, 0.06], [0.62, 0.12], [0.3, 0.1, 0.06], [0.1, 0.02, 0.06], [-0.22, 0.02, 0.08]],
  /** a drop that stands: up at the nose. It looks as if something nice had just come to its mind */
  BROW = curve([[-0.9, 0.9], [-0.1, 1], [0.6, 0.4], [1, -0.7], [0.3, -1], [-0.5, -0.5]], 4);
const tail = (s, p, n, k, fine) => {
  // soft sheaves, one stuck in the other: russet, sand, russet, sand
  const step = (p.length - 1) / n;
  for (let i = 0; i < n; i++) {
    const a = Math.round(i * step),
      b = Math.min(p.length, Math.round((i + 1) * step) + 2),
      r0 = k * (i ? 0.3 : 0.14),
      r1 = k * (i ? 0.4 : 0.32);
    s.tube(p.slice(a, b), (t) => (i < n - 1 ? r0 + (r1 - r0) * min(1, t * 1.7) - r1 * 0.35 * max(0, t - 0.75) : r0 * 1.15 * (1 - t ** 2.4) + 0.012), i % 2 ? S.x1 : i === n - 1 ? S.mark : S.fur, fine ? 11 : 7, { flat: 0.92 }); // prettier-ignore
  }
};
const trunk = () => melt(0.24, egg(0, 1.16, 0, 0.5, 0.44, 0.42), egg(0, 1.68, 0.02, 0.34, 0.42, 0.3));
export const REDPANDA = {
  head: {
    // half asleep, or half awake
    pupil: [0.46, 0.7, 1.9, 2],
    rest: [0, -0.2],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops();
      s.net(f, BOX(1.15, -0.85, 0.95, -0.9, 0.85), h * (bare ? 1 : 1.1), S.fur);
      s.net(m, BOX(0.55, -0.7, 0.05, 0.2, 1.1), h * (bare ? 0.65 : 0.85), S.pale);
      s.both((e) => {
        s.push(T().move(0.62, 0.36, -0.1).turn('z', e > 0 ? -0.5 : -0.66).turn('y', 0.12));
        sheet(s, poly([[-0.38, 0], [-0.38, 0.44, 0.2], [-0.04, 0.68, 0.24], [0.42, 0.52, 0.3], [0.44, 0, 0.1]], 0.35), S.pale, { y0: -0.08, y1: 0.06, b: 0.03 }); // prettier-ignore
        sheet(s, poly([[-0.21, 0.1], [-0.21, 0.36, 0.12], [-0.02, 0.48, 0.13], [0.25, 0.39, 0.17], [0.27, 0.1, 0.06]], 0.4), S.x1, { y0: 0, y1: 0.085, b: 0.01, bl: 0 }); // prettier-ignore
        s.pop();
        // the flashes: they start at the nose and end in the air
        blade(s, [[0.5, -0.32, 0.26], [0.94, -0.3, 0.18], [1.2, -0.12, 0.06], [1.34, 0.16, -0.02]], 0.29, S.pale, 0.55, [0, 0, 1], bare); // prettier-ignore
        blade(s, [[0.5, -0.46, 0.14], [0.9, -0.62, 0.08], [1.24, -0.56, -0.04]], 0.24, S.fur, 0.6, [0, 0, 1], bare);
        s.decal(f, { way: [0.64, -0.24, 0.72], out: cut(FLASH, bare ? 0.12 : 0.2), slot: S.pale, lift: bare ? 0.018 : 0.03, rings: 3, wrap: true }); // prettier-ignore
      });
      s.push(T().move(0, -0.14, 0.92).turn('x', -0.3));
      s.ball(0.12, 0.08, 0.075, S.pupil, bare ? 12 : 9, 6);
      s.pop();
      blush(s, f, [0.72, -0.16, 0.66], [0.24, 0.1], { snout: true, spin: 0.12, on: S.pale, lift: 0.036 });
      stroke(s, m, [[-0.17, -0.3], [-0.08, -0.36], [0.02, -0.37], [0.13, -0.34], [0.2, -0.26]], 0.034, S.mark, { out: 0.006 }); // prettier-ignore
      s.shut(() => s.decal(m, { way: [0.03, -0.43, 0.82], size: [0.075, 0.075], out: poly([[-1, 0.9], [1, 0.9], [0.9, -1, 0.9], [-0.9, -1, 0.9]]), slot: S.pink, lift: 0.03, rings: 2, wrap: true })); // prettier-ignore
      brows(s, f, [0.33, 0.6, 0.76], [0.14, 0.12], -0.1, S.pale, { out: BROW, rings: 2 });
      inkEyes(s, f, [0.4, 0.09, 0.84], [0.25, 0.29], { n: bare ? 30 : 22 });
      if (bare) return;
      scarf(s, [0, -0.68, 0], [0.82, 0.8], 0.14, 0.02);
      // in the toy the tail has to go somewhere: over the rim, once round the corner and up
      s.push(T().turn('x', REDPANDA.seat[2]));
      tail(s, smooth([[-0.4, -0.6, -0.6], [-1.05, -0.4, -0.5], [-1.5, -0.34, 0.0], [-1.6, -0.26, 0.6], [-1.3, -0.12, 1.08], [-0.9, 0.12, 1.3]], 4), 7, 0.74, false); // prettier-ignore
      s.pop();
    },
  },
  seat: [0.053, 0.132, 0.4],
  hat: [0, 0.74, -0.08, 0.9, 0.1, 0],
  coat: ['#c9532c', '#fff1d6', '#4a2136', '#ff6f7d', '#ffffff', '#2a1838', '#f4bd8e', '#8a3030', '#fff8db'],
  factory: { a: '#f2552c', b: '#fff1d6', c: '#1f9c94' },
  body: {
    size: 0.077,
    head: [0, 2.64, 0.08],
    armAt: [0.36, 1.84, 0.02],
    foreAt: [0.02, -0.46, 0],
    legAt: [0.24, 0.98, 0],
    tailAt: [0, 1.0, -0.3],
    body(s, h) {
      const f = trunk();
      s.net(f, [-0.7, 0.55, -0.6, 0.7, 2.2, 0.6], h * 0.95, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.27 - hypot(x * 1.05, (y - 1.36) * 0.52))]); // prettier-ignore
      // a bag across the chest: one broad strap, and room for one leaf
      band(s, f, [0, 1.52, 0], [0.62, 0.8, 0], 0.045, 2.6, S.c, { out: 0.03 });
      s.push(T().move(0.4, 1.02, 0.4).turn('y', 0.5).turn('z', 0.2));
      sheet(s, poly([[-0.26, 0.2, 0.05], [-0.28, -0.24, 0.12], [0.28, -0.24, 0.12], [0.26, 0.2, 0.05]], 0.5), S.c, { y0: -0.1, y1: 0.12, b: 0.04 }); // prettier-ignore
      sheet(s, poly([[-0.29, 0.24, 0.05], [-0.29, 0.0], [0, -0.08], [0.29, 0.0], [0.29, 0.24, 0.05]], 0.5), S.cL, { y0: 0.06, y1: 0.16, b: 0.02 }); // prettier-ignore
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.46, 0]], [0.16, 0.12]), [-0.3, -0.7, -0.3, 0.3, 0.25, 0.3], h * 0.75, S.fur, [S.mark, (x, y) => -0.3 - y]), // prettier-ignore
    fore(s, h) {
      s.net(melt(0.08, bone([[0, 0, 0], [0, -0.38, 0.02]], [0.115, 0.15]), egg(0, -0.5, 0.03, 0.2, 0.19, 0.17), egg(-0.12, -0.44, 0.14, 0.08, 0.1, 0.09)), [-0.35, -0.8, -0.3, 0.35, 0.2, 0.35], h * 0.8, S.mark); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.04, -0.4, 0.04], [0.02, -0.8, -0.03]], [0.27, 0.18, 0.13]), [-0.35, -1.05, -0.35, 0.35, 0.35, 0.35], h * 0.8, S.mark); // prettier-ignore
      s.net(both(0.03, melt(0.08, egg(0.02, -0.84, 0.06, 0.23, 0.18, 0.26), egg(0.05, -0.86, 0.28, 0.28, 0.19, 0.24)), (x, y) => -0.97 - y), [-0.35, -1.1, -0.35, 0.45, -0.55, 0.65], h * 0.8, S.mark); // prettier-ignore
    },
    tail: (s) => tail(s, smooth([[0, 0, 0.1], [0.36, -0.3, -0.28], [0.92, -0.38, -0.46], [1.46, -0.04, -0.46], [1.68, 0.52, -0.4], [1.66, 1.08, -0.34], [1.86, 1.56, -0.28], [2.24, 1.7, -0.24]], 4), 7, 1, true), // prettier-ignore
    mouthAt: [0, -0.4, 0.82],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.21, 0.19, { from: [0, -0.1, 0.1], way: [0, -0.3, 0.8], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // one paw up as if there were a branch, looking at something behind you that is not there
    idle: { roll: 0.1, tip: 0.2, twist: 0.06, turn: 0.12, nod: -0.12, aLz: 0.62, aLx: 0.2, fLx: -0.25, fLz: -0.3, aRz: 0.92, aRx: -0.4, fRz: 0.8, fRx: -0.3, legL: -0.12, legR: 0.1 }, // prettier-ignore
    happy: { aLz: 1.35, aRz: 1.35, fLz: 0.7, fRz: 0.7, aLx: -0.45, aRx: -0.45 },
  },
};
