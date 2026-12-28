// The moth, drawn again in the people's style. Too shy to look and too curious not to: the largest eyes of all, a collar of fur it can vanish
// into, and a jumper two sizes too large. It has eaten a little of it. Big shape: the two feathers on its head and the eyes under them.
import { T, melt, egg, twin, both, poly, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone } from '../ink.js';
const { sin, cos, PI, hypot, max, min } = Math,
  TAU = PI * 2;
const skull = () => melt(0.3, egg(0, 0.1, -0.02, 0.86, 0.74, 0.74), twin(egg(0.4, -0.22, 0.08, 0.46, 0.42, 0.56)));
/** a sheet that faces you: an outline [x, y] with a thickness */
const sheet = (s, out, slot, z0, z1, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: z0, y1: z1, b: 0.02, bl: 0.015, top: slot, side: slot, edge: slot, low: slot, ...o });
  s.pop();
};
/** a feeler like a feather: a quill that bends away, four deep cuts on either side, one half in the light and one in the shade */
const QUILL = smooth([[0, 0, 0], [0.08, 0.42, 0], [0.3, 0.86, 0], [0.7, 1.18, 0], [1.16, 1.2, 0]], 6), // prettier-ignore
  on = (t, w) => {
    const i = min(QUILL.length - 2, Math.floor(t * (QUILL.length - 1))),
      k = t * (QUILL.length - 1) - i,
      [a, b] = [QUILL[i], QUILL[i + 1]],
      l = hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + (b[0] - a[0]) * k + ((b[1] - a[1]) / l) * w, a[1] + (b[1] - a[1]) * k - ((b[0] - a[0]) / l) * w];
  };
function feeler(s) {
  const half = (e) => {
    const edge = [on(0, e * 0.05)];
    for (const [t, w, up] of [[0.12, 0.27, 0.2], [0.32, 0.36, 0.2], [0.52, 0.31, 0.2], [0.72, 0.17, 0.2]]) edge.push(on(t, e * 0.09), on(t + up * 0.72, e * w * 0.86), on(t + up * 1.12, e * w)); // prettier-ignore
    return poly([...Array.from({ length: 9 }, (_, i) => on(i / 8, 0)), ...edge.reverse()], 0.6);
  };
  sheet(s, half(1), S.x3, -0.045, 0.045);
  sheet(s, half(-1), S.x1, -0.045, 0.055);
}
/** the fur: a ring of thick locks, each cut to one point */
const collar = (s, n, fine) => {
  const roll = Array.from({ length: 16 }, (_, i) => [sin((i / 16) * TAU) * 0.56, -0.78, cos((i / 16) * TAU) * 0.5]);
  s.tube(roll, 0.25, S.pale, fine ? 9 : 6, { loop: true });
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU,
      k = i % 2 ? 1 : 0.86,
      at = (r, y, t = 0) => [sin(a + t) * r, y, cos(a + t) * r * 0.94];
    blade(s, [at(0.42, -0.7), at(0.8 * k, -0.74, 0.05), at((fine ? 1.02 : 1.14) * k, -1.04, 0.16)], 0.32, S.pale, 0.55, [0, 1, 0], fine);
  }
};
/** one leaf of the pattern on a wing, a point at both ends: from a to b, half as wide as w. Never a ring or a dark middle: that is another pair of eyes */
const leaf = (s, [ax, ay], [bx, by], w, slot, z) => {
  const [dx, dy] = [bx - ax, by - ay],
    l = hypot(dx, dy),
    at = (t, k) => [ax + dx * t - (dy / l) * k * w, ay + dy * t + (dx / l) * k * w];
  sheet(s, curve([at(0, 0), at(0.35, 0.7), at(0.68, 1), at(0.9, 0.55), at(1, 0), at(0.9, -0.55), at(0.68, -1), at(0.35, -0.7)], 3), slot, z - 0.05, z, { b: 0.01 }); // prettier-ignore
};
const HOLE = curve([[-0.9, -0.3], [-0.5, 0.75], [0.15, 0.95], [0.95, 0.35], [0.6, -0.7], [-0.25, -0.95]], 3); // prettier-ignore
export const MOTH = {
  head: {
    // as large as eyes get, and as round. The gold of its old rings is on its wings, in leaves
    pupil: [0.59, 0.76, 1.9, 3],
    rest: [-0.02, -0.12],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      s.net(f, BOX(1, -0.85, 0.95, -0.9, 0.9), h * (bare ? 0.95 : 1.1), S.fur);
      collar(s, bare ? 12 : 10, bare);
      s.both((e) => {
        s.push(T().move(0.24, 0.7, 0.02).turn('z', e > 0 ? 0.0 : -0.2).turn('y', -0.25).turn('x', -0.08));
        s.push(T().scale(bare ? 1 : 0.9));
        feeler(s);
        s.pop();
        s.pop();
      });
      // a fringe
      blade(s, [[-0.06, 0.78, 0.08], [-0.02, 0.86, 0.42], [0.1, 0.62, 0.76]], 0.2, S.pale, 0.45, [0, 1, 0.6], bare);
      blade(s, [[0.1, 0.78, 0.08], [0.24, 0.84, 0.4], [0.42, 0.68, 0.66]], 0.17, S.pale, 0.45, [0, 1, 0.6], bare);
      blade(s, [[-0.16, 0.78, 0.08], [-0.28, 0.82, 0.4], [-0.32, 0.64, 0.68]], 0.16, S.pale, 0.45, [0, 1, 0.6], bare);
      blush(s, f, [0.66, -0.4, 0.62], [0.2, 0.09], { snout: true, spin: 0.12 });
      // very small: oh!
      s.shut(() => {
        s.decal(f, { way: [0, -0.33, 0.8], size: [0.085, 0.075], out: curve([[-1, 0.6], [0, 0.4], [1, 0.75], [0.7, -0.6], [0, -1], [-0.7, -0.6]], 3), slot: S.pupil, lift: 0.02, rings: 2 }); // prettier-ignore
      });
      brows(s, f, [0.4, 0.62, 0.66], [0.13, 0.055], -0.42, S.mark, { out: BROWS.dab, rings: 2 });
      inkEyes(s, f, [0.5, 0.04, 0.78], [0.44, 0.46], { spin: -0.1, bulge: 0.05, ...(bare ? {} : { n: 22 }) });
    },
  },
  seat: [0.055, 0.134, 0.4],
  hat: [0, 0.78, -0.12, 0.82, 0.15, 0],
  coat: ['#b9a5e8', '#fff1d6', '#5f479f', '#ff7d9c', '#ffffff', '#2a1838', '#ffc94d', '#8a6fd6', '#f0a03c'],
  factory: { a: '#1f9c94', b: '#fff1d6', c: '#1f9c94' },
  body: {
    size: 0.074,
    head: [0, 2.52, 0.08],
    armAt: [0.36, 1.62, 0.08],
    foreAt: [0.03, -0.42, 0],
    legAt: [0.21, 0.74, 0],
    wingAt: [0.12, 1.5, -0.36],
    body(s, h) {
      const f = both(0.05, (x, y, z) => (hypot(x, z * 1.14) - (0.56 - (y - 0.7) * 0.14)) * 0.96, (x, y) => max(0.66 + 0.04 * sin(x * 5) - y, y - 1.92)); // prettier-ignore
      s.net(f, [-0.75, 0.5, -0.7, 0.75, 2.05, 0.7], h * 0.95, S.c, [S.cD, (x, y) => 0.88 + 0.04 * sin(x * 5) - y]);
      // lunch
      for (const [x, y, k, q] of [[0.3, 1.04, 0.13, 0.4], [-0.26, 1.12, 0.17, 2]]) {
        s.decal(f, { from: [0, y, 0], way: [x, 0, 0.5], out: HOLE, size: [k * 1.22, k * 1.22], spin: q, slot: S.cD, lift: 0.012, rings: 2 });
        s.decal(f, { from: [0, y, 0], way: [x, 0, 0.5], out: HOLE, size: [k, k], spin: q, slot: S.fur, lift: 0.022, rings: 2 });
      }
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.03, -0.42, 0]], [0.2, 0.19]), [-0.35, -0.7, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.c),
    fore(s, h) {
      // the sleeve goes on where the arm ends
      s.net(both(0.03, bone([[0, 0, 0], [0, -0.56, 0.02]], [0.185, 0.25]), (x, y) => -0.62 - y), [-0.4, -0.8, -0.4, 0.4, 0.3, 0.4], h * 0.85, S.c, [S.cD, (x, y) => -0.44 - y]); // prettier-ignore
      s.push(T().move(0, -0.62, 0.02));
      s.ball(0.17, 0.12, 0.17, S.pale, 12, 7);
      s.pop();
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.44, 0]], [0.17, 0.12]), [-0.3, -0.7, -0.3, 0.3, 0.3, 0.3], h * 0.8, S.fur);
      s.net(both(0.03, melt(0.08, egg(0.02, -0.56, 0.0, 0.22, 0.2, 0.24), egg(0.03, -0.6, 0.2, 0.24, 0.17, 0.24)), (x, y) => -0.72 - y), [-0.35, -0.85, -0.35, 0.4, -0.3, 0.55], h * 0.75, S.pale); // prettier-ignore
      for (const a of [-0.7, 0.5, 1.7, 3.4]) blade(s, [[sin(a) * 0.1, -0.36, cos(a) * 0.1], [sin(a) * 0.24, -0.38, cos(a) * 0.24], [sin(a) * 0.34, -0.55, cos(a) * 0.34]], 0.14, S.pale, 0.6, [0, 1, 0], false); // prettier-ignore
    },
    wing(s) {
      const up = poly([[-0.1, -0.2], [0.6, -0.3, 0.1], [1.2, 0.06, 0.2], [1.72, 0.98, 0.02], [1.02, 1.0, 0.35], [0.3, 0.6, 0.3], [-0.1, 0.24]], 0.35), // prettier-ignore
        low = poly([[-0.1, 0.06], [0.6, 0.02], [1.16, -0.3, 0.25], [1.08, -0.86, 0.22], [0.86, -1.3, 0.02], [0.42, -0.88, 0.3], [-0.05, -0.4]], 0.35); // prettier-ignore
      sheet(s, low, S.mark, -0.07, -0.01);
      sheet(s, up, S.x2, -0.03, 0.03);
      sheet(s, poly([[1.13, 0.0], [1.2, 0.06, 0.1], [1.72, 0.98, 0.02], [1.02, 1.0, 0.2], [1.24, 0.7, 0.2]], 0.4), S.fur, -0.02, 0.045);
      // gold leaves that fan out from its back, like the feathers on its head
      leaf(s, [0.4, 0.24], [1.0, 0.86], 0.105, S.x1, 0.05);
      leaf(s, [0.44, 0.08], [1.12, 0.42], 0.11, S.x1, 0.05);
      leaf(s, [0.48, -0.1], [1.04, 0.03], 0.075, S.x1, 0.05);
      leaf(s, [0.36, -0.14], [1.0, -0.42], 0.09, S.x1, 0.02);
      leaf(s, [0.34, -0.32], [0.84, -1.02], 0.1, S.x1, 0.02);
    },
    mouthAt: [0, -0.34, 0.68],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.17, 0.16, { way: [0, -0.36, 0.8], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // both sleeves up under its chin, toes together, and a look from below: is that light on for me?
    idle: { aLz: 0.4, aRz: 0.4, aLx: -1.2, aRx: -1.1, fLz: -0.4, fRz: -0.4, fLx: -1.3, fRx: -1.25, tip: 0.2, nod: 0.06, turn: -0.12, twist: 0.14, roll: -0.05, legL: 0.06, legR: -0.14 }, // prettier-ignore
    happy: { up: 0.35, fLz: 0.4, fRz: 0.4 },
    angry: { aLz: 0.5, aRz: 0.5, mouth: 0.4 },
    attack: { up: 0.55, aLz: 1.4, aRz: 1.4, aRx: -0.6, aLx: -0.6, twist: 0, turn: 0, legL: 0.5, legR: 0.8 },
  },
};
