// The hedgehog, drawn again in the people's style. Woke up like this: spikes like a haircut that won, a round belly, and an apple it has not
// noticed yet. Big shape: the burst of spikes, all of it blown to one side.
import { T, melt, egg, twin, both, rod, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone } from '../ink.js';
import { apple } from '../deed-heads.js';
const { sin, cos, PI, max, hypot } = Math;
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
    legAt: [0.24, 0.581, 0],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.98, 0.04, 0.6, 0.54, 0.54), egg(0, 1.56, 0.02, 0.42, 0.42, 0.38));
      s.net(f, [-0.8, 0.3, -0.7, 0.8, 2.05, 0.75], h * 0.9, S.fur, [S.pale, (x, y, z) => 0.5 - hypot(x * 1.25, (y - 1.06) * 0.82) - max(0, 0.2 - z) * 2]); // prettier-ignore
      // the hair goes on down its back like a cloak, and a row of it stands out on each side
      s.net(egg(0, 1.2, -0.2, 0.6, 0.7, 0.46), [-0.8, 0.3, -0.85, 0.8, 2.05, 0.4], h * 1.1, S.mark);
      for (const [x, y, L, r] of [[0.42, 1.62, 0.44, 0.17], [0.52, 1.28, 0.52, 0.19], [0.5, 0.92, 0.46, 0.18]]) for (const e of [-1, 1]) spike(s, [[x * 0.6 * e, y, -0.26], [(x + L * 0.42) * e, y - 0.02, -0.34], [(x + L) * e, y - 0.16, -0.4]], r, true); // prettier-ignore
      for (const [x, y, L] of [[-0.26, 1.5, 0.42], [0.26, 1.5, 0.42], [0, 1.2, 0.5], [-0.3, 0.86, 0.4], [0.3, 0.86, 0.4]]) spike(s, [[x * 0.6, y, -0.3], [x * 1.1, y, -0.66], [x * 1.4, y - 0.12, -0.66 - L * 0.7]], 0.17, false); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[-0.02, 0.04, 0], [0.02, -0.34, 0]], [0.2, 0.14]), [-0.35, -0.6, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.fur),
    fore(s, h) {
      s.net(melt(0.05, bone([[0, 0, 0], [0, -0.3, 0.02]], [0.14, 0.12]), egg(0, -0.44, 0.03, 0.17, 0.16, 0.16), rod([-0.04, -0.4, 0.06], [-0.12, -0.47, 0.2], 0.075, 0.065)), [-0.35, -0.7, -0.3, 0.35, 0.25, 0.4], h * 0.75, S.fur); // prettier-ignore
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
    // hands on its belly, one hip out: five more minutes
    idle: { up: 0.018, roll: 0.1, tip: -0.22, twist: -0.18, turn: 0.24, nod: 0.05, aLz: 0.5, aRz: 0.5, aLx: 0.1, aRx: 0.1, fLz: -1.0, fRz: -1.0, fLx: -0.75, fRx: -0.75, legL: -0.18, legR: 0.08 }, // prettier-ignore
    attack: { lean: 0.4, nod: -0.34, twist: 0.1, turn: 0, aRx: -1.3, aLx: -1.3, aLz: 0.6, aRz: 0.6 },
  },
};
