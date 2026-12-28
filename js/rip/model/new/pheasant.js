// The pheasant, drawn again in the people's style. Brocade, the one from Leshan: a dandy who dresses for the tea. Copper and gold hair in a wave,
// a cape of barred feathers, a tailcoat, spats, and a sprig of tea in its beak. Big shape: the wave in front, and behind it a tail like a train.
import { T, melt, egg, both, rod, poly, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { inkEyes, brows, blush, blade, bone, cloth } from '../ink.js';
import { tea } from '../boss-heads.js';
import { feather, bill } from './colibri.js';
const { sin, cos, PI, max, min, abs } = Math;
const skull = () => melt(0.24, egg(0, 0.14, 0, 0.76, 0.7, 0.7), egg(0, -0.42, -0.02, 0.56, 0.42, 0.56));
/** a small beak, bent like an almond, the corners up: it knows how it looks */
const HINGE = [0, -0.18, 0.58],
  nib = (low) => ({
    at: (t) => [0, -0.12 - 0.12 * sin(min(1, t * 1.3) * PI * 0.5) - (low ? 0 : 0.14 * t ** 3), 0.58 + (low ? 0.34 : 0.5) * t],
    wide: (t) => (low ? 0.16 : 0.2) * (1 - t ** 1.7) + 0.006,
    high: (t) => (low ? 0.1 : 0.24) * (1 - t ** 1.8) + 0.008,
    low,
    top: S.x1,
    side: low ? S.x1 : S.x1,
    hollow: 0.004,
  });
/** a tail feather, barred like bamboo: bars that are wider than they are many. n: how many */
const barred = (s, pts, r, n, sides, up = [0, 0, 1]) => {
  const line = smooth(pts, 5),
    L = line.length - 1;
  s.tube(line, (t) => r * (0.5 + 0.5 * min(1, t * 5)) * (1 - max(0, (t - 0.55) / 0.45) ** 1.8) + 0.012, (i) => (((i / L) * n) % 1 > 0.66 ? S.mark : i / L > 0.8 ? S.x1 : S.fur), sides, { flat: 0.3, up }); // prettier-ignore
};
/** one big scale of the cape, its hem dark */
const scale = (s, w, l, fine) => {
  const out = (k, b) => poly([[-w * 0.6 * k, 0.1], [-w * k, -l * 0.55, 0.08], [0, -l + b, 0.06], [w * k, -l * 0.55, 0.08], [w * 0.6 * k, 0.1]], fine ? 0.6 : 1); // prettier-ignore
  s.push(T().turn('x', PI / 2));
  s.plate(out(1, 0), { y0: -0.03, y1: 0.02, b: 0, top: S.mark, side: S.mark });
  s.plate(out(0.94, 0.13), { y0: 0, y1: 0.045, b: 0.012, top: S.fur, side: S.fur, edge: S.fur, shut: false });
  s.pop();
};
const cape = (s, rows, fine) => {
  for (const [y, r, n, at, w, l, tilt] of rows)
    for (let i = 0; i < n; i++) {
      s.push(T().turn('y', ((i + at) / n) * PI * 2).move(0, y, r).turn('x', -tilt)); // prettier-ignore
      scale(s, w, l, fine);
      s.pop();
    }
};
/** a brow that was drawn with one stroke, and then lifted */
const ARCH = curve([[-1, -0.3], [-0.7, 0.55], [0, 1], [0.7, 0.5], [1.15, -0.9], [0.6, -0.1], [0, 0.25], [-0.6, -0.15]], 3); // prettier-ignore
export const PHEASANT = {
  head: {
    pupil: [0.42, 0.76, 1.9, 2],
    rest: [0.05, -0.16],
    skull,
    draw(s, h, bare = false, open = false) {
      const f = skull(),
        e = bare ? 1 : -1,
        L = (pts, r, light = S.fur, dark = S.x1, o) => feather(s, pts.map(([x, y, z]) => [x * e, y, z]), r, bare, light, dark, o); // prettier-ignore
      s.net(f, BOX(0.9, -0.9, 1, -0.85, 0.85), h * (bare ? 0.92 : 1.02), S.pale, [S.x2, (x, y, z) => max(-0.44 - y + 0.2 * abs(x), -0.24 - z - 0.3 * y)]); // prettier-ignore
      // the wave: it starts over one brow, rolls over the head and breaks behind it
      s.push(T().scale(e, 1, 1));
      s.net(egg(-0.06, 0.62, -0.14, 0.74, 0.44, 0.66), BOX(0.95, 0.1, 1.45, -0.95, 0.85), h * (bare ? 1.0 : 1.12), S.fur); // prettier-ignore
      s.pop();
      L([[0.5, 0.66, 0.46], [0.1, 1.08, 0.5], [-0.42, 1.26, 0.3], [-1.0, 1.12, 0.16], [-1.22, 1.3, 0.1]], 0.26, S.x1, S.fur, { flat: 0.5 });
      L([[0.2, 0.92, 0.1], [-0.3, 1.3, -0.1], [-0.9, 1.36, -0.26], [-1.36, 1.66, -0.36]], 0.3, S.fur, S.x1, { flat: 0.5 });
      L([[-0.2, 0.74, -0.1], [-0.72, 0.96, -0.24], [-1.18, 0.86, -0.36], [-1.52, 1.0, -0.42]], 0.27, S.fur, S.x1, { flat: 0.5 });
      L([[-0.4, 0.42, -0.2], [-0.84, 0.48, -0.36], [-1.12, 0.34, -0.44], [-1.42, 0.42, -0.48]], 0.22, S.fur, S.x1, { flat: 0.5 });
      // and down the nape, where only the others see it. It knows
      L([[0.3, 0.5, -0.5], [0.42, 0.06, -0.86], [0.24, -0.4, -1.0]], 0.24, S.fur, S.x1, { flat: 0.45 });
      L([[-0.3, 0.5, -0.5], [-0.5, 0.08, -0.82], [-0.62, -0.34, -1.02]], 0.24, S.fur, S.x1, { flat: 0.45 });
      L([[0, 0.6, -0.56], [-0.06, 0.14, -0.96], [-0.16, -0.36, -1.18]], 0.27, S.x1, S.fur, { flat: 0.45 });
      // one lock is allowed to fall, every morning the same one
      L([[0.16, 0.86, 0.5], [0.56, 0.72, 0.56], [0.78, 0.42, 0.4], [0.98, 0.3, 0.2]], 0.17, S.x1, S.fur, { flat: 0.4 });
      L([[-0.04, 0.8, 0.5], [-0.42, 0.7, 0.52], [-0.72, 0.46, 0.36], [-0.98, 0.46, 0.16]], 0.18, S.fur, S.x1, { flat: 0.4 });
      if (!bare) {
        // the cape stands up behind it, and two feathers of the train
        for (const a of [-1.15, 1.15, -1.7, 1.7, -2.3, 2.3]) feather(s, [[sin(a) * 0.6, -0.66, cos(a) * 0.6], [sin(a) * 0.96, -0.42, cos(a) * 0.96], [sin(a) * 1.2, 0.02, cos(a) * 1.2]], 0.3, bare, S.fur, S.fur, { flat: 0.35, up: [sin(a), 0, cos(a)], tip: [0.6, S.mark] }); // prettier-ignore
        barred(s, [[0.1, -0.3, -0.7], [0.66, 0.1, -0.96], [1.12, 0.74, -0.94], [1.3, 1.36, -0.8], [1.72, 1.72, -0.6]].map(([x, y, z]) => [x * e, y, z]), 0.24, 5, 6); // prettier-ignore
        barred(s, [[0.2, -0.36, -0.7], [0.82, -0.12, -0.9], [1.34, 0.24, -0.86], [1.7, 0.62, -0.72], [2.06, 0.7, -0.54]].map(([x, y, z]) => [x * e, y, z]), 0.21, 5, 6); // prettier-ignore
        s.tube(Array.from({ length: 18 }, (_, i) => [sin((i / 18) * PI * 2) * 0.8, -0.72, cos((i / 18) * PI * 2) * 0.8]), 0.17, S.c, 6, { loop: true }); // prettier-ignore
      }
      bill(s, bare ? 7 : 5, nib(false));
      if (!open && !bare) PHEASANT.body.low(s, e);
      blush(s, f, [0.6, -0.12, 0.66], [0.18, 0.1], { snout: true, spin: 0.12, on: S.pale });
      brows(s, f, [0.36, 0.58, 0.74], [0.2, 0.1], -0.1, S.mark, { rings: 2, out: ARCH });
      inkEyes(s, f, [0.37, 0.14, 0.82], [0.29, 0.32], { spin: -0.06, lid: S.pale, ...(bare ? {} : { n: 22 }) });
    },
  },
  seat: [0.054, 0.131, 0.34],
  coat: ['#ffbd2e', '#ffe4b0', '#14594f', '#ff6f7d', '#ffffff', '#2a1838', '#e8662a', '#d93030', '#5cbf4a'],
  body: {
    size: 0.068,
    head: [0, 2.66, 0.08],
    armAt: [0.42, 1.92, 0],
    foreAt: [0.04, -0.44, 0],
    legAt: [0.19, 1.12, 0],
    tailAt: [0.06, 1.2, -0.3],
    body(s, h) {
      const f = melt(0.26, egg(0, 1.3, 0, 0.44, 0.42, 0.42), egg(0, 1.76, 0.06, 0.42, 0.42, 0.4));
      s.net(f, [-0.6, 0.75, -0.55, 0.6, 2.3, 0.6], h * 0.9, S.x2);
      // a tailcoat, cut away in front, long behind
      cloth(s, [[1.06, 0.5, 0.52, 1.25, S.c], [1.34, 0.52, 0.52, 0.62, S.c], [1.66, 0.52, 0.5, 0.42, S.c], [2.0, 0.44, 0.42, 0.5, S.c]], 18, 0.06, S.cD); // prettier-ignore
      s.both(() => {
        blade(s, [[0.24, 2.1, 0.24], [0.42, 1.8, 0.5], [0.16, 1.32, 0.6]], 0.17, S.cL, 0.3, [0.3, 0, 1]);
        blade(s, [[0.2, 1.3, -0.36], [0.28, 0.84, -0.56], [0.24, 0.4, -0.72]], 0.24, S.c, 0.3, [0, 0, 1]);
      });
      // two buttons, polished
      for (const y of [1.3, 1.5]) {
        s.push(T().move(0.0, y, f(0, y, 0.44) < 0 ? 0.48 : 0.44));
        s.ball(0.06, 0.06, 0.04, S.fur, 10, 6);
        s.pop();
      }
      cape(s, [[2.02, 0.46, 9, 0.5, 0.26, 0.62, 0.62], [2.24, 0.34, 8, 0, 0.23, 0.48, 0.66]], true); // prettier-ignore
    },
    arm: (s) => s.tube([[-0.04, 0.08, 0], [0.02, -0.1, 0], [0.04, -0.36, 0], [0.04, -0.5, 0]], (t, i) => [0.12, 0.17, 0.14, 0.13][i], S.c, 10), // prettier-ignore
    fore(s, h) {
      s.tube([[0, 0.04, 0], [0, -0.22, 0.01], [0, -0.3, 0.01], [0, -0.38, 0.01]], (t, i) => [0.13, 0.14, 0.17, 0.165][i], (i) => (i > 0 ? S.cream : S.c), 10); // prettier-ignore
      feather(s, [[0.05, -0.28, -0.02], [0.18, -0.52, 0.02], [0.3, -0.82, 0.06]], 0.14, true, S.fur, S.x1, { flat: 0.35 });
      feather(s, [[0.0, -0.28, 0.02], [0.04, -0.6, 0.04], [0.04, -0.96, 0.1]], 0.16, true, S.fur, S.x1, { flat: 0.35 });
      feather(s, [[-0.06, -0.28, 0.04], [-0.12, -0.5, 0.08], [-0.2, -0.74, 0.16]], 0.13, true, S.fur, S.x1, { flat: 0.35 });
    },
    leg(s, h) {
      s.net(bone([[0, 0.02, 0], [0, -0.3, 0.02]], [0.2, 0.09]), [-0.3, -0.45, -0.3, 0.3, 0.35, 0.3], h * 0.8, S.x2);
      s.tube([[0, -0.26, 0.02], [0.01, -0.6, 0.02]], 0.055, S.x1, 7);
      // spats, and shoes that come to a point
      s.lathe([[0.17, -0.92, S.cream], [0.15, -0.76, S.cream], [0.11, -0.6, S.cream], [0.04, -0.58, S.cream]].map(([r, y, c]) => [r, y, c]), 14); // prettier-ignore
      s.net(both(0.03, melt(0.1, egg(0, -0.98, 0.04, 0.18, 0.14, 0.22), rod([0.02, -0.98, 0.2], [0.05, -0.99, 0.56], 0.14, 0.045)), (x, y) => -1.08 - y), [-0.3, -1.2, -0.28, 0.35, -0.75, 0.7], h * 0.7, S.mark); // prettier-ignore
      s.push(T().move(0.18, -0.82, 0.02));
      s.ball(0.035, 0.035, 0.035, S.fur, 7, 5);
      s.pop();
    },
    tail(s) {
      // a train: down to the floor, out, and up again, for everybody to see
      barred(s, [[0, 0, 0.1], [0.06, -0.3, -0.5], [0.46, -0.62, -1.0], [1.08, -0.4, -1.12], [1.5, 0.3, -1.0], [1.62, 1.1, -0.86], [2.0, 1.62, -0.7]], 0.27, 7, 8); // prettier-ignore
      barred(s, [[-0.04, 0, 0.1], [0.0, -0.36, -0.46], [0.42, -0.84, -0.9], [1.06, -0.8, -1.0], [1.6, -0.34, -0.86], [1.9, 0.22, -0.7], [2.26, 0.42, -0.56]], 0.24, 7, 8); // prettier-ignore
      barred(s, [[0.02, 0.1, 0.1], [0.1, -0.06, -0.5], [0.4, -0.2, -1.0], [0.82, 0.14, -1.2], [1.02, 0.8, -1.16], [1.06, 1.5, -1.0], [1.3, 2.0, -0.86]], 0.24, 7, 8); // prettier-ignore
    },
    jaw: 0.4,
    mouthAt: HINGE,
    low(s, e) {
      bill(s, 5, nib(true));
      // two leaves and a bud, picked before breakfast. It never lets go of them
      s.push(T().move(0.07 * e, -0.29, 0.86).scale(e, 1, 1).turn('y', -0.3).turn('z', -1.95).scale(1.15));
      tea(s);
      s.pop();
    },
    mouth(s, h) {
      s.push(T().move(...HINGE.map((v) => -v)));
      this.low(s, h > 0.1 ? -1 : 1);
      s.pop();
    },
  },
  own: {
    // one foot forward, one wing on its lapel, chin up. Look as long as you like
    idle: { lean: -0.04, roll: -0.02, tip: -0.12, turn: 0.18, twist: -0.12, nod: -0.06, aLz: 0.5, aLx: -0.4, fLx: -1.0, fLz: -0.9, aRz: 0.8, aRx: 0.1, fRz: -1.5, fRx: -0.2, legL: -0.24, legR: 0.08 }, // prettier-ignore
    happy: { aLz: 1.9, aRz: 1.9 },
    angry: { aLz: 0.7, aRz: 0.7, lean: 0.12 },
    attack: { aLz: 1.8, aRz: 1.8, aLx: 0.4, aRx: 0.4, fLx: 0, fRx: 0, lean: 0.4, nod: -0.32, twist: 0, turn: 0, up: 0.4, legL: -0.4, legR: -0.6 }, // prettier-ignore
  },
};
