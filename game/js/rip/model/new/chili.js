// The chili, drawn again in the people's style. It boils over ten times a day, and always from joy. Big shape: one bold hook from the stalk
// to the tip. The green cap has turned into hair combed to one side, a black belt that is whatever colour you paint it, and shoes too large.
import { T, poly, curve, circle, smooth, melt, both, egg, rod, twin } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blade, bone, scarf, cut } from '../ink.js';
import { band } from './panda.js';
const { PI, sin, cos, min, max } = Math;
const skull = () => melt(0.3, twin(egg(0.3, 0.22, -0.02, 0.62, 0.64, 0.66)), egg(0, -0.36, 0.04, 0.66, 0.7, 0.6)),
  /** a flame that lies down: thick at the nose, two tongues outside */
  FLAME = poly([[-1, -0.4, 0.2], [-0.85, 0.7, 0.3], [-0.1, 0.95, 0.3], [1.15, 0.75], [0.5, 0.2, 0.1], [1.0, -0.45], [0.1, -0.6, 0.3]]),
  /** the widest smile on the table, higher on one side */
  GRIN = curve([[-1, 0.42], [-0.5, 0.16], [0, 0.1], [0.5, 0.24], [1.02, 0.72], [0.86, -0.1], [0.42, -0.72], [-0.04, -0.9], [-0.5, -0.66], [-0.86, -0.12]], 3), // prettier-ignore
  /** from the shoulders to the tip, which has turned up again */
  hook = () => melt(0.2, egg(0, 1.98, 0.04, 0.62, 0.6, 0.56), rod([0, 1.7, 0.02], [0.14, 1.2, 0], 0.52, 0.38), rod([0.14, 1.2, 0], [0.0, 0.82, -0.04], 0.38, 0.31), rod([0.0, 0.82, -0.04], [-0.5, 0.52, -0.12], 0.31, 0.23), rod([-0.5, 0.52, -0.12], [-1.06, 0.58, -0.16], 0.23, 0.14), rod([-1.06, 0.58, -0.16], [-1.4, 1.02, -0.18], 0.14, 0.02)); // prettier-ignore
export const CHILI = {
  head: {
    pupil: [0.43, 0.68, 1.9, 2],
    rest: [-0.02, -0.12],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.1, bare ? -1.15 : -0.9, 1, -0.85, 0.85), h * (bare ? 1 : 1.12), S.fur);
      s.push(T().scale(e, 1, 1));
      // the cap: five leaves from one point, combed to one side
      const o = [0.36, 0.84, -0.06];
      blade(s, [o, [-0.06, 1.0, 0.2], [-0.5, 0.86, 0.36], [-0.94, 0.46, 0.34]], 0.25, S.x1, 0.35, [0, 0.5, 1], bare);
      blade(s, [o, [0.28, 0.92, 0.3], [0.12, 0.8, 0.58], [-0.04, 0.6, 0.74]], 0.17, S.x2, 0.35, [0, 0.4, 1], bare);
      blade(s, [o, [0.7, 0.74, 0.22], [0.92, 0.46, 0.34], [0.98, 0.1, 0.34]], 0.23, S.x1, 0.35, [0.6, 0.4, 1], bare);
      blade(s, [o, [0.7, 0.74, -0.34], [0.94, 0.4, -0.5]], 0.24, S.x2, 0.35, [0.6, 0.6, -0.4], bare);
      blade(s, [o, [0.0, 0.86, -0.44], [-0.4, 0.5, -0.7]], 0.26, S.x1, 0.35, [0, 1, -0.4], bare);
      // the stalk, with a swagger
      s.tube(smooth([[0.34, 0.74, -0.08], [0.4, 1.06, -0.12], [0.6, 1.3, -0.1], [0.92, 1.36, -0.02], [1.12, 1.2, 0.04]], 3), (t) => 0.2 - 0.09 * min(1, t * 1.7) + (t > 0.9 ? 0.03 : 0), (i) => (i > 10 ? S.x2 : S.x1), bare ? 9 : 7); // prettier-ignore
      s.pop();
      s.shut(() => {
        s.decal(f, { way: [0, -0.36, 1], out: GRIN, size: [0.44 * e, 0.3].map(Math.abs), slot: S.pupil, lift: 0.02, rings: 3 });
        s.decal(f, { way: [0.02, -0.47, 1], out: circle(1, 16), size: [0.22, 0.1], slot: S.pink, lift: 0.036, rings: 2 });
      });
      // one plane of light on the shoulder
      mark(s, f, [-0.9 * e, 0.2, 0.36], [0.07, 0.26], -0.1 * e, S.pale, { lift: 0.01, rings: 2 });
      brows(s, f, [0.4, 0.58, 0.78], [0.17, 0.08], -0.36, S.pupil, { out: FLAME, rings: 2 });
      inkEyes(s, f, [0.35, 0.13, 0.86], [0.25, 0.32], { n: bare ? 30 : 22 });
      if (!bare) scarf(s, [0, -0.72, 0], [0.84, 0.82], 0.16, 0.02);
    },
  },
  seat: [0.053, 0.14, 0.36],
  hat: [-0.16, 0.82, 0.02, 0.82, 0.04, -0.16],
  coat: ['#e8322c', '#ff9468', '#a01c40', '#ff8f9c', '#ffffff', '#2a1838', '#56aa46', '#2a6e4c'],
  factory: { a: '#ffc83d', b: '#fff1d6', c: '#ffc83d' },
  body: {
    size: 0.077,
    head: [0.06, 2.42, 0],
    armAt: [0.54, 1.92, 0.02],
    foreAt: [0.01, -0.44, 0],
    legAt: [0.21, 0.96, 0.08],
    body(s, h) {
      const f = hook();
      s.net(f, [-1.6, 0.1, -0.8, 0.85, 2.05, 0.8], h, S.fur);
      const n = [-0.2, 0.97, 0.06];
      band(s, f, [0.12, 1.26, 0], n, 0.05, 2.7, S.c, { out: 0.02 });
      // a knot, and two ends that are already in the next fight
      s.push(T().move(0.24, 1.24, 0.44));
      s.ball(0.15, 0.13, 0.1, S.cL, 10, 7);
      s.pop();
      blade(s, [[0.24, 1.26, 0.46], [0.52, 1.2, 0.58], [0.82, 1.34, 0.54], [1.14, 1.24, 0.44]], 0.15, S.c, 0.25, [0, 0.3, 1]); // prettier-ignore
      blade(s, [[0.24, 1.22, 0.46], [0.42, 1.0, 0.58], [0.68, 0.92, 0.56], [0.84, 0.66, 0.48]], 0.14, S.cD, 0.25, [0, 0.3, 1]); // prettier-ignore
      mark(s, f, [-0.7, 0.05, 0.62], [0.06, 0.24], 0.16, S.pale, { from: [-0.1, 1.72, 0], lift: 0.01 });
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.01, -0.44, 0]], [0.12, 0.085]), [-0.25, -0.65, -0.25, 0.25, 0.25, 0.25], h * 0.7, S.x2), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.34, 0]], [0.085, 0.09]), [-0.25, -0.55, -0.25, 0.25, 0.2, 0.25], h * 0.7, S.x2); // prettier-ignore
      s.push(T().move(0, -0.32, 0));
      s.lathe([[0.1, -0.06, S.cream], [0.17, -0.04, S.cream], [0.18, 0.03, S.cream], [0.1, 0.06, S.cream]], 14); // prettier-ignore
      s.pop();
      const hand = melt(0.05, egg(0, -0.52, 0, 0.19, 0.18, 0.14), rod([-0.02, -0.58, 0.0], [-0.03, -0.82, 0.04], 0.095, 0.08), rod([0.1, -0.58, 0], [0.14, -0.78, 0.03], 0.09, 0.075), rod([-0.1, -0.5, 0.05], [-0.27, -0.6, 0.15], 0.085, 0.07)); // prettier-ignore
      s.net(hand, [-0.45, -1.0, -0.25, 0.35, -0.28, 0.32], h * 0.78, S.white);
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.03, -0.36, 0.05], [0.02, -0.66, 0]], [0.13, 0.1, 0.09]), [-0.25, -0.85, -0.25, 0.25, 0.25, 0.3], h * 0.75, S.x2); // prettier-ignore
      // boots for stamping
      const boot = melt(0.08, rod([0.02, -0.56, -0.02], [0.02, -0.76, 0], 0.17, 0.18), egg(0.05, -0.82, 0.24, 0.26, 0.2, 0.34));
      s.net(both(0.03, both(0.03, boot, (x, y) => -0.9 - y), (x, y) => y + 0.5), [-0.35, -1.0, -0.35, 0.45, -0.35, 0.72], h * 0.85, S.c, [S.cD, (x, y) => y + 0.6]); // prettier-ignore
      s.push(T().move(0.05, -0.97, 0.14));
      s.plate(curve([[-0.24, 0.26], [-0.27, -0.2], [-0.18, -0.46], [0.18, -0.46], [0.27, -0.2], [0.24, 0.26], [0, 0.34]], 4), { y0: 0, y1: 0.11, b: 0.02, bl: 0.02, top: S.white }); // prettier-ignore
      s.pop();
    },
    mouthAt: [0, -0.4, 0.62],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.46, 0.34, { way: [0, -0.38, 1], lift: 0.04, tongue: S.pink });
    },
  },
  own: {
    // come on! One fist on the hip, the other one up
    idle: { up: 0.09, roll: 0.1, tip: -0.18, turn: 0.12, nod: -0.05, twist: -0.1, aLz: 1.25, aLx: -0.2, fLz: 1.35, fLx: -0.2, aRz: 0.95, aRx: 0.15, fRz: -1.75, fRx: -0.2, legL: -0.22, legR: 0.12 }, // prettier-ignore
    happy: { aLz: 1.7, aRz: 1.7 },
    attack: { aRx: -1.6, aRz: 0.35, lean: 0.24, nod: -0.2 },
  },
};
