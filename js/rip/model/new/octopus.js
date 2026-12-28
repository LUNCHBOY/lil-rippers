// The octopus, drawn again in the people's style. A dome that has flopped over to one side, a short neck of a body, and all the arms it needs
// to look as if it did not care. Big shape: the dome and its tip, the curls below.
import { T, melt, egg, twin, rod, curve, dot, cross, unit } from '../geo.js';
import { S } from '../colours.js';
import { mark, stroke } from '../face.js';
import { inkEyes, brows, BROWS, blush, blade } from '../ink.js';
const { sin, cos, PI, min, max } = Math;
/** a dome that is widest above the eyes, and a tip that has fallen over: rods that get thin at once. The face itself is the same on both sides:
 *  eyes and cheeks are laid on one side and mirrored. tip: false for the net, which is too coarse for it, the tip is a blade of its own */
const flop = [[0, 0.68, -0.12], [0.48, 0.96, -0.14], [1.02, 0.84, -0.06], [1.34, 0.36, 0.06]], // prettier-ignore
  FLOP = [0.54, 0.4, 0.23, 0.075];
const skull = (tip = true) => melt(0.24, melt(0.4, egg(0, -0.14, 0.03, 0.82, 0.58, 0.72), egg(0, 0.4, -0.1, 0.94, 0.8, 0.84)), ...[1, 2, 3].slice(0, tip ? 3 : 2).map((i) => rod(flop[i - 1], flop[i], FLOP[i - 1], tip ? FLOP[i] : FLOP[i] - 0.08 * (i - 1)))); // prettier-ignore
/** a spot, cut with scissors: one side of it nearly straight */
const SPOT = curve([[-0.95, 0.1], [-0.5, 0.86], [0.35, 0.92], [0.98, 0.3], [0.72, -0.62], [-0.1, -0.9], [-0.8, -0.66]], 4); // prettier-ignore
/** an arm walks: from a point, looking out (0) or down (-90), [steps, how long, how far it turns in each]. In the plane that looks along `az`.
 *  Its underside is always on its right, so that it shows where the arm curls up */
const walk = ([x, y, z], az, th, legs) => {
  const o = [[x, y, z]],
    [c, s] = [cos((az * PI) / 180), sin((az * PI) / 180)];
  let [L, a] = [0, th];
  for (const [n, step, turn, shrink = 1] of legs) {
    L = step;
    for (let i = 0; i < n; i++, L *= shrink) {
      a += turn;
      const q = (a * PI) / 180;
      (x += c * cos(q) * L), (y += sin(q) * L), (z += s * cos(q) * L);
      o.push([x, y, z]);
    }
  }
  const q = (th * PI) / 180;
  return { line: o, up: [c * sin(q), -cos(q), s * sin(q)] };
};
/** thick, then thin at once: pale below, a few large suckers that lie flat on it (cups: how far from the tip). roll: how far the pale side is turned to you */
const tentacle = (s, { line, up }, r0, r1, { sides = 10, cups = [], floor, roll = 0, big = 0.56 } = {}) => {
  let n = line.length;
  const R = (t) => r1 + (r0 - r1) * (1 - t) ** 1.25,
    way = (i) => unit(line[min(n - 1, i + 1)].map((v, k) => v - line[max(0, i - 1)][k])),
    side = cross(way(0), up);
  let u = up.map((v, k) => v * cos(roll) + side[k] * sin(roll));
  if (floor !== undefined) {
    const root = line[0],
      low = min(...line.map((p, i) => p[1] - R(i / (n - 1)) * 0.96));
    line = line.map(([x, y, z]) => [x, y - low + floor, z]);
    // what is inside the body stays there
    while (line[1][1] > 1.3) line = line.slice(1);
    const [x0, , z0] = line[0];
    line = line.map(([x, y, z]) => [x - x0 + root[0], y, z - z0 + root[2]]);
  }
  n = line.length;
  const wide = sides > 8 ? 2 : 1;
  s.tube(line, R, (i, j) => (j < 2 || j >= sides - wide ? S.pale : S.fur), sides, { up: u });
  for (let i = 0; i < n; i++) {
    const w = way(i);
    u = unit(u.map((v, k) => v - w[k] * dot(u, w)));
    if (!cups.includes(n - 1 - i)) continue;
    const r = R(i / (n - 1)),
      at = line[i].map((v, k) => v + u[k] * r * 0.9);
    s.push(T().by([...cross(u, w), ...u, ...w, ...at]));
    s.ball(r * big, r * 0.2, r * big, S.x1, sides > 8 ? 10 : 6, 4);
    s.pop();
  }
};
export const OCTOPUS = {
  head: {
    pupil: [0.52, 0.66, 1.9, 3],
    rest: [0.02, -0.06],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        few = bare ? {} : { rings: 2 };
      s.net(skull(false), [-1.05, -0.85, -1, 1.5, 1.6, 0.95], h * (bare ? 0.95 : 1.08), S.fur);
      blade(s, [[0.72, 0.94, -0.12], [1.05, 0.83, -0.06], [1.26, 0.6, 0], [1.35, 0.24, 0.08]], 0.245, S.fur, 0.95, [0, 0, 1], bare);
      // three spots, and that is all
      mark(s, f, [-0.5, 1.0, 0.36], [0.28, 0.21], 0.5, S.mark, { out: SPOT, lift: 0.014, ...few });
      mark(s, f, [-0.98, 0.42, -0.02], [0.17, 0.21], 0.2, S.mark, { out: SPOT, lift: 0.014, ...few });
      mark(s, f, [0.1, 0.25, 0.9], [0.15, 0.13], -0.9, S.mark, { from: [0.9, 0.89, -0.08], out: SPOT, lift: 0.014, ...few }); // prettier-ignore
      // low, large and far apart, and two dabs for brows: whatever you say, it is delighted
      blush(s, f, [0.72, -0.24, 0.62], [0.24, 0.1], { snout: true, spin: 0.16 });
      brows(s, f, [0.42, 0.56, 0.76], [0.1, 0.07], 0.1, S.mark, { out: BROWS.dab, rings: 2 });
      inkEyes(s, f, [0.47, 0.08, 0.79], [0.33, 0.35], bare ? { bulge: 0.028 } : { n: 22, bulge: 0.05 });
      // it hums to itself, a bit to one side
      stroke(s, f, [[-0.15, -0.17], [-0.08, -0.27], [0.03, -0.3], [0.14, -0.24], [0.21, -0.11]], 0.046, S.pupil, { out: 0.01 });
      if (bare) return;
      // all of it hangs over the rim: thick, then thin, and each one curls up again outside. Drawn upright, so the lean of the head is taken out
      s.push(T().turn('x', OCTOPUS.seat[2]));
      for (const [az, k, r] of [[58, 1, 0.31], [124, 1.05, 0.33], [8, 1.04, 0.31], [178, 1, 0.3], [262, 1, 0.28]]) {
        const [c, q] = [cos((az * PI) / 180), sin((az * PI) / 180)];
        tentacle(s, walk([c * 0.45, -0.7, q * 0.45], az, 62, [[3, 0.175 * k, -14], [3, 0.15 * k, -18], [9, 0.16 * k, 38, 0.88]]), r, 0.05, { sides: 7, cups: [3, 5, 7], big: 0.78 }); // prettier-ignore
      }
      s.pop();
    },
  },
  seat: [0.049, 0.132, 0.36],
  hat: [0.38, 1.16, -0.15, 0.86, 0.04, 0.14],
  coat: ['#f8659a', '#ffc6c6', '#8e2478', '#e6296a', '#ffffff', '#2a1838', '#fff0d2', '#e6296a'],
  factory: { a: '#8fe3cf', b: '#fff1d6', c: '#8fe3cf' },
  body: {
    size: 0.087,
    head: [0, 2.18, 0.06],
    armAt: [0.56, 1.3, 0.06],
    foreAt: [0.03, -0.34, 0],
    body(s, h) {
      // it stands on one, the other one it has put out, and the rest lie about
      tentacle(s, walk([-0.2, 1.1, 0.12], 146, -89, [[7, 0.14, 1], [5, 0.12, 15], [10, 0.1, 40, 0.88]]), 0.36, 0.035, { floor: 0, cups: [4, 6, 8, 10] }); // prettier-ignore
      tentacle(s, walk([0.09, 1.1, 0.06], 36, -55, [[8, 0.18, 1], [5, 0.15, 11], [11, 0.13, 40, 0.87]]), 0.32, 0.035, { floor: 0, cups: [4, 6, 8, 10, 12] }); // prettier-ignore
      tentacle(s, walk([-0.17, 1.05, -0.07], 204, -72, [[6, 0.17, 1], [5, 0.13, 15], [10, 0.11, 42, 0.87]]), 0.3, 0.035, { floor: 0, cups: [4, 6, 8] }); // prettier-ignore
      tentacle(s, walk([0.15, 1.05, -0.1], -30, -74, [[6, 0.17, 1], [5, 0.12, 15], [9, 0.1, 42, 0.87]]), 0.3, 0.035, { floor: 0, cups: [4, 6, 8] }); // prettier-ignore
      tentacle(s, walk([-0.05, 1.05, -0.2], 262, -72, [[6, 0.17, 1], [5, 0.12, 15], [9, 0.1, 42, 0.87]]), 0.3, 0.035, { floor: 0 }); // prettier-ignore
      // the head runs into a short mantle, and that into the arms
      const f = melt(0.3, rod([0, 1.75, 0.03], [0, 1.25, 0], 0.76, 0.6), egg(0, 1.06, 0, 0.62, 0.4, 0.56), twin(egg(0.5, 1.28, 0.04, 0.26, 0.26, 0.26)));
      s.net(f, [-0.95, 0.55, -0.9, 0.95, 2.0, 0.95], h * 1.05, S.fur);
      // the spots of its dome go on, two of them
      mark(s, f, [0.55, 0, 0.8], [0.15, 0.19], 0.4, S.mark, { from: [0, 1.2, 0], out: SPOT, lift: 0.014 });
      mark(s, f, [-0.9, 0, 0.5], [0.1, 0.12], -0.3, S.mark, { from: [0, 1.36, 0], out: SPOT, lift: 0.014 });
    },
    arm: (s) => tentacle(s, walk([-0.02, 0.1, 0], 14, -90, [[4, 0.1, 0]]), 0.27, 0.185, { roll: -0.45 }),
    fore(s, h) {
      // round at the elbow, however far it bends, and pale on the same side as the rest
      s.net(egg(0, 0, 0, 0.2, 0.2, 0.2), [-0.3, -0.3, -0.3, 0.3, 0.3, 0.3], h * 0.7, S.fur, [S.pale, (x, y, z) => z * 0.2 - x * 0.98 - 0.06]);
      tentacle(s, walk([0, 0, 0], 14, -90, [[5, 0.12, 0], [4, 0.1, 13], [11, 0.105, 40, 0.88]]), 0.2, 0.03, { cups: [4, 6, 8, 10, 12, 14], roll: -0.45 }); // prettier-ignore
    },
    mouthAt: [0.04, -0.2, 0.74],
    mouth(s) {
      // the spout. It only comes out when it has something to say
      s.push(T().turn('x', PI / 2 + 0.12));
      s.lathe([[0.15, -0.1, S.fur], [0.14, 0.06, S.fur], [0.2, 0.17, S.pale], [0.19, 0.22, S.pale], [0.14, 0.21, S.pupil], [0.09, 0.08, S.pupil], [0, 0.06, S.pupil]], 20); // prettier-ignore
      s.pop();
    },
  },
  own: {
    // the weight on one side, chin up, one arm on the hip and one up: so you came after all
    idle: { up: 0.03, roll: 0.045, tip: -0.115, twist: -0.12, turn: 0.2, nod: -0.06, aLz: 1.45, aLx: -0.1, fLx: -0.1, fLz: 0.6, aRz: 1.5, aRx: 0.05, fRz: -2.0, fRx: -0.3 }, // prettier-ignore
    happy: { aLz: 1.85, aRz: 1.85, fLz: 0.35, fRz: 0.35 },
    angry: { lean: 0.08, aLz: 1.0, aRz: 1.0, fLz: 0.7, fRz: 0.7, fLx: -0.4, fRx: -0.4 },
    attack: { aRx: -0.9, aRz: 1.35, fRx: -0.35, aLx: -0.9, aLz: 1.5, fLz: 0.6, lean: 0.12 },
  },
};
