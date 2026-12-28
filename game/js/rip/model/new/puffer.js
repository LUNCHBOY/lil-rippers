// The puffer, drawn again in the people's style. It is holding its breath, and it is not going to say why. Big shape: a ball with two cheeks full of
// air and a sun of paper spikes behind it. Slouch socks, slides, and a bag whose strap has to go all the way round.
import { T, melt, egg, twin, curve, poly, unit } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark } from '../face.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
import { pleat, ray } from './garibaldi.js';
const { sin, cos, PI, abs, min, max } = Math;
const skull = () => melt(0.16, egg(0, 0.04, -0.04, 1.0, 0.88, 0.9), twin(egg(0.56, -0.24, 0.4, 0.5, 0.4, 0.46))),
  SPOT = curve([[-1, 0.2], [-0.45, 0.9], [0.4, 0.8], [1, 0.1], [0.6, -0.75], [-0.2, -0.95], [-0.85, -0.6]], 3); // prettier-ignore
/** a brow as high as it goes: short and fat, both ends round */
const ARCH = curve([[-1, -0.6], [-0.85, 0.2], [-0.1, 0.95], [0.7, 0.4], [1, -0.55], [0.6, -0.7], [0, -0.05], [-0.6, -0.95]], 3); // prettier-ignore
/** from the middle outwards to the skin */
const onto = (f, w, lift = 0) => {
  const u = unit(w);
  let t = 2;
  for (let i = 0; i < 50; i++) t -= f(u[0] * t, u[1] * t, u[2] * t) * 0.7;
  return u.map((v) => v * (t + lift));
};
/** the strap: once round the equator, low in front, a little higher on one side. e: that side */
const strap = (s, f, e, n) => {
  const a = [0, -0.62, 0.78],
    b = [e * 0.98, 0.1, -0.12],
    line = Array.from({ length: n }, (_, i) => {
      const q = (i / n) * PI * 2;
      return onto(f, a.map((v, k) => v * cos(q) + b[k] * sin(q)), 0.012);
    });
  s.tube(line, 0.095, (i, j) => (j < 2 || j > 4 ? S.cD : S.c), 6, { loop: true, flat: 0.45, up: a.map((v, k) => line[0][k]) });
};
/** the bag on it: a fat half moon with a flap */
const bag = (s, f, w, spin, k) => {
  const p = onto(f, w, 0.03);
  s.push(T().move(...p).turn('y', Math.atan2(p[0], p[2])).turn('x', -Math.asin(unit(p)[1])).turn('z', spin).turn('x', PI / 2).scale(k)); // prettier-ignore
  s.plate(poly([[-0.36, 0.2, 0.1], [-0.34, -0.26, 0.2], [0.34, -0.26, 0.2], [0.36, 0.2, 0.1]], 0.5), { y0: -0.08, y1: 0.18, b: 0.05, top: S.c, side: S.cD, edge: S.cL }); // prettier-ignore
  s.plate(poly([[-0.39, 0.24, 0.08], [-0.39, 0.06, 0.05], [0, -0.08, 0.2], [0.39, 0.06, 0.05], [0.39, 0.24, 0.08]], 0.6), { y0: 0.1, y1: 0.23, b: 0.03, top: S.cL, side: S.cD, edge: S.cL }); // prettier-ignore
  s.plate(poly([[-0.07, 0.04, 0.02], [-0.07, -0.14, 0.02], [0.07, -0.14, 0.02], [0.07, 0.04, 0.02]], 0.8), { y0: 0.16, y1: 0.27, b: 0.02, top: S.white }); // prettier-ignore
  s.pop();
};
export const PUFFER = {
  head: {
    pupil: [0.46, 0.66, 1.9, 3],
    rest: [-0.02, -0.06],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.2, -1.0, 1.05, -1.1, 1.0), h * (bare ? 0.95 : 1.12), S.fur, [S.pale, (x, y, z) => -0.1 - y + 0.5 * z - 0.16 * min(abs(x), 0.9) - max(0, 0.1 - z)]); // prettier-ignore
      // spikes cut out of paper: a sun behind it, longer on top, and two on the hips
      for (const [a, L, w] of [[90, 0.46, 0.2], [64, 0.5, 0.2], [116, 0.5, 0.2], [38, 0.46, 0.19], [142, 0.46, 0.19], [13, 0.38, 0.17], [167, 0.38, 0.17]]) { // prettier-ignore
        const q = (a * PI) / 180,
          p = onto(f, [cos(q), sin(q), -0.3]),
          o = [cos(q + 0.0) , sin(q), -0.25];
        blade(s, [p.map((v, i) => v - o[i] * 0.12), p.map((v, i) => v + o[i] * L * 0.4), p.map((v, i) => v + o[i] * L)], w, S.mark, 0.42, [0, 0, 1], bare);
      }
      // three spots over the back of its head
      mark(s, f, [0.12 * e, 0.84, 0.42], [0.22, 0.13], 0.1, S.mark, { out: SPOT, lift: 0.014, rings: 2 });
      mark(s, f, [-0.62 * e, 0.8, 0.02], [0.14, 0.11], 0.5, S.mark, { out: SPOT, lift: 0.014, rings: 2 });
      blush(s, f, [0.66, -0.26, 0.76], [0.25, 0.17], { snout: true, on: S.pale });
      // lips pressed together with all its might
      s.shut(() => {
        s.push(T().move(0, -0.25, 0.88).turn('x', 0.12).scale(bare ? 1 : 1.1));
        // one fat little cushion, and a line across it that goes up on one side
        s.ball(0.19, 0.115, 0.09, S.mark, bare ? 16 : 12, 8);
        s.tube([[-0.17, 0.0, 0.05], [-0.08, -0.02, 0.09], [0.02, -0.02, 0.1], [0.11, 0.015, 0.085], [0.19, 0.07, 0.03]].map(([x, y, z]) => [x * e, y, z]), (t) => 0.02 + 0.014 * sin(PI * t), S.pupil, 6); // prettier-ignore
        s.pop();
      });
      brows(s, f, [0.55, 0.76, 0.64], [0.16, 0.1], -0.1, S.x2, { out: ARCH, rings: 2 });
      inkEyes(s, f, [0.58, 0.24, 0.8], [0.35, 0.32], bare ? { bulge: 0.03 } : { n: 22, bulge: 0.04 });
      strap(s, f, e, bare ? 40 : 24);
      bag(s, f, [-0.66 * e, bare ? -0.6 : -0.42, 0.56], -0.14 * e, bare ? 1.05 : 0.85);
    },
  },
  seat: [0.055, 0.134, 0.4],
  hat: [0, 0.86, 0.02, 1, 0.04, 0],
  coat: ['#ffc23a', '#fff1d6', '#f27a2a', '#ff6f7d', '#ffffff', '#2a1838', '#ff5f4a', '#a33a2c'],
  body: {
    size: 0.098,
    head: [0, 1.68, 0],
    armAt: [0.96, 1.5, 0.3],
    foreAt: [0.0, -0.24, 0],
    legAt: [0.36, 0.93, 0.02],
    tailAt: [0, 1.6, -0.86],
    arm: (s, h) => s.net(bone([[0, 0, 0], [0, -0.24, 0]], [0.15, 0.1]), [-0.25, -0.45, -0.25, 0.25, 0.2, 0.25], h, S.fur),
    fore(s) {
      // a small fin of four rays: as good as a hand
      s.ball(0.1, 0.1, 0.09, S.fur, 10, 7);
      pleat(s, [[-0.75, 0.5], [-0.25, 0.62], [0.25, 0.62], [0.75, 0.5]].map(([a, L]) => ray([sin(a) * 0.05, -0.02, 0], [sin(a) * L * 0.6, -cos(a) * L * 0.5, 0.03], [sin(a) * L, -cos(a) * L, 0.0])), { a: S.mark, b: S.x1, rim: S.mark, web: 0.8, d: 0.025 }); // prettier-ignore
    },
    leg(s) {
      s.tube([[0, 0.1, 0], [0.01, -0.3, 0], [0.02, -0.7, 0]], (t) => 0.15 - 0.05 * t, S.fur, 9);
      // socks that have slid down
      s.lathe([[0.1, -0.76, S.white], [0.15, -0.72, S.white], [0.17, -0.62, S.white], [0.135, -0.57, S.white], [0.175, -0.5, S.white], [0.14, -0.45, S.white], [0.165, -0.4, S.white], [0.12, -0.36, S.white], [0.06, -0.38, S.white]], 14); // prettier-ignore
      s.push(T().move(0.03, -0.72, 0.14));
      s.ball(0.17, 0.12, 0.26, S.white, 14, 8);
      s.pop();
      // slides, two sizes up
      s.push(T().move(0.04, 0, 0).turn('y', 0.12));
      s.plate(poly([[-0.17, 0.2, 0.14], [-0.22, -0.3, 0.18], [-0.12, -0.48, 0.12], [0.14, -0.48, 0.14], [0.23, -0.3, 0.18], [0.17, 0.2, 0.14]], 0.5), { y0: -0.88, y1: -0.78, b: 0.025, top: S.cL, side: S.cD, edge: S.cL }); // prettier-ignore
      s.tube([[-0.22, -0.8, 0.22], [-0.17, -0.66, 0.2], [0, -0.58, 0.18], [0.17, -0.66, 0.2], [0.22, -0.8, 0.22]], 0.13, S.c, 6, { flat: 0.3, up: [-1, 0, 0] }); // prettier-ignore
      s.pop();
    },
    tail(s) {
      s.tube([[0, 0, 0.12], [0, 0.02, -0.16]], (t) => 0.22 - 0.1 * t, S.fur, 9);
      pleat(s, [-0.9, -0.3, 0.3, 0.9].map((a) => ray([0, sin(a) * 0.06, -0.1], [0.02, sin(a) * 0.3, -0.3], [0.05, sin(a) * 0.52, -0.1 - cos(a) * 0.5])), { a: S.mark, b: S.x1, rim: S.mark, web: 0.8, d: 0.025 }); // prettier-ignore
    },
    mouthAt: [0, -0.26, 0.9],
    mouth(s) {
      // all of it has to come out again some time
      s.push(T().turn('x', PI / 2 + 0.12));
      s.lathe([[0.24, -0.14, S.x1], [0.27, 0.02, S.x1], [0.25, 0.11, S.x1], [0.18, 0.13, S.pupil], [0.15, 0.06, S.pupil], [0, 0.05, S.pupil]], 20); // prettier-ignore
      s.pop();
    },
  },
  own: {
    // both fins on its hips, and it looks up at you: still holding
    idle: { roll: 0.07, tip: -0.06, twist: -0.1, turn: 0.08, nod: -0.05, aLz: 1.25, aLx: 0, fLz: -0.6, fLx: -0.2, aRz: 1.25, aRx: 0, fRz: -0.6, fRx: -0.2, legL: -0.16, legR: 0.06 }, // prettier-ignore
    happy: { aLz: 2.1, aRz: 2.1, fLz: 0.3, fRz: 0.3, fat: 0.05 },
    angry: { aLz: 1.0, aRz: 1.0, fLz: -1.3, fRz: -1.3, fLx: -0.3, fRx: -0.3, fat: 0.14, lean: 0.1 },
    attack: { aLz: 1.7, aRz: 1.7, fLz: 0.2, fRz: 0.2, fat: 0.3, twist: 0, turn: 0, lean: 0.08, up: 0.2, legL: 0.3, legR: -0.3 },
  },
};
