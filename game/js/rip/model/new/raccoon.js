// The raccoon, drawn again in the people's style. It has no idea how that doughnut got there. A mask cut out of one sheet of paper that runs out
// into the cheeks, a work vest with room for more, both paws up: who, me? Big shape: the doughnut on the ear and the torn cheeks.
import { T, TAU, poly, curve, melt, both, carve, egg, rod, twin, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, grin, blade, scarf, bone } from '../ink.js';
const { PI, sin, cos, abs, max, min, hypot } = Math;
const skull = () => melt(0.26, egg(0, 0.1, -0.04, 0.88, 0.7, 0.72), twin(egg(0.42, -0.24, 0.1, 0.5, 0.4, 0.5))),
  chops = () => melt(0.1, egg(0, -0.31, 0.6, 0.38, 0.2, 0.26), egg(0, -0.22, 0.76, 0.2, 0.13, 0.16), egg(0, -0.46, 0.55, 0.22, 0.15, 0.2)), // prettier-ignore
  /** the same skin, a little further out: for what lies on top of something that lies on it */
  over = (f, d) => (x, y, z) => f(x, y, z) - d,
  /** a paper cut: corners stay corners, long sides get points enough to follow a round head */
  cut = (c, step) => {
    const p = poly(c, 0.6);
    return p.flatMap((a, i) => {
      const b = p[(i + 1) % p.length],
        n = max(1, Math.round(hypot(a[0] - b[0], a[1] - b[1]) / step));
      return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    });
  },
  /** seen from in front, from the middle of an eye: the mask, and the one light plane an eye sits on */
  MASK = [[-0.52, -0.16], [-0.44, 0.1, 0.1], [-0.1, 0.35, 0.2], [0.24, 0.29, 0.15], [0.62, -0.08], [0.3, -0.29, 0.1], [-0.08, -0.42, 0.2]],
  HOLE = [[-0.22, -0.16, 0.15], [-0.21, 0.17, 0.12], [0.0, 0.25, 0.1], [0.28, 0.13, 0.03], [0.16, -0.24, 0.16], [-0.06, -0.27, 0.14]],
  /** a thick dab of cream, blunt at the nose, one torn end outside */
  BROW = curve([[-1, -0.1], [-0.8, 0.8], [-0.1, 0.95], [0.55, 0.5], [1.1, -0.5], [0.3, -0.62], [-0.6, -0.85]], 3);
/** pink icing that ran a little, and what was strewn on it */
function donut(s, R, r, n) {
  const ring = (k, a0, a1, m, slot, up) => Array.from({ length: m }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (m - 1); return [R + cos(a) * r * k, sin(a) * r * k + up, slot]; }); // prettier-ignore
  s.lathe(ring(1, -PI, PI, 9, S.x1, 0), n);
  s.lathe([...ring(1.13, -0.15, PI + 0.15, 7, S.x2, 0.015), [R - r * 1.1, -0.04, S.x2], [R + r * 1.1, -0.04, S.x2]], n);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + (i % 2) * 0.2,
      q = R + (i % 3) * 0.09 - 0.08;
    s.push(T().move(cos(a) * q, r * 1.1, sin(a) * q).turn('y', i * 1.9)); // prettier-ignore
    s.tube([[-0.07, 0, 0], [0.07, 0, 0]], 0.036, i % 2 ? S.c : S.white, 5); // prettier-ignore
    s.pop();
  }
}
const trunk = () => melt(0.22, egg(0, 1.2, -0.01, 0.42, 0.4, 0.36), egg(0, 1.66, 0.02, 0.33, 0.42, 0.29));
export const RACCOON = {
  head: {
    pupil: [0.47, 0.74, 1.8, 3],
    rest: [0.09, -0.06],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(),
        e0 = bare ? 1 : -1; // the ear with the doughnut
      s.net(f, BOX(1.1, -0.85, 0.95, -0.9, 0.85), h * (bare ? 1 : 1.1), S.fur);
      s.net(m, BOX(0.55, -0.75, 0.05, 0.25, 1.05), h * (bare ? 0.65 : 0.85), S.pale);
      s.both((e) => {
        if (e === e0) {
          // through the hole, and out into the open again on the other side
          const p = smooth([[0.52, 0.3, -0.12], [0.78, 0.76, 0], [0.92, 1.0, 0.24], [1.04, 1.26, 0.34], [1.18, 1.62, 0.28]], bare ? 4 : 2); // prettier-ignore
          s.tube(p, (t) => (t < 0.5 ? 0.42 - 0.56 * t : 0.01 + 0.24 * sin(PI * (0.24 + 0.76 * ((t - 0.5) / 0.5) ** 1.25))), S.fur, bare ? 8 : 6, { flat: 0.36, up: [0, 0, 1] }); // prettier-ignore
          blade(s, [[0.94, 1.08, 0.38], [1.02, 1.24, 0.43], [1.13, 1.48, 0.38]], 0.13, S.mark, 0.25, [0, 0, 1], false);
        } else {
          blade(s, [[0.36, 0.2, -0.06], [0.6, 0.62, -0.04], [0.82, 1.0, -0.06], [0.98, 1.2, -0.1]], 0.42, S.fur, 0.3, [0, 0, 1], bare);
          blade(s, [[0.52, 0.46, 0.08], [0.68, 0.72, 0.09], [0.86, 1.02, 0.03]], 0.23, S.mark, 0.22, [0, 0, 1], bare);
        }
        // the cheeks: two sheets of torn paper, one fur, one light. In the toy the ring hides that one
        blade(s, [[0.5, -0.12, 0.16], [1.0, -0.24, 0.1], [1.44, -0.3, -0.04]], 0.32, S.fur, 0.6, [0, 0, 1], bare);
        if (bare) blade(s, [[0.42, -0.4, 0.14], [0.88, -0.64, 0.1], [1.2, -0.76, -0.02]], 0.28, S.pale, 0.6, [0, 0, 1]);
        const at = [0.42, 0.05, 0.84],
          aside = -0.045 * e0 * e; // both eyes look at the doughnut
        s.decal(f, { way: at, out: cut(MASK, bare ? 0.13 : 0.2), slot: S.mark, lift: bare ? 0.02 : 0.03, rings: bare ? 4 : 3 });
        s.decal(f, { way: at, out: cut(HOLE.map(([x, y, q]) => [x + aside, y, q]), 0.16), slot: S.white, lift: bare ? 0.032 : 0.05, rings: 2 }); // prettier-ignore
      });
      s.push(T().move(0, -0.18, 0.89).turn('x', -0.3));
      s.ball(0.13, 0.085, 0.08, S.pupil, 12, 7);
      s.pop();
      blush(s, f, [0.72, -0.5, 0.6], [0.2, 0.085], { snout: true, spin: 0.08 });
      grin(s, m, [0, -0.36, 0.72], [0.27, 0.14], { from: [0, 0, 0.1], lift: 0.018 });
      brows(s, f, [0.38, 0.72, 0.71], [0.19, 0.095], -0.3, S.pale, { out: BROW, rings: 2 });
      inkEyes(s, over(f, bare ? 0.034 : 0.052), [0.42, 0.05, 0.84], [0.22, 0.28], { lid: S.white, ...(bare ? {} : { n: 22 }) });
      // for later
      s.push(T().move(e0 * (bare ? 0.86 : 0.82), bare ? 0.81 : 0.77, 0.12).turn('z', e0 * -0.4).turn('x', 1.0));
      donut(s, 0.36, 0.185, bare ? 26 : 18);
      s.pop();
      if (!bare) scarf(s, [0, -0.66, 0], [0.82, 0.8], 0.15, 0.04);
    },
  },
  seat: [0.053, 0.13, 0.4],
  hat: [0, 0.76, -0.08, 0.92, 0.1, 0],
  coat: ['#aea5b4', '#fff1d6', '#43325f', '#ff6f7d', '#ffffff', '#2a1838', '#e39a4e', '#ff5f9c', '#d5cadb'],
  factory: { a: '#ffc83d', b: '#fff1d6', c: '#ffc83d' },
  body: {
    size: 0.076,
    head: [0, 2.66, 0.08],
    armAt: [0.36, 1.82, 0.02],
    foreAt: [0.02, -0.46, 0],
    legAt: [0.21, 1.0, 0],
    tailAt: [0, 1.06, -0.28],
    body(s, h) {
      const f = trunk();
      s.net(f, [-0.6, 0.7, -0.5, 0.6, 2.2, 0.5], h * 1.1, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.25 - hypot(x * 1.1, (y - 1.4) * 0.52))]); // prettier-ignore
      // the vest: stands off at the hem, open in front, a dark border all along the edge
      const wide = (y) => 0.1 + 0.2 * max(0, y - 1.5),
        cloth = (x, y, z) => f(x, max(1.14, y), z) - 0.075 - 0.13 * max(0, 1.75 - y),
        gap = (x, y, z) => max(abs(x) - wide(y), -z),
        vest = carve(0.02, both(0.15, cloth, (x, y) => max(1.0 - y, y - 2.04)), gap);
      s.net(vest, [-0.8, 0.9, -0.7, 0.8, 2.2, 0.75], h, S.c, [S.cD, (x, y, z) => max(z > 0 ? 0.1 - (abs(x) - wide(y)) : -1, 1.12 - y)]); // prettier-ignore
      s.both(() => {
        // a pocket with a flap. There is still room in it
        s.decal(cloth, { from: [0, 1.36, 0], way: [0.36, 0, 0.4], out: poly([[-0.15, 0.13], [-0.15, -0.16, 0.05], [0.15, -0.16, 0.05], [0.15, 0.13]]), slot: S.cL, lift: 0.05, rings: 3 }); // prettier-ignore
        s.decal(cloth, { from: [0, 1.47, 0], way: [0.36, 0, 0.4], out: poly([[-0.18, 0.07], [-0.18, -0.04, 0.03], [0.18, -0.08, 0.03], [0.18, 0.07]]), slot: S.cD, lift: 0.08, rings: 2 }); // prettier-ignore
        // a collar that stands
        blade(s, [[0.02, 2.0, -0.3], [0.3, 2.06, -0.12], [0.36, 2.0, 0.16], [0.22, 1.74, 0.42]], 0.15, S.cL, 0.4, [0, 1, 0]);
      });
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.46, 0]], [0.15, 0.1]), [-0.3, -0.7, -0.3, 0.3, 0.25, 0.3], h * 0.7, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.38, 0.02]], [0.1, 0.13]), [-0.3, -0.6, -0.3, 0.3, 0.2, 0.3], h * 0.7, S.fur); // prettier-ignore
      // paws like gloves: three fat fingers and a thumb, spread
      const paw = melt(0.05, egg(0, -0.48, 0.03, 0.18, 0.17, 0.13), ...[-0.5, 0, 0.5].map((a) => rod([sin(a) * 0.12, -0.5, 0.03], [sin(a) * 0.42, -0.52 - cos(a) * 0.29, 0.06], 0.085, 0.07)), rod([0, -0.46, 0.05], [-0.06, -0.52, 0.26], 0.08, 0.065)); // prettier-ignore
      s.net(paw, [-0.4, -0.95, -0.25, 0.4, -0.2, 0.45], h * 0.7, S.mark);
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.4, 0.04], [0.02, -0.82, -0.04]], [0.24, 0.15, 0.11]), [-0.35, -1.1, -0.35, 0.35, 0.3, 0.35], h * 0.75, S.fur); // prettier-ignore
      s.net(both(0.03, melt(0.08, egg(0.02, -0.86, 0.06, 0.22, 0.18, 0.26), egg(0.05, -0.88, 0.3, 0.28, 0.18, 0.24)), (x, y) => -0.99 - y), [-0.35, -1.1, -0.35, 0.45, -0.6, 0.65], h * 0.75, S.mark); // prettier-ignore
    },
    tail(s) {
      // sheaves of fur, one stuck in the other: broad bands with an edge that shows from far away
      const p = smooth([[0, 0, 0.05], [-0.26, -0.26, -0.28], [-0.72, -0.26, -0.44], [-1.1, 0.06, -0.44], [-1.24, 0.5, -0.4], [-1.36, 0.92, -0.36], [-1.68, 1.2, -0.3]], 4), // prettier-ignore
        band = [[0, 6, S.fur, 0.12, 0.27], [5, 11, S.mark, 0.22, 0.36], [10, 16, S.fur, 0.27, 0.4], [15, 20, S.mark, 0.28, 0.37], [19, 25, S.fur, 0.26, 0]]; // prettier-ignore
      for (const [a, b, slot, r0, r1] of band)
        s.tube(p.slice(a, b), (t) => (r1 ? r0 + (r1 - r0) * min(1, t * 1.5) - r1 * 0.5 * max(0, t - 0.7) : r0 * (1 - t ** 2.2) + 0.012), slot, 11, { flat: 0.9 });
    },
    mouthAt: [0, -0.4, 0.8],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.225, 0.2, { from: [0, -0.1, 0.1], way: [0, -0.3, 0.8], lift: 0.03, tooth: true });
    },
  },
  own: {
    // who, me? One paw up, the other one on the pocket, and the proof is hanging on its ear
    idle: { roll: 0.12, tip: -0.18, twist: -0.12, turn: 0.2, nod: -0.08, aLz: 0.72, aLx: -0.15, fLz: 1.3, fLx: -0.3, aRz: 1.0, aRx: -0.5, fRz: -1.0, fRx: -1.6, legL: -0.16, legR: 0.08 }, // prettier-ignore
    happy: { aLz: 1.45, aRz: 1.45, fLz: 0.5, fRz: 0.5 },
    attack: { aRx: -1.6, aLx: -1.4, aRz: 0.6, aLz: 0.7, twist: 0.14, turn: -0.1, lean: 0.34, up: 0.25 },
  },
};
