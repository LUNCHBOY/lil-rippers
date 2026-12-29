// What the ten Lil Rippers of the Riplords have below the chin. The same measures and names as in bodies.js
import { ZOO_BODIES } from './zoo.js';
import { T, TAU, poly, curve, smooth, melt, both, egg, rod } from './geo.js';
import { S } from './colours.js';
import { BOSS_HEADS as HEADS, brush, lantern, collar, hand, fork, fin, fan, upright, keys, longTail } from './boss-heads.js';
import { limb, toes, shout, feathers } from './limbs.js';
import { MET_BODIES } from './met-bodies.js';
const { PI, cos, sin, abs, hypot, min } = Math;
/** a belly of another colour: up to y, as wide as r */
const belly = (y, r, k = 0.7) => [S.pale, (x, q, z) => (z < 0 ? -1 : r - hypot(x, (q - y) * k))],
  /** a paw with its sole at y - 0.13 */
  paw = (s, h, y, slot, k = 1) => {
    s.net(both(0.04, egg(0, y, 0.1, 0.2 * k, 0.16 * k, 0.3 * k), (x, q) => y - 0.13 - q), [-0.32, y - 0.3, -0.3, 0.32, y + 0.25, 0.52], h, slot); // prettier-ignore
    toes(s, 0, y - 0.02, 0.1 + 0.28 * k, k, slot === S.mark ? S.pale : S.mark);
  },
  hoof = (s, y, z, k = 1) => {
    s.push(T().move(0, y, z).scale(k));
    s.lathe([[0, -0.265, S.mark], [0.1, -0.265, S.mark], [0.2, -0.255, S.mark], [0.16, -0.02, S.mark], [0.1, 0.0, S.mark]].reverse(), 12); // prettier-ignore
    s.pop();
  };
export const BOSS_BODIES = {
  tiger: ZOO_BODIES.tiger,

  fox: {
    size: 0.086,
    head: [0, 1.96, 0.1],
    armAt: [0.42, 1.28, 0.12],
    foreAt: [0, -0.32, 0],
    legAt: [0.23, 0.6, 0.02],
    tailAt: [0, 0.68, -0.38],
    body(s, h) {
      const f = melt(0.24, egg(0, 0.86, 0, 0.53, 0.5, 0.46), egg(0, 1.3, 0.05, 0.42, 0.38, 0.38));
      // a bib of cream, longer than wide
      s.net(f, [-0.75, 0.2, -0.65, 0.75, 1.85, 0.7], h, S.fur, belly(1.08, 0.33, 0.52));
    },
    arm: (s, h) => limb(s, h, 0.32, 0.14, 0.11, S.fur),
    fore(s, h) {
      limb(s, h, 0.26, 0.096, 0.115, S.mark);
      s.push(T().move(0, -0.3, 0.02));
      s.ball(0.14, 0.13, 0.13, S.mark, 12, 7);
      s.pop();
    },
    leg(s, h) {
      limb(s, h, 0.3, 0.18, 0.12, S.fur);
      paw(s, h, -0.46, S.mark);
    },
    tail(s) {
      // it carries the light itself, so that both hands are free
      brush(s, smooth([[0, 0, 0.12], [0.24, -0.26, -0.32], [0.78, -0.12, -0.62], [1.14, 0.48, -0.56], [1.18, 1.06, -0.4], [1.4, 1.4, -0.24], [1.64, 1.36, -0.14]], 4), 0.34); // prettier-ignore
      s.tube([[1.62, 1.36, -0.14], [1.62, 1.14, -0.12], [1.62, 1.0, -0.12]], 0.025, S.x3, 5); // prettier-ignore
      s.push(T().move(1.62, 0.66, -0.12));
      lantern(s, 0.96);
      s.pop();
    },
    mouthAt: [0, -0.36, 1.0],
    mouth(s) {
      shout(s, HEADS.fox.skull(), this.mouthAt, 0.25, 0.2, { from: [0, -0.1, 0.6], way: [0, -0.38, 0.46], lift: 0.075, tongue: S.pink, tooth: true }); // prettier-ignore
    },
  },
  xolo: {
    size: 0.084,
    head: [0, 2.04, 0.1],
    armAt: [0.42, 1.36, 0.08],
    foreAt: [0, -0.36, 0],
    legAt: [0.22, 0.74, 0],
    tailAt: [0, 0.8, -0.36],
    body(s, h) {
      // slim, and well wrapped up: ribs at the hem, two light rounds
      const f = melt(0.24, egg(0, 0.92, -0.02, 0.44, 0.42, 0.42), egg(0, 1.32, 0.03, 0.42, 0.36, 0.38));
      s.net(f, [-0.7, 0.35, -0.6, 0.7, 1.85, 0.6], h, S.fur);
      const knit = melt(0.24, egg(0, 1.0, -0.02, 0.52, 0.4, 0.49), egg(0, 1.32, 0.03, 0.48, 0.38, 0.43));
      s.net(both(0.05, knit, (x, y) => 0.84 - y), [-0.75, 0.6, -0.65, 0.75, 1.85, 0.65], h, S.x1, [S.x2, (x, y) => Math.max(0.045 - abs(y - 1.28), 0.045 - abs(y - 1.08))]); // prettier-ignore
      s.lathe([[0.4, 0.76, S.x1], [0.53, 0.76, S.x1], [0.56, 0.82, S.x1], [0.55, 0.9, S.x1], [0.46, 0.92, S.x1]], 36, (a) => 1 + 0.02 * cos(a * 18)); // prettier-ignore
      s.push(T().move(0, 1.62, 0.03));
      collar(s, 0.4, 0.02);
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.34, 0.16, 0.14, S.x1),
    fore(s, h) {
      s.lathe([[0.1, -0.12, S.x2], [0.165, -0.12, S.x2], [0.165, 0.02, S.x1], [0.1, 0.04, S.x1]], 14); // prettier-ignore
      limb(s, h, 0.28, 0.1, 0.09, S.fur);
      s.push(T().move(0, -0.33, 0.02));
      s.ball(0.12, 0.12, 0.12, S.fur, 12, 7);
      s.pop();
    },
    leg(s, h) {
      limb(s, h, 0.46, 0.15, 0.09, S.fur);
      paw(s, h, -0.6, S.fur, 0.9);
    },
    tail: (s) => s.tube(smooth([[0, 0, 0.1], [0.02, -0.06, -0.26], [0.14, 0.14, -0.56], [0.34, 0.5, -0.62], [0.42, 0.8, -0.52]], 4), (t) => 0.1 * (1 - t) + 0.03, S.fur, 8), // prettier-ignore
    mouthAt: [0, -0.4, 1.0],
    mouth(s) {
      shout(s, HEADS.xolo.skull(), this.mouthAt, 0.25, 0.18, { from: [0, -0.14, 0.6], way: [0, -0.3, 0.52], lift: 0.075, tongue: S.pink }); // prettier-ignore
    },
  },
  cougar: {
    size: 0.083,
    head: [0, 2.12, 0.12],
    armAt: [0.47, 1.4, 0.08],
    foreAt: [0, -0.36, 0],
    legAt: [0.27, 0.62, 0],
    tailAt: [0, 0.7, -0.38],
    body(s, h) {
      // broad in the shoulders, cream from the chin to the belly
      const f = melt(0.26, egg(0, 0.92, 0, 0.54, 0.52, 0.47), egg(0, 1.4, 0.03, 0.52, 0.44, 0.43));
      s.net(f, [-0.8, 0.2, -0.7, 0.8, 2.05, 0.75], h, S.fur, belly(1.12, 0.34, 0.55));
      // a blue collar, and on it a key for every door in the building
      s.lathe([[0.36, 1.55, S.x3], [0.53, 1.53, S.x3], [0.57, 1.58, S.x3], [0.56, 1.68, S.x3], [0.5, 1.72, S.x3], [0.36, 1.7, S.x3]], 28); // prettier-ignore
      s.push(T().move(0, 1.6, 0.6).turn('x', -0.06).scale(0.82));
      keys(s);
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.36, 0.19, 0.16, S.fur),
    fore(s, h) {
      limb(s, h, 0.28, 0.16, 0.17, S.fur);
      s.push(T().move(0, -0.34, 0.04));
      s.ball(0.23, 0.2, 0.22, S.fur, 16, 10);
      s.pop();
      toes(s, 0, -0.38, 0.25, 1.15);
    },
    leg(s, h) {
      limb(s, h, 0.34, 0.25, 0.19, S.fur);
      paw(s, h, -0.48, S.fur, 1.18);
    },
    tail: (s) => longTail(s, [[0, 0, 0.12], [0.1, -0.2, -0.28], [0.5, -0.34, -0.58], [1.0, -0.12, -0.66], [1.2, 0.46, -0.56], [1.06, 1.02, -0.46], [1.22, 1.46, -0.4], [1.5, 1.54, -0.36]], 0.135), // prettier-ignore
    mouthAt: [0, -0.46, 1.0],
    mouth(s) {
      shout(s, HEADS.cougar.chops(), this.mouthAt, 0.27, 0.18, { from: [0, -0.3, 0.5], way: [0, -0.2, 0.5], lift: 0.062, tongue: S.pink }); // prettier-ignore
    },
  },
  garibaldi: {
    size: 0.102,
    head: [0, 1.46, 0.06],
    armAt: [0.74, 1.3, 0.12],
    legAt: [0.28, 0.72, 0.1],
    tailAt: [0, 1.5, -0.98],
    float: 0.14,
    // it does not stand, it stays where it is: that is its reef
    arm(s) {
      s.push(T().turn('y', 0.35).turn('x', PI));
      fin(s, 0.86);
      s.pop();
    },
    leg(s) {
      s.push(T().turn('x', PI + 0.4).turn('z', 0.2));
      upright(s, curve([[-0.09, -0.12], [-0.17, 0.16], [-0.1, 0.44], [0.02, 0.6], [0.13, 0.36], [0.12, 0.08]], 3), S.x1, { y0: -0.04, y1: 0.04 }); // prettier-ignore
      upright(s, curve([[-0.07, -0.12], [-0.13, 0.14], [-0.07, 0.36], [0.02, 0.48], [0.1, 0.3], [0.09, 0.06]], 3), S.mark, { y0: -0.055, y1: 0.055, b: 0.02 }); // prettier-ignore
      s.pop();
    },
    tail(s) {
      s.tube([[0, 0, 0.2], [0.06, 0, -0.1], [0.2, 0.02, -0.28]], (t) => 0.3 - 0.16 * t, S.fur, 9); // prettier-ignore
      s.push(T().move(0.2, 0.02, -0.2).turn('z', -1.35).turn('x', -0.35).scale(1.15));
      fork(s);
      s.pop();
    },
    mouthAt: [0, -0.34, 0.76],
    mouth(s) {
      shout(s, HEADS.garibaldi.skull(), this.mouthAt, 0.3, 0.24, { way: [0, -0.34, 0.8], lift: 0.09, tongue: S.pink });
    },
  },
  kangal: {
    size: 0.084,
    head: [0, 2.2, 0.14],
    armAt: [0.56, 1.4, 0.12],
    foreAt: [0, -0.4, 0],
    legAt: [0.3, 0.72, -0.02],
    tailAt: [0, 0.98, -0.48],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.98, -0.04, 0.62, 0.52, 0.52), egg(0, 1.38, 0.02, 0.6, 0.5, 0.5));
      s.net(f, [-0.9, 0.3, -0.75, 0.9, 2.1, 0.75], h, S.fur, belly(1.08, 0.4, 0.7));
      // the collar it has on at work. Iron, because of the wolves, and blunt, because of the sheep
      s.lathe([[0.42, 1.48, S.bD], [0.6, 1.46, S.aD], [0.64, 1.5, S.a], [0.63, 1.64, S.aL], [0.58, 1.68, S.a], [0.42, 1.68, S.b]], 28); // prettier-ignore
      for (let i = 0; i < 7; i++) {
        s.push(T().move(0, 1.57, 0).turn('y', -PI / 2 + (i - 3) * 0.52).move(0.62, 0, 0).turn('z', -PI / 2)); // prettier-ignore
        if (i === 3) {
          s.push(T().move(0.1, 0.06, 0));
          s.ball(0.11, 0.11, 0.11, S.x3, 12, 8);
          s.pop();
        } else s.lathe([[0, 0, S.a], [0.085, 0, S.aL], [0.035, 0.15, S.cream], [0, 0.165, S.cream]], 9); // prettier-ignore
        s.pop();
      }
      hand(s, f, [0.62, 0.1, 0.5], 0.4, 0.8, [0, 1.12, 0]);
    },
    arm: (s, h) => limb(s, h, 0.38, 0.21, 0.16, S.fur),
    fore(s, h) {
      limb(s, h, 0.26, 0.16, 0.16, S.fur);
      s.push(T().move(0, -0.32, 0.03));
      s.ball(0.2, 0.17, 0.19, S.pale, 13, 8);
      s.pop();
      toes(s, 0, -0.38, 0.2, 1.1);
    },
    leg(s, h) {
      limb(s, h, 0.4, 0.24, 0.17, S.fur);
      paw(s, h, -0.58, S.pale, 1.12);
    },
    tail(s) {
      // rolled up over the back, as it should be
      s.tube(smooth([[0, -0.04, 0.14], [0, 0.06, -0.26], [0.06, 0.42, -0.5], [0.2, 0.76, -0.36], [0.38, 0.78, -0.08], [0.46, 0.54, 0.02], [0.44, 0.38, -0.12]], 4), (t) => 0.12 + 0.1 * sin(PI * min(1, t * 0.9 + 0.1)), (i) => (i > 18 ? S.mark : S.fur), 9); // prettier-ignore
    },
    mouthAt: [0, -0.44, 1.14],
    mouth(s) {
      shout(s, HEADS.kangal.chops(), this.mouthAt, 0.3, 0.22, { from: [0, -0.18, 0.9], way: [0, -0.34, 0.42], lift: 0.06, tongue: S.x2, tooth: true }); // prettier-ignore
    },
  },
  elk: {
    size: 0.074,
    head: [0, 2.42, 0.24],
    armAt: [0.46, 1.5, 0.12],
    foreAt: [0, -0.42, 0],
    legAt: [0.27, 0.92, -0.02],
    tailAt: [0, 1.32, -0.48],
    body(s, h) {
      s.net(egg(0, 1.18, -0.06, 0.58, 0.52, 0.5), [-0.8, 0.5, -0.75, 0.8, 1.85, 0.65], h, S.fur, [S.pale, (x, y, z) => (z > -0.2 ? -1 : 0.42 - hypot(x, y - 1.16))]); // prettier-ignore
      // the long dark coat it wears round its neck
      const m = melt(0.14, rod([0, 1.4, 0.04], [0, 2.1, 0.2], 0.5, 0.36), rod([0, 1.3, 0.3], [0, 0.94, 0.42], 0.26, 0.05), rod([0.22, 1.34, 0.26], [0.26, 1.02, 0.36], 0.2, 0.05), rod([-0.22, 1.34, 0.26], [-0.26, 1.02, 0.36], 0.2, 0.05)); // prettier-ignore
      s.net(m, [-0.75, 0.75, -0.65, 0.75, 2.55, 0.75], h, S.mark);
    },
    arm: (s, h) => limb(s, h, 0.4, 0.17, 0.13, S.fur),
    fore(s, h) {
      limb(s, h, 0.3, 0.112, 0.11, S.mark);
      hoof(s, -0.32, 0, 0.92);
    },
    leg(s, h) {
      limb(s, h, 0.3, 0.22, 0.14, S.fur);
      s.push(T().move(0, -0.3, 0));
      limb(s, h, 0.32, 0.14, 0.11, S.mark);
      s.pop();
      hoof(s, -0.62, 0.02, 1.13);
    },
    tail: (s, h) => s.net(rod([0, 0, 0.04], [0, 0.02, -0.18], 0.15, 0.1), [-0.3, -0.25, -0.4, 0.3, 0.3, 0.3], h, S.pale), // prettier-ignore
    mouthAt: [0, -0.48, 1.0],
    mouth(s) {
      shout(s, HEADS.elk.skull(), this.mouthAt, 0.28, 0.19, { from: [0, -0.24, 0.62], way: [0, -0.34, 0.54], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  pheasant: {
    size: 0.086,
    head: [0, 1.98, 0.08],
    armAt: [0.52, 1.24, -0.02],
    legAt: [0.22, 0.62, 0.04],
    tailAt: [0, 0.82, -0.42],
    body(s, h) {
      const f = melt(0.26, egg(0, 0.98, -0.04, 0.6, 0.5, 0.58), rod([0, 1.2, 0.02], [0, 1.6, 0.06], 0.44, 0.38));
      s.net(f, [-0.85, 0.3, -0.85, 0.85, 2.05, 0.75], h, S.x2);
      // the cape: three rows, each with its dark hem
      for (const [y, r, n, at] of [[1.36, 0.56, 13, 0], [1.52, 0.51, 12, 0.5], [1.68, 0.45, 11, 0]]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          s.push(T().move(0, y, 0.0).turn('y', ((i + at) / n) * TAU).move(r, 0, 0).turn('z', 0.42).turn('y', PI / 2)); // prettier-ignore
          const w = (PI * r) / n,
            out = (l, k) => poly([[-w * 0.7 * k, 0.12], [-w * k, -l * 0.7, 0.06], [-w * 0.4 * k, -l, 0.05], [w * 0.4 * k, -l, 0.05], [w * k, -l * 0.7, 0.06], [w * 0.7 * k, 0.12]], 0.8); // prettier-ignore
          upright(s, out(0.24, 1), S.mark, { y0: -0.03, y1: 0.02, b: 0.012, bl: 0 });
          upright(s, out(0.185, 0.94), S.fur, { y0: 0, y1: 0.036, b: 0.012, bl: 0, shut: false });
          s.pop();
        }
    },
    arm(s) {
      s.push(T().turn('y', 0.35));
      feathers(s, [[0.8, 0.15, -0.42, -0.09], [0.98, 0.17, -0.18, -0.03], [1.0, 0.19, 0.08, 0.03]], S.mark, S.x1); // prettier-ignore
      s.pop();
      s.push(T().move(0, -0.1, 0.02));
      s.ball(0.21, 0.27, 0.16, S.x2, 14, 9);
      s.pop();
    },
    leg(s) {
      s.tube([[0, 0.08, 0], [0, -0.26, 0.02], [0, -0.54, 0]], 0.055, S.x1, 7); // prettier-ignore
      for (const a of [-0.55, 0, 0.55]) s.tube([[0, -0.52, 0], [sin(a) * 0.17, -0.57, cos(a) * 0.17], [sin(a) * 0.28, -0.59, cos(a) * 0.3]], (t) => 0.05 - 0.02 * t, S.x1, 6); // prettier-ignore
    },
    tail(s) {
      // as long as all the rest of it together
      for (const [x, d, k] of [[0, 0, 1], [-0.22, 0.16, 0.8], [0.24, 0.16, 0.86]]) { // prettier-ignore
        const line = smooth([[x * 0.4, 0, 0.12], [x, -0.1 - d, -0.5], [x * 2 + 0.2, 0.2 - d, -1.0 * k], [x * 3 + 0.52, 0.78 * k - d, -1.2 * k], [x * 3.4 + 0.84, 1.4 * k - d, -1.1 * k]], 5); // prettier-ignore
        s.tube(line, (t) => 0.17 * (1 - t) ** 0.5 + 0.03, (i) => (i % 4 === 3 ? S.mark : i % 4 === 1 ? S.x1 : S.fur), 7, { flat: 0.45 }); // prettier-ignore
      }
    },
    mouthAt: [0, -0.28, 0.64],
    mouth(s) {
      shout(s, HEADS.pheasant.skull(), this.mouthAt, 0.24, 0.2, { way: [0, -0.3, 0.82], lift: 0.05, tongue: S.pink });
    },
  },
  crocodile: {
    size: 0.084,
    head: [0, 1.94, 0.02],
    armAt: [0.54, 1.22, 0.14],
    foreAt: [0, -0.28, 0],
    legAt: [0.36, 0.48, 0.02],
    tailAt: [0, 0.48, -0.46],
    body(s, h) {
      const f = melt(0.28, egg(0, 0.84, 0.02, 0.68, 0.6, 0.56), egg(0, 1.32, -0.02, 0.56, 0.44, 0.44));
      s.net(f, [-0.95, 0.1, -0.8, 0.95, 1.95, 0.8], h * 1.05, S.fur, belly(0.98, 0.5, 0.66));
      // lines across the belly
      for (const [y, w] of [[1.24, 0.32], [1.0, 0.4], [0.76, 0.38]]) s.tube(smooth([-1, -0.5, 0, 0.5, 1].map((x) => { let z = 1; for (let i = 0; i < 40; i++) z -= f(x * w, y - 0.05 * (1 - x * x), z) * 0.6; return [x * w, y - 0.05 * (1 - x * x), z]; }), 2), (t) => 0.026 * sin(PI * (t * 0.9 + 0.05)) + 0.006, S.x2, 5); // prettier-ignore
      // a coil of rope over the shoulder: the boat has to be tied to something
      const loopy = (d, r) => {
        const pts = Array.from({ length: 30 }, (_, i) => {
          const a = (i / 30) * TAU,
            w = [cos(a) * 0.8 + sin(a) * 0.5, sin(a) * 0.86 - cos(a) * 0.12];
          let k = 1.4;
          for (let j = 0; j < 40; j++) k -= f(w[0] * k * 0.8, 1.1 + w[0] * k * 0.62 + d, w[1] * k * 0.8) * 0.6;
          return [w[0] * k * 0.8 * 1.03, 1.1 + w[0] * k * 0.62 + d, w[1] * k * 0.8 * 1.05];
        });
        s.tube(pts, r, (i) => (i % 3 === 2 ? S.x1 : S.x3), 6, { loop: true });
      };
      loopy(0, 0.075);
      loopy(0.13, 0.07);
      // ridges down its back
      for (const [y, z] of [[1.5, -0.4], [1.2, -0.48], [0.9, -0.54]]) for (const x of [-0.2, 0.2]) s.tube([[x, y - 0.1, z + 0.02], [x, y, z - 0.1], [x, y + 0.1, z + 0.04]], (t) => 0.03 + 0.09 * sin(PI * t), S.mark, 6); // prettier-ignore
    },
    arm: (s, h) => limb(s, h, 0.28, 0.17, 0.14, S.fur),
    fore(s, h) {
      limb(s, h, 0.22, 0.14, 0.13, S.fur);
      for (const a of [-0.5, 0, 0.5]) s.tube([[sin(a) * 0.08, -0.26, 0.02], [sin(a) * 0.2, -0.42, 0.06]], (t) => 0.07 - 0.02 * t, S.fur, 6); // prettier-ignore
    },
    leg(s, h) {
      s.net(both(0.05, melt(0.1, rod([0, 0.04, 0], [0, -0.22, 0.02], 0.25, 0.2), egg(0, -0.36, 0.12, 0.26, 0.17, 0.34)), (x, y) => -0.48 - y), [-0.45, -0.65, -0.45, 0.45, 0.45, 0.6], h, S.fur); // prettier-ignore
      toes(s, 0, -0.36, 0.44, 1.3);
    },
    tail(s) {
      const line = smooth([[0, 0.06, 0.2], [0, -0.14, -0.34], [0.2, -0.2, -0.82], [0.62, -0.18, -1.08], [1.08, 0.02, -1.02], [1.32, 0.34, -0.9]], 4); // prettier-ignore
      s.tube(line, (t) => 0.36 * (1 - t) ** 0.8 + 0.05, S.fur, 9);
      for (let i = 3; i < line.length - 2; i += 2) {
        const [x, y, z] = line[i],
          r = 0.36 * (1 - i / (line.length - 1)) ** 0.8 + 0.05;
        s.tube([[x, y + r * 0.7, z], [x, y + r + 0.14 * (1 - i / 30), z - 0.03]], (t) => 0.1 * (1 - t) + 0.02, S.mark, 5); // prettier-ignore
      }
    },
    mouthAt: [0, -0.36, 1.6],
    mouth(s) {
      shout(s, HEADS.crocodile.skull(), this.mouthAt, 0.36, 0.2, { from: [0, -0.2, 1.2], way: [0, -0.24, 0.44], lift: 0.06, tongue: S.pink }); // prettier-ignore
    },
  },
  rascasse: {
    size: 0.09,
    head: [0, 1.62, 0.08],
    armAt: [0.72, 1.24, 0.1],
    legAt: [0.3, 0.36, 0.06],
    tailAt: [0, 0.66, -0.5],
    body(s, h) {
      const f = melt(0.24, egg(0, 0.74, -0.02, 0.62, 0.52, 0.56), egg(0, 1.1, 0.02, 0.6, 0.4, 0.5));
      s.net(f, [-0.9, 0.1, -0.8, 0.9, 1.65, 0.8], h, S.fur);
      // the apron of somebody who is up at four. It goes round behind and is tied there
      s.net((x, y, z) => Math.max(f(x, y, z) - 0.045, 0.02 - z - 0.3 * y + 0.2, y - 1.16 - 0.24 * abs(x), 0.3 - y + 0.06 * abs(x)), [-0.9, 0.15, -0.35, 0.9, 1.5, 0.85], h * 0.95, S.x2, [S.x3, (x) => 0.055 - abs(((abs(x) + 0.12) % 0.24) - 0.12)]); // prettier-ignore
    },
    arm(s) {
      s.push(T().turn('y', 0.35).turn('x', PI));
      fan(s, 0.92);
      s.pop();
    },
    leg(s) {
      // it has always walked on its fins, and never seen why not
      s.push(T().move(0, -0.34, -0.06).turn('x', PI / 2 - 0.02));
      upright(s, poly([[-0.1, -0.1, 0.05], [-0.26, 0.32, 0.05], [-0.1, 0.3, 0.02], [0, 0.46, 0.05], [0.1, 0.3, 0.02], [0.26, 0.32, 0.05], [0.1, -0.1, 0.05]], 0.6), S.x1, { y0: -0.02, y1: 0.07 }); // prettier-ignore
      s.pop();
      s.tube([[0, 0.12, -0.04], [0, -0.14, 0], [0, -0.28, 0.02]], (t) => 0.17 - 0.05 * t, S.fur, 9); // prettier-ignore
    },
    tail(s) {
      s.tube([[0, 0, 0.16], [0.08, 0.02, -0.2], [0.24, 0.1, -0.42]], (t) => 0.3 - 0.16 * t, S.fur, 9); // prettier-ignore
      s.push(T().move(0.2, 0.08, -0.36).turn('z', -0.9).turn('x', -0.5));
      fan(s, 0.86);
      s.pop();
    },
    mouthAt: [0, -0.4, 0.9],
    mouth(s) {
      shout(s, HEADS.rascasse.skull(), this.mouthAt, 0.56, 0.27, { way: [0, -0.4, 0.9], lift: 0.08, tongue: S.x1, tooth: true }); // prettier-ignore
    },
  },
  heron: {
    size: 0.076,
    head: [0, 2.5, 0.1],
    armAt: [0.44, 1.54, -0.04],
    legAt: [0.17, 1.02, 0],
    tailAt: [0, 1.2, -0.46],
    body(s, h) {
      const f = melt(0.26, egg(0, 1.38, -0.1, 0.5, 0.42, 0.56), rod([0, 1.5, 0.06], [0, 2.0, 0.04], 0.4, 0.36));
      s.net(f, [-0.75, 0.75, -0.85, 0.75, 2.4, 0.65], h, S.fur, belly(1.62, 0.26, 0.5));
      // the long thin feathers down its front, like a beard that slipped
      for (const x of [-0.14, 0, 0.14]) s.tube(smooth([[x, 1.52, 0.44], [x * 1.1, 1.24, 0.46], [x * 1.3, 0.92 + abs(x), 0.4]], 3), (t) => 0.06 * (1 - t) + 0.012, S.pale, 5); // prettier-ignore
    },
    arm(s) {
      s.push(T().turn('y', 0.35));
      feathers(s, [[0.86, 0.15, -0.42, -0.09], [1.06, 0.17, -0.18, -0.03], [1.1, 0.19, 0.08, 0.03]], S.fur, S.mark); // prettier-ignore
      s.pop();
      s.push(T().move(0, -0.1, 0.02));
      s.ball(0.2, 0.26, 0.15, S.fur, 14, 9);
      s.pop();
    },
    leg(s) {
      // two thirds of it are leg
      s.tube([[0, 0.1, 0], [0, -0.2, 0.01]], (t) => 0.14 - 0.07 * t, S.fur, 8); // prettier-ignore
      s.tube([[0, -0.18, 0.01], [0, -0.5, -0.04], [0, -0.96, 0]], 0.045, S.x1, 6); // prettier-ignore
      s.push(T().move(0, -0.52, -0.04));
      s.ball(0.07, 0.07, 0.07, S.x1, 8, 5);
      s.pop();
      for (const a of [-0.6, 0, 0.6, PI]) s.tube([[0, -0.95, 0], [sin(a) * 0.2, -0.985, cos(a) * 0.2], [sin(a) * 0.36, -0.99, cos(a) * 0.36]].map(([x, y, z]) => (a === PI ? [x * 0.7, y, z * 0.7] : [x, y, z])), (t) => 0.042 - 0.014 * t, S.x1, 6); // prettier-ignore
    },
    tail(s) {
      s.push(T().turn('x', 0.95));
      for (const a of [-0.3, 0.3, 0]) feathers(s, [[0.5, 0.15, a, a ? 0 : -0.04]], S.fur, S.mark);
      s.pop();
    },
    mouthAt: [0, 0.1, 0.56],
    mouth(s) {
      shout(s, HEADS.heron.skull(), this.mouthAt, 0.22, 0.18, { from: [0, 0.4, 0], way: [0, -0.32, 0.66], lift: 0.05, tongue: S.pink }); // prettier-ignore
    },
  },
  // the museum
  griffin: MET_BODIES.griffin,
};
