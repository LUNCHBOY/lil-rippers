// The bee, drawn again in the people's style. Foreman of everything: a belly like a barrel, no time, and a flower on one feeler that nobody
// has dared to mention. Big shape: a ball with two balls on stalks, and fists on its hips.
import { T, melt, egg, twin, both, poly, curve, rod } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, blush, blade, bone } from '../ink.js';
import { FLAG, smooth } from '../geo.js';
const { sin, cos, PI, abs, max } = Math,
  TAU = PI * 2;
const skull = () => melt(0.22, egg(0, 0.04, -0.02, 0.94, 0.8, 0.82), twin(egg(0.44, -0.28, 0.2, 0.44, 0.36, 0.5)));
const sheet = (s, out, slot, z0, z1, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: z0, y1: z1, b: 0.025, bl: 0.015, top: slot, side: slot, edge: slot, low: slot, ...o });
  s.pop();
};
/** five petals, cut out with scissors */
const PETALS = curve(Array.from({ length: 5 }, (_, i) => [[-0.5, 0.15], [-0.3, 0.4], [0, 0.52], [0.3, 0.4]].map(([t, r]) => { const a = ((i + t) / 5) * TAU; return [sin(a) * r, cos(a) * r]; })).flat(), 2); // prettier-ignore
/** a wing: one clean drop, straight below and round above */
const PANE = curve([[-0.04, -0.06], [0.34, 0.0], [0.78, 0.22], [1.0, 0.56], [0.84, 0.82], [0.44, 0.74], [0.08, 0.34]], 3),
  PANE2 = curve([[-0.02, 0.08], [0.3, 0.06], [0.72, -0.04], [0.82, -0.26], [0.58, -0.42], [0.2, -0.24]], 3);
const wing = (s) => {
  sheet(s, PANE2, S.white, -0.06, -0.01);
  sheet(s, PANE, S.pale, -0.02, 0.035, { edge: S.white, side: S.white });
};
/** short, thick and straight: the brow of somebody with a list */
const DASH = poly([[-1, -0.55, 0.3], [-0.9, 0.8, 0.3], [0.95, 0.62, 0.25], [1, -0.7, 0.25]]);
export const BEE = {
  head: {
    pupil: [0.49, 0.8, 1.9, 3],
    rest: [0, -0.04],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      // one broad stripe, over the top
      s.net(f, BOX(1.1, -0.9, 1, -1, 0.95), h * (bare ? 0.98 : 1.1), S.fur, [S.mark, (x, y, z) => 0.17 - abs(y * 0.86 - z * 0.5 - 0.58)]);
      s.both((e) => {
        const end = e > 0 ? [0.84, 1.3, 0.2] : [0.8, 1.36, 0.22];
        s.tube(smooth([[0.3, 0.6, 0.08], [0.36, 1.0, 0.2], [0.58, 1.24, 0.24], end], bare ? 4 : 3), (t) => 0.1 - 0.02 * t, S.mark, bare ? 8 : 6);
        s.push(T().move(...end));
        if (e > 0) s.ball(0.23, 0.22, 0.22, S.x1, bare ? 16 : 10, bare ? 10 : 7);
        else {
          s.push(T().turn('x', -0.22).turn('z', 0.2).turn('y', 0.15));
          sheet(s, PETALS, S.x3, -0.06, 0.06);
          s.push(T().move(0, 0, 0.07));
          s.ball(0.19, 0.19, 0.08, S.x1, 12, 6);
          s.pop();
          s.pop();
        }
        s.pop();
        // one of them is always up: is that so?
        s.decal(f, { way: [0.3, e > 0 ? 0.7 : 0.6, 0.72], size: [0.17, 0.06], spin: e > 0 ? -0.22 : -0.06, slot: S.mark, out: DASH, lift: 0.035, sink: 0.035, rings: 2, flag: FLAG.brow }); // prettier-ignore
        if (bare) return;
        s.push(T().move(0.7, 0.3, -0.5).turn('z', 0.1).turn('y', 0.2));
        wing(s);
        s.pop();
      });
      blush(s, f, [0.72, -0.24, 0.66], [0.22, 0.13], { snout: true, spin: 0.1 });
      // a line, and the tip of its tongue: it is concentrating
      s.shut(() => {
        s.decal(f, { way: [0.2, -0.53, 0.8], size: [0.09, 0.09], out: poly([[-1, 0.9], [-0.9, -0.5, 0.5], [0, -1, 0.6], [0.9, -0.5, 0.5], [1, 0.9]]), slot: S.x2, lift: 0.035, rings: 2, spin: 0.25 }); // prettier-ignore
      });
      stroke(s, f, [[-0.22, -0.3], [-0.14, -0.38], [0, -0.42], [0.18, -0.38], [0.36, -0.22]], 0.042, S.pupil, { out: 0.02 });
      inkEyes(s, f, [0.28, 0.17, 0.88], [0.26, 0.36], bare ? {} : { n: 22 });
    },
  },
  seat: [0.054, 0.13, 0.4],
  hat: [0, 0.8, -0.08, 0.9, 0.12, 0],
  coat: ['#ffd23f', '#dcf3f5', '#43274f', '#ff7f8f', '#ffffff', '#2a1838', '#ff9f38', '#ff5f6f', '#ff6fa3'],
  factory: { a: '#2f8fd0', b: '#fff1d6', c: '#2f8fd0' },
  body: {
    size: 0.077,
    head: [0, 2.44, 0.06],
    armAt: [0.5, 1.6, 0.04],
    foreAt: [0.03, -0.42, 0],
    legAt: [0.27, 0.72, 0],
    wingAt: [0.2, 1.5, -0.42],
    tailAt: [0, 0.98, -0.52],
    float: 0.16,
    hum: 0.4,
    body(s, h) {
      // a barrel with two hoops, and they lean back the way it was filled
      const f = melt(0.24, egg(0, 1.02, 0, 0.68, 0.58, 0.62), egg(0, 1.54, 0.02, 0.46, 0.4, 0.42));
      s.net(f, [-0.85, 0.3, -0.8, 0.85, 2.05, 0.8], h * 0.95, S.fur, [S.mark, (x, y, z) => { const t = y + z * 0.14; return max(0.12 - abs(t - 1.46), 0.12 - abs(t - 0.87)); }]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[-0.02, 0, 0], [0.03, -0.42, 0]], [0.15, 0.11]), [-0.35, -0.65, -0.3, 0.35, 0.3, 0.3], h * 0.75, S.mark),
    fore: (s, h) => s.net(melt(0.05, bone([[0, 0, 0], [0, -0.32, 0]], [0.112, 0.1]), egg(0, -0.46, 0.03, 0.19, 0.17, 0.17), rod([0.02, -0.42, 0.12], [-0.12, -0.5, 0.22], 0.075, 0.065)), [-0.35, -0.75, -0.3, 0.35, 0.25, 0.4], h * 0.72, S.mark), // prettier-ignore
    leg(s, h) {
      s.net(bone([[0, 0.02, 0], [0.04, -0.44, 0]], [0.18, 0.11]), [-0.35, -0.65, -0.35, 0.35, 0.3, 0.35], h * 0.8, S.mark);
      // it has stood in pollen, up to the ankles
      s.net(both(0.04, melt(0.05, egg(0.05, -0.53, 0.04, 0.21, 0.19, 0.24), egg(-0.05, -0.58, 0.25, 0.13, 0.14, 0.17), egg(0.17, -0.58, 0.23, 0.13, 0.14, 0.17)), (x, y) => -0.7 - y), [-0.3, -0.85, -0.3, 0.4, -0.25, 0.5], h * 0.8, S.x1);
    },
    tail: (s) => blade(s, [[0, 0.02, 0.12], [0, -0.04, -0.2], [0, 0.08, -0.5]], 0.17, S.mark, 0.9, [0, 1, 0]),
    wing(s) {
      s.push(T().turn('z', 0.12).scale(1.05));
      wing(s);
      s.pop();
    },
    mouthAt: [0, -0.38, 0.8],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.29, 0.19, { way: [0, -0.41, 0.9], lift: 0.05, tongue: S.x2 });
    },
  },
  own: {
    // both fists on its hips, leaning in: and who told you to stand there?
    idle: { lean: 0.07, roll: 0.05, tip: -0.12, twist: -0.1, turn: 0.16, nod: -0.08, aLz: 0.95, aLx: 0.05, fLz: -1.42, fLx: -0.45, aRz: 0.95, aRx: 0.05, fRz: -1.42, fRx: -0.45, legL: -0.2, legR: 0.14 }, // prettier-ignore
    attack: { up: 0.4, aRx: -1.5, aLx: -1.5, aRz: 0.4, aLz: 0.4, twist: 0, turn: 0, lean: 0.34, nod: -0.3, legL: 0.5, legR: 0.7 }, // prettier-ignore
  },
};
