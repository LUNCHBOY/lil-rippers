// What the heads are drawn with: a line on a skin, a pair of eyes, a spot of colour. Used by heads.js and tour-heads.js
import { FLAG, curve, circle, smooth, slope } from './geo.js';
import { S } from './colours.js';
const { PI, sin, cos } = Math;
export const BOX = (x, y0, y1, z0, z1) => [-x, y0, z0, x, y1, z1];
/** thinner one way: f flattened along z round z0 */
export const thin =
  (f, k, z0 = 0) =>
  (x, y, z) =>
    f(x, y, z0 + (z - z0) * k) / (1 + (k - 1) * 0.5);
export const ROUND = circle(1, 22);
/** a drawn line on a skin, given from the front: points [x, y]. It is the smile of a shut mouth, and gone as soon as the mouth opens (skin.js): both at
 *  once are a heap of black lines. smile: false for every other line */
export function stroke(s, f, pts, w, slot, o = {}) {
  const line = smooth(
    pts.map(([x, y]) => [x, y, 0]),
    3,
  ).map(([x, y]) => {
    let z = o.z ?? 2.2,
      near = 9,
      at = z;
    for (let i = 0; i < 70; i++) {
      const d = f(x, y, z);
      if (d < near) (near = d), (at = z);
      if (d < 0.002) break;
      z -= d * 0.6;
    }
    if (near > 0.01) {
      // past the edge of the head: the nearest skin will do
      let p = [x, y, at];
      for (let i = 0; i < 12; i++) {
        const n = slope(f, p, 0.02),
          d = f(...p);
        p = p.map((v, q) => v - n[q] * d * 0.7);
      }
      return p;
    }
    return [x, y, z + (o.out ?? 0)];
  });
  s.tube(
    line,
    (t) => w * (o.even ? 1 : 0.35 + 0.65 * sin(PI * Math.min(1, Math.max(0, t * 0.94 + 0.03)))),
    slot,
    o.sides || 6,
    { flag: o.smile === false ? 0 : FLAG.smile },
  );
}
export const arc = (x0, y0, r, a, b, n = 9, ry = r) =>
  Array.from({ length: n }, (_, i) => {
    const q = a + ((b - a) * i) / (n - 1);
    return [x0 + cos(q) * r, y0 + sin(q) * ry];
  });
/** two eyes on a skin. way: where the one on their left is */
export function eyes(s, f, way, size, o = {}) {
  s.both((e) =>
    s.decal(f, {
      way,
      out: circle(1, o.n || 26),
      size: [size[0], size[1]],
      rings: 4,
      lift: 0.012,
      bulge: o.bulge ?? 0.09,
      spin: o.spin || 0,
      slot: e > 0 ? (o.lid ?? S.fur) : (o.lidR ?? o.lid ?? S.fur),
      flag: e > 0 ? FLAG.eye : FLAG.eyeR,
      from: o.from,
    }),
  );
}
export const leaf = curve([[-1, 0], [-0.4, 0.75], [0.5, 0.6], [1, 0], [0.5, -0.6], [-0.4, -0.75]], 4); // prettier-ignore
export const mark = (s, f, way, size, spin, slot, o = {}) =>
  s.decal(f, { way, size, spin, slot, out: o.out || leaf, lift: o.lift ?? 0.022, rings: 3, ...o });

export const DROP = curve([[0, 1], [0.8, 0.45], [0.7, -0.3], [0, -1], [-0.7, -0.3], [-0.8, 0.45]], 4); // prettier-ignore
export const TAPER = curve([[1, 0], [0.5, 0.8], [-0.3, 0.55], [-1, 0], [-0.3, -0.55], [0.5, -0.8]], 4); // prettier-ignore
