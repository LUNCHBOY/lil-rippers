// The hedgehog, drawn again in the people's style. Woke up like this. Spikes like a haircut that won, a quilted jacket that lost, and an
// apple it has not noticed yet. Big shape: the burst of spikes, all of it blown to one side.
import { T, melt, egg, twin, both, poly, rod, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone } from '../ink.js';
import { apple } from '../deed-heads.js';
const { sin, cos, PI, max, hypot, abs } = Math;
const skull = () => melt(0.2, egg(0, -0.02, 0.06, 0.8, 0.66, 0.68), twin(egg(0.4, -0.26, 0.2, 0.42, 0.34, 0.46)), rod([0, -0.22, 0.45], [0, -0.17, 0.82], 0.29, 0.13)),
  /** the hair, down to the forehead */
  scalp = () => egg(0, 0.17, -0.28, 0.92, 0.82, 0.76);
/** a spike cut out of paper: dark, and its last third in the light */
const spike = (s, pts, r, fine) => {
  const n = (pts.length - 1) * (fine ? 4 : 3);
  blade(s, pts, r, (i, j) => (i > n * ((fine ? j === 1 || j === 2 : j === 0) ? 0.3 : 0.7) ? S.x1 : S.mark), 0.5, [0, 0.2, 1], fine);
};
// from in front: how it goes round, how long, how thick, how far back its root lies. They all lean over to one side
const BURST = [[-1.95, 0.62, 0.23, -0.1], [-1.45, 0.86, 0.26, -0.16], [-1.0, 1.0, 0.29, -0.22], [-0.56, 1.12, 0.3, -0.24], [-0.1, 1.2, 0.32, -0.22], [0.36, 1.1, 0.31, -0.2], [0.82, 0.96, 0.29, -0.18], [1.36, 0.72, 0.25, -0.14], [1.95, 0.52, 0.22, -0.1]], // prettier-ignore
  BACK = [[-1.25, 0.8, 0.28, -0.7], [-0.55, 0.95, 0.3, -0.72], [0.15, 1.0, 0.3, -0.74], [0.85, 0.9, 0.3, -0.7], [1.5, 0.7, 0.26, -0.66]];
const burst = (s, all, e, fine, k = 1) => {
  for (const [a, L, r, z] of all) {
    const root = [sin(a) * 0.6, 0.16 + cos(a) * 0.5, z],
      at = (d, bend) => [root[0] + sin(a + bend) * d + e * d * d * 0.34, root[1] + cos(a + bend) * d, z - d * 0.12];
    spike(s, [root, at(L * 0.58 * k, 0), at(L * 1.14 * k, 0.12 * e)], r, fine);
  }
};
export const HEDGEHOG = {
  head: {
    pupil: [0.51, 0.68, 1.9, 3],
    rest: [0.03, -0.12],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        q = scalp(),
        e0 = bare ? 1 : -1;
      s.net(f, BOX(0.98, -0.8, 0.8, -0.7, 1.2), h * (bare ? 0.9 : 1), S.fur, [S.pale, (x, y, z) => 0.34 - hypot(x * 0.8, (y + 0.34) * 1.2) - 2 * max(0, 0.3 - z)]);
      s.net(q, BOX(1.02, -0.8, 1.08, -1.1, 0.6), h * (bare ? 1.1 : 1.3), S.mark);
      burst(s, BURST, 0.8, bare, bare ? 1 : 0.86);
      burst(s, bare ? BACK : BACK.slice(0, 4), 0.8, false, bare ? 1 : 0.86);
      // three that fell over the forehead
      for (const [a, b, c, r] of [[[-0.2, 0.84, 0.0], [-0.1, 0.84, 0.46], [0.1, 0.56, 0.78], 0.22], [[0.16, 0.84, 0.0], [0.36, 0.76, 0.44], [0.58, 0.54, 0.6], 0.18], [[-0.5, 0.7, 0.0], [-0.46, 0.68, 0.44], [-0.32, 0.55, 0.7], 0.18]]) blade(s, [a, b, c], r, S.mark, 0.45, [0, 0.8, 0.6], bare); // prettier-ignore
      s.both(() => {
        // small round ears that hold it back
        s.push(T().move(0.72, 0.34, 0.3).turn('z', -0.8).turn('y', 0.35).turn('x', PI / 2));
        s.plate(curve([[-0.19, -0.1], [-0.2, 0.14], [0, 0.3], [0.2, 0.14], [0.19, -0.1]], 3), { y0: -0.05, y1: 0.05, b: 0.02, bl: 0.02, top: S.fur, side: S.fur, edge: S.fur, low: S.fur }); // prettier-ignore
        s.plate(curve([[-0.11, -0.04], [-0.12, 0.1], [0, 0.19], [0.12, 0.1], [0.11, -0.04]], 3), { y0: 0, y1: 0.065, b: 0.008, top: S.pink, side: S.pink, edge: S.pink }); // prettier-ignore
        s.pop();
      });
      s.push(T().move(0, -0.11, 0.93));
      s.ball(0.15, 0.12, 0.1, S.pupil, bare ? 16 : 12, 8);
      s.pop();
      blush(s, f, [0.62, -0.22, 0.66], [0.21, 0.1], { snout: true, spin: 0.14 });
      // half a smile. The other half is still asleep
      stroke(s, f, [[-0.13, -0.42], [0, -0.45], [0.14, -0.41], [0.28, -0.29]], 0.042, S.pupil, { out: 0.01 });
      brows(s, f, [0.42, 0.43, 0.72], [0.15, 0.075], -0.3, S.mark, { out: BROWS.tuft, rings: 2, lift: 0.035, sink: 0.035 });
      inkEyes(s, f, [0.42, 0.08, 0.8], [0.24, 0.25], bare ? {} : { n: 20 });
      s.push(T().move(e0 * 0.98, 1.06, -0.2).turn('z', -e0 * 0.5).scale(0.95));
      apple(s);
      s.pop();
      if (!bare) roll(s, -0.75, 0.82, 0.78, 0.2, 18, 7);
    },
  },
  seat: [0.053, 0.13, 0.38],
  hat: [0, 0.76, 0.06, 0.82, 0.1, 0],
  coat: ['#ffd9ae', '#fff1d6', '#6b3c6e', '#ff7f86', '#ffffff', '#2a1838', '#f0a5a8', '#ea3a36', '#5fbf4a'],
  factory: { a: '#1f9c94', b: '#fff1d6', c: '#1f9c94' },
  body: {
    size: 0.077,
    head: [0, 2.36, 0.1],
    armAt: [0.56, 1.56, 0.06],
    foreAt: [0.02, -0.34, 0],
    legAt: [0.24, 0.6, 0],
    body(s, h) {
      const f = melt(0.05, egg(0, 1.68, 0.02, 0.52, 0.24, 0.48), egg(0, 1.36, 0.03, 0.66, 0.25, 0.6), egg(0, 1.02, 0.03, 0.72, 0.25, 0.64), egg(0, 0.72, 0.02, 0.66, 0.2, 0.6)); // prettier-ignore
      s.net(f, [-0.9, 0.4, -0.8, 0.9, 2.0, 0.85], h * 0.9, S.c, [S.cD, (x, y) => 0.7 - y]);
      roll(s, 1.92, 0.44, 0.42, 0.19, 24, 9);
      // the zip, and the place where it was stronger than the jacket
      s.tube([[0, 1.86, 0.62], [0, 1.68, 0.54], [0, 1.36, 0.66], [0, 1.02, 0.7], [0, 0.74, 0.64]], 0.055, S.cL, 6, { flat: 0.5, up: [0, 0, 1] });
      s.decal(egg(0, 1.18, 0.03, 0.735, 0.86, 0.68), { from: [0, 1.46, 0], way: [-0.3, 0, 0.5], out: poly([[-1, -0.42, 0.2], [1, -0.42, 0.2], [1, 0.42, 0.2], [-1, 0.42, 0.2]]), size: [0.2, 0.2], spin: 0.5, slot: S.pale, lift: 0.03, rings: 3 }); // prettier-ignore
      // it never had a chance
      for (const [x, y, L] of [[-0.5, 1.5, 0.5], [0.5, 1.5, 0.5], [-0.62, 1.06, 0.46], [0.62, 1.06, 0.46], [0, 1.3, 0.5]]) spike(s, [[x * 0.6, y, -0.3], [x * 1.15, y + 0.04, -0.62], [x * 1.6, y + 0.02, -0.7 - L * 0.4]], 0.15, false); // prettier-ignore
    },
    arm: (s, h) => s.net(melt(0.04, egg(0, -0.04, 0, 0.26, 0.2, 0.25), egg(0.02, -0.28, 0, 0.23, 0.17, 0.22)), [-0.35, -0.6, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.c), // prettier-ignore
    fore(s, h) {
      s.net(melt(0.04, egg(0, -0.04, 0, 0.22, 0.17, 0.21), egg(0, -0.26, 0, 0.21, 0.15, 0.2)), [-0.35, -0.55, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.c, [S.cD, (x, y) => -0.34 - y]); // prettier-ignore
      s.net(melt(0.05, egg(0, -0.46, 0.02, 0.15, 0.14, 0.14), rod([-0.04, -0.42, 0.06], [-0.1, -0.48, 0.18], 0.07, 0.06)), [-0.3, -0.7, -0.25, 0.3, -0.25, 0.35], h * 0.7, S.fur); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0.05, 0], [0.02, -0.4, 0]], [0.2, 0.14]), [-0.35, -0.65, -0.3, 0.35, 0.35, 0.3], h * 0.8, S.fur);
      s.net(both(0.03, melt(0.08, egg(0.03, -0.46, 0.04, 0.2, 0.15, 0.22), egg(0.05, -0.47, 0.24, 0.26, 0.16, 0.24)), (x, y) => -0.58 - y), [-0.35, -0.7, -0.35, 0.45, -0.2, 0.6], h * 0.7, S.pink); // prettier-ignore
    },
    mouthAt: [0, -0.42, 0.62],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.24, 0.16, { way: [0, -0.43, 0.64], lift: 0.05, tongue: S.pink });
    },
  },
  own: {
    // hands where the pockets would be, chin in the collar, one hip out: five more minutes
    idle: { roll: 0.1, tip: -0.22, twist: -0.18, turn: 0.24, nod: 0.05, aLz: 0.5, aRz: 0.5, aLx: 0.1, aRx: 0.1, fLz: -1.0, fRz: -1.0, fLx: -0.75, fRx: -0.75, legL: -0.18, legR: 0.08 }, // prettier-ignore
    attack: { lean: 0.4, nod: -0.34, twist: 0.1, turn: 0, aRx: -1.3, aLx: -1.3, aLz: 0.6, aRz: 0.6 },
  },
};
/** the collar: one more roll of the jacket */
function roll(s, y, rx, rz, r, n, sides) {
  const ring = Array.from({ length: n }, (_, i) => [sin((i / n) * PI * 2) * rx, y - 0.06 * cos((i / n) * PI * 2), cos((i / n) * PI * 2) * rz]);
  s.tube(ring, r, (i, j) => (j > sides * 0.3 && j < sides * 0.7 ? S.cD : S.c), sides, { loop: true });
}
