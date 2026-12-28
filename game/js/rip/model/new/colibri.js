// The colibri, drawn again in the people's style. It has been up for three days and it feels great. A sweatband, socks that slid down on the
// first lap, and a needle of a beak so long that it hangs to one side. Big shape: the needle, and wings that are three feathers and a blur.
// It also keeps what all the birds of this folder are made with: feather, loft, bill.
import { T, melt, egg, both, poly, unit } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { inkEyes, brows, BROWS, blush, blade, cut, bone } from '../ink.js';
const { sin, cos, PI, max, min, abs, hypot } = Math;
/** a feather: one half in the light, one in the shade. tip: [from where, 0..1, its colour] */
export const feather = (s, pts, r, fine, light = S.fur, dark = S.mark, { flat = 0.3, up = [0, 0, 1], tip } = {}) => {
  const n = (pts.length - 1) * (fine ? 4 : 3);
  return blade(s, pts, r, (i, j) => (tip && i >= n * tip[0] ? tip[1] : j < (fine ? 4 : 3) ? dark : light), flat, up, fine);
};
/** a skin over rings of points, each counterclockwise as seen from where the last one is, shut at both ends. slot(i, j): the colour of a field */
export const loft = (s, rings, slot) => {
  s.g++;
  const m = rings[0].length;
  for (let i = 0; i + 1 < rings.length; i++)
    for (let j = 0; j < m; j++) s.quad(rings[i][j], rings[i][(j + 1) % m], rings[i + 1][(j + 1) % m], rings[i + 1][j], slot(i, j));
  for (const [r, i] of [[rings[0], 0], [rings[rings.length - 1], rings.length - 2]]) // prettier-ignore
    for (let j = 1; j + 1 < m; j++) i ? s.tri(r[0], r[j], r[j + 1], slot(i, j)) : s.tri(r[0], r[j + 1], r[j], slot(i, j));
};
/** one half of a beak along +z. at(t): [x, y, z] of the middle of its cutting edge, wide(t): half its width, high(t): how far its back is from
 *  that edge. low: the lower half. top, side: its two colours, inside: what is seen when it opens. rise(t): how much the edge goes up outside */
export const bill = (s, n, { at, wide, high, low, top, side, inside = S.pupil, rise = () => 0, k = 0.6, m = 0.78, hollow = 0.02 }) => {
  const rings = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      [x, y, z] = at(t),
      w = max(0.004, wide(t)),
      h = max(0.006, high(t)),
      up = rise(t);
    return low
      ? [[x + w, y + up, z], [x, y - hollow, z], [x - w, y + up, z], [x - w * k, y - h * m, z], [x, y - h, z], [x + w * k, y - h * m, z]] // prettier-ignore
      : [[x + w, y + up, z], [x + w * k, y + h * m, z], [x, y + h, z], [x - w * k, y + h * m, z], [x - w, y + up, z], [x, y + hollow, z]]; // prettier-ignore
  });
  loft(s, rings, low ? (i, j) => (j < 2 ? inside : j === 2 || j === 5 ? side : top) : (i, j) => (j > 3 ? inside : j === 1 || j === 2 ? top : side)); // prettier-ignore
};
/** a band that lies on a head. at: its middle, up: which way it looks, r: half as thick, tall: how much taller than thick */
export const band = (s, f, at, up, r, tall, slot, n = 26) => {
  const u = unit(up),
    x = unit([u[1], -u[0], 0]),
    z = [x[1] * u[2] - x[2] * u[1], x[2] * u[0] - x[0] * u[2], x[0] * u[1] - x[1] * u[0]],
    ring = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * PI * 2,
        d = x.map((v, k) => v * cos(a) + z[k] * sin(a));
      let t = 1.8;
      for (let k = 0; k < 40; k++) t -= f(...at.map((v, q) => v + d[q] * t)) * 0.7;
      return at.map((v, q) => v + d[q] * t);
    });
  s.tube(ring, r, slot, 8, { loop: true, up: u, flat: tall });
};

const skull = () => melt(0.26, egg(0, 0.1, -0.02, 0.84, 0.78, 0.76), egg(0, -0.4, 0.02, 0.62, 0.42, 0.62));
const HINGE = [0, -0.14, 0.66];
/** the needle. It hangs a little, and to one side: e */
const needle = (e, low) => ({
  at: (t) => [e * 0.46 * t ** 2.2, -0.12 + 0.05 * (1 - t) ** 6 - 0.34 * t ** 2.1, 0.66 + (low ? 1.2 : 1.3) * t],
  wide: (t) => (low ? 0.115 : 0.175) * (1 - t) ** 0.8 + 0.022 * (1 - t ** 8),
  high: (t) => (low ? 0.07 : 0.16) * (1 - t) ** 0.8 + 0.022,
  low,
  top: low ? S.x1 : S.gold,
  side: S.x1,
  inside: low ? S.pink : S.pupil,
  hollow: 0.004,
});
const CHEEK = [[-1, 0.1, 0.1], [-0.4, 0.75, 0.3], [0.5, 0.6, 0.3], [1.15, 0.95], [0.95, -0.2, 0.2], [0.2, -0.85, 0.4], [-0.7, -0.6, 0.3]]; // prettier-ignore
export const COLIBRI = {
  head: {
    pupil: [0.52, 0.7, 1.9, 3],
    rest: [-0.06, -0.04],
    skull,
    draw(s, h, bare = false, open = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.05, -0.95, 1, -0.95, 0.9), h * (bare ? 0.95 : 1.08), S.fur, [S.x2, (x, y, z) => min(3 * (z + 0.05), -0.3 - y + 0.12 * abs(x))]); // prettier-ignore
      s.both(() => {
        // the throat runs out into two points, like a collar turned up
        feather(s, [[0.34, -0.5, 0.42], [0.78, -0.5, 0.26], [1.24, -0.24, -0.02]], 0.23, bare, S.x3, S.x2, { flat: 0.4 });
        if (bare) feather(s, [[0.3, -0.62, 0.38], [0.66, -0.76, 0.2], [0.98, -0.74, 0]], 0.18, bare, S.x3, S.x2, { flat: 0.4 });
        s.decal(f, { way: [0.62, -0.2, 0.66], size: [0.3, 0.17], out: cut(CHEEK, 0.3), slot: S.pale, lift: 0.014, rings: 3 });
      });
      // and in front into three more, one over the other: it catches the light with every one of them
      if (bare) for (const [x, w, L] of [[-0.24, 0.2, 0.3], [0.24, 0.2, 0.3], [0, 0.23, 0.46]]) feather(s, [[x * 0.8, -0.5, 0.42], [x * 1.1, -0.74, 0.5], [x * 1.2, -0.74 - L, 0.4]], w, bare, S.x3, S.x2, { flat: 0.34 }); // prettier-ignore
      // hair that slept standing up
      for (const [a, L, w] of [[0.95, 0.62, 0.13], [0.3, 0.92, 0.17], [-0.35, 0.7, 0.15], [-1.0, 0.44, 0.12]]) { // prettier-ignore
        const q = a * e;
        feather(s, [[-sin(q) * 0.08, 0.66, -0.34], [-sin(q) * L * 0.6, 0.66 + cos(q) * L * 0.62, -0.42], [-sin(q * 1.35) * L * 1.1, 0.66 + cos(q * 1.2) * L, -0.56]], w, bare, S.fur, S.mark, { flat: 0.45 }); // prettier-ignore
      }
      band(s, f, [0, 0.5, -0.06], [0, 0.9, -0.4], 0.07, 1.9, (i, j) => (j === 3 || j === 4 ? S.cD : S.c), bare ? 28 : 22);
      bill(s, bare ? 10 : 8, needle(e, false));
      if (!bare && !open) bill(s, 7, needle(e, true));
      blush(s, f, [0.68, -0.2, 0.66], [0.17, 0.09], { snout: true, spin: 0.2, on: S.pale });
      brows(s, f, [0.36, 0.52, 0.76], [0.15, 0.08], -0.34, S.mark, { rings: 2, out: BROWS.tuft });
      inkEyes(s, f, [0.4, 0.1, 0.82], [0.34, 0.345], bare ? {} : { n: 22 });
    },
  },
  seat: [0.054, 0.13, 0.36],
  hat: [0, 0.8, -0.02, 0.9, 0.08, 0],
  coat: ['#22b573', '#a9efb4', '#0c6e63', '#ff6f7d', '#ffffff', '#2a1838', '#ff9f2e', '#c4186f', '#ff5a9d'],
  factory: { a: '#e8447a', b: '#fff1d6', c: '#ffcf3f' },
  body: {
    size: 0.08,
    head: [0, 1.98, 0.08],
    armAt: [0.3, 1.36, -0.08],
    legAt: [0.15, 0.7, 0.04],
    tailAt: [0, 0.72, -0.24],
    // it never sits: its wings hum, whatever the rest of it is doing
    float: 0.3,
    hum: 0.3,
    body(s, h) {
      const f = melt(0.2, egg(0, 1.22, 0.02, 0.38, 0.4, 0.36), bone([[0, 1.0, 0], [0, 0.62, -0.14]], [0.32, 0.17]));
      s.net(f, [-0.55, 0.35, -0.5, 0.55, 1.75, 0.5], h * 0.85, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.26 - hypot(x * 1.1, (y - 1.0) * 0.55))]); // prettier-ignore
    },
    arm(s) {
      // one wing, and where it was a moment ago, and where it will be
      feather(s, [[0, 0.02, 0], [-0.3, -0.62, -0.05], [-0.62, -1.02, -0.02]], 0.2, true, S.pale, S.pale, { flat: 0.22 });
      feather(s, [[0, 0.04, 0.02], [-0.02, -0.8, 0.0], [-0.12, -1.42, 0.06]], 0.23, true, S.fur, S.fur, { flat: 0.22 });
      feather(s, [[0, 0.06, 0.05], [0.26, -0.86, 0.06], [0.44, -1.72, 0.14]], 0.25, true, S.mark, S.mark, { flat: 0.22 });
    },
    leg(s, h) {
      s.tube([[0, 0.1, 0], [0, -0.12, 0.02], [0, -0.34, 0.03]], 0.05, S.x1, 7); // prettier-ignore
      // a sock that gave up on the first lap
      s.lathe([[0.05, -0.38, S.cD], [0.13, -0.36, S.c], [0.15, -0.28, S.cD], [0.125, -0.25, S.c], [0.16, -0.17, S.cream], [0.14, -0.1, S.cD], [0.06, -0.1, S.cD]], 12); // prettier-ignore
      s.net(both(0.03, egg(0.01, -0.42, 0.12, 0.13, 0.11, 0.24), (x, y) => -0.5 - y), [-0.25, -0.6, -0.2, 0.25, -0.25, 0.42], h * 0.75, S.c); // prettier-ignore
    },
    tail(s) {
      feather(s, [[0, 0.06, 0.06], [-0.16, -0.26, -0.18], [-0.36, -0.66, -0.3]], 0.13, true);
      feather(s, [[0, 0.06, 0.06], [0.16, -0.26, -0.18], [0.36, -0.66, -0.3]], 0.13, true);
      feather(s, [[0, 0.06, 0.08], [0.0, -0.24, -0.12], [0.0, -0.52, -0.2]], 0.12, true, S.x3, S.x2);
    },
    /** what drops is the lower half of the needle */
    jaw: 0.34,
    mouthAt: HINGE,
    mouth(s, h) {
      s.push(T().move(...HINGE.map((v) => -v)));
      bill(s, 8, needle(h > 0.1 ? -1 : 1, true)); // in the toy all that is on one side is on the other
      s.pop();
    },
  },
  own: {
    // on the spot, on the spot, on the spot: one wing up, one down, knees already in the next minute
    idle: { up: 0.05, roll: -0.16, lean: 0.06, tip: 0.24, turn: 0.16, twist: -0.1, nod: -0.04, aLz: 1.95, aRz: 1.5, aLx: 0.1, aRx: 0.15, fLx: 0, fRx: 0, fRz: 0, legL: -0.75, legR: 0.5, tail: 0.3 }, // prettier-ignore
    happy: { aLz: 2.3, aRz: 2.3, up: 0.2 },
    angry: { aLz: 1.5, aRz: 1.5, aLx: 0.5, aRx: 0.5, lean: 0.24, nod: -0.16 },
    attack: { aLz: 1.9, aRz: 1.9, aLx: 0.35, aRx: 0.35, lean: 0.6, nod: -0.5, twist: 0, turn: 0, up: 0.3, ahead: 0.6, legL: 0.6, legR: 0.8 }, // prettier-ignore
  },
};
