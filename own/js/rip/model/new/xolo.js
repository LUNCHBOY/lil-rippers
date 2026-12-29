// The dog without hair, drawn again in the people's style. It starts work before sunrise and it is always cold, so it wears its pullover.
// Big shape: ears like two sails on a long neck. And one petal on its nose that it has not noticed.
import { T, melt, egg, both, rod, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { upright, collar } from '../boss-heads.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { abs, min, max } = Math;
const skull = () => melt(0.2, egg(0, 0.17, -0.06, 0.68, 0.66, 0.64), egg(0, -0.1, 0.12, 0.6, 0.42, 0.52), rod([0, -0.06, 0.4], [0, -0.24, 1.08], 0.36, 0.25)); // prettier-ignore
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
      if (bare) return;
      collar(s, 0.66, -0.56);
      s.net(egg(0, -1.02, -0.04, 0.94, 0.36, 0.88), BOX(1.05, -1.3, -0.6, -1, 0.95), h * 1.2, S.x1);
    },
  },
  seat: [0.054, 0.13, 0.34],
  coat: ['#50527c', '#b3abd0', '#3d3c66', '#ff6f7d', '#ffffff', '#2a1838', '#ee4b86', '#ffe3c4', '#ff9a1f'],
  factory: { a: '#ff9012', b: '#ffd034', c: '#ee4b86' },
  body: {
    size: 0.068,
    head: [0, 2.98, 0.14],
    armAt: [0.4, 1.86, 0.02],
    foreAt: [0.02, -0.44, 0],
    legAt: [0.21, 0.96, 0],
    tailAt: [0, 1.1, -0.36],
    body(s, h) {
      // slim, and well wrapped up: it ends at the hip, and has two light rounds
      s.net(melt(0.2, egg(0, 1.12, -0.01, 0.42, 0.4, 0.36), rod([0, 1.4, 0], [0, 2.6, 0.08], 0.3, 0.19)), [-0.55, 0.6, -0.5, 0.55, 2.85, 0.5], h, S.fur);
      const knit = melt(0.22, egg(0, 1.32, 0, 0.52, 0.4, 0.45), egg(0, 1.76, 0.02, 0.44, 0.4, 0.37));
      s.net(both(0.05, knit, (x, y) => 1.14 - y), [-0.7, 1.0, -0.6, 0.7, 2.25, 0.6], h * 0.95, S.x1, [S.x2, (x, y) => max(0.05 - abs(y - 1.74), 0.05 - abs(y - 1.46))]); // prettier-ignore
      s.lathe([[0.38, 1.06, S.x1], [0.48, 1.06, S.x1], [0.52, 1.12, S.x1], [0.52, 1.2, S.x1], [0.44, 1.23, S.x1]], 24); // prettier-ignore
      s.push(T().move(0, 2.1, 0.03).turn('x', 0.1));
      collar(s, 0.29, 0.02);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[-0.02, 0, 0], [0.02, -0.44, 0]], [0.19, 0.145]), [-0.35, -0.7, -0.35, 0.35, 0.3, 0.35], h * 0.9, S.x1), // prettier-ignore
    fore(s, h) {
      s.lathe([[0.1, -0.13, S.x2], [0.17, -0.13, S.x2], [0.175, 0.02, S.x1], [0.1, 0.05, S.x1]], 14); // prettier-ignore
      s.net(melt(0.05, bone([[0, 0, 0], [0, -0.38, 0.02]], [0.1, 0.095]), egg(0, -0.46, 0.03, 0.15, 0.15, 0.14), ...[-0.08, 0.02, 0.12].map((x) => rod([x * 0.8, -0.5, 0.05], [x, -0.6, 0.07], 0.06, 0.055)), rod([0, -0.42, 0.05], [-0.13, -0.5, 0.13], 0.07, 0.055)), [-0.35, -0.8, -0.3, 0.35, 0.2, 0.35], h * 0.7, S.fur); // prettier-ignore
    },
    leg(s, h) {
      s.net(melt(0.06, bone([[0, 0, 0], [0.02, -0.4, 0.05], [0, -0.82, -0.02]], [0.2, 0.115, 0.085]), both(0.03, melt(0.08, egg(0, -0.8, 0.05, 0.17, 0.2, 0.21), egg(0, -0.79, 0.24, 0.21, 0.2, 0.21)), (x, y) => -0.95 - y)), [-0.35, -1.05, -0.35, 0.35, 0.3, 0.55], h * 0.75, S.fur); // prettier-ignore
    },
    tail: (s) => blade(s, [[0, 0, 0.1], [0.16, -0.12, -0.3], [0.5, 0.1, -0.52], [0.66, 0.56, -0.5], [0.56, 0.98, -0.44]], 0.11, S.fur, 0.95), // prettier-ignore
    mouthAt: [0, -0.4, 1.0],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.23, 0.16, { from: [0, -0.16, 0.7], way: [0, -0.24, 0.6], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // toes in, shoulders up, both paws in front of it: good morning. Is it morning?
    idle: { roll: 0.04, lean: 0.05, tip: -0.17, turn: 0.14, nod: -0.05, aLz: 0.22, aLx: -0.42, fLz: -0.72, fLx: -1.0, aRz: 0.22, aRx: -0.3, fRz: -0.7, fRx: -0.85, legL: 0.05, legR: -0.08 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, fLz: 0.5, fRz: 0.5 },
    attack: { aRx: -1.5, aLx: -1.3, aRz: 0.6, aLz: 0.6, lean: 0.34, nod: -0.3, up: 0.4, legL: 0.5, legR: -0.5 },
  },
};
