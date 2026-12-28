// The little blue hippo from the museum, drawn again in the people's style. Four thousand years old, and somebody dusts it every morning. All of it
// is one calm piece, as it came out of the oven: round, smooth, feet together. The river it stood in is painted on it with a wide brush, and its
// eyes are drawn as they drew eyes there, with a line that runs out to the temples. It wears a broad collar. Big shape: the smallest of them all,
// a pebble with two ears. The flower was picked this morning.
import { T, melt, egg, both, twin, poly, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { bloom } from '../met-heads.js';
import { inkEyes, brows, blush, bone } from '../ink.js';
import { sheet } from './sealion.js';
const { min, max, abs, sin, cos, PI, hypot } = Math;
const skull = () => melt(0.34, egg(0, 0.26, -0.1, 0.76, 0.6, 0.64), egg(0, -0.3, 0.32, 0.88, 0.48, 0.62)),
  trunk = () => melt(0.3, egg(0, 0.72, 0, 0.62, 0.58, 0.56), egg(0, 1.24, 0, 0.44, 0.4, 0.4));
const FROM = [0, -0.3, 0.3];
/** one petal, in one stroke of the brush */
const PETAL = curve([[0, 1], [0.62, 0.3], [0.5, -0.5], [0, -1], [-0.5, -0.5], [-0.62, 0.3]], 3);
/** a lotus as they painted it: three petals, two leaves under them, a stem. k: how large */
const lotus = (s, f, from, way, k, o = {}) => {
  for (const [x, y, a, l, w] of [[0, 0.5, 0, 0.5, 0.24], [-0.36, 0.38, 0.62, 0.46, 0.2], [0.36, 0.38, -0.62, 0.46, 0.2], [-0.6, 0.06, 1.25, 0.4, 0.15], [0.6, 0.06, -1.25, 0.4, 0.15]]) // prettier-ignore
    s.decal(f, { from: [from[0] + x * k, from[1] + y * k, from[2]], way, out: PETAL, size: [w * k, l * k], spin: a, slot: S.x1, lift: 0.014, rings: 2, wrap: true, ...o });
};
/** the painted line from the outer corner of the eye to the temple: broad where it leaves the eye */
const TAIL = poly([[-1, 0.9, 0.1], [-0.1, 0.5, 0.5], [1, 0.75], [-0.1, -0.45, 0.5], [-1, -0.9, 0.1]]);
/** a long brow, one line, drawn with a ruler that was a little round */
const BROW = curve([[-1, -0.4], [-0.9, 0.5], [-0.1, 0.8], [1, 0.1], [0.96, -0.35], [0, 0.0]], 3);
export const FAIENCE = {
  head: {
    pupil: [0.47, 0.74, 2.1, 3],
    rest: [0.1, -0.08],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.05, -0.9, 0.98, -0.85, 1.1), h * (bare ? 1 : 1.12), S.fur);
      const at = [0.4, 0.26, 0.7];
      s.both(() => {
        // two knobs, pressed on with a thumb
        s.push(T().move(0.52, 0.74, -0.2).turn('z', -0.6).turn('x', PI / 2));
        s.plate(curve([[-0.15, -0.08], [-0.18, 0.14], [0, 0.28], [0.18, 0.14], [0.15, -0.08]], 3), { y0: -0.08, y1: 0.06, b: 0.04, bl: 0.03, top: S.fur, side: S.fur }); // prettier-ignore
        s.plate(curve([[-0.08, -0.02], [-0.09, 0.12], [0, 0.19], [0.09, 0.12], [0.08, -0.02]], 3), { y0: 0, y1: 0.08, b: 0, top: S.x1, side: S.x1 }); // prettier-ignore
        s.pop();
        s.decal(f, { way: [0.7, 0.39, 0.46], out: TAIL, size: [0.2, 0.075], spin: 0.06, slot: S.x1, lift: bare ? 0.014 : 0.026, rings: 3, wrap: true }); // prettier-ignore
      });
      // the glaze: one drawn light, where the lamp of the museum is
      s.decal(f, { way: [-0.62, 0.74, 0.3], out: curve([[-1, -0.2], [-0.4, 0.75], [0.6, 0.8], [1, 0.3], [0.3, 0.1], [-0.4, -0.55]], 3), size: [0.3, 0.15], spin: 0.5, slot: S.pale, lift: 0.012, rings: 2 }); // prettier-ignore
      lotus(s, f, [0, 0.36, -0.02], [0, 0.9, 0.62], 0.44);
      blush(s, f, [0.66, 0.16, 0.6], [0.2, 0.1], { from: FROM, snout: true, spin: 0.05 });
      // it smiles as it always has
      stroke(s, f, [[-0.4, -0.3], [-0.3, -0.42], [-0.12, -0.49], [0.12, -0.49], [0.3, -0.42], [0.4, -0.3]], 0.036, S.x1);
      brows(s, f, [0.42, 0.62, 0.56], [0.22, 0.07], -0.34, S.x1, { out: BROW, rings: 2 });
      inkEyes(s, f, at, [0.27, 0.27], bare ? {} : { n: 22 });
      s.push(T().scale(e, 1, 1).move(0.74, 0.56, 0.06).turn('z', -0.8).turn('x', 0.4).scale(1.05));
      bloom(s);
      s.pop();
      if (!bare) collar(s, (x, y, z) => egg(0, -0.8, 0, 0.98, 0.3, 0.94)(x, y, z), true);
    },
  },
  seat: [0.053, 0.135, 0.34],
  hat: [0, 0.82, -0.14, 0.85, 0.14, 0],
  coat: ['#22aed0', '#9be8ee', '#1b6f9e', '#ff7f97', '#ffffff', '#2a1838', '#173f7d', '#ff8fb8', '#ffd34e'],
  factory: { a: '#1f9c94', b: '#fff1d6', c: '#ff7a59' },
  body: {
    size: 0.084,
    head: [0, 2.02, 0.04],
    armAt: [0.42, 1.24, 0.06],
    foreAt: [0.0, -0.26, 0],
    legAt: [0.27, 0.42, 0.04],
    tailAt: [0, 0.6, -0.5],
    body(s, h) {
      const f = trunk();
      s.net(f, [-0.8, 0.1, -0.7, 0.8, 1.7, 0.7], h * 1.0, S.fur);
      lotus(s, f, [0, 0.64, 0], [0, 0, 1], 0.56);
      for (const e of [-1, 1]) lotus(s, f, [0, 0.6, 0], [e * 0.9, 0, -0.42], 0.5);
      collar(s, f);
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.0, -0.26, 0]], [0.17, 0.15]), [-0.35, -0.5, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.24, 0.02]], [0.15, 0.16]), [-0.3, -0.5, -0.3, 0.3, 0.25, 0.3], h * 0.85, S.fur);
    },
    leg(s, h) {
      s.net(both(0.04, melt(0.1, rod2(0.24, 0.2), egg(0, -0.32, 0.06, 0.24, 0.16, 0.26)), (x, y) => -0.42 - y), [-0.4, -0.55, -0.4, 0.4, 0.4, 0.45], h, S.fur);
    },
    mouthAt: [0, -0.42, 0.98],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.46, 0.24, { from: FROM, way: [0, -0.14, 0.6], lift: 0.035, tongue: S.pink });
    },
  },
  own: {
    // as on its shelf. Only the head is a little on one side: did you see that? It moved
    idle: { roll: 0, tip: 0.14, turn: 0.1, nod: 0, aLz: 0.3, aRz: 0.3, aLx: -0.35, aRx: -0.35, fLz: -0.7, fRz: -0.7, fLx: -0.5, fRx: -0.5 },
    happy: { aLz: 1.3, aRz: 1.3, fLz: 0.5, fRz: 0.5 },
    attack: { aRx: -1.2, aLx: -1.2, aRz: 0.7, aLz: 0.7, lean: 0.34, nod: -0.3, twist: 0.1, turn: 0 },
  },
};
function rod2(a, b) {
  return bone([[0, 0.04, 0], [0, -0.26, 0]], [a, b]);
}
/** a broad collar: rows, one round the other, the last one of drops */
function collar(s, f, toy) {
  const V = [0, 0.3, 0.42, 0.72, 1],
    [y0, y1] = toy ? [-0.8, -0.56] : [0.98, 1.5];
  sheet(s, f, (u, v) => {
    const a = u * PI * 2;
    return [[0, y0 + (y1 - y0) * V[Math.round(v * 4)] - 0.08 * cos(a), 0], [sin(a), 0, cos(a)]];
  }, 24, 4, (i, j) => [i % 2 ? S.c : S.x1, S.cream, S.c, S.x3][j], { loop: true, lift: (u, v) => 0.09 - 0.04 * v }); // prettier-ignore
}
