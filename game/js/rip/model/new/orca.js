// The orca, drawn again in the people's style. Neat, kind, very sure of itself, and glad to see you. Its eyes are on the dark, wide open, and the
// white that everybody takes for its eyes is what it is on the real one: a small leaf behind them. Big shape: the fin, as tall as the rest of it.
// A white belly, very clean, and over one ear the salmon, which was the fashion one summer.
import { T, melt, egg, both, rod, poly, curve, circle } from '../geo.js';
import { S } from '../colours.js';
import { BOX, ROUND, mark, thin } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { min, max, abs, atan2, PI } = Math;
const skull = () => melt(0.26, egg(0, 0.08, -0.1, 0.94, 0.8, 0.84), egg(0, -0.18, 0.5, 0.62, 0.42, 0.5));
/** the leaf behind the eye, round towards the face */
const PATCH = curve([[-1, -0.05], [-0.55, 0.8], [0.3, 0.72], [1, 0], [0.35, -0.72], [-0.55, -0.85]], 4),
  /** a smile that has just opened, and the tongue in it */
  SMILE = curve([[-1, 0.95], [-0.5, 0.52], [0, 0.4], [0.5, 0.52], [1, 0.95], [0.78, -0.05], [0.35, -0.75], [-0.35, -0.75], [-0.78, -0.05]], 3),
  TONGUE = curve([[-0.45, -0.32], [0, -0.12], [0.45, -0.32], [0.24, -0.68], [-0.24, -0.68]], 3);
/** a brow like a ruler, one end cut at a slant */
const BROW = poly([[-1, -0.55, 0.2], [-0.86, 0.75, 0.2], [0.72, 0.7, 0.1], [1.05, -0.5]]);
/** the fin: a broad foot, a sweep behind, and a round tip that has had enough of standing up */
const FIN = (L) => curve([[-0.44, -0.08], [-0.33, 0.28], [-0.14, 0.66], [0.1, 0.94], [0.27, 1.0], [0.31, 0.91], [0.2, 0.7], [0.15, 0.44], [0.22, 0.18], [0.42, -0.08]].map(([x, y]) => [x * L, y * L]), 3); // prettier-ignore
const fin = (s, L, t = 0.1) => {
  s.push(T().turn('x', PI / 2));
  s.plate(FIN(L), { y0: -t, y1: t, b: 0.05, bl: 0.05, top: S.fur, side: S.mark, edge: S.mark });
  s.pop();
};
/** worn like a cap, over one side: a fish cut out of two sheets of paper, its face shut for good. Along x, its head at -x */
const salmon = (s) => {
  const back = curve([[-0.74, -0.02], [-0.5, 0.2], [-0.1, 0.28], [0.3, 0.16], [0.52, 0.03], [0.5, -0.06], [0.2, -0.16], [-0.2, -0.26], [-0.56, -0.2]], 3),
    belly = curve([[-0.7, -0.05], [-0.3, -0.04], [0.1, -0.03], [0.46, -0.02], [0.18, -0.14], [-0.2, -0.24], [-0.55, -0.18]], 3);
  s.push(T().turn('x', PI / 2));
  s.plate(poly([[0.44, 0.05], [0.84, 0.3, 0.03], [0.74, -0.01, 0.04], [0.84, -0.32, 0.03], [0.44, -0.07]]), { y0: -0.05, y1: 0.05, b: 0.02, bl: 0.02, top: S.x1, side: S.x1 }); // prettier-ignore
  s.plate(back, { y0: -0.12, y1: 0.12, b: 0.06, bl: 0.05, top: S.x1, side: S.x1, edge: S.x1 });
  s.plate(belly, { y0: 0, y1: 0.14, b: 0.02, top: S.x2, side: S.x2, edge: S.x2 });
  s.plate(circle(0.045, 8, -0.52, 0.07), { y0: 0, y1: 0.145, b: 0, top: S.pupil, side: S.pupil });
  s.pop();
};
/** the white in front, on a body that is round. It is widest at the chest, ends in a point over the tail, and on each side a flame of it runs up the flank */
const FLAME = rod([0.26, 0.62, 0], [0.98, 1.06, 0], 0.15, 0.012),
  front = (x, y, z) => {
    const a = atan2(abs(x), z) * 0.62; // how far round
    return max(0.56 * (1 - ((y - 1.36) / 1.06) ** 2) - a, -FLAME(a, y, 0));
  };
export const ORCA = {
  head: {
    pupil: [0.46, 0.7, 2.4, 3],
    rest: [0, -0.06],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      // the border between dark and white is its smile
      s.net(f, BOX(1.1, -0.9, 0.98, -1.05, 1.1), h * (bare ? 0.9 : 1.05), S.fur, [S.pale, (x, y, z) => min(1.6 * (z + 0.1), 0.6 * x * x - 0.2 - y)]); // prettier-ignore
      s.both(() => {
        s.decal(f, { way: [0.8, 0.46, 0.4], out: PATCH, size: [0.2, 0.13], spin: -0.5, slot: S.pale, lift: bare ? 0.02 : 0.03, rings: 3, wrap: true });
        if (bare) return;
        // both arms on the rim
        blade(s, [[0.6, -0.5, 0.06], [1.02, -0.36, 0.2], [1.4, -0.12, 0.26], [1.66, 0.24, 0.2]], 0.3, S.fur, 0.42, [0, 1, 0.9], false);
      });
      blush(s, f, [0.7, -0.12, 0.62], [0.16, 0.085], { snout: true, spin: 0.2, on: S.pale });
      s.shut(() => {
        const o = { way: [0, -0.14, 0.76], size: [0.36, 0.17], wrap: true };
        s.decal(f, { ...o, out: SMILE, slot: S.pupil, lift: 0.02, rings: 3 });
        s.decal(f, { ...o, out: TONGUE, slot: S.pink, lift: 0.036, rings: 2 });
      });
      brows(s, f, [0.33, 0.86, 0.5], [0.13, 0.055], -0.3, S.x3, { out: BROW, rings: 2 });
      inkEyes(s, f, [0.4, 0.3, 0.8], [0.3, 0.32], bare ? {} : { n: 22 });
      // in the toy one sees the shoulders under it
      if (!bare) s.net(egg(0, -0.72, 0.02, 0.68, 0.42, 0.66), BOX(0.75, -1.05, -0.3, -0.75, 0.75), h * 1.6, S.fur);
      // the fin comes first, wherever it goes
      s.push(T().move(0, 0.4, -0.46).turn('y', bare ? -0.5 : -0.4).turn('x', 0.1));
      fin(s, 1.6);
      s.pop();
      s.push(T().scale(-1, 1, 1).move(0.76, 0.64, 0.14).turn('y', 0.62).turn('z', -0.86).turn('x', -0.35));
      salmon(s);
      s.pop();
    },
  },
  seat: [0.053, 0.139, 0.42],
  hat: [0, 0.82, 0.02, 0.8, 0.04, 0],
  coat: ['#2f3f88', '#fffaf0', '#1f2352', '#ff6f7d', '#ffffff', '#2a1838', '#ff7a5e', '#ffd2b0', '#cddcfb'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#f2552c' },
  body: {
    size: 0.082,
    head: [0, 2.44, 0.14],
    armAt: [0.6, 1.62, 0.04],
    foreAt: [0.02, -0.42, 0],
    legAt: [0.1, 0.16, 0.0],
    body(s, h) {
      const f = melt(0.3, egg(0, 1.34, 0.02, 0.7, 0.62, 0.58), rod([0, 1.0, 0], [0, 0.2, -0.04], 0.5, 0.2));
      s.net(f, [-0.9, -0.05, -0.75, 0.9, 2.1, 0.8], h * 0.75, S.fur, [S.pale, front]);
      // the grey saddle: no two are alike
      mark(s, f, [0, 0.16, -1], [0.4, 0.24], 0, S.x3, { from: [0, 1.4, 0], out: ROUND, lift: 0.02 });
    },
    // a flipper like a paddle, in two halves
    arm: (s, h) => s.net(thin(bone([[-0.08, 0.04, 0], [0.02, -0.42, 0]], [0.21, 0.22]), 1.7), [-0.42, -0.72, -0.3, 0.42, 0.32, 0.3], h * 0.85, S.fur),
    fore: (s, h) => s.net(thin(bone([[0, 0, 0], [0.05, -0.38, 0.01], [0.2, -0.74, 0.03]], [0.215, 0.2, 0.06]), 1.7), [-0.35, -0.9, -0.3, 0.4, 0.3, 0.3], h * 0.85, S.fur),
    leg(s) {
      // it stands on its tail, half of it on each side, like the ends of a moustache
      blade(s, [[-0.1, 0.0, -0.02], [0.24, -0.04, 0.14], [0.62, 0.05, 0.2], [0.98, 0.34, 0.08]], 0.26, S.fur, 0.5, [0, 1, 0]);
    },
    mouthAt: [0, -0.24, 0.98],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.4, 0.23, { from: [0, -0.1, 0.2], way: [0, -0.22, 0.78], lift: 0.035, tongue: S.pink });
    },
  },
  own: {
    // straight as a candle, one fin in front of its chest: good evening
    idle: { roll: 0.03, lean: -0.05, nod: -0.05, tip: -0.12, turn: 0.18, twist: -0.1, aLz: 0.7, aLx: 0, fLz: 0.35, fLx: 0, aRz: 0.7, aRx: -0.5, fRz: -1.5, fRx: -0.5 }, // prettier-ignore
    happy: { aLz: 1.7, aRz: 1.7, fLz: 0.4, fRz: 0.4 },
    angry: { aLz: 0.9, aRz: 0.9, fLx: 0, fRx: 0, lean: 0.08 },
    attack: { aLz: 1.3, aRz: 1.3, aLx: 0.3, aRx: 0.3, fLx: 0, twist: 0, turn: 0, lean: 0.4, nod: -0.36, up: 0.55, legL: 0, legR: 0 },
  },
};
