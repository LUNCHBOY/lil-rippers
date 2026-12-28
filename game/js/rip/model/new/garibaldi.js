// The garibaldi, drawn again in the people's style. The first one in the water and the last one out, sun cream on its nose, its wetsuit rolled
// down to the hips. Big shape: a quiff like a breaking wave, and fins so long that it wears them as a cape.
import { T, melt, egg, both, poly, curve, smooth, cross, unit, dot, circle } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, scarf, bone, fold } from '../ink.js';
const { hypot, max, min, sin, cos, PI } = Math;
/** a fin, folded like paper: through rays of points, each from its root to its tip, all equally many. The fields between them are a and b in turn, the
 *  outer edge is a band of its own (rim) and hangs through between two rays (web: how far, 1 = straight). d: how thick, pleat: how deep the folds */
export const pleat = (s, rays, { a, b = a, rim = a, web = 0.88, d = 0.018, pleat: deep = 0.03, band = 1 } = {}) => {
  const n = rays.length,
    m = rays[0].length,
    sub = (p, q) => p.map((v, i) => v - q[i]),
    mid = (p, q, k = 0.5) => p.map((v, i) => v + (q[i] - v) * k),
    N = unit(rays.slice(1).reduce((o, q, i) => { const c = cross(sub(rays[i][m - 1], rays[i][0]), sub(q[m - 1], rays[i][0])); return o.map((v, k) => v + c[k]); }, [0, 0, 0])), // prettier-ignore
    P = rays.map((r, i) => r.map((p, j) => p.map((v, k) => v + N[k] * deep * (i % 2 ? 1 : -1) * (j / (m - 1))))),
    heart = P.flat().reduce((o, p) => o.map((v, k) => v + p[k] / (n * m)), [0, 0, 0]),
    put = (e, slot, ...q) => {
      const r = q.map((p) => p.map((v, k) => v + N[k] * d * e)),
        way = cross(sub(r[1], r[0]), sub(r[2], r[0]));
      dot(way, N) * e > 0 ? s.tri(...r, slot) : s.tri(r[0], r[2], r[1], slot);
    },
    side = (p, q, slot) => {
      s.g++;
      const [A, B, C, D] = [[p, -1], [q, -1], [q, 1], [p, 1]].map(([v, e]) => v.map((x, k) => x + N[k] * d * e)),
        way = cross(sub(B, A), sub(C, A));
      dot(way, sub(mid(p, q), heart)) > 0 ? s.quad(A, B, C, D, slot) : s.quad(D, C, B, A, slot);
    };
  for (let i = 0; i + 1 < n; i++) {
    const [p, q] = [P[i], P[i + 1]],
      W = mid(mid(p[m - 2], q[m - 2]), mid(p[m - 1], q[m - 1]), web);
    for (const e of [1, -1]) {
      s.g++;
      for (let j = 0; j + 1 < m; j++) {
        const slot = j >= m - 1 - band ? rim : i % 2 ? b : a;
        if (j < m - 2) put(e, slot, p[j], q[j], q[j + 1]), put(e, slot, p[j], q[j + 1], p[j + 1]);
        else put(e, slot, p[j], q[j], W), put(e, slot, p[j], W, p[j + 1]), put(e, slot, q[j], q[j + 1], W);
      }
    }
    side(p[m - 1], W, rim);
    side(W, q[m - 1], rim);
  }
  for (const r of [P[0], P[n - 1]]) for (let j = 0; j + 1 < m; j++) side(r[j], r[j + 1], j >= m - 1 - band ? rim : a);
};
/** a ray that bends: root, one point on its way, tip -> k points and one more at the edge band */
export const ray = (a, b, c, k = 3, edge = 0.86) => {
  const at = (t) => a.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[i] + t * t * c[i]);
  return [...Array.from({ length: k }, (_, i) => at((i / (k - 1)) * edge)), at(1)];
};
const skull = () => melt(0.24, egg(0, 0.12, -0.1, 0.84, 0.82, 0.78), egg(0, -0.3, 0.16, 0.72, 0.44, 0.6));
const LONG = curve([[-1, -0.5], [-0.75, 0.45], [-0.1, 0.95], [0.6, 0.75], [1.15, -0.1], [0.5, 0.05], [-0.1, 0.05], [-0.6, -0.55]], 3), // prettier-ignore
  CREAM = poly([[-1, -0.5, 0.2], [-0.35, -0.95, 0.3], [0.5, -0.7, 0.3], [1, -1, 0.2], [0.92, 0.7, 0.2], [0.2, 0.95, 0.3], [-0.5, 0.75, 0.3], [-0.95, 0.9, 0.2]], 0.5); // prettier-ignore
/** the quiff: seven rays that all go over to one side, like a wave just before it falls */
const quiff = (s, e, k) =>
  pleat(
    s,
    [
      [[-0.5, 0.52, 0.14], [-0.74, 0.86, 0.1], [-0.86, 1.02, -0.02]],
      [[-0.36, 0.66, 0.2], [-0.62, 1.14, 0.18], [-0.62, 1.42, 0.02]],
      [[-0.18, 0.76, 0.2], [-0.36, 1.36, 0.22], [-0.16, 1.72, 0.06]],
      [[0.02, 0.82, 0.12], [0.02, 1.48, 0.16], [0.4, 1.84, 0.06]],
      [[0.2, 0.8, 0], [0.38, 1.4, 0.04], [0.92, 1.68, 0.02]],
      [[0.36, 0.72, -0.12], [0.64, 1.16, -0.1], [1.2, 1.3, -0.08]],
      [[0.5, 0.56, -0.22], [0.78, 0.8, -0.22], [1.16, 0.86, -0.22]],
    ].map((r) => ray(...r.map(([x, y, z]) => [x * e, y, z]), k, 0.8)),
    { a: S.mark, b: S.fur, rim: S.x1, web: 0.8, d: 0.035, pleat: 0.05 },
  );
export const GARIBALDI = {
  head: {
    pupil: [0.46, 0.66, 1.9, 2],
    rest: [0.14, -0.16],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.0, -0.9, 1.1, -1, 0.95), h * (bare ? 0.9 : 1), S.fur, [S.pale, (x, y, z) => -0.4 - y - 0.12 * z + 0.12 * x * x]);
      quiff(s, e, bare ? 4 : 3);
      // the blue of its young days
      for (const [x, y, k] of [[-0.86, 0.36, 0.085], [-0.92, 0.12, 0.065], [-0.95, -0.08, 0.05]]) mark(s, f, [x * e, y, 0.3], [k, k], 0, S.x1, { out: circle(1, 12), lift: 0.014, rings: 1 }); // prettier-ignore
      // it is out all day, so: sun cream, straight across the nose. The blush looks out on both sides
      blush(s, f, [0.64, -0.12, 0.7], [0.24, 0.12], { snout: true, spin: 0.05 });
      mark(s, f, [0, -0.17, 1], [0.33, 0.075], 0.04 * e, S.white, { out: CREAM, lift: 0.03, rings: 3, wrap: true });
      // one long line, higher on one side, and a lip to go with it
      const lip = [[-0.3, -0.36], [-0.18, -0.44], [0.0, -0.46], [0.18, -0.4], [0.34, -0.26]].map(([x, y]) => [x * e, y]); // prettier-ignore
      s.shut(() => stroke(s, f, lip.map(([x, y]) => [x * 0.94, y - 0.06]), 0.1, S.x2, { sides: 8 })); // prettier-ignore
      stroke(s, f, lip, 0.042, S.pupil, { out: 0.045 });
      brows(s, f, [0.42, 0.61, 0.74], [0.25, 0.085], -0.2, S.x1, { out: LONG, rings: 2 });
      inkEyes(s, f, [0.42, 0.21, 0.8], [0.29, 0.3], bare ? {} : { n: 22 });
      if (bare) return;
      // what does not fit in hangs over the rim
      s.both((q) => {
        const up = q === e ? 0.2 : 0;
        pleat(s, [
          ray([0.6, 0.02, -0.2], [1.2, 0.3 + up, -0.3], [1.72, 0.16 + up, -0.5], 3, 0.82),
          ray([0.66, -0.08, -0.08], [1.3, 0.16 + up, -0.06], [1.96, -0.1 + up, -0.12], 3, 0.82),
          ray([0.68, -0.18, 0.04], [1.26, 0.0 + up, 0.16], [1.84, -0.32 + up, 0.24], 3, 0.82),
          ray([0.64, -0.28, 0.14], [1.1, -0.18 + up, 0.32], [1.5, -0.48 + up, 0.5], 3, 0.82),
        ], { a: S.fur, b: S.mark, rim: S.x1, web: 0.8, d: 0.03, pleat: 0.05 }); // prettier-ignore
      });
      scarf(s, [0, -0.7, 0], [0.82, 0.8], 0.17, 0.03, S.b, S.bD);
    },
  },
  seat: [0.053, 0.131, 0.36],
  coat: ['#ff7a17', '#ffb552', '#dd3f17', '#ff5a6e', '#ffffff', '#2a1838', '#1f9bea', '#ffd9a6', '#fffaf0'],
  body: {
    size: 0.074,
    head: [0, 2.6, 0.08],
    armAt: [0.42, 1.82, 0.02],
    foreAt: [0.03, -0.44, 0],
    legAt: [0.21, 1.05, 0],
    tailAt: [0, 1.86, -0.26],
    body(s, h) {
      const f = melt(0.2, egg(0, 1.66, 0, 0.46, 0.44, 0.34), egg(0, 1.14, 0, 0.36, 0.34, 0.31));
      s.net(f, [-0.65, 0.7, -0.5, 0.65, 2.2, 0.55], h * 0.85, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.27 - hypot(x * 0.9, (y - 1.62) * 0.6))]); // prettier-ignore
      // the wetsuit, rolled down: from the hips it belongs to the sea, above to the sun
      const suit = (x, y, z) => f(x, min(y, 1.2), z) - 0.05;
      s.net(both(0.03, suit, (x, y) => y - 1.26), [-0.6, 0.65, -0.55, 0.6, 1.36, 0.55], h * 0.85, S.b);
      scarf(s, [0, 1.3, 0], [0.4, 0.35], 0.1, 0.07, S.bL, S.bD);
      // its sleeves, tied in front
      s.push(T().move(0.05, 1.22, 0.4));
      s.ball(0.12, 0.1, 0.09, S.bD, 10, 6);
      s.pop();
      blade(s, [[0.05, 1.24, 0.4], [0.24, 1.08, 0.48], [0.28, 0.74, 0.46]], 0.12, S.b, 0.35, [0, 0, 1]);
      blade(s, [[0.05, 1.24, 0.4], [-0.1, 1.04, 0.5], [-0.24, 0.84, 0.46]], 0.11, S.bL, 0.35, [0, 0, 1]);
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.03, -0.44, 0]], [0.17, 0.11]), [-0.3, -0.65, -0.3, 0.3, 0.27, 0.3], h * 0.75, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.36, 0.02]], [0.11, 0.13]), [-0.3, -0.6, -0.3, 0.3, 0.2, 0.3], h * 0.75, S.fur);
      // a hand of three, and the fin that trails from its elbow
      blade(s, [[0.03, -0.3, 0.02], [0.08, -0.5, 0.04], [0.12, -0.76, 0.1]], 0.12, S.fur, 0.6, [0, 0, 1]);
      blade(s, [[-0.03, -0.3, 0.04], [-0.05, -0.5, 0.07], [-0.03, -0.72, 0.14]], 0.12, S.fur, 0.6, [0, 0, 1]);
      pleat(s, [
        ray([0.02, 0.04, -0.06], [0.34, -0.04, -0.14], [0.6, -0.3, -0.2]),
        ray([0.03, -0.08, -0.06], [0.36, -0.28, -0.14], [0.6, -0.66, -0.2]),
        ray([0.03, -0.2, -0.05], [0.28, -0.46, -0.12], [0.44, -0.94, -0.14]),
        ray([0.03, -0.3, -0.03], [0.16, -0.56, -0.06], [0.22, -1.02, -0.06]),
      ], { a: S.fur, b: S.mark, rim: S.x1, web: 0.8 }); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.36, 0.04], [0.02, -0.7, -0.03]], [0.24, 0.17, 0.14]), [-0.35, -0.9, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.b);
      s.tube([[0.02, -0.66, -0.03], [0.02, -0.78, -0.03]], 0.175, S.c, 12);
      s.tube([[0.02, -0.74, -0.03], [0.02, -0.92, 0.0]], 0.1, S.fur, 8);
      // swim fins, grown on
      s.push(T().move(0.04, -0.98, 0).turn('y', 0.16));
      s.push(T().move(0, 0.06, 0.1));
      s.ball(0.17, 0.13, 0.25, S.fur, 14, 8);
      s.pop();
      for (const [x, z, r] of [[-0.24, 0.5, 0.11], [0.24, 0.5, 0.11], [0, 0.64, 0.13]]) blade(s, [[x * 0.3, 0.07, 0.12], [x * 0.75, 0.08, z * 0.7], [x * 1.25, 0.03, z]], r, S.x1, 0.75, [0, 1, 0], false); // prettier-ignore
      s.pop();
    },
    tail(s) {
      // the cape: nine rays from the shoulders to the ground
      const n = 9;
      pleat(s, Array.from({ length: n }, (_, i) => {
        const t = (i / (n - 1)) * 2 - 1,
          long = 1.62 - 0.3 * (1 - Math.abs(t)) ** 0.8 + (i % 2 ? 0 : 0.06);
        return ray([t * 0.3, 0.06 - 0.05 * t * t, 0.02], [t * 0.86, -0.7, -0.34], [t * 1.4 + 0.1, -long, -0.36 - 0.2 * (1 - t * t)], 5, 0.86);
      }), { a: S.fur, b: S.mark, rim: S.x1, web: 0.7, d: 0.025, pleat: 0.07 }); // prettier-ignore
    },
    mouthAt: [0, -0.47, 0.74],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.32, 0.18, { way: [0, -0.47, 0.8], lift: 0.05, tongue: S.pink });
    },
  },
  own: {
    // chest out, chin up, one hand on its hip and with the other it shows you all of the bay
    idle: { roll: 0.08, lean: -0.05, tip: -0.12, twist: -0.16, turn: 0.24, nod: -0.08, aLz: 1.15, aLx: -0.2, fLz: 0.35, fLx: -0.3, aRz: 0.95, aRx: 0.15, fRz: -1.65, fRx: -0.3, legL: -0.2, legR: 0.1 }, // prettier-ignore
    happy: { aLz: 2.0, aRz: 2.0, fLz: 0.4, fRz: 0.4, up: 0.1 },
    angry: { aLz: 0.8, aRz: 0.8, fLz: -1.3, fRz: -1.3, lean: 0.1 },
    attack: { aLz: 1.6, aRz: 1.6, aLx: 0.5, aRx: 0.5, lean: 0.36, nod: -0.28, up: 0.3, twist: 0, turn: 0, legL: 0.6, legR: 0.2, tail: -0.9 }, // prettier-ignore
  },
};
