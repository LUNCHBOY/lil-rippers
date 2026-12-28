// The dog without hair, drawn again in the people's style. It starts work before sunrise and it is always cold, so its pullover is two sizes too large.
// Big shape: ears like two sails on a long neck. Marigolds round its shoulders, and one petal on its nose that it has not noticed.
import { T, melt, egg, both, rod, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { upright } from '../boss-heads.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { sin, cos, abs, min, PI } = Math;
const skull = () => melt(0.2, egg(0, 0.17, -0.06, 0.68, 0.66, 0.64), egg(0, -0.1, 0.12, 0.6, 0.42, 0.52), rod([0, -0.06, 0.4], [0, -0.24, 1.08], 0.36, 0.25)); // prettier-ignore
/** a marigold: two frilled skirts, one on the other */
const bloom = (s, r, n) => {
  const frill = (a) => 1 + 0.1 * cos((a * n) / 2);
  s.lathe([[r * 0.7, -r * 0.35, S.x3], [r, r * 0.06, S.x3], [r * 0.72, r * 0.34, S.x3]], n, frill);
  s.push(T().turn('y', (PI * 2) / n).move(0, r * 0.26, 0));
  s.lathe([[r * 0.66, -r * 0.1, S.gold], [r * 0.7, r * 0.16, S.gold], [r * 0.4, r * 0.4, S.x3], [0, r * 0.46, S.x3]], n, frill);
  s.pop();
};
/** and nine of them on a string */
const garland = (s, R, y, dip, r, n, m) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * PI * 2;
    s.push(T().move(sin(a) * R, y - dip * (0.5 + 0.5 * cos(a)), cos(a) * R * 0.96).turn('y', a).turn('x', 0.95).turn('y', i * 0.7)); // prettier-ignore
    bloom(s, r * (0.92 + 0.12 * (i % 2)), m);
    s.pop();
  }
};
export const XOLO = {
  head: {
    pupil: [0.5, 0.72, 1.9, 3],
    rest: [0.02, -0.26],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.85, -0.7, 0.95, -0.85, 1.42), h * (bare ? 0.88 : 1), S.fur, [S.pale, (x, y, z) => min(4 * (z - 0.1), -0.27 - y + 0.02 * z)]); // prettier-ignore
      const ear = (k) => curve([[-0.13, -0.12], [-0.3, 0.4], [-0.3, 0.86], [-0.06, 1.36], [0.06, 1.38], [0.26, 0.9], [0.34, 0.4], [0.16, -0.12]], bare ? 4 : 3).map(([x, y]) => [x * k, y * k + (1 - k) * 0.42]); // prettier-ignore
      s.both((q) => {
        // two sails. One stands up, the other one is listening to something else
        s.push(T().move(0.42, 0.5, -0.12).turn('z', q === e ? -0.98 : -0.34).turn('y', 0.16).scale(q === e ? 1.0 : 1.1)); // prettier-ignore
        upright(s, ear(1), S.fur, { y0: -0.07, y1: 0.05, b: 0.03, lift: (x) => abs(x) * 0.2, cuts: [[0, 0, 0, 1]] });
        upright(s, ear(0.72), S.pink, { y0: 0, y1: 0.07, b: 0.01, bl: 0, lift: (x) => abs(x) * 0.2, cuts: [[0, 0, 0, 1]] });
        s.pop();
      });
      // all the hair it has: one lock
      blade(s, bare ? [[0, 0.72, -0.12], [0.02, 0.98, 0.02], [0.2, 1.1, 0.24]] : [[0, 0.7, 0], [0.02, 1.0, -0.02], [-0.12, 1.24, 0.06], [-0.36, 1.3, 0.14]], 0.17, S.mark, 0.5, [0, 0, 1], bare);
      s.push(T().move(0, -0.13, 1.28).turn('x', -0.12));
      s.ball(0.17, 0.115, 0.11, S.pupil, 12, 7);
      s.pop();
      blush(s, f, [0.62, -0.2, 0.56], [0.17, 0.1], { snout: true, spin: 0.1 });
      stroke(s, f, [[-0.2, -0.3], [-0.13, -0.38], [0, -0.41], [0.14, -0.38], [0.24, -0.28]], 0.034, S.pupil); // prettier-ignore
      brows(s, f, [0.36, 0.72, 0.62], [0.15, 0.075], -0.42, S.x2, { rings: 2 });
      inkEyes(s, f, [0.36, 0.2, 0.82], [0.27, 0.3], { n: bare ? 26 : 22 });
      // the petal
      s.push(T().move(e * 0.02, -0.03, 1.13).turn('z', e * -0.7).turn('x', -1.2));
      upright(s, curve([[0, -0.05], [-0.13, 0.12], [-0.1, 0.32], [0.0, 0.27], [0.1, 0.33], [0.13, 0.12]], 3), S.x3, { y0: -0.02, y1: 0.035, b: 0.015, bl: 0.01 }); // prettier-ignore
      s.pop();
      if (!bare) garland(s, 0.86, -0.52, 0.05, 0.26, 10, 16);
    },
  },
  seat: [0.054, 0.13, 0.34],
  coat: ['#5d5f8a', '#b3abd0', '#3d3c66', '#ff6f7d', '#ffffff', '#2a1838', '#ee4b86', '#ffe3c4', '#ff9a1f'],
  factory: { a: '#ff9012', b: '#ffd034', c: '#ee4b86' },
  body: {
    size: 0.068,
    head: [0, 2.98, 0.14],
    armAt: [0.4, 1.86, 0.02],
    foreAt: [0.02, -0.44, 0],
    legAt: [0.2, 0.96, 0],
    tailAt: [0, 1.1, -0.36],
    body(s, h) {
      // the neck, and the collar that goes with it all the way up
      s.net(rod([0, 1.9, 0], [0, 2.6, 0.08], 0.2, 0.19), [-0.3, 1.8, -0.3, 0.3, 2.8, 0.4], h, S.fur);
      const knit = melt(0.2, egg(0, 1.2, 0, 0.62, 0.42, 0.52), egg(0, 1.7, 0.02, 0.46, 0.44, 0.38));
      s.net(both(0.06, knit, (x, y) => 0.94 - y), [-0.8, 0.8, -0.65, 0.8, 2.2, 0.65], h, S.c, [S.x2, (x, y) => 0.075 - abs(y - 1.36)]); // prettier-ignore
      s.lathe([[0.4, 0.84, S.cD], [0.56, 0.84, S.cD], [0.62, 0.92, S.cD], [0.6, 1.02, S.cD], [0.48, 1.04, S.cD]], 18); // prettier-ignore
      s.push(T().move(0, 2.1, 0.03).turn('x', 0.1));
      s.lathe([[0.2, -0.12, S.c], [0.31, -0.1, S.c], [0.27, 0.04, S.c], [0.29, 0.06, S.cL], [0.33, 0.14, S.cL], [0.31, 0.3, S.cL], [0.2, 0.33, S.cL]], 16); // prettier-ignore
      s.pop();
      garland(s, 0.5, 2.02, 0.5, 0.23, 9, 16);
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.44, 0]], [0.2, 0.17]), [-0.35, -0.7, -0.35, 0.35, 0.3, 0.35], h * 0.9, S.c), // prettier-ignore
    // sleeves that end where the fingers do
    fore(s, h) {
      s.net(both(0.04, bone([[0, 0, 0], [0, -0.52, 0.02]], [0.17, 0.25]), (x, y) => -0.56 - y), [-0.35, -0.7, -0.35, 0.35, 0.25, 0.35], h * 0.9, S.c, [S.x2, (x, y) => 0.06 - abs(y + 0.36)]); // prettier-ignore
      for (const x of [-0.1, 0.02, 0.14]) s.push(T().move(x - 0.01, -0.58, 0.05)), s.ball(0.065, 0.13, 0.075, S.fur, 8, 6), s.pop(); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.02, -0.4, 0.05], [0, -0.82, -0.03]], [0.18, 0.105, 0.08]), [-0.3, -1.05, -0.3, 0.3, 0.3, 0.35], h * 0.75, S.fur); // prettier-ignore
      s.net(both(0.03, melt(0.08, egg(0, -0.84, 0.05, 0.16, 0.16, 0.2), egg(0, -0.86, 0.24, 0.2, 0.15, 0.2)), (x, y) => -0.95 - y), [-0.3, -1.05, -0.3, 0.3, -0.6, 0.55], h * 0.75, S.mark); // prettier-ignore
    },
    tail: (s) => blade(s, [[0, 0, 0.1], [0.16, -0.12, -0.3], [0.5, 0.1, -0.52], [0.66, 0.56, -0.5], [0.56, 0.98, -0.44]], 0.11, S.fur, 0.95), // prettier-ignore
    mouthAt: [0, -0.4, 1.0],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.23, 0.16, { from: [0, -0.16, 0.7], way: [0, -0.24, 0.6], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // toes in, shoulders up, both sleeves in front of it: good morning. Is it morning?
    idle: { roll: 0.04, lean: 0.05, tip: -0.17, turn: 0.14, nod: -0.05, aLz: 0.22, aLx: -0.42, fLz: -0.72, fLx: -1.0, aRz: 0.22, aRx: -0.3, fRz: -0.7, fRx: -0.85, legL: 0.05, legR: -0.08 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, fLz: 0.5, fRz: 0.5 },
    attack: { aRx: -1.5, aLx: -1.3, aRz: 0.6, aLz: 0.6, lean: 0.34, nod: -0.3, up: 0.4, legL: 0.5, legR: -0.5 },
  },
};
