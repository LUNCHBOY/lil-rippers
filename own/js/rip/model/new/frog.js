// The frog, drawn again in the people's style. It squats at the corner as if the corner were its own, both cheeks still full of
// the loudest word it knows. Big shape: a flat bun of a head with two domes on it, two balloons, and two knees as high as its elbows.
import { T, melt, egg, twin, both, rod, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, bone } from '../ink.js';
const { hypot, abs, max, min, sin, cos } = Math;
/** the smile runs from one end of the head to the other, a little higher on its left */
const smile = (x) => -0.3 + 0.17 * x * x + 0.05 * x,
  skull = () => melt(0.16, egg(0, -0.12, 0, 1.2, 0.5, 0.82), twin(egg(0.55, 0.38, 0.16, 0.45, 0.54, 0.41))),
  SPOT = curve([[-0.95, 0.1], [-0.5, 0.86], [0.35, 0.92], [0.98, 0.3], [0.72, -0.62], [-0.1, -0.9], [-0.8, -0.66]], 3), // prettier-ignore
  /** a brow like a bean: short, soft, round at both ends */
  BROW = curve([[-1, -0.1], [-0.75, 0.75], [0, 0.95], [0.75, 0.55], [1, -0.35], [0.6, -0.8], [0, -0.45], [-0.7, -0.7]], 3), // prettier-ignore
  SHINE = curve([[-1, -0.2], [-0.3, 0.75], [0.6, 0.7], [1, 0.1], [0.4, 0.15], [-0.3, 0]], 3);
/** a finger or a toe with an orange pad on its end */
const toe = (s, a, b, r, pad, fine) => {
  s.tube([a, b], (t) => r * (1 - 0.25 * t), S.fur, 6);
  s.push(T().move(...b));
  s.ball(...pad, S.x2, fine ? 10 : 7, fine ? 7 : 5);
  s.pop();
};
export const FROG = {
  head: {
    pupil: [0.5, 0.68, 1.9, 3],
    rest: [-0.02, -0.04],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        few = bare ? {} : { rings: 2 };
      s.net(f, BOX(1.35, -0.75, 1.0, -0.95, 1.0), h * (bare ? 0.95 : 1.1), S.fur, [S.pale, (x, y, z) => min(3 * (z + 0.25), smile(x) - y)]);
      s.both((e) => {
        // cheeks full of a very loud word. One plane of light on each, cut out with scissors
        const c = egg(1.06, -0.5, 0.22, 0.44, 0.38, 0.42);
        s.push(T().move(1.06, -0.5, 0.22));
        s.ball(0.44, 0.38, 0.42, S.x1, bare ? 18 : 14, bare ? 12 : 9);
        s.pop();
        s.decal(c, { from: [1.06, -0.5, 0.22], way: [0.12, 0.62, 0.75], size: [0.24, 0.13], spin: -0.35, out: SHINE, slot: S.x3, lift: 0.014, rings: 2 }); // prettier-ignore
        mark(s, f, [0.13, 0.05, 0.8], [0.05, 0.03], 0.5, S.mark, { lift: 0.012, ...few });
        if (e > 0) mark(s, f, [0.75, 0.42, -0.1], [0.2, 0.15], 0.3, S.mark, { from: [0.55, 0.36, 0], lift: 0.014, out: SPOT, ...few });
        else mark(s, f, [0.86, 0.32, 0.1], [0.2, 0.15], -0.5, S.mark, { lift: 0.014, out: SPOT, ...few });
      });
      blush(s, f, [0.72, -0.04, 0.62], [0.2, 0.085], { snout: true, spin: 0.1 });
      stroke(s, f, [-1.06, -0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.06].map((x) => [x, smile(x) + (abs(x) > 1 ? 0.05 : 0)]), 0.05, S.pupil); // prettier-ignore
      brows(s, f, [0.0, 0.8, 0.52], [0.18, 0.08], -0.24, S.mark, { from: [0.55, 0.36, 0.16], out: BROW, rings: 2 });
      inkEyes(s, f, [0.0, 0.02, 1], [0.38, 0.37], { from: [0.55, 0.36, 0.16], ...(bare ? {} : { n: 22 }) });
      if (bare) return;
      // its throat, down into the ring
      s.push(T().move(0, -0.76, 0.0));
      s.ball(0.66, 0.42, 0.56, S.pale, 14, 6);
      s.pop();
    },
  },
  seat: [0.05, 0.13, 0.36],
  hat: [0, 0.72, -0.12, 0.9, 0.12, 0, 0.3],
  coat: ['#52cf3e', '#fff3b0', '#177a44', '#ff6f7d', '#ffffff', '#2a1838', '#ffb52e', '#ff7a38', '#ffe08a'],
  factory: { a: '#ffc83d', b: '#fff1d6', c: '#e8447a' },
  body: {
    size: 0.091,
    head: [0, 2.12, 0.12],
    armAt: [0.52, 1.42, 0.04],
    foreAt: [0.02, -0.44, 0],
    legAt: [0.34, 0.615, 0],
    body(s, h) {
      // a pear that has sat down, pale from the throat to where it sits
      const f = melt(0.28, egg(0, 0.76, 0.02, 0.6, 0.5, 0.5), egg(0, 1.34, 0.02, 0.46, 0.44, 0.38));
      s.net(f, [-0.8, 0.15, -0.65, 0.8, 1.95, 0.75], h, S.fur, [S.pale, (x, y, z) => 0.44 - hypot(x, (y - 0.86) * (y > 0.86 ? 0.2 : 0.75)) - max(0, 0.2 - z) * 2]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[-0.04, 0.02, 0], [0.02, -0.46, 0]], [0.19, 0.12]), [-0.35, -0.7, -0.35, 0.35, 0.35, 0.35], h * 0.8, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.2, 0], [0, -0.42, 0]], [0.12, 0.125, 0.09]), [-0.25, -0.6, -0.25, 0.25, 0.25, 0.25], h * 0.75, S.fur);
      for (const a of [-0.65, -0.05, 0.55]) toe(s, [0, -0.42, 0], [sin(a) * 0.32, -0.46 - cos(a) * 0.3, 0.03], 0.07, [0.1, 0.1, 0.08], true);
    },
    leg(s, h) {
      // folded once and once again: it could be at the other end of the street before you have said so
      s.net(bone([[0, 0, 0], [0.62, 0.34, 0.4]], [0.29, 0.19]), [-0.4, -0.4, -0.4, 1.0, 0.75, 0.8], h, S.fur);
      s.net(bone([[0.62, 0.34, 0.4], [0.42, -0.46, 0.06]], [0.18, 0.1]), [0.1, -0.7, -0.2, 1.0, 0.7, 0.75], h * 0.8, S.fur);
      const toes = [-0.35, 0.2, 0.75].map((a) => [0.4 + sin(a) * 0.62, -0.51, 0.04 + cos(a) * 0.62]);
      s.net(melt(0.07, ...toes.map((q) => rod([0.41, -0.47, 0.0], q, 0.12, 0.085))), [0.05, -0.75, -0.25, 1.0, -0.2, 0.85], h * 0.8, S.fur);
      for (const q of toes) {
        s.push(T().move(...q));
        s.ball(0.145, 0.105, 0.145, S.x2, 10, 7);
        s.pop();
      }
    },
    mouthAt: [0, -0.34, 0.78],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.8, 0.26, { way: [0, -0.3, 0.86], lift: 0.05, tongue: S.pink });
    },
  },
  own: {
    // elbows on its knees, hands hanging: sit down, there is time
    idle: { up: 0.01, roll: 0.03, tip: -0.12, turn: 0.16, nod: -0.04, lean: 0.1, twist: -0.08, aLz: 0.75, aLx: -0.55, fLx: -0.5, fLz: -0.55, aRz: 0.75, aRx: -0.55, fRx: -0.5, fRz: -0.55 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, aLx: -0.2, aRx: -0.2, fLz: 0.5, fRz: 0.5 },
    attack: { aLx: -1.2, aRx: -1.2, aLz: 1.1, aRz: 1.1, lean: 0.34, nod: -0.3, up: 0.55, twist: 0, turn: 0, legL: 1.0, legR: 1.0 }, // prettier-ignore
  },
};
