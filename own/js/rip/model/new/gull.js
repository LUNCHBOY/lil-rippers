// The bluebird, drawn again in the people's style. It has just landed: the wind is still in its crest and in its wings, and both blow the same
// way. Big shape: three feathers of a crest, cut out of paper, and a round belly it is proud of.
import { T, melt, egg, both, poly, circle } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { hypot, abs, sin, PI, max, min } = Math;
const skull = () => melt(0.3, egg(0, 0.12, -0.04, 0.82, 0.76, 0.76), egg(0, -0.3, 0.02, 0.92, 0.5, 0.76));
/** a sheet through rows of points, seen from outside. slot(i, j): the colour of a field */
const sheet = (s, rows, slot, back = false) => {
  s.g++;
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j + 1 < rows[i].length; j++) {
      const q = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]];
      s.quad(...(back ? q.reverse() : q), slot(i, j));
    }
};
/** a feather: one half in the light, one in the shade, and the quill is the straight line between them */
const feather = (s, pts, r, fine, light = S.fur, dark = S.mark, flat = 0.3, side = 0) =>
  blade(s, pts, r, (i, j) => (j < (fine ? 4 : 3) ? dark : light), flat, [side, 0, 1], fine);
/** a beak that laughs: a bright back, a deeper side, and corners that go up. low: the lower half. It is open even when it says nothing.
 *  toy: seen from above, where only a wide laugh can be read: the upper half is shorter and lifted, the lower one hangs further down */
const HINGE = [0, -0.17, 0.73],
  EDGE = (t) => -0.09 - 0.24 * sin(min(1, t * 1.2) * PI * 0.5);
function beak(s, n, low, toy) {
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      z = low ? 0.71 + 0.53 * t : 0.56 + (toy ? 0.52 : 0.62) * t, // the lower one begins at the hinge, or its root comes out of the face when it drops,
      w = (low ? 0.28 : 0.38) * (1 - t ** 1.8) + (i < n ? 0.012 : 0.002),
      e = EDGE(low ? 0.24 + t * 0.62 : t),
      top = 0.03 - 0.33 * t ** 2.1,
      side = i < n ? top - (top - e) * 0.22 : e + 0.001,
      d = 0.17 * (1 - t * 0.75);
    return low
      ? [[-w, e, z], [-w * 0.62, e - d * 0.75, z - 0.02], [0, e - d, z - 0.03], [w * 0.62, e - d * 0.75, z - 0.02], [w, e, z]] // prettier-ignore
      : [[w, e, z], [w * 0.58, side, z], [0, max(top, e + (i < n ? 0.02 : 0.002)), z], [-w * 0.58, side, z], [-w, e, z]]; // prettier-ignore
  });
  s.push(T().move(...HINGE).turn('x', low ? (toy ? 0.46 : 0.42) : toy ? -0.36 : -0.1).move(0, -HINGE[1], -HINGE[2])); // prettier-ignore
  sheet(s, rows, (i, j) => (low ? S.x3 : j === 1 || j === 2 ? S.x1 : S.x3));
  // inside it is dark, with a rim all round the lower half, and the tongue lies on it
  const k = low ? 0.8 : 0.94;
  sheet(s, rows.map(([[w, e, z]], i) => ((w = abs(w)), [[-w, e, z], [-w * k, e, z], [0, e + (low ? -0.04 : 0.03) * (1 - i / n), z], [w * k, e, z], [w, e, z]].map(([x, y, v]) => [low ? -x : x, y, v]))), (i, j) => (j === 0 || j === 3 || (low && i === n - 1) ? S.x3 : S.pupil)); // prettier-ignore
  if (low) {
    s.push(T().move(0, -0.28, 0.88).turn('x', 0.16));
    s.ball(0.17, 0.06, 0.21, S.pink, 10, 6);
    s.pop();
  }
  s.pop();
}
/** the pale mask: two rounds that lean outwards and up, and the blue comes down between them to a point */
const mask = (x, y, z) => {
  const X = abs(x) - 0.47,
    Y = y - 0.13,
    a = 0.5 - hypot(X * 1.1 + Y * 0.1, (Y - X * 0.2) * 0.84),
    b = 0.34 - hypot(x * 0.6, (y + 0.36) * 1.15),
    k = max(0, 0.14 - abs(a - b));
  return max(a, b) + (k * k) / 0.56 - max(0, 0.25 - z) * 2;
};
/** a brow of two torn feathers, that fall outwards */
const TORN = poly([[-1, -0.1, 0.15], [-0.85, 0.75, 0.2], [-0.1, 0.95, 0.3], [1.15, 0.3], [0.4, 0.05, 0.08], [0.85, -0.75], [-0.1, -0.35, 0.3]]); // prettier-ignore
export const GULL = {
  head: {
    pupil: [0.47, 0.68, 1.9, 3],
    rest: [0.02, -0.1],
    skull,
    draw(s, h, bare = false, open = false) {
      const f = skull();
      s.net(f, BOX(1.1, -0.95, 1.05, -0.95, 0.95), h * (bare ? 0.9 : 1), S.fur, [S.pale, mask]);
      // the crest: rooted behind the top, so a hat has its place in front of it. All of it blows to one side
      const crest = ([a, ...b], w, side) => {
        const k = bare ? 0.76 : 0.68;
        feather(s, [a, ...b.map((p) => p.map((v, i) => a[i] + (v - a[i]) * k))], w, bare, S.fur, S.mark, 0.38, side);
      };
      crest([[-0.3, 0.5, -0.36], [-0.44, 0.98, -0.42], [-0.32, 1.34, -0.54], [0.0, 1.6, -0.66]], 0.22, -0.3);
      crest([[0.02, 0.56, -0.3], [0.04, 1.12, -0.34], [0.34, 1.57, -0.48], [0.92, 1.78, -0.6]], 0.27, 0.1);
      crest([[0.32, 0.5, -0.36], [0.6, 0.88, -0.42], [0.98, 1.09, -0.54], [1.5, 1.16, -0.62]], 0.22, 0.15);
      s.both(() => {
        // a ruff of two feathers on each cheek, swept up: it is in a good mood down to the last of them
        if (bare) feather(s, [[0.58, -0.44, 0.06], [0.94, -0.46, -0.02], [1.22, -0.24, -0.14]], 0.19, bare, S.mark, S.fur, 0.5);
        feather(s, [[0.62, -0.18, 0.04], [0.98, -0.12, -0.06], [1.22, 0.18, -0.2]], 0.2, bare, S.mark, S.fur, 0.5);
      });
      beak(s, 5, false, !bare);
      s.push(T().move(0, -0.25, 0.72));
      s.ball(0.27, 0.18, 0.2, S.pupil, 10, 6); // down its throat
      s.pop();
      if (!bare && !open) beak(s, 4, true, true);
      blush(s, f, [0.72, -0.28, 0.68], [0.22, 0.12], { snout: true, spin: 0.16, on: S.pale });
      // two torn feathers for brows, in the blue of its shade, on the pale of the mask
      brows(s, f, [0.48, 0.74, 0.7], [0.17, 0.095], -0.04, S.mark, { rings: 2, out: TORN });
      inkEyes(s, f, [0.49, 0.13, 0.78], [0.29, 0.33], bare ? { lid: S.pale } : { n: 22, lid: S.pale });
    },
  },
  seat: [0.054, 0.13, 0.38],
  hat: [0, 0.8, 0.02, 0.92, 0.04, 0],
  coat: ['#3d86ee', '#ffe0ba', '#2850b4', '#ff6f7d', '#ffffff', '#2a1838', '#ffc23e', '#f58a4e', '#f5921f'],
  factory: { a: '#f2552c', b: '#fff1d6', c: '#ffd56b' },
  body: {
    size: 0.068,
    head: [0, 3.02, 0.08],
    armAt: [0.47, 2.1, 0.02],
    foreAt: [0.04, -0.46, 0],
    legAt: [0.22, 1.22, 0],
    tailAt: [0, 1.42, -0.4],
    body(s, h) {
      s.push(T().move(0, 0.26, 0));
      const f = melt(0.26, egg(0, 1.24, 0.06, 0.66, 0.56, 0.62), egg(0, 1.78, 0.02, 0.4, 0.42, 0.36));
      s.net(f, [-0.8, 0.6, -0.7, 0.8, 2.3, 0.85], h * 0.9, S.fur, [S.x2, (x, y, z) => 0.7 - hypot(x * 1.18, (y - 1.58) * 0.86) - max(0, 0.22 - z) * 2]); // prettier-ignore
      // the pale round of its tummy, as it always had
      s.decal(f, { from: [0, 1.24, 0.06], way: [0, -0.26, 1], out: circle(1, 22), size: [0.38, 0.29], rings: 3, lift: 0.014, slot: S.pale });
      s.pop();
    },
    arm(s, h) {
      s.net(bone([[-0.04, 0.06, 0], [0.03, -0.24, 0], [0.04, -0.5, 0]], [0.2, 0.2, 0.15]), [-0.4, -0.75, -0.35, 0.4, 0.35, 0.35], h * 0.85, S.fur); // prettier-ignore
      // one row of long feathers under it, in the blue of its shade
      feather(s, [[0.04, -0.1, -0.06], [0.24, -0.34, -0.1], [0.36, -0.66, -0.1]], 0.17, true, S.mark, S.mark);
    },
    fore(s, h) {
      s.net(bone([[0, 0.02, 0], [0, -0.26, 0.01]], [0.11, 0.15]), [-0.3, -0.5, -0.3, 0.3, 0.2, 0.3], h * 0.8, S.fur);
      // the wing ends in three feathers
      feather(s, [[0.06, -0.1, -0.02], [0.2, -0.38, 0.0], [0.3, -0.68, 0.04]], 0.17, true);
      feather(s, [[0.0, -0.1, 0.03], [0.05, -0.5, 0.04], [0.02, -0.86, 0.08]], 0.2, true);
      feather(s, [[-0.06, -0.1, 0.05], [-0.13, -0.36, 0.06], [-0.24, -0.6, 0.1]], 0.16, true);
    },
    leg(s, h) {
      s.net(bone([[0, 0.02, 0], [0.01, -0.22, 0.02]], [0.22, 0.12]), [-0.35, -0.4, -0.35, 0.35, 0.35, 0.35], h * 0.9, S.fur);
      s.tube([[0.01, -0.18, 0.02], [0.02, -0.6, 0.06], [0.02, -1.12, 0]], 0.075, S.x1, 8); // prettier-ignore
      // three long toes and one behind: they are what holds it when the wind comes back
      for (const [x, z] of [[-0.24, 0.36], [0.03, 0.46], [0.3, 0.34], [0.0, -0.24]]) s.tube([[0.02, -1.1, 0], [x * 0.6, -1.1, z * 0.6], [x, -1.15, z]], (t) => 0.1 - 0.02 * t, S.x1, 7); // prettier-ignore
    },
    tail(s) {
      feather(s, [[0, 0.1, 0.1], [-0.1, -0.12, -0.3], [-0.24, -0.2, -0.76]], 0.18, true, S.mark, S.mark);
      feather(s, [[0, 0.1, 0.1], [0.14, -0.1, -0.32], [0.36, -0.12, -0.8]], 0.18, true, S.mark, S.mark);
    },
    /** its mouth is the lower half of the beak, which drops: this far (radians), as it is open already when it rests */
    jaw: 0.3,
    mouthAt: HINGE,
    mouth(s, h) {
      s.push(T().move(0, -HINGE[1], -HINGE[2]));
      beak(s, 6, true, h > 0.1); // the toy asks for a coarser one
      s.pop();
    },
  },
  own: {
    // just landed: leans into the wind, one wing on its hip, the other still a little open, chin up
    idle: { up: 0.021, roll: 0.07, tip: -0.2, twist: -0.14, turn: 0.2, nod: -0.1, aLz: 0.6, aLx: 0.15, fLz: 0.3, fLx: -0.3, aRz: 0.95, aRx: -0.3, fRz: -1.6, fRx: -0.85, legL: -0.14, legR: 0.02 }, // prettier-ignore
    happy: { aLz: 2.3, aRz: 2.3, fLz: 0.2, fRz: 0.2 },
    angry: { aLz: 0.75, aRz: 0.75, aLx: 0.5, aRx: 0.5, lean: 0.24, nod: -0.1, mouth: 0.4 },
    attack: { aLz: 2.0, aRz: 2.0, aLx: 0.55, aRx: 0.55, fLx: 0, fRx: 0, lean: 0.45, nod: -0.42, twist: 0, turn: 0, up: 0.4, legL: -0.5, legR: -0.7 }, // prettier-ignore
  },
};
