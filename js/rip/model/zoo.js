// Both street creatures and the keeper's tiger use this rig. The ears, muzzle,
// neck, coat and tail distinguish them even with the player's own paint.
import { T, egg, melt, smooth } from './geo.js';
import { S } from './colours.js';
import { BOX, eyes, mark, stroke, ROUND, TAPER } from './face.js';
import { limb, shout, toes } from './limbs.js';
import { I, bump, arms } from './poses.js';
function head(id) {
  const long = id === 'giraffe',
    tiger = id === 'tiger';
  return {
    pupil: [0.62, 0.69, 0.34, 0],
    rest: [0.02, -0.08],
    skull: () =>
      melt(0.2, egg(0, 0.08, 0, long ? 0.79 : 0.95, 0.77, 0.77), egg(0, -0.27, 0.16, long ? 0.72 : 1, 0.48, 0.68)),
    draw(s, h) {
      const f = this.skull();
      s.net(f, BOX(1.18, -0.96, 1, -0.95, 1.04), h, S.fur, [
        S.pale,
        (x, y, z) => Math.min(4 * z, -0.36 - y - 0.16 * Math.abs(x)),
      ]);
      s.both(() => {
        if (long) {
          s.tube(
            [
              [0.37, 0.51, -0.02],
              [0.42, 1.06, -0.01],
            ],
            0.068,
            S.fur,
            9,
          );
          s.push(T().move(0.42, 1.06, 0));
          s.ball(0.114, 0.13, 0.12, S.mark, 12, 8);
          s.pop();
        }
        const ear = T()
          .move(long ? 0.83 : 0.73, long ? 0.5 : 0.645, 0)
          .turn('z', long ? -1.13 : -0.56);
        s.push(ear);
        s.ball(long ? 0.18 : 0.284, tiger ? 0.287 : 0.396, 0.173, tiger ? S.mark : S.pale, 12, 9);
        s.push(T().move(0, 0.035, 0.106));
        s.ball(long ? 0.114 : 0.189, 0.21, 0.084, tiger ? S.pink : S.x1, 10, 7);
        s.pop();
        s.pop();
        if (long) {
          for (const [x, y, r] of [
            [0.32, 0.54, 0.1],
            [0.71, -0.16, 0.097],
            [0.18, 0.7, 0.069],
          ])
            mark(s, f, [x, y, 0.64], [r, r * 0.85], 0.6, S.mark, { out: ROUND });
        } else if (tiger) {
          for (const [x, y, a] of [
            [0.74, -0.29, 0.39],
            [0.83, -0.09, 0.16],
            [0.67, 0.44, -0.69],
            [0.24, 0.78, 1.41],
          ])
            mark(s, f, [x, y, 0.58], [0.22, 0.082], a, S.mark, { out: TAPER });
        } else {
          mark(s, f, [0.62, -0.21, 0.67], [0.319, 0.16], 0.54, S.pale);
          mark(s, f, [0.45, 0.448, 0.68], [0.155, 0.061], -0.18, S.pale, { out: ROUND });
          mark(s, f, [0.478, -0.07, 0.86], [0.085, 0.24], 0.31, S.mark, { out: ROUND, lift: 0.036 });
        }
      });
      eyes(s, f, [long ? 0.411 : 0.45, 0.112, 0.87], [0.25, 0.302]);
      mark(s, f, [0, -0.222, 1], [long ? 0.332 : 0.25, 0.145], 0, S.pale, { out: ROUND });
      if (long)
        s.both(() => mark(s, f, [0.135, -0.24, 0.91], [0.047, 0.058], -0.32, S.mark, { out: ROUND, lift: 0.035 }));
      else {
        s.push(T().move(0, -0.177, 0.918));
        s.ball(0.142, 0.095, 0.097, S.pupil, 14, 9);
        s.pop();
      }
      stroke(
        s,
        f,
        [
          [-0.21, -0.31],
          [-0.11, -0.39],
          [0, -0.41],
          [0.11, -0.39],
          [0.21, -0.31],
        ],
        0.032,
        S.pupil,
        { lift: 0.04 },
      );
    },
  };
}
export const ZOO_HEADS = { redpanda: head('redpanda'), giraffe: head('giraffe'), tiger: head('tiger') };
function body(id) {
  const long = id === 'giraffe',
    tiger = id === 'tiger',
    y = long ? 2.43 : 1.89;
  return {
    head: [0, y, 0.07],
    size: long ? 0.079 : 0.09,
    armAt: [0.52, 1.18, 0.09],
    foreAt: [0, -0.28, 0],
    legAt: [0.285, 0.46, 0],
    tailAt: [0, 0.57, -0.45],
    body(s, h) {
      const f = melt(
        0.19,
        egg(0, 0.939, 0, 0.674, 0.652, 0.569),
        egg(0, long ? 1.74 : 1.34, 0.035, long ? 0.312 : 0.45, long ? 0.87 : 0.39, 0.348),
      );
      s.net(f, [-0.86, 0.14, -0.8, 0.86, y + 0.31, 0.81], h, S.fur, [
        S.pale,
        (x, y, z) => (z > 0 ? 0.422 - Math.hypot(x, (y - 0.93) * 0.7) : -1),
      ]);
      s.both(() => {
        for (const k of [-1, 0, 1])
          mark(s, f, [0.86, 0.21 * k, 0.2], [0.13, 0.079], k * 0.55, S.mark, {
            from: [0, 0.92, 0],
            out: long ? ROUND : TAPER,
          });
      });
    },
    arm: (s, h) => limb(s, h, 0.28, 0.154, 0.136, S.fur),
    fore(s, h) {
      limb(s, h, 0.23, 0.122, 0.157, S.mark);
      toes(s, 0, -0.29, 0.114, 0.88, S.pale);
    },
    leg(s, h) {
      limb(s, h, 0.32, 0.212, 0.16, S.fur);
      s.push(T().move(0, -0.33, 0.067));
      s.ball(0.2, 0.13, 0.27, S.mark, 16, 9);
      s.pop();
    },
    tail(s) {
      const pts = smooth(
        [
          [0, 0, 0.06],
          [0.28, 0.03, -0.45],
          [0.68, 0.22, -0.76],
          [0.99, 0.55, -0.65],
          [1.04, 0.91, -0.53],
        ],
        3,
      );
      for (let i = 0; i < pts.length - 1; i++) {
        const r = long ? 0.048 : tiger ? 0.107 : 0.22;
        s.tube([pts[i], pts[i + 1]], r, i % 4 < 2 ? S.mark : S.fur, 9);
        s.push(T().move(...pts[i + 1]));
        s.ball(r * 0.94, r * 0.94, r * 0.94, i % 4 < 2 ? S.mark : S.fur, 9, 6);
        s.pop();
      }
    },
    mouthAt: [0, -0.38, 0.91],
    mouth(s) {
      shout(s, ZOO_HEADS[id].skull(), this.mouthAt, 0.25, 0.17, { tongue: S.pink });
    },
  };
}
export const ZOO_BODIES = { redpanda: body('redpanda'), giraffe: body('giraffe'), tiger: body('tiger') };
export const ZOO_OWN = {
  redpanda: {
    idle: { aLz: 0.4, aRz: 0.4, fLx: -0.9, fRx: -0.9, turn: 0.14, tip: 0.11 },
    happy: { aLz: 2.4, aRz: 2.4 },
  },
  giraffe: { idle: { aLz: 0.28, aRz: 0.28, tip: -0.15, lean: 0.04 }, attack: { aLx: -1.35, aRx: -1.35, nod: 0.28 } },
  tiger: {
    idle: { aLz: 0.39, aRz: 0.39, lean: 0.08, fLx: -0.67, fRx: -0.67 },
    attack: { aLx: -1.8, aRx: -1.8, up: 0.32 },
  },
};
export const ZOO_DANCE = {
  redpanda(b, p, o) {
    const k = bump(b % 2, 0, 1.6);
    o.up = k * 0.26;
    p[I.tip] = k * 0.34 * (b % 4 < 2 ? 1 : -1);
    for (const s of [-1, 1]) arms(p, s, -0.41, 0.4 + k * 2.18, 0, 0);
  },
  giraffe(b, p, o) {
    const k = bump(b % 4, 0, 3.2);
    p[I.nod] = -0.41 * k;
    p[I.turn] = (b < 4 ? -1 : 1) * k * 0.63;
    o.up = 0.19 * k;
    arms(p, b < 4 ? 1 : -1, -0.84, 2.2 * k, 0, 0);
  },
  tiger(b, p, o) {
    const k = bump(b % 4, 0.3, 0.81) + bump(b % 4, 1.66, 1.31);
    o.up = 0.53 * k;
    p[I.lean] = 0.28 * k;
    for (const s of [-1, 1]) arms(p, s, -1.75 * k, 0.48, -0.71, 0);
  },
};
