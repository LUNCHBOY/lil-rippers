// The bee, drawn again in the people's style. Foreman of everything: dungarees, big gloves, no time, and a flower on one feeler that nobody
// has dared to mention. Big shape: a ball with two balls on stalks, and fists on its hips.
import { T, melt, egg, twin, both, carve, poly, curve, rod } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, blush, blade, scarf, bone } from '../ink.js';
import { FLAG, smooth } from '../geo.js';
const { sin, cos, PI, abs, max, min } = Math,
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
      if (bare) return;
      // the bib and the straps come up out of the core
      scarf(s, [0, -0.7, 0], [0.84, 0.82], 0.15, 0.03);
      for (const x of [-0.4, 0.4]) {
        s.push(T().move(x, -0.64, 0.84).turn('y', x * 1.2).turn('x', -0.7));
        s.ball(0.12, 0.12, 0.06, S.x1, 10, 5);
        s.pop();
      }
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
      const f = melt(0.24, egg(0, 1.06, 0, 0.62, 0.54, 0.56), egg(0, 1.52, 0.02, 0.44, 0.4, 0.4));
      s.net(f, [-0.8, 0.4, -0.75, 0.8, 2.05, 0.75], h, S.fur, [S.mark, (x, y) => 0.12 - abs(y - 1.52)]);
      // dungarees, cut for somebody with fewer curves
      const loose = (x, y, z) => f(x, y, z) - 0.07 - 0.06 * max(0, 1.1 - y),
        bib = (x, y, z) => min(y - 1.2, max(abs(x) - 0.36 + 0.12 * (y - 1.2), y - 1.66, 0.12 - z));
      s.net(both(0.025, loose, bib), [-0.9, 0.35, -0.85, 0.9, 1.8, 0.9], h * 0.95, S.c);
      const on = (d) => (x, y, z) => loose(x, y, z) - d;
      // a pocket for the pencil it keeps losing
      s.decal(on(0), { from: [0, 1.38, 0], way: [0, 0, 1], out: poly([[-0.2, 0.14], [-0.2, -0.08, 0.02], [0, -0.2, 0.05], [0.2, -0.08, 0.02], [0.2, 0.14]]), slot: S.cL, lift: 0.03, rings: 2 }); // prettier-ignore
      s.both((e) => {
        // one strap does its work. The other one has gone home
        if (e > 0) s.tube(smooth([[0.27, 1.56, 0.44], [0.34, 1.76, 0.36], [0.36, 1.92, 0.08], [0.32, 1.78, -0.3], [0.26, 1.3, -0.56]], 3), 0.105, S.cD, 6, { flat: 0.35, up: [0, 0, 1] }); // prettier-ignore
        else s.tube(smooth([[0.27, 1.58, 0.45], [0.42, 1.46, 0.52], [0.56, 1.22, 0.6], [0.6, 0.94, 0.62]], 3), 0.105, S.cD, 6, { flat: 0.35, up: [0, 0, 1] }); // prettier-ignore
        s.push(T().move(0.27, 1.56, 0.51).turn('x', -0.15));
        s.ball(0.095, 0.095, 0.045, S.x1, 12, 6);
        s.pop();
      });
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.03, -0.42, 0]], [0.18, 0.13]), [-0.35, -0.65, -0.3, 0.35, 0.3, 0.3], h * 0.75, S.fur, [S.mark, (x, y) => -0.2 - y]), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.3, 0]], [0.145, 0.14]), [-0.3, -0.5, -0.3, 0.3, 0.25, 0.3], h * 0.75, S.mark);
      // gloves: a cuff that stands off, a fist and a thumb
      s.push(T().move(0, -0.3, 0).turn('x', PI));
      s.lathe([[0.1, -0.08, S.x1], [0.2, -0.1, S.x1], [0.17, 0.08, S.x1], [0.1, 0.1, S.x1]], 12);
      s.pop();
      s.net(melt(0.05, egg(0, -0.52, 0.03, 0.23, 0.21, 0.2), rod([0.02, -0.46, 0.14], [-0.13, -0.58, 0.26], 0.09, 0.08)), [-0.35, -0.85, -0.3, 0.35, -0.2, 0.45], h * 0.75, S.x1); // prettier-ignore
    },
    leg(s, h) {
      // wide trousers, rolled up over boots
      s.net(both(0.03, bone([[0, 0.02, 0], [0.04, -0.36, 0]], [0.3, 0.25]), (x, y) => -0.36 - y), [-0.45, -0.55, -0.4, 0.45, 0.4, 0.4], h * 0.9, S.c, [S.cL, (x, y) => -0.22 - y]); // prettier-ignore
      s.net(both(0.03, melt(0.08, rod([0.04, -0.3, 0], [0.04, -0.55, 0], 0.17, 0.18), egg(0.06, -0.56, 0.16, 0.25, 0.2, 0.32)), (x, y) => -0.7 - y), [-0.35, -0.85, -0.35, 0.45, 0, 0.6], h * 0.8, S.x1); // prettier-ignore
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
    idle: { lean: 0.07, roll: 0.05, tip: -0.12, twist: -0.1, turn: 0.16, nod: -0.08, aLz: 0.92, aLx: 0.1, fLz: -1.65, fLx: -0.15, aRz: 0.92, aRx: 0.1, fRz: -1.65, fRx: -0.15, legL: -0.2, legR: 0.14 }, // prettier-ignore
    attack: { up: 0.4, aRx: -1.5, aLx: -1.5, aRz: 0.4, aLz: 0.4, twist: 0, turn: 0, lean: 0.34, nod: -0.3, legL: 0.5, legR: 0.7 }, // prettier-ignore
  },
};
