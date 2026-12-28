// The sardine, drawn again in the people's style. One metre ninety, it says, and it once shut a whole harbour on its own. Big shape: a tall narrow head
// with a chin that arrives first, an oilskin like a bell under it, and it stands on its tail. The rope with the float is a souvenir.
import { T, melt, egg, rod, curve, circle, smooth, TAU } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
import { pleat, ray } from './garibaldi.js';
const { sin, cos, abs, max } = Math;
/** a bullet with a chin */
const skull = () => melt(0.2, rod([0, -0.5, -0.1], [0, 0.52, -0.04], 0.72, 0.6), egg(0, 0.0, 0.34, 0.52, 0.5, 0.42), egg(0, -0.44, 0.46, 0.64, 0.3, 0.54)), // prettier-ignore
  BOW = curve([[-1, -0.6], [-0.65, 0.4], [0, 0.95], [0.6, 0.5], [1.05, -0.6], [0.5, -0.1], [0, 0.2], [-0.5, -0.1]], 3), // prettier-ignore
  GILL = curve([[0.1, 1], [0.7, 0.35], [0.72, -0.35], [0.05, -1], [0.22, -0.4], [0.24, 0.35]], 3);
/** where the blue ends: two soft scallops, one behind each eye, down to its middle, so that the white has blue to stand against */
const cap = (x, y, z) => {
  const a = abs(x);
  return y - 0.54 + 0.41 * max(0, 1 - (abs(a - 0.31) / 0.4) ** 2.6) + max(0, 0.1 - z) * 0.9;
};
/** what is drawn in here takes the colour of the coat it lies on, cut along the same line */
const onCoat = (s, draw) => {
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  s.tri = function (a, b, c, slot, flag, uv) {
    const P = [a, b, c].map((p, i) => ({ p, u: uv[i], d: cap(...p) }));
    for (const [e, colour] of [[1, S.fur], [-1, S.pale]]) {
      const q = P.flatMap((v, i) => {
        const w = P[(i + 1) % 3],
          t = v.d / (v.d - w.d);
        return [...(v.d * e >= 0 ? [v] : []), ...(v.d * w.d < 0 ? [{ p: mix(v.p, w.p, t), u: mix(v.u, w.u, t) }] : [])];
      });
      for (let i = 2; i < q.length; i++) Object.getPrototypeOf(s).tri.call(s, q[0].p, q[i - 1].p, q[i].p, colour, flag, [q[0].u, q[i - 1].u, q[i].u]);
    }
  };
  draw();
  delete s.tri;
};
/** rope of two strands, and what hangs on it */
const rope = (s, pts, r, loop, sides = 7) => s.tube(pts, (t, i) => r * (0.94 + 0.1 * (i % 2)), (i, j) => ((i + j) % 4 < 2 ? S.x1 : S.x3), sides, { loop, up: [0, 1, 0.01] }); // prettier-ignore
const float = (s, n) => s.lathe([[0, -0.3, S.x2], [0.12, -0.28, S.x2], [0.21, -0.12, S.white], [0.22, 0.05, S.x2], [0.13, 0.2, S.x2], [0.06, 0.24, S.mark], [0.055, 0.34, S.mark], [0, 0.35, S.mark]], n); // prettier-ignore
export const SARDINE = {
  head: {
    pupil: [0.43, 0.8, 1.9, 3],
    rest: [0, -0.02],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.9, -1.25, 1.2, -0.95, 1.05), h * (bare ? 0.95 : 1.1), S.pale, [S.fur, cap]);
      // its fin, combed back
      blade(s, [[0, 0.86, -0.3], [-0.16 * e, 1.22, -0.5], [-0.6 * e, 1.42, -0.6]], 0.26, S.fur, 0.4, [0, 0, 1], bare);
      blade(s, [[0, 0.62, -0.5], [-0.34 * e, 0.96, -0.66], [-0.82 * e, 1.02, -0.7]], 0.24, S.mark, 0.4, [0, 0, 1], bare);
      s.both(() => {
        // the lid of the gills: one cut
        s.decal(f, { way: [0.84, -0.16, 0.44], size: [0.16, 0.34], out: GILL, slot: S.mark, lift: 0.016, rings: 2 });
        if (bare) return;
        pleat(s, [[0.5, 0.62], [0.05, 0.8], [-0.4, 0.74]].map(([a, L]) => ray([0.62, -0.3 + a * 0.2, 0.02], [0.7 + cos(a) * L * 0.5, -0.24 + sin(a) * L * 0.6, 0.1], [0.66 + cos(a) * L, -0.28 + sin(a) * L, 0], 3, 0.8)), { a: S.fur, b: S.mark, rim: S.mark, web: 0.76, d: 0.03, pleat: 0.05 }); // prettier-ignore
      });
      blush(s, f, [0.5, -0.12, 0.8], [0.19, 0.09], { snout: true, spin: 0.1, on: S.pale });
      // a small smile on a chin that has stopped ships
      stroke(s, f, [[-0.2, -0.3], [-0.1, -0.36], [0.03, -0.37], [0.15, -0.32], [0.24, -0.22]].map(([x, y]) => [x * e, y]), 0.04, S.pupil, { out: 0.012, even: false }); // prettier-ignore
      if (bare) for (const [y, r] of [[0.16, 0.1], [-0.12, 0.09], [-0.38, 0.075]]) s.both(() => mark(s, f, [0.95, y, 0.0], [r * 0.9, r], 0, S.mark, { out: circle(1, 12), lift: 0.012, rings: 1 })); // prettier-ignore
      brows(s, f, [0.38, 0.78, 0.62], [0.17, 0.07], -0.12, S.pupil, { out: BOW, rings: 2 });
      onCoat(s, () => inkEyes(s, f, [0.36, 0.18, 0.9], [0.27, 0.35], bare ? {} : { n: 22 }));
      if (bare) return;
      // the rest of it did not fit in
      const p = smooth([[e * 0.2, -0.4, -0.7], [e * 0.62, 0.1, -0.98], [e * 0.98, 0.62, -0.9]], 3);
      s.tube(p, (t) => 0.42 - 0.28 * t, S.fur, 8);
      s.push(T().move(e * 0.98, 0.6, -0.9).turn('z', e * -0.4));
      for (const q of [-1, 1]) blade(s, [[0, -0.08, 0], [q * 0.22, 0.3, 0.02], [q * 0.62, 0.72, 0]], 0.2, S.mark, 0.4, [0, 0, 1], false);
      s.pop();
      // the collar of the oilskin, and the rope on it
      s.lathe([[0.7, -0.98, S.cD], [0.98, -0.95, S.c], [0.92, -0.62, S.cL], [0.84, -0.6, S.cD], [0.74, -0.9, S.cD]], 20);
      const n = 26;
      rope(s, Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [sin(a) * 0.96, -0.68 - 0.08 * cos(a), cos(a) * 0.94]; }), 0.09, true, 5); // prettier-ignore
      s.push(T().move(e * 0.42, -0.78, 1.02).turn('z', e * 0.35).turn('x', -0.2));
      float(s, 10);
      s.pop();
    },
  },
  seat: [0.054, 0.138, 0.3],
  hat: [0, 1.08, -0.04, 0.86, 0.06, 0],
  coat: ['#2f6fd0', '#e6f0f6', '#21388a', '#ff6f7d', '#ffffff', '#2a1838', '#e8c07c', '#ff5a36', '#b07c42'],
  factory: { a: '#ffbe2a', b: '#fff1d6', c: '#ffbe2a' },
  body: {
    size: 0.078,
    head: [0, 2.86, 0.06],
    armAt: [0.52, 1.92, 0.02],
    foreAt: [0.05, -0.42, 0],
    legAt: [0.06, 0.36, 0],
    body(s, h) {
      // a body like a mast, a little bent, silver in front and blue behind
      const f = bone([[0, 1.7, 0], [0.05, 1.14, 0.03], [0.06, 0.74, 0.02], [0, 0.3, -0.04]], [0.44, 0.42, 0.3, 0.14]);
      s.net(f, [-0.6, 0.05, -0.55, 0.65, 2.15, 0.6], h * 0.9, S.pale, [S.fur, (x, y, z) => max(-z + 0.02 + 0.1 * abs(x), 0.46 - y)]);
      // the oilskin: a bell, open below, straight as a sheet of paper
      const n = 22,
        rows = [[2.16, 0.44, 0.42], [1.98, 0.5, 0.46], [1.62, 0.66, 0.6], [1.2, 0.82, 0.74], [1.1, 0.85, 0.77]],
        at = ([y, rx, rz], i, k) => {
          const a = (i / n) * TAU;
          return [sin(a) * (rx - k), y - (y < 1.3 ? 0.14 * sin(a - 0.4) : 0), cos(a) * (rz - k)];
        };
      s.g++;
      for (let j = 0; j + 1 < rows.length; j++)
        for (let i = 0; i < n; i++) {
          s.quad(at(rows[j + 1], i, 0), at(rows[j + 1], i + 1, 0), at(rows[j], i + 1, 0), at(rows[j], i, 0), j === 3 ? S.cD : S.c);
          s.quad(at(rows[j + 1], i + 1, 0.06), at(rows[j + 1], i, 0.06), at(rows[j], i, 0.06), at(rows[j], i + 1, 0.06), S.cD);
        }
      const [lo, hi] = [rows[4], rows[0]];
      for (let i = 0; i < n; i++) s.quad(at(lo, i, 0.06), at(lo, i + 1, 0.06), at(lo, i + 1, 0), at(lo, i, 0), S.cD), s.quad(at(hi, i, 0), at(hi, i + 1, 0), at(hi, i + 1, 0.06), at(hi, i, 0.06), S.cL); // prettier-ignore
      // the flap over the buttons, and two of them
      const z = (y) => 0.46 + (1.98 - y) * 0.36;
      s.tube([[-0.1, 2.02, z(2.02)], [-0.12, 1.6, z(1.6)], [-0.14, 1.18, z(1.18)]], 0.12, S.cL, 6, { flat: 0.25, up: [0, 0, 1] });
      for (const y of [1.76, 1.42]) s.push(T().move(-0.12, y, z(y) + 0.04)), s.ball(0.055, 0.055, 0.03, S.mark, 9, 5), s.pop(); // prettier-ignore
      // the hood, that it never puts up
      s.push(T().move(0, 1.98, -0.4).turn('x', -0.5));
      s.ball(0.42, 0.22, 0.26, S.c, 14, 8);
      s.pop();
      // over one shoulder, round the other hip
      const m = 30,
        line = Array.from({ length: m }, (_, i) => {
          const a = (i / m) * TAU,
            y = 1.66 + 0.4 * sin(a),
            k = 1.98 - y;
          return [sin(a) * (0.5 + max(-0.06, k) * 0.42 + 0.06), y, cos(a) * (0.46 + max(-0.06, k) * 0.36 + 0.06)];
        });
      rope(s, line, 0.07, true);
      s.push(T().move(-0.56, 1.14, 0.56).turn('z', 0.16).scale(1.05));
      float(s, 14);
      s.pop();
    },
    arm: (s) => s.tube([[-0.1, 0.06, 0], [0.02, -0.12, 0], [0.05, -0.44, 0], [0.05, -0.52, 0]], (t, i) => [0.14, 0.2, 0.23, 0.23][i], (i) => (i > 1 ? S.cD : S.c), 11), // prettier-ignore
    fore(s) {
      s.tube([[0, 0.1, 0], [0, -0.22, 0]], 0.11, S.fur, 9);
      pleat(s, [[-0.6, 0.5], [-0.12, 0.68], [0.3, 0.7], [0.72, 0.56]].map(([a, L]) => ray([sin(a) * 0.12, -0.12, 0], [sin(a) * L * 0.5, -0.16 - cos(a) * L * 0.5, 0.05], [sin(a) * L, -0.14 - cos(a) * L, 0.06])), { a: S.fur, b: S.mark, rim: S.mark, web: 0.76, d: 0.035 }); // prettier-ignore
    },
    leg(s) {
      // the two halves of its tail, put out like a pair of good shoes
      blade(s, [[-0.12, 0.02, 0], [0.18, -0.12, 0.08], [0.52, -0.1, 0.2], [0.94, 0.2, 0.26]], 0.27, (i, j) => (j > 1 && j < 6 ? S.mark : S.fur), 0.42, [0, 0, 1]);
    },
    mouthAt: [0, -0.34, 0.92],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.34, 0.24, { way: [0, -0.34, 0.92], lift: 0.04, tongue: S.pink });
    },
  },
  own: {
    // chin first, one fin on its hip, and with the other it shows you how big it was
    idle: { roll: 0.1, lean: -0.07, tip: -0.12, twist: -0.18, turn: 0.22, nod: -0.1, aLz: 1.1, aLx: -0.4, fLz: 0.5, fLx: -0.5, aRz: 0.95, aRx: 0.1, fRz: -1.5, fRx: -0.3 }, // prettier-ignore
    happy: { aLz: 1.9, aRz: 1.9, fLz: 0.3, fRz: 0.3 },
    angry: { aLz: 0.8, aRz: 0.8, fLz: -1.3, fRz: -1.3, lean: 0.08, fat: 0.03 },
    attack: { aLz: 1.5, aRz: 1.5, aLx: 0.4, aRx: 0.4, twist: 0, turn: 0, lean: 0.4, nod: -0.34, up: 0.35, legL: 0.4, legR: 0.4 },
  },
};
