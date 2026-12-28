// The giraffe, drawn again in the people's style. It sees everything first and tells you gently. Big shape: the neck, and at the end of it a small
// kind face that looks down to you. A neck like that needs three metres of scarf, and somebody has knitted them.
import { T, melt, egg, twin, rod, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, ROUND, mark } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone, cut } from '../ink.js';
const { hypot, PI, sin, cos, min } = Math;
const skull = () => melt(0.22, egg(0, 0.2, -0.1, 0.68, 0.52, 0.58), egg(0, -0.1, 0.24, 0.44, 0.36, 0.5)),
  /** a wide soft lip, wider than the nose above it */
  chops = () => melt(0.12, egg(0, -0.31, 0.62, 0.36, 0.27, 0.34), twin(egg(0.2, -0.36, 0.56, 0.26, 0.22, 0.28))),
  /** the head sits small and high on its neck */
  UP = () => T().move(0, 0.5, 0.12).scale(0.84),
  /** few, large, with straight borders: every patch reaches half way to the next. points: their middles */
  spots = (points, gap) => (x, y, z) => {
    let [a, b] = [9, 9];
    for (const [X, Y, Z] of points) {
      const d = hypot(x - X, y - Y, z - Z);
      if (d < a) (b = a), (a = d);
      else if (d < b) b = d;
    }
    return (b - a) * 0.5 - gap;
  },
  /** rows of patches up a neck, each row turned against the last. n in a row */
  up = (y0, y1, rows, n, r, z = () => 0) =>
    Array.from({ length: rows * n }, (_, i) => {
      const k = Math.floor(i / n),
        a = ((i % n) / n) * PI * 2 + k * (PI / n) + 0.35 * sin(k * 2.3) + 0.5,
        y = y0 + ((y1 - y0) * k) / (rows - 1) + 0.09 * sin(i * 2.7);
      return [sin(a) * r, y, cos(a) * r + z(y)];
    });
/** a mouth, a little open, straight above and round below */
const ASKS = curve([[-1, 0.9], [-0.5, 0.55], [0, 0.45], [0.5, 0.55], [1, 0.9], [0.62, -0.5], [0, -1], [-0.62, -0.5]], 3);
export const GIRAFFE = {
  head: {
    pupil: [0.44, 0.72, 2.5, 2],
    rest: [-0.02, -0.16],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops();
      s.push(UP());
      s.net(f, BOX(0.95, -0.7, 0.9, -0.85, 0.95), h * (bare ? 1 : 1.2), S.fur);
      s.net(m, BOX(0.7, -0.75, 0.05, 0.15, 1.1), h * (bare ? 0.78 : 1), S.pale);
      s.both(() => {
        s.tube([[0.27, 0.54, -0.06], [0.33, 0.84, -0.06], [0.37, 1.08, -0.04]], (t) => 0.115 - 0.03 * t, S.fur, bare ? 9 : 7);
        s.push(T().move(0.38, 1.16, -0.03));
        s.ball(0.15, 0.14, 0.15, S.mark, bare ? 12 : 9, bare ? 8 : 6);
        s.pop();
        // ears like leaves, a little tired
        blade(s, [[0.5, 0.3, -0.16], [0.84, 0.42, -0.14], [1.16, 0.36, -0.1], [1.42, 0.14, -0.06]], 0.22, S.fur, 0.35, [0, 0.2, 1], bare);
        blade(s, [[0.74, 0.37, -0.04], [0.98, 0.36, -0.02], [1.28, 0.2, 0]], 0.11, S.pink, 0.25, [0, 0.2, 1], false);
        mark(s, m, [0.16, -0.18, 0.92], [0.045, 0.06], -0.4, S.mark, { out: ROUND, lift: 0.014, rings: 2 });
        mark(s, f, [0.86, -0.06, 0.02], [0.2, 0.16], 0.2, S.mark, { out: cut([[-1, -0.6], [-0.7, 0.9], [0.5, 1], [1, 0], [0.4, -1]], 0.5), lift: 0.016 });
      });
      // one large patch from the forehead back
      s.decal(f, { way: [0, 0.95, 0.36], out: cut([[-0.8, 0.9], [0.8, 0.9], [1, 0], [0.35, -1], [-0.45, -0.85], [-1, 0.1]], 0.3), size: [0.24, 0.24], slot: S.mark, lift: 0.016, rings: 3 });
      blush(s, f, [0.66, -0.2, 0.52], [0.18, 0.1], { snout: true, spin: 0.12 });
      // it is just asking you something
      s.shut(() => {
        s.decal(m, { way: [0, -0.4, 0.92], size: [0.2, 0.1], out: ASKS, slot: S.x3, lift: 0.02, rings: 3, wrap: true });
        s.decal(m, { way: [0, -0.445, 0.9], size: [0.11, 0.045], out: ROUND, slot: S.pink, lift: 0.032, rings: 2, wrap: true });
      });
      brows(s, f, [0.44, 0.58, 0.6], [0.18, 0.085], -0.2, S.mark, { out: BROWS.thin, rings: 2 });
      inkEyes(s, f, [0.46, 0.1, 0.66], [0.27, 0.31], bare ? {} : { n: 22 });
      s.pop();
      if (bare) return;
      // in the toy it has a neck too, or it would not be one
      const n = rod([0, 0.5, 0.02], [0, -1.0, -0.28], 0.33, 0.44);
      s.net(n, BOX(0.6, -0.98, 0.95, -0.85, 0.5), h * 1.05, S.fur, [S.mark, spots(up(-0.9, 0.1, 3, 4, 0.4, (y) => -0.14 + 0.15 * y), 0.05)]);
      // and the scarf round it, as wide as the ring
      wrap(s, [[-0.17, 0.44, -0.01], [-0.32, 0.55, -0.03], [-0.47, 0.65, -0.05]], 0.165, 18, true);
    },
  },
  seat: [0.073, 0.122, 0.3],
  hat: [0, 1.06, -0.02, 0.62, 0.12, 0],
  coat: ['#ffc04a', '#fff0c4', '#c2562e', '#ff6f7d', '#ffffff', '#2a1838', '#e68740', '#6a3a29', '#5a2036'],
  factory: { a: '#ffd56b', b: '#f2552c', c: '#5cb8e6' },
  body: {
    size: 0.058,
    head: [0, 3.62, 0.3],
    armAt: [0.42, 1.62, 0.04],
    foreAt: [0.02, -0.52, 0],
    legAt: [0.24, 0.92, 0],
    tailAt: [0, 1.0, -0.4],
    body(s, h) {
      const f = melt(0.3, egg(0, 1.22, 0, 0.56, 0.56, 0.48), rod([0, 1.5, 0], [0, 3.72, 0.26], 0.4, 0.3));
      const at = [...up(2.0, 3.7, 5, 4, 0.36, (y) => (y - 1.5) * 0.12), ...up(0.95, 1.5, 2, 4, 0.55)];
      s.net(f, [-0.7, 0.55, -0.65, 0.7, 4.05, 0.7], h * 0.95, S.fur, [S.mark, (x, y, z) => min(spots(at, 0.055)(x, y, z), z > 0 ? hypot(x * 0.9, (y - 1.12) * 0.72) - 0.4 : 1)]); // prettier-ignore
      s.decal(f, { from: [0, 1.15, 0], way: [0, 0, 1], out: ROUND, size: [0.3, 0.38], slot: S.pale, lift: 0.014, rings: 3 });
      wrap(s, [[1.84, 0.5, 0.05], [2.1, 0.47, 0.08], [2.34, 0.44, 0.1]], 0.17, 22);
      // both ends of it: one in front, one that flies
      end(s, [[0.2, 1.9, 0.5], [0.26, 1.6, 0.66], [0.3, 1.24, 0.64], [0.3, 0.92, 0.6]], [0, 0, 1]);
      end(s, [[-0.2, 1.96, -0.4], [-0.6, 1.86, -0.6], [-1.0, 1.9, -0.66], [-1.34, 1.72, -0.66]], [0, 0, 1]);
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.52, 0]], [0.18, 0.125]), [-0.35, -0.75, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.42, 0.02]], [0.125, 0.15]), [-0.3, -0.65, -0.3, 0.3, 0.2, 0.3], h * 0.85, S.fur);
      hoof(s, [0, -0.44, 0.02], 0.85);
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.36, 0.04], [0.02, -0.72, -0.02]], [0.25, 0.15, 0.12]), [-0.4, -0.9, -0.35, 0.4, 0.35, 0.35], h * 0.9, S.fur);
      hoof(s, [0.03, -0.64, 0.05], 1.15);
    },
    tail(s) {
      s.tube(smooth([[0, 0, 0.1], [0.1, 0.02, -0.24], [0.42, -0.1, -0.4], [0.6, -0.44, -0.4]], 3), (t) => 0.09 - 0.03 * t, S.fur, 7);
      blade(s, [[0.56, -0.36, -0.4], [0.68, -0.62, -0.4], [0.64, -0.96, -0.38]], 0.15, S.mark, 0.6);
    },
    mouthAt: [0, 0.18, 0.9],
    mouth(s) {
      const a = [0, -0.4, 0.88];
      s.push(T().move(...this.mouthAt.map((v) => -v)).by(UP().move(...a).m));
      shout(s, chops(), a, 0.24, 0.18, { from: [0, -0.26, 0.4], way: [0, -0.16, 0.6], lift: 0.03, tongue: S.pink });
      s.pop();
    },
  },
  own: {
    // it bends down to you, hooves together: and how was your day?
    idle: { roll: 0.05, lean: 0.1, tip: -0.2, twist: -0.1, turn: 0.16, nod: 0.12, aLz: 0.5, aLx: -0.1, fLz: -1.1, fLx: -0.35, aRz: 0.5, aRx: -0.1, fRz: -1.1, fRx: -0.35, legL: -0.06, legR: 0.06 }, // prettier-ignore
    happy: { nod: 0.04, aLz: 1.7, aRz: 1.7, fLz: 0.6, fRz: 0.6 },
    attack: { aLx: -1.35, aRx: -1.35, nod: 0.28 },
  },
};
/** a scarf, once round for each [y, how wide, z] */
function wrap(s, rows, r, n, knit = false) {
  rows.forEach(([y, w, z], k) =>
    s.tube(
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * PI * 2;
        return [sin(a) * w, y - 0.05 * cos(a) + 0.05 * sin(a) * (k % 2 ? -1 : 1), z + cos(a) * w];
      }),
      r,
      (i, j) => (j > 3 && j < 7 ? S.cD : knit && (i + k * 2) % 6 < 2 ? S.cL : S.c),
      9,
      { loop: true, flat: 0.9 },
    ),
  );
}
/** the end of a scarf: flat, one broad stripe, cut straight */
const end = (s, pts, up) => s.tube(smooth(pts, 3), (t) => 0.17 + 0.07 * t, (i) => (i > 5 && i < 8 ? S.cL : S.c), 6, { flat: 0.28, up, half: true }); // prettier-ignore
function hoof(s, at, k) {
  s.push(T().move(...at).scale(k));
  s.lathe([[0, -0.24, S.x2], [0.2, -0.24, S.x2], [0.21, -0.18, S.x2], [0.15, 0.02, S.x2], [0, 0.03, S.x2]], 11);
  s.pop();
}
