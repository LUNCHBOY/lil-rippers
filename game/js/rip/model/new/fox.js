// The fox of the alley, drawn again in the people's style. It is the evening before the feast, and it is the only one who knows the way home. Big
// shape: a face like a kite, two ears dipped in ink, and a tail larger than all the rest, with the lantern on the end of it. Its chest is as pale as the tip of its tail.
import { T, melt, egg, twin, both, rod, smooth, cross, dot, unit } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { lantern } from '../boss-heads.js';
import { inkEyes, brows, blush, blade, bone, cut } from '../ink.js';
const { sin, cos, abs, max, min, PI } = Math;
const skull = () =>
    melt(0.2, egg(0, 0.13, -0.08, 0.76, 0.62, 0.64), twin(rod([0.34, -0.08, 0.1], [0.92, -0.14, 0.0], 0.38, 0.14)), rod([0, -0.04, 0.42], [0, -0.27, 1.16], 0.36, 0.115)), // prettier-ignore
  /** cream comes up from the chin and runs out into the cheeks. Down the nose it stays red */
  cream = (x, y, z) => min(3 * (z + 0.1), 0.52 * abs(x) - 0.2 - y - 0.2 * max(0, z - 0.6));
/** a fine high arch, thick in the middle */
const ARCH = cut([[-1, -0.7, 0.1], [-0.7, 0.45, 0.3], [0, 1, 0.5], [0.75, 0.35, 0.3], [1.1, -0.8], [0.6, -0.15, 0.2], [0, 0.2, 0.3], [-0.6, -0.25, 0.2]], 0.3); // prettier-ignore
/** a tail in two colours, and where they meet it is torn into teeth. at: the ring of the border, deep: how long the teeth are. sides: an even number */
export function torn(s, line, r, [slot, tip], at, sides, { flat = 1, deep = 0.14 } = {}) {
  s.g++;
  const n = line.length;
  let u = [0, 0, 1];
  const rings = line.map((p, i) => {
    const d = (a, b) => unit(a.map((v, q) => v - b[q])),
      w = d(line[min(n - 1, i + 1)], line[max(0, i - 1)]);
    u = unit(u.map((v, q) => v - w[q] * dot(u, w)));
    const v = cross(w, u),
      k = r(i / (n - 1));
    return Array.from({ length: sides }, (_, j) => {
      const a = (j / sides) * PI * 2,
        go = i === at ? (j % 2 ? deep : -deep) : 0;
      return p.map((c, q) => c + u[q] * cos(a) * k * flat + v[q] * sin(a) * k + w[q] * go);
    });
  });
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sides; j++) s.quad(rings[i][j], rings[i][(j + 1) % sides], rings[i + 1][(j + 1) % sides], rings[i + 1][j], i < at ? slot : tip); // prettier-ignore
  for (let j = 0; j < sides; j++) s.tri(line[n - 1], rings[n - 1][j], rings[n - 1][(j + 1) % sides], tip);
}
/** a tail like a flame: thin at the root, then all of it at once, and a tip torn out of cream paper */
const brush = (s, line, r, sides) => torn(s, line, (t) => 0.06 + r * sin(PI * min(1, 0.04 + t ** 1.15 * 0.96)) ** 0.8 * (0.62 + 0.5 * t), [S.fur, S.pale], Math.round(line.length * 0.66), sides, { flat: 0.8, deep: 0.17 }); // prettier-ignore
const light = (s, at, k) => {
  s.tube([at, [at[0] + 0.01, at[1] - 0.34 * k, at[2] + 0.02]], 0.028, S.x3, 5);
  s.push(T().move(at[0] + 0.01, at[1] - 0.66 * k, at[2] + 0.02).turn('z', 0.07)); // prettier-ignore
  lantern(s, k);
  s.pop();
};
export const FOX = {
  head: {
    pupil: [0.43, 0.76, 1.9, 2],
    rest: [0, -0.08],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.15, -0.75, 0.9, -0.85, 1.35), h * (bare ? 0.92 : 1), S.fur, [S.pale, cream]);
      s.both((q) => {
        // ears: straight outside, round inside, the last third in ink. One of them turns to hear better
        const t = q === e ? 0.12 : 0;
        blade(s, [[0.36, 0.22, -0.1], [0.58, 0.74, -0.08], [0.8 + t, 1.28, -0.12], [0.86 + t * 2, 1.78, -0.2]], 0.36, (i) => (i > (bare ? 8 : 6) ? S.mark : S.fur), 0.3, [0, 0, 1], bare); // prettier-ignore
        blade(s, [[0.5, 0.5, 0.04], [0.64, 0.82, 0.05], [0.79 + t, 1.22, -0.02]], 0.19, S.pale, 0.2, [0, 0, 1], bare);
        // one cheek is one sheet of paper, swept back
        blade(s, [[0.5, -0.12, 0.12], [1.04, -0.16, 0.0], [1.52, 0.08, -0.2]], 0.36, S.pale, 0.4, [0, 0, 1], bare); // prettier-ignore
      });
      s.push(T().move(0, -0.22, 1.27).turn('x', -0.2));
      s.ball(0.115, 0.085, 0.085, S.pupil, 12, 7);
      s.pop();
      blush(s, f, [0.72, -0.12, 0.5], [0.2, 0.1], { snout: true, spin: 0.2, on: S.pale });
      // one long line, all the way along the snout, and up on both sides: it is glad you came
      stroke(s, f, [[-0.47, -0.15], [-0.42, -0.25], [-0.32, -0.34], [-0.16, -0.4], [0, -0.41], [0.16, -0.4], [0.32, -0.34], [0.42, -0.25], [0.47, -0.15]], 0.04, S.mark); // prettier-ignore
      brows(s, f, [0.36, 0.66, 0.7], [0.21, 0.09], -0.24, S.mark, { out: ARCH, rings: 2 });
      inkEyes(s, f, [0.37, 0.14, 0.82], [0.225, 0.3], { spin: 0.02, n: bare ? 28 : 22 });
      if (bare) return;
      // its shoulders, and the pale chest between them
      s.net(egg(0, -0.95, -0.04, 0.94, 0.44, 0.86), BOX(1.05, -1.2, -0.4, -1, 0.95), h * 1.2, S.fur, [S.pale, (x, y, z) => min(z * 2, 0.34 - abs(x))]);
      s.push(T().scale(e, 1, 1));
      brush(s, smooth([[-0.1, -0.35, -0.72], [0.66, -0.25, -1.0], [1.3, 0.2, -0.94], [1.4, 0.86, -0.78], [1.56, 1.42, -0.56], [2.04, 1.76, -0.36]], 4), 0.44, 10); // prettier-ignore
      light(s, [1.96, 1.68, -0.38], 1);
      s.pop();
    },
  },
  seat: [0.053, 0.128, 0.36],
  coat: ['#e2592a', '#fff1d6', '#4c2742', '#ff6f7d', '#ffffff', '#2a1838', '#ffd873', '#ef3f33', '#33224a'],
  factory: { a: '#ffe2a4', b: '#e03a2c', c: '#3a3f9c' },
  body: {
    size: 0.073,
    head: [0, 2.62, 0.08],
    armAt: [0.39, 1.86, 0.02],
    foreAt: [0.02, -0.5, 0],
    legAt: [0.21, 1.06, 0],
    tailAt: [0, 1.1, -0.26],
    body(s, h) {
      const f = melt(0.28, egg(0, 1.18, -0.03, 0.47, 0.46, 0.4), egg(0, 1.72, 0.04, 0.4, 0.48, 0.35));
      // the pale of its chest, broad under the chin, runs down to one point. Its edge is torn like the tip of the tail
      const edge = (y) => 0.05 * abs((((y * 3.4) % 1) + 1) % 1 - 0.5) * 2;
      s.net(f, [-0.65, 0.6, -0.6, 0.65, 2.35, 0.6], h * 0.85, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.4 * min(1, max(0, y - 0.92) * 1.15) ** 0.85 - 0.03 + edge(y) - abs(x))]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[-0.02, 0.02, 0], [0.02, -0.5, 0]], [0.17, 0.105]), [-0.35, -0.7, -0.35, 0.3, 0.3, 0.35], h * 0.8, S.fur), // prettier-ignore
    // the ink of its paws runs up the outside of the arm
    fore(s, h) {
      s.net(melt(0.05, bone([[0, 0, 0], [0, -0.36, 0.02]], [0.105, 0.12]), egg(0, -0.44, 0.03, 0.18, 0.17, 0.155), rod([0.02, -0.5, 0.03], [0.06, -0.7, 0.05], 0.12, 0.08), rod([0, -0.42, 0.05], [-0.14, -0.52, 0.16], 0.09, 0.065)), [-0.35, -0.85, -0.3, 0.35, 0.2, 0.35], h * 0.72, S.mark, [S.fur, (x, y, z) => y + 0.17 - 1.5 * (x + z)]); // prettier-ignore
    },
    leg(s, h) {
      s.net(melt(0.07, bone([[0, 0, 0], [0.05, -0.42, 0.06], [0.03, -0.9, -0.03]], [0.25, 0.135, 0.09]), both(0.03, melt(0.08, egg(0.02, -0.9, 0.04, 0.18, 0.2, 0.21), rod([0.03, -0.9, 0.1], [0.06, -0.91, 0.36], 0.21, 0.16)), (x, y) => -1.05 - y)), [-0.4, -1.12, -0.4, 0.4, 0.35, 0.6], h * 0.75, S.fur, [S.mark, (x, y, z) => -0.3 - y - 1.9 * abs(x - 0.04) + 0.5 * z]); // prettier-ignore
    },
    tail(s) {
      const p = smooth([[0, 0, 0.1], [0.4, -0.4, -0.34], [1.16, -0.42, -0.56], [1.78, 0.1, -0.56], [1.78, 0.84, -0.46], [1.96, 1.46, -0.36], [2.5, 1.72, -0.26]], 4); // prettier-ignore
      brush(s, p, 0.56, 12);
      light(s, [2.42, 1.7, -0.27], 1.1);
    },
    mouthAt: [0, -0.4, 0.96],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.22, 0.2, { from: [0, -0.1, 0.6], way: [0, -0.4, 0.4], lift: 0.06, tongue: S.pink });
    },
  },
  own: {
    // one paw at the chin, the other behind its back: it knows something, and it will tell you, but not yet
    idle: { roll: -0.08, lean: -0.03, twist: 0.1, turn: 0.1, tip: 0.17, nod: 0.04, aLz: 0.55, aLx: 0.5, fLz: -1.2, fLx: 0.1, aRz: 0.32, aRx: -0.75, fRz: -0.55, fRx: -1.75, legL: -0.06, legR: 0.08 }, // prettier-ignore
    happy: { aLz: 1.2, aRz: 1.2, fLz: 0.45, fRz: 0.45 },
    attack: { aRx: -1.7, aRz: 0.5, aLx: -0.5, aLz: 1.1, lean: 0.36, nod: -0.3, up: 0.3 },
  },
};
