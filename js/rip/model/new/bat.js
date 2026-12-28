// The bat, drawn again in the people's style. Everybody else is going to bed and it has just got up. Big shape: two ears larger than the rest
// of it. Pyjamas, nightcap, wings like a cape that has a lining: the night is the best part of the day.
import { T, TAU, poly, curve, circle, melt, both, egg, twin, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, scarf, bone, cut } from '../ink.js';
import { sheet, over } from './panda.js';
const { PI, sin, cos, abs, min } = Math;
const skull = () => melt(0.2, egg(0, 0.02, -0.02, 0.84, 0.7, 0.7), twin(egg(0.36, -0.26, 0.24, 0.42, 0.34, 0.42)));
/** its cap, stripes as broad as a hand. It takes it off when somebody gives it a hat (s.hat) */
const cap = (s, bare) => {
  s.tube(Array.from({ length: 16 }, (_, i) => [cos((i / 16) * TAU) * 0.42, 0.04, sin((i / 16) * TAU) * 0.42]), 0.12, S.cream, bare ? 7 : 5, { loop: true }); // prettier-ignore
  const line = smooth([[0, 0.02, 0], [0.02, 0.34, -0.02], [0.2, 0.68, 0.02], [0.54, 0.78, 0.14], [0.84, 0.52, 0.28], [0.92, 0.2, 0.36]], 2); // prettier-ignore
  s.tube(line, (t) => 0.42 * (1 - t) ** 0.8 + 0.06, (i) => (i % 4 > 1 ? S.cream : S.c), bare ? 11 : 8); // prettier-ignore
  s.push(T().move(0.93, 0.08, 0.38));
  s.ball(0.18, 0.18, 0.18, S.x3, bare ? 12 : 8, bare ? 8 : 6);
  s.pop();
};
const trunk = () => melt(0.22, egg(0, 1.08, 0, 0.44, 0.42, 0.38), egg(0, 1.5, 0.02, 0.36, 0.34, 0.3));
export const BAT = {
  head: {
    // as open as eyes go
    pupil: [0.52, 0.62, 1.9, 3],
    rest: [-0.12, -0.02],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e0 = bare ? 1 : -1;
      s.net(f, BOX(0.98, -0.8, 0.85, -0.85, 0.85), h * (bare ? 0.95 : 1.08), S.fur);
      s.push(T().scale(1, bare ? 1 : 0.9, 1));
      s.both((e) => {
        // ears for hearing a biscuit break three gardens away: straight inside, a bow outside. One of them has just heard one
        const tip = e === e0 ? [[1.1, 1.22, -0.06], [1.34, 1.52, 0.02], [1.62, 1.5, 0.1]] : [[1.0, 1.26, -0.08], [1.18, 1.74, -0.1]]; // prettier-ignore
        blade(s, [[0.4, 0.2, -0.1], [0.72, 0.68, -0.06], ...tip], 0.58, S.fur, 0.2, [-0.25, 0, 1], bare);
        blade(s, [[0.52, 0.42, 0.04], [0.78, 0.78, 0.06], ...(e === e0 ? [[1.08, 1.16, 0.06], [1.26, 1.36, 0.1]] : [[1.0, 1.2, 0.04], [1.12, 1.52, 0.0]])], 0.36, S.x1, 0.2, [-0.25, 0, 1], bare); // prettier-ignore
      });
      s.pop();
      s.both(() => {
        // a tuft on each cheek
        blade(s, [[0.55, -0.16, 0.14], [0.9, -0.28, 0.08], [1.14, -0.44, -0.02]], 0.24, S.fur, 0.6, [0, 0, 1], bare);
        // two moons, and in them the eyes
        s.decal(f, { way: [0.42, 0.04, 0.76], out: circle(1, bare ? 26 : 18), size: [0.44, 0.45], slot: S.pale, lift: bare ? 0.02 : 0.03, rings: 3 }); // prettier-ignore
      });
      s.push(T().move(0, -0.17, 0.77).turn('x', -0.2));
      s.ball(0.1, 0.07, 0.07, S.x1, bare ? 12 : 8, 6);
      s.pop();
      blush(s, f, [0.5, -0.33, 0.7], [0.13, 0.065], { snout: true, on: S.pale, lift: 0.036 });
      // "Ah!"
      s.shut(() => {
        s.decal(f, { way: [0, -0.4, 0.78], size: [0.15, 0.13], out: curve([[-1, 0.62], [0, 0.78], [1, 0.62], [0.8, -0.4], [0, -1], [-0.8, -0.4]], 4), slot: S.pupil, lift: 0.026, rings: 2 }); // prettier-ignore
        s.decal(f, { way: [0, -0.455, 0.78], size: [0.09, 0.055], out: circle(1, 12), slot: S.pink, lift: 0.04, rings: 1 });
      });
      brows(s, f, [0.44, 0.7, 0.6], [0.2, 0.085], -0.02, S.pale, { out: BROWS.thin, rings: 2 });
      inkEyes(s, over(f, bare ? 0.022 : 0.034), [0.42, 0.04, 0.78], [0.33, 0.35], { lid: S.pale, n: bare ? 30 : 22 });
      s.push(T().move(0, 0.64, -0.08).scale(e0 * 0.86, 0.86, 0.86).turn('x', -0.12).turn('z', -0.1));
      if (!s.hat) cap(s, bare);
      s.pop();
      if (!bare) scarf(s, [0, -0.68, 0], [0.82, 0.8], 0.15, 0.03);
    },
  },
  seat: [0.053, 0.13, 0.38],
  hat: [0, 0.68, -0.08, 0.92, 0.1, 0],
  coat: ['#4a55a4', '#d8dcff', '#2b2a66', '#ff6f8a', '#ffffff', '#2a1838', '#ff8a7c', '#58b8d8', '#ff7a4a'],
  factory: { a: '#ffc83d', b: '#fff1d6', c: '#ffc83d' },
  body: {
    size: 0.08,
    head: [0, 2.28, 0.08],
    armAt: [0.3, 1.66, -0.02],
    legAt: [0.17, 0.78, 0.02],
    float: 0.06,
    body(s, h) {
      // pyjamas, one size too large, three buttons
      const f = trunk(),
        g = both(0.04, (x, y, z) => f(x, y, z) - 0.05 - 0.12 * Math.max(0, 1.3 - y), (x, y) => 0.74 - y);
      s.net(g, [-0.75, 0.6, -0.7, 0.75, 2.0, 0.7], h, S.c, [S.cL, (x, y) => 0.86 - y]);
      for (const y of [1.46, 1.2, 0.98]) {
        s.decal(g, { from: [0, y, 0], way: [0, 0, 1], size: [0.055, 0.055], out: circle(1, 10), slot: S.cD, lift: 0.03, rings: 1 });
      }
      s.both(() => {
        // a round collar
        s.push(T().move(0.17, 1.72, 0.3).turn('x', -0.55).turn('z', 0.16));
        sheet(s, poly([[-0.17, 0.12], [-0.17, -0.1, 0.05], [0.06, -0.2, 0.1], [0.26, 0.0, 0.1], [0.22, 0.16]], 0.5), S.cream, { y0: -0.03, y1: 0.03 }); // prettier-ignore
        s.pop();
      });
    },
    arm(s) {
      // a wing hangs from the shoulder like one half of a cape: three points below, coral lining, long fingers
      const skin = poly([[-0.12, 0.14, 0.05], [0.16, 0.1, 0.08], [0.42, -0.42, 0.2], [0.56, -1.2], [0.24, -0.98, 0.14], [0.06, -1.26], [-0.14, -0.92, 0.12], [-0.4, -1.04], [-0.34, -0.3, 0.1]], 0.4), // prettier-ignore
        bend = (x) => -abs(x) * 0.22;
      s.push(T().turn('y', 0.25).scale(1.16).turn('x', PI / 2));
      s.plate(skin, { y0: -0.035, y1: 0.03, b: 0.02, bl: 0.02, top: S.x1, side: S.mark, edge: S.mark, low: S.fur, lift: bend, under: bend, cuts: [[0, 0, 0, 1]] }); // prettier-ignore
      s.pop();
      s.push(T().turn('y', 0.25).scale(1.16));
      for (const [x, y, x1] of [[0.56, -1.2, 0.46], [0.06, -1.26, 0.06], [-0.4, -1.04, -0.32]]) s.tube([[0.04, 0.06, 0.02], [x1 * 0.8 + 0.02, y * 0.45, -0.04], [x, y, -abs(x) * 0.22 + 0.01]], (t) => 0.085 - 0.06 * t, S.fur, 6); // prettier-ignore
      s.push(T().move(0.06, 0.1, 0.03));
      s.ball(0.15, 0.14, 0.12, S.fur, 10, 7);
      s.pop();
      s.pop();
    },
    leg(s, h) {
      s.net(bone([[0, 0.05, 0], [0, -0.34, 0.02]], [0.13, 0.09]), [-0.25, -0.5, -0.25, 0.25, 0.3, 0.25], h * 0.8, S.fur); // prettier-ignore
      // slippers
      s.net(both(0.03, melt(0.07, egg(0, -0.42, 0.04, 0.17, 0.15, 0.2), egg(0.02, -0.44, 0.22, 0.2, 0.14, 0.18)), (x, y) => -0.53 - y), [-0.3, -0.65, -0.3, 0.35, -0.2, 0.52], h * 0.8, S.cL); // prettier-ignore
    },
    mouthAt: [0, -0.42, 0.66],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.26, 0.22, { way: [0, -0.4, 0.78], lift: 0.05, tongue: S.pink });
    },
  },
  own: {
    // one half of the cape thrown open: tonight!
    idle: { roll: 0.05, tip: 0.12, turn: 0.06, nod: -0.06, aLz: 1.0, aLx: -0.15, aRz: 0.3, aRx: -0.35, legL: -0.1, legR: 0.2 },
    happy: { aLz: 1.9, aRz: 1.9, up: 0.25 },
    angry: { aLz: 0.8, aRz: 0.8 },
    attack: { aLz: 1.9, aRz: 1.9, aLx: 0.3, aRx: 0.3, up: 0.6, lean: 0.34, nod: -0.3, twist: 0, turn: 0, legL: 0.5, legR: 0.7 }, // prettier-ignore
  },
};
