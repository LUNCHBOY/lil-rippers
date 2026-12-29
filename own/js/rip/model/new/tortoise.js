// The tortoise, drawn again in the people's style. It carries its house on its back, and has never once been late, because it has
// never said when it would come. Big shape: a shell as large as a whole year, and in front of it a small head on a long neck.
import { T, TAU, FLAG, melt, egg, twin, both, rod, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, blush, blade, bone, cut } from '../ink.js';
const { abs, min, sin, cos, PI } = Math;
const skull = (k = 1) => melt(0.2, egg(0, 0.1, 0.02 + 0.2 * (1 - k), 0.76, 0.6, 0.66), twin(egg(0.34, -0.2, 0.22, 0.42, 0.32, 0.44)), egg(0, -0.16, 0.6, 0.26, 0.2, 0.22)), // prettier-ignore
  /** large plates with straight edges, that nearly touch */
  SIX = cut(Array.from({ length: 6 }, (_, i) => [cos((i / 6) * TAU), sin((i / 6) * TAU), 0.08]), 0.45);
/** the plate on its chest: broad shoulders, round below */
const PLATE = curve([[-0.62, 0.92], [0, 0.99], [0.62, 0.92], [0.94, 0.4], [0.98, -0.2], [0.66, -0.84], [0, -1], [-0.66, -0.84], [-0.98, -0.2], [-0.94, 0.4]], 3); // prettier-ignore
/** something has begun to grow up there */
const sprout = (s, [x, y, z], k) => {
  s.push(T().move(x, y, z).scale(k));
  s.tube(smooth([[0, -0.1, 0], [0.04, 0.2, 0], [0, 0.44, 0.02]], 3), 0.05, S.fur, 6);
  blade(s, [[0, 0.4, 0.02], [0.22, 0.66, 0.04], [0.62, 0.7, 0.02]], 0.17, S.fur, 0.3, [0, 0, 1], false);
  blade(s, [[0, 0.42, 0.02], [-0.16, 0.76, 0.02], [-0.46, 0.96, 0]], 0.15, S.fur, 0.3, [0, 0, 1], false);
  s.pop();
};
const shell = (s, q, from, k, list, h, box) => {
  s.net(q, box, h, S.x1);
  for (const [way, r] of list) s.decal(q, { from, way, up: way[1] > 0.9 ? [0, 0, -1] : [0, 1, 0], out: SIX, size: [r * k, r * k], slot: S.x2, lift: 0.04, bulge: 0.03, rings: 2, spin: PI / 6 }); // prettier-ignore
};
export const TORTOISE = {
  head: {
    pupil: [0.52, 0.68, 1.9, 3],
    rest: [0.1, -0.2],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      s.net(f, BOX(0.95, -0.7, 0.8, -0.75, 0.95), h * (bare ? 0.85 : 0.95), S.fur, [S.pale, (x, y, z) => min(3 * (z + 0.1), -0.22 + 0.14 * x * x - y)]);
      s.both(() => {
        mark(s, f, [0.09, 0.0, 0.8], [0.035, 0.03], 0.4, S.x1, { lift: 0.01, rings: 2 });
        // two eyebrows out of the last century: three locks each, combed outwards, and the last one hangs past the cheek
        s.tag = FLAG.brow;
        blade(s, [[0.1, 0.5, 0.62], [0.36, 0.62, 0.66], [0.74, 0.62, 0.5], [1.12, 0.42, 0.36]], 0.19, S.white, 0.6, [0, 0, 1], bare);
        blade(s, [[0.14, 0.44, 0.68], [0.44, 0.52, 0.68], [0.8, 0.4, 0.5], [1.02, 0.06, 0.44]], 0.17, S.white, 0.6, [0, 0, 1], bare);
        s.tag = 0;
      });
      blush(s, f, [0.66, -0.2, 0.62], [0.17, 0.085], { snout: true, spin: 0.1 });
      // a small smile. It knows something, and it can wait
      stroke(s, f, [[-0.26, -0.16], [-0.18, -0.24], [-0.02, -0.28], [0.14, -0.25], [0.28, -0.12]], 0.038, S.pupil);
      inkEyes(s, f, [0.38, 0.08, 0.66], [0.24, 0.23], bare ? {} : { n: 22 });
      if (bare) return;
      // in the toy the house comes along: a dome behind the face, its rim all round
      const c = [0, 0.1, -0.5];
      shell(s, egg(...c, 1.2, 1.12, 0.78), c, 1, [[[0, 0.78, 0.5], 0.42], [[-0.85, 0.42, 0.3], 0.4], [[0.85, 0.42, 0.3], 0.4], [[-0.5, 0.75, -0.6], 0.4], [[0.5, 0.75, -0.6], 0.4]], h * 1.25, [-1.4, -1, -1.4, 1.4, 1.35, 0.55]); // prettier-ignore
      s.tube(Array.from({ length: 22 }, (_, i) => [cos((i / 22) * TAU) * 1.13, 0.08 + sin((i / 22) * TAU) * 1.04, -0.16]), 0.14, S.mark, 6, { loop: true });
      sprout(s, [0.36, 1.1, -0.5], 0.8);
      // the neck comes out of it
      s.push(T().move(0, -0.72, 0.04));
      s.ball(0.5, 0.4, 0.5, S.pale, 14, 6);
      s.pop();
    },
  },
  seat: [0.053, 0.13, 0.36],
  hat: [0, 0.6, 0.06, 0.78, 0.12, 0.06],
  coat: ['#c9cf5c', '#fbf3c4', '#5a3340', '#ff7a6a', '#ffffff', '#2a1838', '#94533c', '#f0a848', '#a8b04a'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#f2552c' },
  body: {
    size: 0.08,
    head: [0, 2.78, 0.62],
    armAt: [0.5, 1.5, 0.26],
    foreAt: [0.02, -0.4, 0],
    legAt: [0.32, 0.65, 0.06],
    tailAt: [0, 0.5, -0.5],
    body(s, h) {
      const c = [0, 1.42, -0.52],
        q = egg(...c, 1.12, 1.16, 0.74),
        f = melt(0.24, egg(0, 1.0, 0.1, 0.7, 0.66, 0.5), egg(0, 1.42, 0.08, 0.56, 0.36, 0.38), bone([[0, 1.5, 0.2], [0, 2.0, 0.42], [0, 2.5, 0.52]], [0.3, 0.22, 0.24])); // prettier-ignore
      shell(s, q, c, 1, [[[0, 0.62, 0.62], 0.34], [[-0.85, 0.5, 0.2], 0.4], [[0.85, 0.5, 0.2], 0.4], [[0, 0.8, -0.6], 0.46], [[-0.85, 0, -0.75], 0.46], [[0.85, 0, -0.75], 0.46], [[0, -0.1, -1], 0.46], [[-0.9, -0.55, 0.1], 0.34], [[0.9, -0.55, 0.1], 0.34]], h * 1.3, [-1.3, 0.1, -1.4, 1.3, 2.75, 0.45]); // prettier-ignore
      s.tube(Array.from({ length: 28 }, (_, i) => [cos((i / 28) * TAU) * 1.06, c[1] + sin((i / 28) * TAU) * 1.1, -0.2]), 0.13, S.mark, 7, { loop: true });
      s.net(f, [-0.9, 0.2, -0.5, 0.9, 2.85, 0.95], h * 1.05, S.fur, [S.pale, (x, y, z) => min(z * 3, 0.32 * (y - 1.62) - abs(x))]); // prettier-ignore
      // its throat is pale too, down to a point. The plate in front: as old as the one behind, and just as well made
      s.decal(f, { from: [0, 1.04, 0.1], way: [0, 0, 1], out: PLATE, size: [0.5, 0.62], slot: S.pale, lift: 0.045, sink: 0.06, rings: 5 });
      const g = (x, y, z) => f(x, y, z) - 0.045;
      for (const [y, w] of [[1.26, 0.4], [0.86, 0.43]]) stroke(s, g, [-1, -0.5, 0, 0.5, 1].map((x) => [x * w, y - 0.07 * (1 - x * x)]), 0.026, S.x3, { smile: false, out: 0.004 }); // prettier-ignore
      // two folds round a long neck
      for (const [y, z] of [[1.92, 0.4], [2.12, 0.46]]) s.tube([-1.1, -0.55, 0, 0.55, 1.1].map((a) => [sin(a) * 0.235, y - 0.05 * cos(a), z + cos(a) * 0.23]), (t) => 0.022 * sin(PI * (t * 0.9 + 0.05)) + 0.004, S.x3, 5); // prettier-ignore
      sprout(s, [0.42, 2.46, -0.5], 0.85);
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.03, -0.42, 0]], [0.2, 0.15]), [-0.35, -0.7, -0.35, 0.35, 0.3, 0.35], h * 0.85, S.fur),
    fore(s, h) {
      // a mitten
      s.net(melt(0.05, bone([[0, 0, 0], [0, -0.3, 0.02]], [0.15, 0.15]), egg(0.02, -0.46, 0.04, 0.2, 0.19, 0.15), rod([-0.12, -0.36, 0.06], [-0.29, -0.52, 0.12], 0.085, 0.075)), [-0.45, -0.75, -0.3, 0.4, 0.25, 0.35], h * 0.8, S.fur); // prettier-ignore
    },
    leg(s, h) {
      // two pillars
      s.net(both(0.04, melt(0.1, rod([0, 0, 0], [0.03, -0.4, 0], 0.27, 0.27), egg(0.05, -0.52, 0.14, 0.32, 0.19, 0.36)), (x, y) => -0.65 - y), [-0.45, -0.75, -0.45, 0.5, 0.35, 0.6], h * 0.95, S.fur); // prettier-ignore
      for (const a of [-0.55, 0, 0.55]) {
        s.push(T().move(0.05 + sin(a) * 0.27, -0.54, 0.14 + cos(a) * 0.32));
        s.ball(0.095, 0.09, 0.07, S.pale, 8, 5);
        s.pop();
      }
    },
    tail: (s) => blade(s, [[0, 0.05, 0.1], [0, -0.05, -0.3], [0.1, -0.08, -0.66], [0.24, 0.06, -0.9]], 0.15, S.fur, 0.9),
    mouthAt: [0, -0.26, 0.76],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.3, 0.2, { way: [0, -0.3, 0.9], lift: 0.05, tongue: S.pink });
    },
  },
  own: {
    // both hands on its plate, chin a little out: tell me all of it, from the beginning
    idle: { roll: 0.03, tip: 0.12, turn: 0.18, nod: 0.02, twist: -0.1, lean: 0.02, aLz: 0.5, aLx: 0.05, fLx: -2.3, fLz: -0.42, aRz: 0.5, aRx: 0.05, fRx: -2.3, fRz: -0.42 }, // prettier-ignore
    happy: { aLz: 1.5, aRz: 1.5, fLz: 0.7, fRz: 0.7 },
    angry: { lean: 0.12, nod: 0 },
    attack: { aRx: -1.4, aRz: 0.5, lean: 0.3, nod: -0.3, ahead: 0.5, legL: 0.5, legR: -0.5 },
  },
};
