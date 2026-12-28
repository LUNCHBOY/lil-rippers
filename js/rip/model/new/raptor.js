// The raptor, drawn again in the people's style. It carries messages across the city and is there before they are. Everything on it leans
// forwards or flies backwards. Big shape: one long line from the nose over the back to the tip of the tail, and four orange feathers on top.
import { T, melt, egg, twin, both, rod, curve, poly, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark } from '../face.js';
import { inkEyes, brows, BROWS, blush, blade, bone, cut } from '../ink.js';
const { hypot, abs, max, min, sin, cos, PI } = Math;
/** its eyes look straight ahead, each from a dome of its own */
const EYE = [0.4, 0.24, 0.3],
  skull = () => melt(0.18, egg(0, 0.18, -0.14, 0.8, 0.62, 0.72), rod([0, -0.08, 0.2], [0, -0.19, 1.22], 0.5, 0.27), twin(egg(...EYE, 0.33, 0.35, 0.36))),
  /** the line between the blue and the pale, and where its jaw hangs: on that line, below the cheeks */
  lip = (z) => -0.24 - 0.02 * z - 0.03 * max(0, min(1, (z - 1.05) * 4)), // under the nose it hides behind the drawn smile
  HINGE = [0, -0.25, 0.5],
  /** all below the line and before the hinge. Inside it is less than 0 */
  below = (z0) => (x, y, z) => max(y - lip(z), z0 - z),
  /** a stripe like a gust of wind round the eye: it begins blunt and ends behind the head */
  GUST = [[-0.25, 0.0, 0.14], [-0.18, 0.3, 0.16], [0.16, 0.34, 0.14], [0.78, 0.5], [0.48, 0.18, 0.04], [0.74, 0.06], [0.24, -0.28, 0.16], [-0.14, -0.3, 0.16]], // prettier-ignore
  /** a feather: one half in the light, one in the shade */
  feather = (s, pts, r, fine, light = S.x1, dark = S.x3, up = [0, 0, 1]) => blade(s, pts, r, (i, j) => (j < (fine ? 4 : 3) ? dark : light), 0.32, up, fine); // prettier-ignore
export const RAPTOR = {
  head: {
    pupil: [0.46, 0.74, 1.9, 2],
    rest: [0.0, -0.05],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        low = below(HINGE[2]);
      // all of it but the lower jaw, which is a part of its own (mouth)
      s.net(both(0.02, f, (x, y, z) => -low(x, y, z)), BOX(0.95, -0.75, 0.95, -0.98, 1.6), h * (bare ? 0.92 : 0.95), S.fur, [S.pale, (x, y, z) => min(3 * (z - 0.15), lip(z) - y, 4 * (HINGE[2] + 0.04 - z))]); // prettier-ignore
      // the roof of its mouth and the back of it: dark, and hidden while the jaw is up
      const deep = (x, y, z) => min(max(abs(y - lip(z) - 0.04) - 0.06, HINGE[2] - 0.05 - z), max(abs(z - HINGE[2] + 0.04) - 0.06, y - lip(z)));
      s.net(both(0.02, (x, y, z) => f(x, y, z) + 0.07, deep), [-0.6, -0.65, 0.3, 0.6, -0.1, 1.55], h * (bare ? 1 : 0.95), S.pupil);
      // the crest: rooted far back, all of it blown to one side, straight edges, the last one the longest
      feather(s, [[0.02, 0.6, -0.24], [0.16, 1.0, -0.36], [0.5, 1.36, -0.5]], 0.2, bare);
      feather(s, [[0.0, 0.56, -0.44], [-0.02, 1.12, -0.6], [0.16, 1.62, -0.82]], 0.24, bare);
      feather(s, [[-0.12, 0.44, -0.54], [-0.3, 0.98, -0.76], [-0.34, 1.42, -1.04]], 0.22, bare);
      s.both(() => {
        // two feathers behind each cheek
        feather(s, [[0.54, 0.04, -0.3], [0.94, 0.12, -0.52], [1.3, 0.34, -0.78]], 0.19, bare, S.mark, S.fur);
        if (bare) feather(s, [[0.5, -0.2, -0.24], [0.86, -0.24, -0.44], [1.16, -0.14, -0.68]], 0.17, bare, S.mark, S.fur);
        s.decal(f, { from: EYE, way: [0.3, 0.06, 1], out: cut(GUST, bare ? 0.12 : 0.2), slot: S.pale, lift: bare ? 0.022 : 0.034, rings: bare ? 6 : 4, wrap: true });
        mark(s, f, [0.13, 0.12, 0.7], [0.055, 0.03], 0.6, S.pupil, { from: [0, -0.17, 1.0], lift: 0.012, rings: 2 });
      });
      blush(s, f, [0.56, -0.22, 0.52], [0.17, 0.08], { snout: true, spin: 0.2 });
      // a short smile on one side only, where the long nose lets you see it
      {
        const at = (q, z, y) => {
            let x = 1.2;
            for (let i = 0; i < 50; i++) x -= f(q * x, y, z) * 0.6;
            return [q * (x + 0.006), y, z];
          },
          side = (q, l) => l.map(([z, y]) => at(q, z, y)),
          line = [...side(-1, [[0.98, -0.21], [1.14, -0.26], [1.3, -0.285]]), [-0.13, -0.29, 1.455], [0, -0.29, 1.475], [0.13, -0.29, 1.455], ...side(1, [[1.3, -0.285], [1.1, -0.27], [0.88, -0.23], [0.68, -0.14], [0.58, -0.02]])]; // prettier-ignore
        s.tube(smooth(line, 3), (t) => 0.036 * min(1, 0.3 + 5 * min(t, 1 - t)), S.pupil, 6);
      }
      brows(s, f, [0.18, 0.88, 0.7], [0.23, 0.11], -0.36, S.x1, { from: EYE, out: BROWS.tuft, rings: 2, lift: 0.06 });
      inkEyes(s, (x, y, z) => f(x, y, z) - (bare ? 0.024 : 0.036), [0.22, 0.04, 1], [0.26, 0.29], { from: EYE, lid: S.pale, ...(bare ? {} : { n: 22 }) });
      if (bare) return;
      // one clean collar, the light edge up
      s.push(T().move(0, -0.8, 0).turn('x', 0.1).move(0, 0.9, 0));
      s.lathe([[0.72, -1.02, S.cD], [0.93, -1.02, S.c], [0.98, -0.72, S.cL], [0.97, -0.6, S.cL], [0.88, -0.57, S.cD], [0.8, -0.72, S.cD]], 24);
      s.pop();
    },
  },
  seat: [0.053, 0.13, 0.44],
  hat: [0, 0.74, 0.06, 0.84, 0.06, 0],
  coat: ['#4a67ea', '#ffe9c4', '#2a2f96', '#ff6f7d', '#ffffff', '#2a1838', '#ff8a2c', '#ffcf4a', '#f2552c'],
  factory: { a: '#f2552c', b: '#fff1d6', c: '#ffd56b' },
  body: {
    size: 0.087,
    head: [0, 2.68, 0.46],
    armAt: [0.34, 1.78, 0.34],
    foreAt: [0.02, -0.34, 0],
    legAt: [0.3, 1.24, -0.12],
    tailAt: [0, 1.24, -0.44],
    body(s, h) {
      const f = melt(0.3, egg(0, 1.24, -0.12, 0.46, 0.42, 0.52), egg(0, 1.62, 0.18, 0.4, 0.42, 0.38), rod([0, 1.8, 0.24], [0, 2.36, 0.36], 0.27, 0.24));
      s.net(f, [-0.7, 0.7, -0.8, 0.7, 2.7, 0.9], h * 0.95, S.fur, [S.pale, (x, y, z) => 0.72 * z + 0.12 - hypot(x * 1.15, (y - 1.6) * 0.24)]);
      // the strap from one shoulder to the other hip, and the bag that rides behind
      const n = 24,
        line = Array.from({ length: n }, (_, i) => {
          const a = (i / n) * PI * 2,
            d = [cos(a) * 0.82, cos(a) * 0.6, sin(a)];
          let k = 1.2;
          for (let q = 0; q < 40; q++) k -= f(d[0] * k, 1.6 + d[1] * k, 0.1 + d[2] * k) * 0.6;
          return d.map((v, q) => v * (k + 0.03) + [0, 1.6, 0.1][q]);
        });
      s.tube(line, 0.12, S.c, 6, { loop: true, flat: 0.35, up: [0, 0, 1] });
      // the collar one sees of it in the toy
      s.push(T().move(0, 2.06, 0.3).turn('x', 0.2));
      s.lathe([[0.2, -0.1, S.cD], [0.34, -0.1, S.c], [0.36, 0.04, S.cL], [0.35, 0.1, S.cL], [0.22, 0.1, S.cD]], 18);
      s.pop();
      s.push(T().move(-0.5, 1.12, -0.28).turn('y', -1.2).turn('z', 0.1).turn('x', PI / 2));
      s.plate(poly([[-0.42, -0.3, 0.1], [0.42, -0.3, 0.1], [0.46, 0.26, 0.05], [-0.46, 0.26, 0.05]]), { y0: -0.02, y1: 0.24, b: 0.05, bl: 0.02, top: S.c, side: S.cD, edge: S.c }); // prettier-ignore
      s.plate(poly([[-0.48, 0.0, 0.05], [0.1, -0.12], [0.48, 0.0, 0.05], [0.48, 0.3, 0.05], [-0.48, 0.3, 0.05]]), { y0: 0.2, y1: 0.29, b: 0.03, top: S.cL, side: S.cL, edge: S.cL }); // prettier-ignore
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.36, 0]], [0.14, 0.09]), [-0.3, -0.55, -0.3, 0.3, 0.25, 0.3], h * 0.7, S.fur),
    fore(s, h) {
      // a sleeve of feathers, and tiny hands with very large plans
      feather(s, [[0, 0.02, 0], [0.16, -0.24, -0.1], [0.42, -0.5, -0.2]], 0.16, true, S.mark, S.fur, [0, 1, 0.3]);
      feather(s, [[0, -0.12, 0], [0.12, -0.36, -0.08], [0.3, -0.66, -0.14]], 0.14, true, S.mark, S.fur, [0, 1, 0.3]);
      s.net(bone([[0, 0, 0], [0, -0.34, 0.02]], [0.09, 0.08]), [-0.2, -0.5, -0.2, 0.2, 0.15, 0.2], h * 0.65, S.fur);
      for (const a of [-0.55, 0.1, 0.7]) blade(s, [[sin(a) * 0.04, -0.34, 0.02], [sin(a) * 0.16, -0.5, 0.06], [sin(a) * 0.2, -0.64, 0.14]], 0.062, S.x1, 0.9);
    },
    leg(s, h) {
      // a runner: all thigh, then a shin like a spring
      s.net(melt(0.08, egg(0.03, -0.1, 0.04, 0.26, 0.4, 0.36), bone([[0.04, -0.3, 0.14], [0.04, -0.62, -0.16], [0.04, -1.04, 0.02]], [0.2, 0.1, 0.085])), [-0.4, -1.2, -0.5, 0.45, 0.45, 0.6], h * 0.8, S.fur); // prettier-ignore
      for (const [a, L] of [[-0.4, 0.42], [0.06, 0.5], [0.52, 0.42]]) blade(s, [[0.04, -1.04, -0.08], [0.04 + sin(a) * L * 0.6, -1.02, cos(a) * L * 0.6], [0.04 + sin(a) * L * 1.2, -1.08, cos(a) * L * 1.25]], 0.15, S.x1, 0.75, [0, 1, 0]); // prettier-ignore
    },
    tail(s) {
      // as long as all the rest of it: that is what holds it up
      const p = smooth([[0, 0, 0.3], [-0.1, -0.06, -0.24], [-0.42, -0.02, -0.72], [-0.84, 0.36, -0.9], [-1.02, 0.94, -0.86]], 4),
        r = (t) => 0.38 * (1 - t) ** 0.75 + 0.05;
      s.tube(p, r, (i) => (i > 5 && (i - 6) % 4 < 1.5 ? S.mark : S.fur), 11);
      const e = p[p.length - 1];
      for (const [x, y, z, q] of [[0.14, 0.7, -0.1, 0.17], [-0.24, 0.78, -0.06, 0.2], [-0.52, 0.5, 0, 0.17]]) feather(s, [[e[0] + 0.12, e[1] - 0.1, e[2]], [e[0] + x * 0.55, e[1] + y * 0.45, e[2] + z * 0.5], [e[0] + x, e[1] + y, e[2] + z]], q, true); // prettier-ignore
    },
    /** its lower jaw: how far it drops (radians) */
    jaw: 0.4,
    mouthAt: HINGE,
    mouth(s, h) {
      const f = skull(),
        fine = h * (h > 0.1 ? 0.8 : 1.05), // the toy asks for a coarser one
        low = below(HINGE[2] - 0.1),
        box = [-0.65, -0.75, 0.3, 0.65, 0.0, 1.6];
      s.push(T().move(-HINGE[0], -HINGE[1], -HINGE[2]));
      // a hair thinner than the head, so that its root stays inside when it drops
      s.net(both(0.04, (x, y, z) => f(x, y, z) + 0.006, low), box, fine, S.pale);
      // what is dark lies on it as a sheet of its own, see the crocodile
      s.net(both(0.03, (x, y, z) => f(x, y, z) + 0.075, (x, y, z) => max(low(x, y, z) - 0.018, lip(z) - 0.1 - y)), box, fine, S.pupil);
      s.push(T().move(0, lip(1.08) + 0.01, 1.08));
      s.ball(0.13, 0.07, 0.26, S.pink, 12, 6);
      s.pop();
      s.pop();
    },
  },
  own: {
    // on the blocks. It has been on them since this morning
    idle: { lean: 0.05, nod: -0.1, twist: -0.12, tip: -0.1, turn: 0.26, roll: 0.03, aLz: 0.35, aLx: -1.0, fLx: -1.1, fLz: 0.1, aRz: 0.5, aRx: 0.6, fRx: -1.2, fRz: 0, legL: -0.36, legR: 0.24, tail: 0.1 }, // prettier-ignore
    happy: { aLz: 1.3, aRz: 1.3, aLx: -0.8, aRx: -0.8, fLz: 0.6, fRz: 0.6 },
    angry: { aLx: -0.9, aRx: -0.9, lean: 0.24, nod: -0.16, tail: 0.3 },
    attack: { aLx: -1.4, aRx: -1.4, aRz: 0.6, aLz: 0.6, fLx: -0.3, fRx: -0.3, lean: 0.42, nod: -0.36, twist: 0.1, turn: 0, up: 0.35, legL: 0.9, legR: -0.9 }, // prettier-ignore
  },
};
