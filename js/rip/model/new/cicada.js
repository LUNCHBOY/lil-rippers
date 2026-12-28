// The cicada, drawn again in the people's style. Seventeen years of practice under the ground, and now it is on. Eyes at the far ends of its
// head, a drum for the parade, and clear wings down to its heels like a long coat. Big shape: the wide head on a thin musician in a coat.
import { T, melt, egg, twin, both, poly, curve, rod, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, scarf, bone, onSkin } from '../ink.js';
const { PI, abs, max, sin } = Math;
const skull = () => melt(0.2, egg(0, 0.02, -0.04, 0.84, 0.6, 0.66), twin(egg(0.7, 0.18, 0.12, 0.4, 0.42, 0.38)), egg(0, -0.26, 0.24, 0.5, 0.42, 0.48));
const sheet = (s, out, slot, z0, z1, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: z0, y1: z1, b: 0.025, bl: 0.015, top: slot, side: slot, edge: slot, low: slot, ...o });
  s.pop();
};
/** a pane like the tail of a coat, from the shoulder down: one dark edge, straight, and two bold veins */
const OUT = [[-0.14, 0.1], [0.2, 0.24], [0.62, 0.06], [0.98, -0.62], [1.18, -1.36], [1.1, -1.92], [0.6, -1.74], [0.22, -1.2], [0, -0.6]]; // prettier-ignore
const pane = (s, fine) => {
  const vein = (p, r) => s.tube(smooth(p.map(([x, y]) => [x, y, 0.035]), fine ? 3 : 2), r, S.mark, 5, { flat: 0.6, up: [0, 0, 1] }); // prettier-ignore
  sheet(s, curve(OUT, fine ? 4 : 2), S.x1, -0.03, 0.03, { edge: S.white });
  vein([OUT[0], OUT[1], OUT[2], OUT[3], OUT[4], OUT[5]], (t) => 0.075 - 0.045 * t); // prettier-ignore
  vein([[0.02, 0.0], [0.4, -0.7], [0.82, -1.78]], (t) => 0.05 - 0.02 * t);
  vein([[0.38, -0.66], [0.72, -0.86], [1.08, -1.0]], 0.036);
};
/** a drum for a parade, its skin up: r, how high */
const drum = (s, r, H, n) =>
  s.lathe([[0, -H, S.cD], [r * 0.94, -H, S.cD], [r * 1.06, -H, S.cD], [r * 1.06, -H * 0.55, S.cD], [r, -H * 0.53, S.c], [r, H * 0.53, S.cD], [r * 1.06, H * 0.55, S.cD], [r * 1.06, H, S.cL], [r * 0.92, H * 1.02, S.white], [0, H * 1.04, S.white]], n); // prettier-ignore
const SONG = curve([[-1, 0.95], [-0.45, 0.62], [0.1, 0.58], [0.6, 0.8], [1.08, 1.2], [0.8, 0.1], [0.3, -0.85], [-0.25, -0.9], [-0.75, -0.1]], 3); // prettier-ignore
/** a brow with a swing to it, thick in the middle */
const ARCH = curve([[-1, -0.7], [-0.6, 0.6], [0.1, 1], [0.8, 0.3], [1.15, -0.9], [0.5, -0.3], [0, 0], [-0.5, -0.3]], 3);
export const CICADA = {
  head: {
    pupil: [0.5, 0.74, 1.9, 2],
    rest: [-0.02, -0.16],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      s.net(f, BOX(1.25, -0.8, 0.8, -0.8, 0.9), h * (bare ? 0.95 : 1.05), S.fur);
      // where others have a nose: a pale plate with two ridges in its own colour. Never dark: that is a second pair of shut eyes
      s.decal(f, { way: [0, -0.02, 0.8], size: [0.17, 0.2], out: curve([[-0.7, 0.9], [0.7, 0.9], [1, 0], [0.5, -1], [-0.5, -1], [-1, 0]], 3), slot: S.pale, lift: 0.03, bulge: 0.06, rings: 3 }); // prettier-ignore
      for (const [y, w] of [[0.07, 0.125], [-0.06, 0.115]]) s.decal(f, { way: [0, y, 0.8], size: [w, 0.026], out: curve([[-1, 0], [-0.9, 0.9], [0.9, 0.9], [1, 0], [0.9, -0.9], [-0.9, -0.9]], 2), slot: S.x3, lift: 0.09, sink: 0.07, rings: 2 }); // prettier-ignore
      // three rubies on the forehead: it was born with them
      for (const [x, y, r] of [[0, 0.33, 0.115], [-0.17, 0.48, 0.08], [0.17, 0.48, 0.08]]) {
        s.push(onSkin(f, [x, y]).T());
        s.ball(r, r * 1.1, r * 0.55, S.x2, bare ? 12 : 8, 6);
        s.pop();
      }
      s.both(() => {
        // feelers, short and thick, thrown back
        s.tube(smooth([[0.2, 0.44, -0.06], [0.22, 0.74, -0.04], [0.42, 0.9, 0.02], [0.66, 0.78, 0.07]], bare ? 4 : 3), (t) => (0.065 + 0.05 * t) * Math.sqrt(1.02 - max(0, (t - 0.72) / 0.28) ** 2), S.mark, 7);
        if (bare) return;
        s.push(T().move(0.42, 0.0, -0.6).turn('y', 0.2).turn('x', -0.25).scale(0.82, -0.82, 0.82));
        pane(s, false);
        s.pop();
      });
      blush(s, f, [0.66, -0.26, 0.6], [0.17, 0.09], { snout: true, spin: 0.3 });
      // it is singing. It has been singing the whole time
      s.shut(() => {
        s.decal(f, { way: [0, -0.4, 0.74], size: [0.3, 0.16], out: SONG, slot: S.pupil, lift: 0.02, rings: 3 });
        s.decal(f, { way: [0.02, -0.48, 0.74], size: [0.16, 0.065], out: curve([[-1, 0], [0, 0.9], [1, 0.2], [0.4, -0.9], [-0.5, -0.9]], 3), slot: S.pink, lift: 0.04, rings: 2 }); // prettier-ignore
      });
      brows(s, f, [0.26, 0.95, 0.74], [0.12, 0.055], -0.16, S.mark, { from: [0.62, 0.17, 0.1], out: ARCH, rings: 2, lift: 0.03, sink: 0.03 });
      inkEyes(s, f, [0.32, 0.0, 1], [0.3, 0.33], { from: [0.62, 0.17, 0.1], spin: 0.22, ...(bare ? {} : { n: 22 }) });
      if (bare) return;
      // the strap, and the drum it hangs from
      scarf(s, [0, -0.7, -0.04], [0.82, 0.78], 0.13, 0.05);
      s.push(T().move(0.0, -0.9, 1.02).turn('x', 0.5));
      drum(s, 0.4, 0.17, 18);
      s.pop();
    },
  },
  seat: [0.052, 0.13, 0.36],
  hat: [0, 0.6, -0.12, 0.84, 0.14, 0],
  coat: ['#3fae9f', '#eef6d6', '#24485c', '#ff7a8a', '#ffffff', '#2a1838', '#cdeff0', '#ee3f45', '#d2dcae'],
  factory: { a: '#f2552c', b: '#fff1d6', c: '#f2552c' },
  body: {
    size: 0.074,
    head: [0, 2.94, 0.08],
    armAt: [0.34, 2.02, 0.02],
    foreAt: [0.03, -0.5, 0],
    legAt: [0.19, 1.22, 0],
    wingAt: [0.16, 2.02, -0.32],
    body(s, h) {
      const f = melt(0.2, egg(0, 1.36, 0, 0.36, 0.36, 0.33), egg(0, 1.9, 0.0, 0.38, 0.42, 0.31));
      // a waistcoat, open down to the belly
      s.net(f, [-0.6, 0.85, -0.5, 0.6, 2.4, 0.5], h * 0.85, S.mark, [S.fur, (x, y, z) => (z < 0 ? -1 : 0.13 - abs(x) + 0.3 * (y - 1.5))]); // prettier-ignore
      // its own drum is not enough
      s.tube(smooth([[0.4, 1.5, 0.52], [0.38, 1.9, 0.4], [0.34, 2.18, 0.1], [0, 2.24, -0.26], [-0.34, 2.18, 0.1], [-0.38, 1.9, 0.4], [-0.4, 1.5, 0.52]], 4), 0.1, S.cD, 6, { flat: 0.4, up: [0, 0, 1] }); // prettier-ignore
      s.push(T().move(0, 1.3, 0.74).turn('x', 0.34));
      drum(s, 0.52, 0.24, 26);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.03, -0.5, 0]], [0.15, 0.1]), [-0.3, -0.7, -0.3, 0.3, 0.25, 0.3], h * 0.7, S.mark),
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.42, 0.01]], [0.1, 0.13]), [-0.3, -0.65, -0.3, 0.3, 0.2, 0.3], h * 0.7, S.mark);
      // a fist with a stick in it
      s.net(melt(0.04, egg(0, -0.54, 0.03, 0.18, 0.17, 0.17), rod([-0.02, -0.46, 0.14], [-0.14, -0.56, 0.2], 0.075, 0.065)), [-0.35, -0.8, -0.25, 0.35, -0.3, 0.4], h * 0.75, S.fur); // prettier-ignore
      s.tube([[0.02, -0.52, -0.26], [0.02, -0.58, 0.2], [0.02, -0.66, 0.84]], 0.052, S.pale, 7);
      s.push(T().move(0.02, -0.67, 0.92));
      s.ball(0.12, 0.12, 0.14, S.x2, 12, 8);
      s.pop();
    },
    leg(s, h) {
      // tight above, wide below, and heels
      s.net(both(0.02, (x, y, z) => (Math.hypot(x - 0.02, z) - (0.15 - 0.04 * sin(max(0, -y) * 3.2) + 0.3 * max(0, -y - 0.55) ** 1.4)) * 0.85, (x, y) => max(-0.98 - y, y - 0.12)), [-0.4, -1.1, -0.4, 0.45, 0.25, 0.4], h * 0.75, S.mark); // prettier-ignore
      s.net(both(0.02, melt(0.06, egg(0.03, -1.06, 0.02, 0.17, 0.2, 0.18), rod([0.03, -1.1, 0.1], [0.05, -1.14, 0.44], 0.17, 0.07)), (x, y) => -1.2 - y), [-0.3, -1.3, -0.3, 0.4, -0.7, 0.7], h * 0.65, S.pale); // prettier-ignore
    },
    wing: (s) => pane(s, true),
    mouthAt: [0, -0.42, 0.7],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.4, 0.27, { way: [0, -0.4, 0.74], lift: 0.04, tongue: S.pink });
    },
  },
  own: {
    // one stick on the skin, one high up in the air: and now all of you
    idle: { roll: -0.08, lean: -0.06, tip: 0.16, nod: -0.12, turn: 0.12, twist: -0.1, aLz: 1.75, aLx: -0.2, fLz: 0.9, fLx: 0.2, aRz: 0.75, aRx: -0.2, fRz: -0.9, fRx: -0.9, legL: 0.12, legR: -0.16 }, // prettier-ignore
    happy: { aLz: 1.35, aRz: 1.35, aLx: 0, aRx: 0, fLz: 0.45, fRz: 0.45, fLx: 0, fRx: 0 }, // the sticks stay beside the face, never before an eye
    attack: { aRx: -0.9, aLx: -0.9, aRz: 1.35, aLz: 1.35, fRx: -0.5, fLx: -0.5, fRz: 0.4, fLz: 0.4, twist: 0, turn: 0, lean: 0.36, nod: -0.32, up: 0.45, legL: 0.5, legR: 0.7 }, // prettier-ignore
  },
};
