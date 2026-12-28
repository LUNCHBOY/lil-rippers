// The snail, drawn again in the people's style. On the road since spring, and it can still see where it started. Its house on its back like
// a rucksack for a very long walk. Big shape: the great round shell, and two eyes on stalks in front of it.
import { T, TAU, melt, egg, twin, both, curve, rod, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { blush, scarf } from '../ink.js';
import { FLAG, circle } from '../geo.js';
const { sin, cos, PI, min, max, hypot } = Math;
const skull = () => melt(0.26, egg(0, -0.02, 0.06, 0.78, 0.58, 0.62), twin(egg(0.46, -0.26, 0.18, 0.46, 0.34, 0.48)));
/** the shell, its spiral to you: one thick roll that gets thin, in bold wedges of two colours. And a chimney: it is
 *  a house, after all */
function house(s, fine) {
  const n = fine ? 48 : 30,
    line = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        a = -0.5 * PI - 0.5 + t * TAU * 1.9,
        r = 0.7 * (1 - t) ** 0.95;
      return [cos(a) * r, sin(a) * r, 0.36 * t ** 1.2];
    });
  s.tube(line, (t) => (0.42 * (1 - t) ** 0.72 + 0.075) * min(1, 0.4 + t * 9), (i, j) => (j >= (fine ? 9 : 6) ? S.x2 : S.x1), fine ? 12 : 8, { up: [0, 0, 1] }); // prettier-ignore
  s.push(T().move(-0.28, 0.9, 0.0).turn('z', 0.16));
  s.lathe([[0, -0.3, S.x3], [0.16, -0.3, S.x3], [0.15, 0.3, S.white], [0.21, 0.31, S.white], [0.21, 0.44, S.white], [0.11, 0.445, S.pupil], [0, 0.42, S.pupil]], fine ? 14 : 8); // prettier-ignore
  s.pop();
}
const EYE = (e) => (e > 0 ? [0.74, 1.08, 0.2] : [0.78, 0.94, 0.22]),
  R = 0.39;
/** a brow like a small soft cushion, both ends round */
const SOFT = curve([[-1, -0.25], [-0.7, 0.6], [0, 1], [0.7, 0.6], [1, -0.25], [0.62, -0.75], [0, -0.4], [-0.62, -0.75]], 3);
/** a daisy, six round petals */
const DAISY = curve(Array.from({ length: 6 }, (_, i) => [[-0.5, 0.1], [-0.3, 0.2], [0, 0.24], [0.3, 0.2]].map(([t, r]) => [sin(((i + t) / 6) * TAU) * r, cos(((i + t) / 6) * TAU) * r])).flat(), 2); // prettier-ignore
export const SNAIL = {
  head: {
    // wide open and round, a little lower outside: it is glad to see you, and it has time
    pupil: [0.5, 0.7, 1.9, 3],
    rest: [-0.06, -0.1],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      s.net(f, BOX(1.05, -0.8, 0.7, -0.75, 0.9), h * (bare ? 0.95 : 1.1), S.fur, [S.pale, (x, y, z) => min(3 * z, -0.34 - y + 0.12 * x * x)]);
      s.both((e) => {
        const c = EYE(e),
          ball = egg(...c, R, R * 1.02, R * 0.94);
        s.tube(smooth([[0.3, 0.2, 0.06], [0.42, 0.56, 0.12], [c[0] - 0.03, c[1] - 0.18, c[2] - 0.04]], bare ? 4 : 2), (t) => 0.25 - 0.09 * t, S.fur, bare ? 10 : 7); // prettier-ignore
        s.net(ball, [0.28, 0.45, -0.25, 1.25, 1.58, 0.7], h * (bare ? 0.75 : 0.8), S.fur);
        s.decal(ball, { from: c, way: [0.08, -0.1, 1], out: circle(1, bare ? 30 : 22), size: [0.345, 0.35], rings: 4, lift: 0.012, bulge: 0.02, slot: S.fur, flag: e > 0 ? FLAG.eye : FLAG.eyeR }); // prettier-ignore
        // a soft thin brow on top of each. It lies still on the round: a brow that moves goes straight up, and off the ball
        s.decal(ball, { from: c, way: [0.06, 1, 0.7], out: SOFT, size: [0.145, 0.048], spin: -0.2, slot: S.mark, lift: 0.014, sink: 0.04, rings: 3 }); // prettier-ignore
      });
      blush(s, f, [0.62, -0.1, 0.62], [0.24, 0.11], { snout: true, spin: 0.1 });
      // one round line, and a daisy in the corner of it
      stroke(s, f, [[0.42, -0.19], [0.31, -0.32], [0.12, -0.4], [-0.12, -0.4], [-0.31, -0.32], [-0.42, -0.19]], 0.046, S.pupil, { out: 0.006 });
      s.shut(() => {
        // picked three fields ago
        s.tube(smooth([[0.3, -0.33, 0.56], [0.46, -0.42, 0.84], [0.72, -0.4, 0.98]], 2), 0.034, S.mark, 5);
        s.push(T().move(0.76, -0.38, 1.02).turn('y', 0.12).turn('x', PI / 2 - 0.1));
        s.plate(DAISY, { y0: -0.03, y1: 0.03, b: 0.015, bl: 0.01, top: S.white, side: S.white, edge: S.white, low: S.white });
        s.pop();
        s.push(T().move(0.765, -0.375, 1.055));
        s.ball(0.085, 0.085, 0.045, S.x2, 10, 5);
        s.pop();
      });
      if (bare) return;
      s.push(T().move(0.1, 0.36, -0.72).turn('x', -0.3).scale(0.98));
      house(s, false);
      s.pop();
      // the straps, as far as one can see them
      scarf(s, [0, -0.7, 0], [0.84, 0.82], 0.15, 0.03);
      s.push(T().move(0, -0.68, 0.96).turn('x', -0.6));
      s.box(0.3, 0.24, 0.1, 0.03, S.x2);
      s.pop();
    },
  },
  seat: [0.052, 0.13, 0.36],
  hat: [0, 0.52, 0.0, 0.72, 0.12, 0],
  coat: ['#8fe0c0', '#eafae0', '#2f8f86', '#ff7f86', '#ffffff', '#2a1838', '#ff6f4f', '#ffd08a', '#a63f45'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#3f4bd1' },
  body: {
    size: 0.08,
    head: [0, 2.12, 0.3],
    armAt: [0.42, 1.38, 0.3],
    foreAt: [0.02, -0.3, 0],
    body(s, h) {
      // one foot, wide in front, and it takes its time with it
      const f = both(0.04, melt(0.26, rod([0, 1.7, 0.22], [0, 0.8, 0.12], 0.33, 0.44), egg(0, 0.2, 0.3, 0.72, 0.24, 0.6), rod([0, 0.18, -0.3], [0.2, 0.08, -1.2], 0.36, 0.06)), (x, y) => 0.02 - y); // prettier-ignore
      s.net(f, [-0.95, -0.1, -1.4, 0.95, 2.1, 1.1], h * 1.05, S.fur, [S.pale, (x, y, z) => min(2 * (z - 0.1), 0.27 + 0.42 * max(0, 0.7 - y) ** 2 - Math.abs(x))]); // prettier-ignore
      s.push(T().move(-0.72, 1.66, -0.78).turn('y', -0.1).turn('z', 0.16).scale(1.3));
      house(s, true);
      s.pop();
      // the straps of the house
      s.both(() => s.tube(smooth([[0.3, 1.5, -0.3], [0.34, 1.82, 0.02], [0.33, 1.72, 0.42], [0.39, 1.34, 0.56], [0.46, 1.08, 0.3], [0.38, 1.0, -0.1]], 4), 0.13, S.c, 8, { flat: 0.4, up: [0, 0, 1] })); // prettier-ignore
      s.tube([[-0.34, 1.36, 0.58], [0, 1.33, 0.66], [0.34, 1.36, 0.58]], 0.065, S.cD, 6, { flat: 0.6, up: [0, 0, 1] });
      s.push(T().move(0, 1.33, 0.7));
      s.box(0.2, 0.17, 0.09, 0.02, S.x2);
      s.pop();
    },
    arm: (s, h) => s.net(rod([0, 0, 0], [0.02, -0.3, 0], 0.17, 0.13), [-0.3, -0.6, -0.3, 0.3, 0.3, 0.3], h * 0.8, S.fur),
    fore: (s, h) => s.net(melt(0.05, rod([0, 0, 0], [0, -0.32, 0], 0.13, 0.16), rod([-0.02, -0.3, 0.06], [-0.1, -0.34, 0.2], 0.08, 0.07)), [-0.3, -0.6, -0.3, 0.3, 0.25, 0.35], h * 0.75, S.fur), // prettier-ignore
    mouthAt: [0, -0.32, 0.66],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.44, 0.22, { way: [0, -0.32, 0.8], lift: 0.05, tongue: S.pink });
    },
  },
  own: {
    // thumbs under the straps, leaning back against its house: we will get there
    idle: { lean: -0.06, roll: 0.05, tip: -0.12, turn: -0.04, twist: -0.06, nod: -0.04, aLz: 0.55, aRz: 0.55, aLx: -0.35, aRx: -0.35, fLz: -1.0, fRz: -1.0, fLx: -2.15, fRx: -2.15 }, // prettier-ignore
    happy: { aLz: 1.4, aRz: 1.4 },
    // chin up and straight at you: determined, never sly
    angry: { turn: -0.24, nod: -0.12, tip: -0.06, lean: 0.12 },
    attack: { lean: 0.26, nod: -0.24, ahead: 0.5, twist: 0, turn: 0, aRx: -1.4, aLx: -1.2, aRz: 0.7, aLz: 0.7 },
  },
};
