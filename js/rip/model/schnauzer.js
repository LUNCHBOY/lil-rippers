// The schnauzer, one of the first three: grey as a pavement, with the beard, the moustache and the eyebrows of somebody's grandfather, and very
// sure that there was somebody at the door. All of it in one place: head, seat, body, poses and dance (its coat is in colours.js). heads.js, bodies.js .. put it in.
import { T, melt, egg, rod, twin, smooth, both } from './geo.js';
import { S } from './colours.js';
import { BOX, ROUND, eyes, mark, stroke, thin } from './face.js';
import { limb, shout, ring } from './limbs.js';
import { I, wave, bump, ease, arms } from './poses.js';
const { PI, abs, max } = Math;
/** a brush of hair: thick, and round nearly to its end */
const lock = (s, pts, r, slot) => s.tube(smooth(pts, 3), (t) => r * (1 - t ** 2.2) ** 0.7 + 0.012, slot, 8);
const skull = () => melt(0.2, egg(0, 0.14, -0.06, 0.84, 0.72, 0.74), egg(0, -0.16, 0.1, 0.78, 0.5, 0.66), rod([0, -0.08, 0.5], [0, -0.13, 0.86], 0.3, 0.26)), // prettier-ignore
  /** two halves of a moustache, combed out to the sides */
  whiskers = () => melt(0.09, twin(egg(0.2, -0.25, 0.92, 0.27, 0.19, 0.24)), twin(rod([0.28, -0.3, 0.86], [0.66, -0.52, 0.6], 0.2, 0.07))),
  /** and the beard under it: square, as it should be */
  beard = () => melt(0.1, egg(0, -0.56, 0.66, 0.44, 0.3, 0.34), twin(rod([0.25, -0.56, 0.68], [0.29, -0.9, 0.76], 0.22, 0.1)), rod([0, -0.6, 0.76], [0, -1.0, 0.86], 0.25, 0.12)); // prettier-ignore
export const SCHNAUZER = {
  head: {
    pupil: [0.6, 0.7, 0.34, 0],
    rest: [0.02, -0.08],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = whiskers();
      // grey, and a dark saddle over the back of the head
      s.net(f, BOX(1.02, -0.8, 1, -0.95, 1.2), h * 0.96, S.fur, [S.mark, (x, y, z) => -0.34 - z + 0.12 * y]);
      s.net(beard(), BOX(0.7, -1.2, -0.2, 0.2, 1.1), h * 0.8, S.pale);
      s.net(m, BOX(0.8, -0.66, 0.02, 0.4, 1.25), h * 0.7, S.pale);
      // ears that stand up and then think better of it: the tips fold over to the front
      s.both((e) => {
        s.push(T().move(0.55, 0.62, -0.14).turn('z', e > 0 ? -0.34 : -0.46).turn('y', 0.34)); // prettier-ignore
        s.net(thin(rod([0, -0.15, 0], [0.02, 0.4, 0], 0.36, 0.25), 1.9), [-0.5, -0.6, -0.4, 0.5, 0.75, 0.4], h * 0.8, S.fur);
        s.net(melt(0.04, thin(rod([0.02, 0.44, 0.05], [0.04, 0.3, 0.2], 0.25, 0.23), 1.5, 0.12), rod([0.04, 0.28, 0.24], [0.1, -0.1, 0.42], 0.17, 0.045)), [-0.45, -0.35, -0.2, 0.5, 0.8, 0.65], h * 0.7, S.mark); // prettier-ignore
        s.pop();
        // eyebrows: high towards the nose, and out over the side of the face. So it looks kind, whatever it is doing
        lock(s, [[0.14, 0.46, 0.68], [0.3, 0.62, 0.8], [0.56, 0.58, 0.78], [0.86, 0.36, 0.62]], 0.135, S.pale); // prettier-ignore
        lock(s, [[0.16, 0.5, 0.66], [0.34, 0.74, 0.7], [0.66, 0.74, 0.6]], 0.1, S.pale); // prettier-ignore
        mark(s, f, [0.72, -0.12, 0.62], [0.13, 0.085], 0, S.pink, { out: ROUND, lift: 0.018 });
      });
      s.push(T().move(0, -0.03, 1.13));
      s.ball(0.165, 0.115, 0.1, S.x1, 14, 8);
      s.push(T().move(0.045, 0.045, 0.075));
      s.ball(0.045, 0.024, 0.026, S.white, 8, 5);
      s.pop();
      s.pop();
      // the smile is where the moustache ends, and a tongue looks out. No lines drawn on the moustache: they were two closed eyes, and the tongue their nose
      const grin = smooth([[-1, 0.7], [0, 0.45], [1, 0.7], [0.72, -0.35], [0, -0.9], [-0.72, -0.35], [-1, 0.7]], 4).slice(0, -1).reverse(); // prettier-ignore
      s.shut(() => mark(s, beard(), [0, -0.44, 0.96], [0.24, 0.14], 0, S.x1, { out: grin, lift: 0.03, from: [0, -0.1, 0.2] }));
      s.shut(() => mark(s, beard(), [0, -0.5, 0.96], [0.12, 0.06], 0, S.x2, { out: ROUND, lift: 0.045, from: [0, -0.1, 0.2] }));
      eyes(s, f, [0.4, 0.2, 0.8], [0.26, 0.29], { bulge: 0.08 });
    },
  },
  /** size in metres, how high, how far it leans back */
  seat: [0.056, 0.132, 0.34],
  /** where a hat rests: x y z, size, how far it leans back, how far to the side */
  hat: [0, 0.86, -0.12, 0.88, 0.1, 0],
  body: {
    size: 0.087,
    head: [0, 2.1, 0.12],
    armAt: [0.46, 1.34, 0.06],
    foreAt: [0, -0.36, 0],
    legAt: [0.29, 0.52, 0],
    tailAt: [0, 0.92, -0.44],
    body(s, h) {
      // a small square box of a dog, all grey, so that the beard is what one sees
      const f = melt(0.26, egg(0, 0.92, -0.02, 0.6, 0.54, 0.5), egg(0, 1.36, 0.02, 0.5, 0.42, 0.42));
      s.net(f, [-0.85, 0.2, -0.75, 0.85, 1.95, 0.75], h, S.fur);
      s.push(T().move(0, 1.58, 0.04).turn('x', 0.1));
      ring(s, 0, 0.5, 0.1, S.c, S.cL, S.cD);
      s.pop();
    },
    arm: (s, h) => limb(s, h, 0.36, 0.21, 0.18, S.fur),
    // long hair on all four legs, like boots
    fore(s, h) {
      s.net(melt(0.08, rod([0, -0.02, 0], [0, -0.34, 0.02], 0.17, 0.23), egg(0, -0.4, 0.06, 0.25, 0.18, 0.26)), [-0.4, -0.7, -0.4, 0.4, 0.25, 0.5], h, S.pale); // prettier-ignore
    },
    leg(s, h) {
      limb(s, h, 0.2, 0.26, 0.23, S.fur);
      s.net(both(0.04, melt(0.08, rod([0, -0.14, 0], [0, -0.36, 0.02], 0.22, 0.28), egg(0, -0.38, 0.12, 0.27, 0.18, 0.34)), (x, y) => -0.52 - y), [-0.45, -0.62, -0.45, 0.45, 0.15, 0.6], h, S.pale); // prettier-ignore
    },
    tail: (s) => lock(s, [[0, -0.1, 0.12], [0, 0.12, -0.1], [0, 0.4, -0.16], [0, 0.62, -0.08]], 0.15, S.mark),
    mouthAt: [0, -0.52, 0.94],
    mouth(s) {
      shout(s, melt(0.09, beard(), whiskers()), this.mouthAt, 0.27, 0.19, { from: [0, -0.2, 0.3], way: [0, -0.33, 0.7], lift: 0.05, tongue: S.x2 }); // prettier-ignore
    },
  },
  own: {
    idle: { aLz: 0.26, aRz: 0.26, aRx: 0, aLx: 0, fRz: -0.2, fLz: -0.2, fLx: -0.25, fRx: -0.25, tip: 0.13, turn: 0.12, roll: 0.02 }, // prettier-ignore
    happy: { aLz: 1.6, aRz: 1.6, fLz: 1.0, fRz: 1.0, tail: 0.5 },
    attack: { aRx: -1.7, aLx: -1.5, aRz: 0.35, aLz: 0.35, lean: 0.36, nod: -0.34, twist: 0, turn: 0, ahead: 0.42 },
  },
  // on guard: marches on the spot with its chin up. What was that? Nothing. So it runs after its own tail, and jumps for joy
  dance(b, p, o) {
    if (b < 3) {
      const st = wave(b, 1);
      arms(p, 1, -0.75 * st, 0.3, -0.5, 0);
      arms(p, -1, 0.75 * st, 0.3, -0.5, 0);
      p[I.legL] = 0.75 * max(0, st);
      p[I.legR] = 0.75 * max(0, -st);
      p[I.nod] = -0.16;
      o.up = abs(st) * 0.1;
      o.face = 'smug';
    } else if (b < 4) {
      const k = bump(b, 3, 1);
      arms(p, 1, 0.1, 0.4, -0.3, 0);
      arms(p, -1, -0.9 * k, 1.5 * k + 0.3, -0.2, 1.3 * k);
      p[I.turn] = -0.7 * k;
      p[I.tip] = 0.3 * k;
      p[I.lean] = 0.14 * k;
      o.face = 'wide';
    } else if (b < 6.2) {
      const run = wave(b, 0.5);
      o.yaw = ease(b, 4, 2.2) * PI * 4;
      arms(p, 1, -0.5 * run, 0.9, -0.6, 0.2);
      arms(p, -1, 0.5 * run, 0.9, -0.6, 0.2);
      p[I.legL] = 0.6 * run;
      p[I.legR] = -0.6 * run;
      p[I.turn] = 0.5;
      p[I.lean] = 0.2;
      p[I.mouth] = 0.7;
      o.up = abs(run) * 0.16;
      o.face = 'happy';
    } else {
      const k = bump(b, 6.3, 0.8) + 0.6 * bump(b, 7.15, 0.6);
      arms(p, 1, -0.3, 2.1, 0, 0.6);
      arms(p, -1, -0.3, 2.1, 0, 0.6);
      o.up = k;
      o.squash = k > 0.05 ? -0.1 : 0.16;
      p[I.tail] = 0.6 * wave(b, 0.25);
      p[I.mouth] = 1;
      o.face = 'happy';
    }
  },
};
