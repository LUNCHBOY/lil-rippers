// The griffin, drawn again in the people's style. White marble, two thousand years old, broken once and mended with gold. It stands as statues
// stand, all its weight on one leg, and it is glad you came. Big shape: wings, and a mane of carved feathers.
import { T, melt, egg, both, rod, poly, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
import { brush } from '../met-heads.js';
import { feather, bill } from './colibri.js';
const { sin, cos, PI, max, min, abs } = Math;
const skull = () => melt(0.26, egg(0, 0.2, -0.04, 0.86, 0.68, 0.74), egg(0, -0.36, 0.0, 0.66, 0.44, 0.62));
/** the beak: a great bow that comes down in front. Its edge goes up at the cheeks: it smiles all the time */
const HINGE = [0, -0.2, 0.56],
  hook = {
    at: (t) => [0, -0.16 - 0.09 * sin(min(1, t * 1.5) * PI) - 0.3 * max(0, (t - 0.5) / 0.5) ** 1.5, 0.54 + 0.62 * sin(min(1, t * 1.06) * PI * 0.5)], // prettier-ignore
    wide: (t) => 0.31 * (1 - 0.3 * t) * (1 - max(0, (t - 0.5) / 0.5) ** 2.4) + 0.012,
    high: (t) => 0.34 + 0.05 * sin(t * PI) - 0.3 * max(0, (t - 0.55) / 0.45) ** 1.2,
    rise: (t) => 0.12 * (1 - t) ** 3,
    top: S.x2,
    side: S.x1,
    k: 0.56,
    m: 0.82,
  },
  drawer = {
    at: (t) => [0, -0.2 - 0.05 * sin(t * PI), 0.54 + 0.42 * t],
    wide: (t) => 0.25 * (1 - t ** 2.4) + 0.012,
    high: (t) => 0.15 * (1 - t ** 2) + 0.012,
    rise: (t) => 0.1 * (1 - t) ** 3,
    low: true,
    top: S.x1,
    side: S.x1,
    hollow: 0.03,
  };
/** where it was broken: one bold line of gold, thick as a finger */
const seam = (s, f, pts, w = 0.05, o = {}) => stroke(s, f, pts, w, S.x1, { even: true, smile: false, ...o });
/** one feather of stone, hanging: w half as wide, l how long. Its hem lies in the shade */
const carved = (s, w, l) => {
  const out = (k, b) => poly([[-w * 0.6 * k, 0.1], [-w * k, -l * 0.5, 0.08], [0, -l + b, 0.03], [w * k, -l * 0.5, 0.08], [w * 0.6 * k, 0.1]], 0.7); // prettier-ignore
  s.push(T().turn('x', PI / 2));
  s.plate(out(1, 0), { y0: -0.04, y1: 0.012, b: 0, top: S.fur, side: S.mark });
  s.plate(out(0.88, 0.08), { y0: 0, y1: 0.035, b: 0.01, top: S.pale, side: S.pale, edge: S.pale, shut: false });
  s.pop();
};
/** a brow cut with a chisel: straight below, one clean edge above, highest in the middle */
const CHISEL = poly([[-1, -0.4, 0.1], [-0.8, 0.5, 0.1], [0.05, 1, 0.15], [1.1, -0.35], [0.9, -0.75], [0, 0.05, 0.3], [-0.85, -0.65, 0.1]]); // prettier-ignore
export const GRIFFIN = {
  head: {
    pupil: [0.41, 0.62, 2.7, 3],
    rest: [0.04, -0.08],
    skull,
    draw(s, h, bare = false, open = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1, -0.92, 1, -0.95, 0.85), h * (bare ? 0.92 : 1.05), S.fur, [S.pale, (x, y, z) => min(4 * z, -0.02 - y + 0.26 * abs(x))]); // prettier-ignore
      // the mane: feathers of stone, straight on one side, all the way round
      const mane = bare
        ? [[-1.95, 0.6], [-1.5, 0.66], [-1.05, 0.72], [-0.6, 0.74], [-0.18, 0.68]] // prettier-ignore
        : [[-0.75, 0.62], [-0.3, 0.66], [0.12, 0.56]]; // prettier-ignore
      s.both(() => {
        for (const [i, [a, L]] of mane.entries()) {
          const at = (r, z, k = 0) => [cos(a + k) * r * 1.02, sin(a + k) * r * 0.86 - 0.02, z];
          feather(s, [at(0.56, -0.02), at(0.56 + L * 0.55, -0.14, 0.05), at(0.56 + L, -0.34, 0.2)], 0.27, bare, i % 2 ? S.pale : S.fur, S.mark, { flat: 0.42 }); // prettier-ignore
        }
      });
      // tall ears, cut from the same block
      s.both(() => {
        blade(s, [[0.42, 0.42, -0.1], [0.62, 0.9, -0.12], [0.78, 1.42, -0.2]], 0.27, S.fur, 0.34, [0, 0, 1], bare);
        blade(s, [[0.5, 0.62, 0.02], [0.64, 0.92, 0.0], [0.74, 1.24, -0.08]], 0.15, S.mark, 0.24, [0, 0, 1], bare);
      });
      bill(s, bare ? 11 : 8, hook);
      if (!bare && !open) bill(s, 6, drawer);
      s.both(() => {
        // a nostril, one stroke, flat on the side of it
        s.tube([[0.2, 0.0, 0.8], [0.185, 0.045, 0.86], [0.165, 0.05, 0.93]], (t) => 0.03 * sin(PI * (0.15 + t * 0.7)), S.pupil, 5);
      });
      blush(s, f, [0.68, -0.16, 0.62], [0.2, 0.11], { snout: true, spin: 0.1, on: S.pale });
      brows(s, f, [0.44, 0.66, 0.66], [0.23, 0.1], -0.2, S.mark, { rings: 2, out: CHISEL });
      inkEyes(s, f, [0.48, 0.215, 0.76], [0.33, 0.36], { lid: S.pale, ...(bare ? {} : { n: 22 }) });
      // one line of gold, down the back of the head. On the face it looked like more brows
      s.push(T().turn('y', PI));
      seam(s, (x, y, z) => f(-x, y, -z), [[0.1 * e, 0.66], [-0.16 * e, 0.5], [0.12 * e, 0.32], [-0.12 * e, 0.12], [0.06 * e, -0.1]], bare ? 0.045 : 0.05);
      s.pop();
      // behind its ear, where it is always looked for
      s.push(T().scale(e, 1, 1).move(-0.86, 0.46, 0.06).turn('z', 0.95).turn('x', 0.2).scale(1.25));
      brush(s);
      s.pop();
      if (bare) return;
    },
  },
  seat: [0.054, 0.13, 0.34],
  coat: ['#ebe2ee', '#fffaf4', '#a594cc', '#ff6f7d', '#ffffff', '#2a1838', '#f5a81c', '#ffc94a', '#d8402f'],
  body: {
    size: 0.074,
    head: [0, 2.66, 0.1],
    armAt: [0.52, 1.86, 0.02],
    foreAt: [0.04, -0.46, 0],
    legAt: [0.25, 1.05, 0],
    tailAt: [0, 1.0, -0.34],
    wingAt: [0.2, 1.8, -0.34],
    body(s, h) {
      // a lion from the ribs down, a bird above: a deep chest, slim behind it
      const f = melt(0.34, egg(0, 1.68, 0.04, 0.6, 0.48, 0.5), egg(0, 1.12, -0.02, 0.5, 0.46, 0.46));
      s.net(f, [-0.8, 0.5, -0.65, 0.8, 2.3, 0.7], h * 1.02, S.fur);
      // a breast of carved feathers, few and large, that runs down to a point. The lowest first, each row lies on the next
      for (const [y, off, all] of [[1.5, 0.02, [0]], [1.66, 0.035, [-0.33, 0.33]], [1.84, 0.055, [-0.66, 0, 0.66]], [2.02, 0.09, [-1.05, -0.36, 0.36, 1.05]]]) for (const a of all) { // prettier-ignore
        const far = (v) => { let r = 1.2; for (let k = 0; k < 40; k++) r = max(0.2, r - f(sin(a) * r, v, cos(a) * r) * 0.6); return r; }, // prettier-ignore
          r = far(y);
        s.push(T().turn('y', a).move(0, y, r + off).turn('x', -0.1 - Math.atan2(far(y - 0.34) - r, 0.34)));
        carved(s, 0.22, 0.42);
        s.pop();
      }
      // where it was broken: from the hip up to the feathers
      seam(s, f, [[0.46, 1.34], [0.28, 1.2], [0.33, 1.04], [0.1, 0.94], [0.02, 0.78]], 0.045);
      seam(s, f, [[0.33, 1.04], [0.44, 0.96]], 0.036);
    },
    arm: (s, h) => s.net(bone([[0, 0.02, 0], [0.04, -0.46, 0]], [0.21, 0.14]), [-0.35, -0.7, -0.35, 0.35, 0.35, 0.35], h * 0.9, S.fur), // prettier-ignore
    fore(s, h) {
      // the feathers end where the eagle's foot begins, and somebody gilded that
      s.net(bone([[0, 0.02, 0], [0, -0.3, 0.02]], [0.14, 0.17]), [-0.3, -0.5, -0.3, 0.3, 0.25, 0.3], h * 0.8, S.fur);
      for (const a of [0.2, 1.7, 3.2, 4.7]) feather(s, [[sin(a) * 0.08, -0.14, cos(a) * 0.08], [sin(a) * 0.19, -0.3, cos(a) * 0.19], [sin(a) * 0.24, -0.48, cos(a) * 0.24]], 0.13, false, S.pale, S.pale, { flat: 0.4, up: [sin(a), 0, cos(a)] }); // prettier-ignore
      const paw = melt(0.05, egg(0, -0.52, 0.03, 0.15, 0.16, 0.12), ...[-0.5, 0, 0.5].map((a) => rod([sin(a) * 0.12, -0.54, 0.03], [sin(a) * 0.4, -0.54 - cos(a) * 0.3, 0.08], 0.085, 0.055)), rod([0, -0.5, 0.05], [-0.06, -0.56, 0.27], 0.08, 0.055)); // prettier-ignore
      s.net(paw, [-0.4, -1.0, -0.25, 0.4, -0.25, 0.45], h * 0.72, S.x2);
    },
    leg(s, h) {
      // the haunch of a lion, and a paw that has stood there for two thousand years
      s.net(bone([[-0.02, 0, 0], [0.06, -0.34, 0.1], [0.03, -0.78, -0.06]], [0.33, 0.21, 0.14]), [-0.45, -1.0, -0.45, 0.45, 0.42, 0.45], h * 0.9, S.fur); // prettier-ignore
      const paw = both(0.03, melt(0.1, egg(0.03, -0.82, 0.04, 0.23, 0.2, 0.26), egg(0.05, -0.89, 0.28, 0.3, 0.21, 0.24)), (x, y) => -1.045 - y);
      s.net(paw, [-0.35, -1.16, -0.35, 0.45, -0.55, 0.65], h * 0.85, S.fur, [S.pale, (x, y, z) => z - 0.14 - 0.55 * abs(x - 0.05)]);
      for (const x of [-0.05, 0.15]) s.tube([[x, -0.76, 0.46], [x, -0.85, 0.525], [x, -0.96, 0.52]], (t) => 0.026 * (1 - t * 0.5), S.mark, 5);
    },
    tail(s) {
      const line = smooth([[0, 0, 0.12], [-0.12, -0.3, -0.3], [-0.52, -0.34, -0.5], [-0.92, 0.0, -0.5], [-0.98, 0.5, -0.44]], 5);
      s.tube(line, (t) => 0.12 - 0.05 * t, (i) => (i === 15 ? S.x1 : S.fur), 9); // broken there as well, and mended
      // the tuft: a flame of three
      feather(s, [[-0.98, 0.4, -0.44], [-1.24, 0.72, -0.42], [-1.2, 1.12, -0.4]], 0.2, true, S.mark, S.fur, { flat: 0.6 });
      feather(s, [[-0.98, 0.4, -0.42], [-0.84, 0.74, -0.4], [-0.98, 1.3, -0.36]], 0.22, true, S.mark, S.fur, { flat: 0.6 });
    },
    wing(s) {
      // folded open, as on a frieze: long ones behind, short ones over them
      const W = (pts, r, a, b) => feather(s, pts, r, true, a, b, { flat: 0.3 });
      W([[0, 0, 0], [0.62, 0.4, -0.1], [1.0, 1.06, -0.16], [1.02, 1.74, -0.2]], 0.26, S.fur, S.mark);
      W([[0, -0.04, 0.02], [0.72, 0.18, -0.08], [1.28, 0.62, -0.12], [1.5, 1.24, -0.16]], 0.26, S.fur, S.mark);
      W([[0, -0.12, 0.04], [0.74, -0.06, -0.04], [1.34, 0.14, -0.08], [1.74, 0.62, -0.1]], 0.25, S.fur, S.mark);
      W([[0, -0.2, 0.06], [0.62, -0.28, 0], [1.16, -0.24, -0.04], [1.56, 0.02, -0.06]], 0.22, S.fur, S.mark);
      W([[0, 0, 0.1], [0.46, 0.16, 0.06], [0.84, 0.52, 0.02]], 0.24, S.pale, S.pale);
      W([[0, -0.12, 0.12], [0.5, -0.06, 0.08], [0.94, 0.12, 0.04]], 0.22, S.pale, S.pale);
    },
    jaw: 0.4,
    mouthAt: HINGE,
    mouth(s, h) {
      s.push(T().move(...HINGE.map((v) => -v)));
      bill(s, 6, drawer);
      // the dark behind the tongue, or the face would show there like teeth
      s.push(T().move(0, -0.17, 0.56));
      s.ball(0.28, 0.09, 0.2, S.pupil, 12, 6);
      s.pop();
      s.push(T().move(0, -0.19, 0.72).turn('x', 0.05));
      s.ball(0.14, 0.05, 0.16, S.pink, 10, 5);
      s.pop();
      s.pop();
    },
  },
  own: {
    // as statues stand: all of it on one leg, one hand on the hip, the other one open: come in, come in
    idle: { roll: 0.03, tip: -0.12, twist: -0.08, turn: 0.18, nod: -0.03, aLz: 0.85, aLx: -0.25, fLx: -0.7, fLz: 0.7, aRz: 0.9, aRx: 0.15, fRz: -1.6, fRx: -0.3, legL: -0.07, legR: 0.0 }, // prettier-ignore
    happy: { aLz: 1.9, aRz: 1.9, fLz: 0.6, fRz: 0.6 },
    attack: { aRx: -0.9, aLx: -0.9, aRz: 1.4, aLz: 1.4, fRz: 0.4, fLz: 0.4, lean: 0.34, nod: -0.28, up: 0.3, twist: 0, turn: 0 },
  },
};
