// The axolotl, drawn again in the people's style. Six gills like the feathers of somebody who is on stage tonight, a head as wide as a sofa,
// and a belly that is in no hurry. Big shape: the fan of six plumes round a flat head.
import { T, melt, egg, twin, rod, curve, poly } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, ROUND } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { hypot, max, min, sin, cos, PI } = Math;
const skull = () => melt(0.3, egg(0, 0.02, -0.04, 1.14, 0.58, 0.74), twin(egg(0.52, -0.2, 0.2, 0.62, 0.38, 0.5))),
  /** a plume: straight on one side, four deep cuts with the scissors on the other. Its root at 0, along +y */
  PLUME = poly([[-0.1, 0], [-0.2, 0.36, 0.3], [-0.2, 0.9, 0.4], [0.12, 1.56], [0.2, 1.3, 0.1], [0.15, 1.08], [0.44, 1.24], [0.4, 0.92, 0.12], [0.18, 0.74], [0.54, 0.88], [0.46, 0.54, 0.12], [0.17, 0.4], [0.46, 0.48], [0.34, 0.16, 0.12], [0.1, 0]], 0.4), // prettier-ignore
  QUILL = poly([[-0.07, 0], [-0.12, 0.5, 0.3], [0.03, 1.2], [0.07, 0.5, 0.2], [0.08, 0]], 0.6),
  /** the widest and calmest smile there is, open just enough to hum */
  SMILE = curve([[-1, 0.95], [-0.62, 0.32], [0, 0.08], [0.62, 0.36], [1.02, 1.1], [0.72, -0.25], [0.1, -0.95], [-0.62, -0.45]], 4), // prettier-ignore
  TONGUE = curve([[-0.55, -0.45], [0, -0.22], [0.6, -0.4], [0.35, -0.7], [0.05, -0.86], [-0.35, -0.68]], 3);
/** something flat that stands up with its broad side to you */
const upright = (s, out, c, y0, y1, side = c) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0, y1, b: 0.02, bl: 0.015, top: c, side, edge: c, low: side });
  s.pop();
};
const plume = (s, [x, y, z], a, k, flip, back = -0.2) => {
  s.push(T().move(x, y, z).turn('z', a).turn('x', back).scale(k * flip, k, k));
  upright(s, PLUME, S.mark, -0.05, 0.05);
  upright(s, QUILL, S.x2, 0.04, 0.1);
  s.pop();
};
export const AXOLOTL = {
  head: {
    pupil: [0.52, 0.66, 1.9, 3],
    rest: [0.05, -0.04],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      s.net(f, BOX(1.35, -0.75, 0.8, -0.95, 0.95), h * (bare ? 0.95 : 1.1), S.fur, [S.pale, (x, y, z) => min(3 * (z + 0.2), -0.3 + 0.1 * x * x - y)]);
      s.both(() => {
        plume(s, [0.66, 0.4, -0.2], -0.42, 1.06, -1);
        plume(s, [0.9, 0.14, -0.26], -1.02, 0.96, -1);
        plume(s, [0.92, -0.16, -0.2], -1.64, bare ? 0.72 : 0.66, -1);
      });
      for (const [x, y, r] of [[-0.18, 0.86, 0.085], [0.14, 0.74, 0.06]]) mark(s, f, [x, y, 0.62], [r, r * 0.8], 0, S.x2, { out: ROUND, rings: 2, lift: 0.012 });
      blush(s, f, [0, 0.02, 0.9], [0.62, 0.1], { wrap: true, lift: 0.022, rings: 5 });
      s.shut(() => {
        s.decal(f, { way: [0, -0.29, 0.8], size: [0.5, 0.15], out: SMILE, slot: S.pupil, lift: 0.024, rings: 4, wrap: true });
        s.decal(f, { way: [0, -0.29, 0.8], size: [0.5, 0.15], out: TONGUE, slot: S.pink, lift: 0.036, rings: 2, wrap: true });
      });
      brows(s, f, [0.72, 0.54, 0.66], [0.16, 0.06], -0.2, S.mark, { rings: 2 });
      inkEyes(s, f, [0.78, 0.14, 0.7], [0.24, 0.25], bare ? {} : { n: 22 });
    },
  },
  seat: [0.05, 0.128, 0.4],
  hat: [0, 0.58, -0.08, 0.92, 0.08, 0],
  coat: ['#ffb3c7', '#fff1ea', '#f0325e', '#ff5f86', '#ffffff', '#2a1838', '#ffd56b', '#ff86a4', '#ffd56b'],
  factory: { a: '#1f9c94', b: '#fff1d6', c: '#1f9c94' },
  body: {
    size: 0.08,
    head: [0, 2.62, 0.08],
    armAt: [0.36, 1.86, 0.02],
    foreAt: [0.02, -0.44, 0],
    legAt: [0.2, 1.12, 0],
    tailAt: [0, 1.0, -0.26],
    body(s, h) {
      // a pear, and its belly shows it
      const f = melt(0.28, egg(0, 1.16, 0.04, 0.6, 0.5, 0.5), egg(0, 1.76, 0.02, 0.35, 0.44, 0.29));
      s.net(f, [-0.75, 0.55, -0.6, 0.75, 2.3, 0.7], h * 0.95, S.fur, [S.pale, (x, y, z) => 0.45 - hypot(x * 1.08, (y - 1.24) * 0.72) - max(0, 0.16 - z) * 2]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.46, 0]], [0.15, 0.1]), [-0.3, -0.7, -0.3, 0.3, 0.25, 0.3], h * 0.75, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.34, 0.02]], [0.1, 0.1]), [-0.3, -0.55, -0.3, 0.3, 0.2, 0.3], h * 0.7, S.fur);
      // four fingers, always spread
      const hand = melt(0.05, egg(0, -0.42, 0.02, 0.15, 0.13, 0.11), ...[-0.72, -0.24, 0.24, 0.72].map((a) => rod([sin(a) * 0.08, -0.44, 0.02], [sin(a) * 0.38, -0.44 - cos(a) * 0.32, 0.04], 0.07, 0.06))); // prettier-ignore
      s.net(hand, [-0.5, -0.92, -0.2, 0.5, -0.2, 0.25], h * 0.68, S.fur, [S.x2, (x, y) => hypot(x, y + 0.42) - 0.2]);
    },
    leg(s, h) {
      // soft and short, and three toes that are always a little cold
      const foot = melt(0.07, bone([[0, 0.02, 0], [0.03, -0.5, 0.02], [0.05, -0.9, 0]], [0.26, 0.17, 0.14]), egg(0.05, -0.97, 0.1, 0.19, 0.12, 0.22), ...[-0.8, 0, 0.8].map((a) => rod([0.05 + sin(a) * 0.1, -0.98, 0.14], [0.05 + sin(a) * 0.38, -1.0, 0.14 + cos(a) * 0.36], 0.1, 0.11))); // prettier-ignore
      s.net(foot, [-0.5, -1.2, -0.35, 0.6, 0.4, 0.75], h * 0.8, S.fur, [S.x2, (x, y, z) => min(hypot(x - 0.05, z - 0.12) - 0.2, z * 2, -0.8 - y)]);
    },
    tail(s) {
      // a rudder, cut out of one sheet, that swings out to the side where it can be seen
      s.push(T().turn('y', -0.45).turn('x', PI / 2));
      const fin = curve([[0.1, 0.14], [-0.4, 0.14], [-0.86, 0.42], [-1.16, 0.96], [-1.3, 1.6], [-1.56, 1.1], [-1.56, 0.4], [-1.2, -0.18], [-0.7, -0.44], [-0.1, -0.3]], 4); // prettier-ignore
      s.plate(fin, { y0: -0.04, y1: 0.04, b: 0.02, bl: 0.02, top: S.mark, side: S.mark, low: S.mark });
      s.pop();
      s.push(T().turn('y', -0.45));
      blade(s, [[0.1, -0.06, 0], [-0.5, -0.1, 0], [-1.04, 0.2, 0], [-1.3, 0.96, 0]], 0.22, S.fur, 0.8, [0, 0, 1]);
      s.pop();
    },
    mouthAt: [0, -0.3, 0.72],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.56, 0.24, { way: [0, -0.27, 0.9], lift: 0.05, tongue: S.pink });
    },
  },
  own: {
    // somewhere there is music. One hand waves to it, the other one rests on its hip
    idle: { roll: 0.08, tip: -0.16, twist: -0.1, turn: 0.14, nod: -0.06, aLz: 0.85, aLx: -0.4, fLz: 1.0, fLx: -0.5, aRz: 0.55, aRx: 0.1, fRz: -0.9, fRx: -0.5, legL: -0.03, legR: -0.03 }, // prettier-ignore
    happy: { aLz: 1.7, aRz: 1.7, fLz: 0.5, fRz: 0.5 },
    attack: { aRx: -1.5, aLx: -1.3, aRz: 0.9, aLz: 0.9, twist: 0.1, turn: 0, lean: 0.24, up: 0.2 },
  },
};
