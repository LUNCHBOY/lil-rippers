// The eight who live in the cores. A head is about 2 wide (1 to each side), its middle at 0, looking along +z. The same head sits in the
// core and on the creature's own body, only finer. Soft forms are melted together and skinned; marks are laid on the skin afterwards.
import { T, TAU, FLAG, poly, curve, circle, smooth, melt, carve, both, egg, rod, twin, slope } from './geo.js';
import { S, COATS, FACTORY } from './colours.js';
import { BOX, ROUND, DROP, TAPER, leaf, thin, stroke, arc, eyes, mark } from './face.js';
import { TOUR_HEADS, TOUR_SEAT } from './tour-heads.js';
import { DEED_HEADS, DEED_SEAT } from './deed-heads.js';
import { WORLD_HEADS, WORLD_SEAT } from './world-heads.js';
import { BOSS_HEADS, BOSS_SEAT } from './boss-heads.js';
import { SCHNAUZER } from './schnauzer.js';
import { over } from './new/index.js';
const { PI, sin, cos, abs, max, min } = Math;
export const HEADS = {
  cat: {
    pupil: [0.52, 0.76, 0.32, 0],
    rest: [0.02, -0.06],
    skull: () => melt(0.28, egg(0, 0, 0, 1, 0.82, 0.8), twin(egg(0.52, -0.26, 0.2, 0.52, 0.42, 0.48))),
    draw(s, h, bare = false) {
      const f = this.skull(),
        chops = melt(0.1, twin(egg(0.2, -0.33, 0.7, 0.28, 0.22, 0.25)), egg(0, -0.5, 0.56, 0.27, 0.2, 0.24));
      s.net(f, BOX(1.2, -0.95, 1, -1, 1), h, S.fur);
      // big ears, one of them with a story
      const ear = [[-0.44, -0.25], [0.44, -0.25], [0.4, 0.1, 0.1], [0.06, 1.06, 0.035], [-0.02, 1.06, 0.035], [-0.42, 0.1, 0.1]], // prettier-ignore
        torn = [...ear.slice(0, 3), [0.3, 0.38], [0.14, 0.42, 0.02], [0.23, 0.58], ...ear.slice(3)];
      s.both((e) => {
        s.push(
          T()
            .move(0.6, 0.42, 0)
            .turn('z', -0.27)
            .turn('y', 0.18)
            .turn('x', PI / 2 - 0.12),
        );
        const thin = (x, z) => -0.1 * max(0, z) - abs(x) * 0.12;
        s.plate(poly(e > 0 ? torn : ear, 0.35), { y0: -0.17, y1: 0.15, b: 0.07, bl: 0.07, top: S.fur, side: S.fur, edge: S.fur, low: S.fur, lift: thin, under: (x, z) => -thin(x, z), cuts: [[0, 0, 0, 1]] }); // prettier-ignore
        s.plate(poly([[-0.24, 0.02, 0.06], [0.22, 0.02, 0.06], [0.03, 0.72, 0.04]], 0.35), { y0: 0, y1: 0.165, b: 0.012, top: S.pink, side: S.pink, edge: S.pink, lift: thin, cuts: [[0, 0, 0, 1]] }); // prettier-ignore
        s.pop();
      });
      s.net(chops, BOX(0.6, -0.8, 0, 0.2, 1.1), h * 0.62, S.pale);
      s.push(T().move(0, -0.16, 0.91).turn('x', -0.2));
      s.ball(0.115, 0.075, 0.07, S.pink, 10, 6);
      s.pop();
      // a smile that goes up further on one side. Small, close under the nose: as wide as the eyes its two halves look like the closed eyes of a second face
      stroke(s, chops, [[-0.25, -0.29], [-0.18, -0.38], [-0.07, -0.4], [0, -0.31], [0.07, -0.4], [0.18, -0.38], [0.25, -0.24]], 0.03, S.mark); // prettier-ignore
      mark(s, f, [0, 0.8, 0.62], [0.085, 0.27], 0, S.mark, { out: DROP });
      s.both(() => mark(s, f, [0.26, 0.78, 0.6], [0.07, 0.2], -0.18, S.mark, { out: DROP }));
      s.both(() => {
        mark(s, f, [0.95, -0.02, 0.35], [0.2, 0.06], -0.12, S.mark, { out: TAPER });
        mark(s, f, [0.95, -0.26, 0.36], [0.17, 0.055], 0.12, S.mark, { out: TAPER });
      });
      eyes(s, f, [0.45, 0.12, 0.8], [0.31, 0.33]);
    },
  },
  crab: {
    pupil: [0.58, 0.66, 0.32, 0],
    rest: [0.05, -0.12],
    skull: () => melt(0.16, egg(0, -0.12, -0.05, 1.12, 0.6, 0.84), twin(egg(0.6, -0.3, 0.1, 0.5, 0.35, 0.6)), twin(rod([0.36, 0.2, 0.3], [0.42, 0.62, 0.34], 0.17, 0.14))), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        ball = egg(0.43, 0.86, 0.36, 0.36, 0.38, 0.35);
      s.net(f, BOX(1.3, -0.9, 0.85, -1.05, 1), h, S.fur);
      s.both((e) => {
        s.net(ball, [0, 0.4, -0.1, 0.9, 1.35, 0.85], h * 0.9, S.fur);
        s.decal(ball, { from: [0.43, 0.86, 0.36], way: [0.1, 0.12, 1], out: circle(1, 24), size: [0.33, 0.35], rings: 4, lift: 0.01, bulge: 0.05, slot: S.fur, flag: e > 0 ? FLAG.eye : FLAG.eyeR }); // prettier-ignore
        if (bare) return;
        // a claw held up like a boxer's glove
        const pinch = carve(0.04, melt(0.1, egg(1.02, -0.02, 0.86, 0.33, 0.36, 0.27), rod([0.98, 0.18, 0.92], [0.7, 0.42, 1.04], 0.2, 0.05), rod([1.12, 0.2, 0.9], [1.0, 0.56, 1.0], 0.2, 0.06)), rod([0.9, 0.62, 1.0], [0.98, 0.22, 0.98], 0.1, 0.03)); // prettier-ignore
        s.net(pinch, [0.4, -0.5, 0.4, 1.5, 0.75, 1.3], h * 0.66, S.x2);
        s.tube([[0.85, -0.38, 0.45], [1.12, -0.36, 0.6], [1.08, -0.2, 0.8]], 0.12, S.mark, 7); // prettier-ignore
      });
      // the pale front, rosy cheeks, and a smile it would rather not admit to
      mark(s, f, [0, -0.3, 1], [0.56, 0.24], 0, S.pale, { out: ROUND, lift: 0.02 });
      const g = (x, y, z) => f(x, y, z) - 0.02;
      stroke(s, g, [[-0.26, -0.24], [-0.14, -0.32], [0.02, -0.34], [0.18, -0.28], [0.29, -0.15]], 0.036, S.pupil); // prettier-ignore
      for (const [x, y, k] of [[0, 0.62, 0.14], [0.45, 0.5, 0.09], [-0.4, 0.55, 0.11], [0.2, 0.9, 0.08], [-0.24, 0.95, 0.07]]) mark(s, f, [x, 0.9, -y + 0.1], [k, k], 0, S.x2, { out: circle(1, 14), lift: 0.03 }); // prettier-ignore
    },
  },
  // the bluebird
  gull: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [0.03, -0.05],
    skull: () => melt(0.2, egg(0, 0.06, 0, 0.9, 0.84, 0.86), egg(0, -0.4, -0.04, 0.84, 0.5, 0.8)),
    draw(s, h, bare = false, open = false) {
      const f = this.skull();
      // blue down to the cheeks, and warm from the chin on
      s.net(f, BOX(1.1, -1, 1.1, -1.1, 1.1), h, S.fur, [S.x2, (x, y, z) => (z < -0.1 ? -1 : -0.3 - y - 0.35 * abs(x))]);
      // a small beak, made for songs and berries
      s.net(rod([0, -0.03, 0.72], [0, -0.13, 1.16], 0.19, 0.045), BOX(0.3, -0.3, 0.24, 0.5, 1.3), h * 0.55, S.x1);
      if (!bare && !open) s.net(rod([0, -0.2, 0.7], [0, -0.21, 1.04], 0.13, 0.04), BOX(0.24, -0.4, 0, 0.5, 1.2), h * 0.55, S.x1); // prettier-ignore
      // a tuft that no comb has ever beaten
      for (const [x, a, L] of [[-0.1, 0.45, 0.4], [0.02, 0.05, 0.56], [0.13, -0.42, 0.38]]) s.tube([[x, 0.74, 0.02], [x - sin(a) * L * 0.5, 0.78 + cos(a) * L * 0.62, -0.06], [x - sin(a * 1.4) * L, 0.78 + cos(a * 1.4) * L, -0.28]], (t) => 0.14 * (1 - t) + 0.025, S.fur, 7); // prettier-ignore
      s.both(() => {
        // rosy cheeks. No drawn smile beside the beak: two dark curves there look like the closed eyes of a second face
        mark(s, f, [0.7, -0.14, 0.72], [0.14, 0.09], 0, S.pink, { out: ROUND, lift: 0.02 });
        if (bare) return;
        // wings folded like a coat collar
        const w = thin(
          melt(0.1, egg(0.88, -0.42, -0.15, 0.32, 0.4, 0.74), rod([0.9, -0.25, -0.6], [0.74, 0.0, -1.16], 0.26, 0.05)),
          1,
        );
        s.net(w, [0.3, -0.95, -1.35, 1.35, 0.2, 0.8], h, S.mark);
      });
      eyes(s, f, [0.47, 0.22, 0.8], [0.32, 0.35], { spin: -0.05 });
    },
  },
  puffer: {
    pupil: [0.6, 0.68, 0.34, 0],
    rest: [-0.05, -0.08],
    skull: () => egg(0, 0, 0, 1.0, 0.9, 0.94),
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1.2, -1.1, 1.1, -1.1, 1.1), h, S.fur, [S.pale, (x, y, z) => -0.3 - y + 0.4 * z]);
      const spike = (way, k) => {
        const n = slope(
            f,
            way.map((v) => v * 0.95),
            0.02,
          ),
          p = way.map((v) => v),
          e = [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k];
        s.tube([p.map((v, i) => v - n[i] * 0.1), e], (t) => 0.15 * (1 - t) + 0.004, S.mark, 7);
      };
      for (const [a, b, k] of [
        [0, 88, 0.36],
        [90, 52, 0.32],
        [30, 48, 0.32],
        [150, 48, 0.32],
        [-90, 48, 0.32],
        [-30, 45, 0.32],
        [-150, 45, 0.32],
        [12, 14, 0.32],
        [168, 14, 0.32],
        [-25, 6, 0.3],
        [-155, 6, 0.3],
        [-65, 12, 0.3],
        [-115, 12, 0.3],
      ]) {
        // prettier-ignore
        const [q, e] = [(a * PI) / 180, (b * PI) / 180];
        spike([cos(e) * cos(q) * 1.0, sin(e) * 0.9, cos(e) * sin(q) * 0.94], k);
      }
      // two fat lips, pleased with themselves
      const lip = (y, dip, r) => {
        const p = smooth([-0.25, -0.13, 0, 0.13, 0.25].map((x) => [x, y - dip * (1 - (x / 0.25) ** 2), 0.93 - x * x * 0.55]), 2); // prettier-ignore
        s.tube(p, (t) => r * (0.55 + 0.45 * sin(PI * t)), S.x1, 8);
      };
      lip(-0.1, 0.1, 0.075);
      lip(-0.12, 0.21, 0.085);
      s.both(() => {
        mark(s, f, [0.62, -0.16, 0.74], [0.17, 0.11], 0, S.pink, { out: ROUND, lift: 0.045 });
        if (bare) return;
        s.push(T().move(0.94, -0.12, 0.06).turn('z', -0.35).turn('y', 0.5));
        s.push(T().turn('x', PI / 2));
        s.plate(poly([[0, -0.12], [0.3, -0.26, 0.08], [0.42, -0.06, 0.06], [0.4, 0.14, 0.06], [0.28, 0.26, 0.08], [0, 0.12]]), { y0: -0.05, y1: 0.05, b: 0.03, bl: 0.03, top: S.x1, side: S.x1, edge: S.x1 }); // prettier-ignore
        s.pop();
        s.pop();
      });
      eyes(s, f, [0.52, 0.22, 0.78], [0.33, 0.35], { bulge: 0.12 });
    },
  },
  bulldog: {
    pupil: [0.62, 0.68, 0.34, 0],
    rest: [0.04, -0.14],
    skull: () => melt(0.2, egg(0, 0.12, -0.08, 0.92, 0.74, 0.76), twin(egg(0.42, -0.25, 0.1, 0.58, 0.5, 0.6)), twin(egg(0.36, 0.34, 0.5, 0.28, 0.14, 0.2))), // prettier-ignore
    draw(s, h, bare = false) {
      const f = this.skull(),
        chops = melt(
          0.07,
          twin(egg(0.3, -0.3, 0.62, 0.36, 0.3, 0.32)),
          twin(egg(0.52, -0.5, 0.48, 0.24, 0.26, 0.28)),
          egg(0, -0.1, 0.62, 0.2, 0.16, 0.28),
        ),
        jaw = melt(0.1, egg(0, -0.62, 0.52, 0.5, 0.2, 0.4), twin(egg(0.3, -0.6, 0.6, 0.2, 0.18, 0.28)));
      s.net(f, BOX(1.2, -0.9, 1, -1, 1), h * 0.92, S.fur, [
        S.mark,
        (x, y, z) => min(4 * (z + 0.1), 0.4 - Math.hypot((x - 0.47) * 1.06, y - 0.27 - 0.12 * x)),
      ]);
      s.net(chops, BOX(0.9, -0.9, 0.2, 0.1, 1.1), h * 0.8, S.pale);
      s.net(jaw, BOX(0.7, -0.95, -0.35, 0, 1.1), h * 0.85, S.fur);
      s.push(T().move(0, 0.03, 0.93));
      s.ball(0.2, 0.125, 0.12, S.x1, 14, 8);
      s.push(T().move(0.05, 0.05, 0.09));
      s.ball(0.05, 0.025, 0.03, S.pale, 8, 5);
      s.pop();
      s.pop();
      s.both(() => {
        const ear = melt(
          0.08,
          thin(rod([0.62, 0.62, -0.1], [0.98, 0.72, 0.02], 0.22, 0.12), 1.3),
          rod([0.98, 0.72, 0.02], [1.06, 0.42, 0.18], 0.13, 0.05),
        );
        s.net(ear, [0.3, 0.2, -0.5, 1.35, 1.05, 0.5], h * 0.8, S.mark);
      });
      // one small tooth stands outside, and the tongue has gone for a walk
      s.tube([[0.27, -0.62, 0.86], [0.28, -0.45, 0.95]], (t) => 0.07 * (1 - t * 0.5), S.x2, 7); // prettier-ignore
      s.push(T().move(-0.16, -0.5, 0.9).turn('z', -0.1).turn('x', PI / 2 + 0.12)); // prettier-ignore
      s.shut(() => s.plate(curve([[-0.15, -0.14], [0.15, -0.14], [0.17, 0.16], [0, 0.33], [-0.17, 0.16]], 4), { y0: -0.03, y1: 0.05, b: 0.03, bl: 0.02, top: S.pink, side: S.pink, edge: S.pink })); // prettier-ignore
      s.pop();
      stroke(s, chops, [[-0.44, -0.22], [-0.34, -0.34], [-0.17, -0.41], [0, -0.42], [0.17, -0.41], [0.34, -0.34], [0.44, -0.22]], 0.03, S.mark); // prettier-ignore
      for (const y of [0.52, 0.66]) stroke(s, f, arc(0, y - 0.22, 0.3, PI * 0.72, PI * 0.28, 7, 0.22), 0.026, S.mark, { smile: false });
      eyes(s, f, [0.42, 0.22, 0.86], [0.27, 0.29], { lid: S.mark, lidR: S.fur, bulge: 0.08 });
    },
  },
  moth: {
    pupil: [0.98, 0.98, 0.26, 1],
    rest: [-0.03, -0.1],
    skull: () => egg(0, 0.06, 0.02, 0.78, 0.7, 0.68),
    draw(s, h, bare = false) {
      const f = this.skull(),
        n = 9,
        puff = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + PI / 2,
          k = i % 2 ? 1 : 0.9;
        puff.push(
          egg(
            cos(a) * 0.68,
            -0.52 - 0.05 * sin(a * 3) - 0.17 * max(0, sin(a)),
            sin(a) * 0.62,
            0.36 * k,
            0.32,
            0.34 * k,
          ),
        );
      }
      s.net(f, BOX(1, -0.8, 0.95, -0.9, 0.9), h * 0.95, S.fur);
      s.net(melt(0.05, egg(0, -0.58, 0, 0.7, 0.26, 0.6), ...puff), BOX(1.2, -1, 0, -1.15, 1.15), h * 1.1, S.pale);
      // a tuft between feathered antennae
      s.net(melt(0.06, rod([0, 0.6, 0.2], [0, 0.98, 0.3], 0.18, 0.05), twin(rod([0.12, 0.6, 0.15], [0.26, 0.88, 0.22], 0.15, 0.04))), BOX(0.5, 0.4, 1.1, -0.1, 0.6), h * 0.75, S.pale); // prettier-ignore
      const half = [[0.05, -0.15], [0.07, 0.12], [0.33, 0.46, 0.06], [0.14, 0.47, 0.015], [0.37, 0.86, 0.07], [0.16, 0.87, 0.015], [0.27, 1.16, 0.1], [0.02, 1.38, 0.05]], // prettier-ignore
        whole = [...half, ...[...half].reverse().map(([x, y, r]) => [-x, y, r])];
      s.both(() => {
        s.push(
          T()
            .move(0.3, 0.6, 0.12)
            .turn('z', -0.62)
            .turn('x', PI / 2 - 0.1),
        );
        const bend = (x, z) => 0.24 * z * z - abs(x) * 0.22;
        s.plate(poly(whole, 0.25), { y0: -0.035, y1: 0.04, b: 0.02, top: S.x1, side: S.x1, edge: S.x1, low: S.x1, lift: bend, under: bend, cuts: [[0, 0, 0, 1], [0, 0.46, 1, 0], [0, 0.86, 1, 0]] }); // prettier-ignore
        s.pop();
        mark(s, f, [0.62, -0.22, 0.72], [0.13, 0.085], 0, S.pink, { out: ROUND, lift: 0.015 });
      });
      stroke(s, f, arc(0, -0.12, 0.15, PI * 1.04, PI * 1.96, 9, 0.13), 0.032, S.pupil);
      eyes(s, f, [0.46, 0.08, 0.84], [0.32, 0.36], { spin: -0.14, bulge: 0.1 });
    },
  },
  chili: {
    pupil: [0.56, 0.64, 0.34, 0],
    rest: [-0.02, -0.06],
    skull: () => melt(0.3, twin(egg(0.3, 0.2, 0, 0.6, 0.62, 0.68)), egg(0, -0.3, 0.06, 0.66, 0.66, 0.62)),
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1.1, -1.1, 1, -0.9, 0.95), h, S.fur);
      // the green cap: five points and a stalk with a swagger
      const cap = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + PI / 2;
        cap.push([cos(a) * 1, sin(a) * 1, 0.1], [cos(a + PI / 5) * 0.48, sin(a + PI / 5) * 0.48, 0.12]);
      }
      s.decal(f, {
        way: [0, 1, 0.02],
        up: [0, 0, -1],
        out: poly(cap),
        size: [0.78, 0.72],
        slot: S.x1,
        lift: 0.05,
        bulge: 0.1,
        rings: 5,
      });
      s.tube([[0, 0.72, 0], [0, 1.0, -0.02], [0.05, 1.2, -0.02], [0.2, 1.36, 0.02], [0.42, 1.4, 0.06]], (t) => 0.15 - 0.055 * t + (t > 0.95 ? 0.02 : 0), (i) => (i > 3 ? S.x2 : S.x1), 8); // prettier-ignore
      // the widest smile on the table, higher on one side
      const grin = curve([[-1, 0.42], [-0.5, 0.2], [0, 0.14], [0.5, 0.24], [1, 0.6], [0.84, -0.12], [0.42, -0.7], [-0.04, -0.86], [-0.5, -0.64], [-0.86, -0.12]], 3); // prettier-ignore
      s.decal(f, { way: [0, -0.31, 1], out: grin, size: [0.42, 0.33], slot: S.pupil, lift: 0.02, rings: 3 });
      s.decal(f, { way: [0, -0.44, 1], out: ROUND, size: [0.2, 0.11], slot: S.pink, lift: 0.036, rings: 3 });
      eyes(s, f, [0.42, 0.2, 0.82], [0.3, 0.32]);
      // a flat slab of shine on the shoulder
      mark(s, f, [0.7, 0.62, 0.34], [0.09, 0.21], 0.5, S.pale, { out: leaf, lift: 0.01 });
    },
  },
  octopus: {
    pupil: [0.68, 0.58, 0.36, 0],
    rest: [0.02, -0.08],
    skull: () => melt(0.3, egg(0, 0.42, -0.12, 0.92, 0.82, 0.86), egg(0, -0.22, 0.05, 0.76, 0.5, 0.7)),
    draw(s, h, bare = false) {
      const f = this.skull();
      s.net(f, BOX(1.1, -0.85, 1.4, -1.1, 0.95), h, S.fur);
      // arms curl up round the rim
      for (const [a, k, d] of bare
        ? []
        : [
            [62, 1, 1],
            [118, 1, -1],
            [14, 1.05, 1],
            [166, 1.05, -1],
            [-35, 1, 1],
            [215, 1, -1],
            [-90, 0.95, 1],
          ]) {
        // prettier-ignore
        const q = (a * PI) / 180,
          ox = cos(q),
          oz = sin(q),
          tx = -oz * d * -1,
          tz = ox * d * -1,
          L = [[0.45, -0.55, 0], [0.78, -0.62, 0], [1.05, -0.5, 0.06], [1.16, -0.26, 0.16], [1.06, -0.06, 0.28], [0.9, -0.08, 0.36], [0.86, -0.22, 0.36]]; // prettier-ignore
        const line = L.map(([r, y, t]) => [(ox * r + tx * t) * k, y * k, (oz * r + tz * t) * k]);
        s.tube(smooth(line, 2), (t) => 0.21 * (1 - t) + 0.065, S.fur, 7);
        for (const [i, w] of [
          [2.5, 0.075],
          [3.3, 0.066],
          [4.1, 0.056],
        ]) {
          // prettier-ignore
          const j = Math.floor(i),
            p = line[j].map((v, c) => v + (line[j + 1][c] - v) * (i - j)),
            r = 0.21 * (1 - i / 6) + 0.05;
          s.push(T().move(p[0] + ox * r * 0.9, p[1] - r * 0.1, p[2] + oz * r * 0.9));
          s.ball(w, w, w, S.pale, 6, 4);
          s.pop();
        }
      }
      for (const [x, y, z, k] of [[0.3, 1, 0.45, 0.13], [-0.15, 1, 0.62, 0.09], [-0.5, 0.9, 0.1, 0.15], [0.1, 1, -0.3, 0.12], [0.62, 0.8, -0.2, 0.1]]) mark(s, f, [x, y, z], [k, k * 0.86], 0.3, S.mark, { out: ROUND, lift: 0.016 }); // prettier-ignore
      // it hums to itself. The spout comes out when it has something to say
      stroke(s, f, [[-0.17, -0.2], [-0.09, -0.3], [0.03, -0.32], [0.14, -0.26], [0.2, -0.15]], 0.034, S.pupil); // prettier-ignore
      s.both(() => mark(s, f, [0.68, -0.24, 0.72], [0.13, 0.085], 0, S.pale, { out: ROUND, lift: 0.02 }));
      eyes(s, f, [0.5, 0.12, 0.84], [0.32, 0.33], { bulge: 0.12, spin: -0.12 });
    },
  },
};
Object.assign(HEADS, TOUR_HEADS, DEED_HEADS, WORLD_HEADS, BOSS_HEADS, { schnauzer: SCHNAUZER.head });
over(HEADS, 'head');
over(COATS, 'coat');
over(FACTORY.core, 'factory');
/** how a head sits in the core: size in metres, how high, how far it leans back to look up at you */
export const SEAT = {
  cat: [0.054, 0.126, 0.42],
  crab: [0.05, 0.121, 0.34],
  gull: [0.056, 0.126, 0.34],
  puffer: [0.056, 0.128, 0.42],
  bulldog: [0.057, 0.126, 0.42],
  moth: [0.06, 0.134, 0.4],
  chili: [0.056, 0.134, 0.34],
  octopus: [0.049, 0.126, 0.36],
};
Object.assign(SEAT, TOUR_SEAT, DEED_SEAT, WORLD_SEAT, BOSS_SEAT, { schnauzer: SCHNAUZER.seat });
over(SEAT, 'seat');
