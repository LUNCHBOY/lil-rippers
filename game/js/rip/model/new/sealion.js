// The sea lion, drawn again in the people's style. The show has already begun: chest out, neck stretched, one flipper on the hip, the other one
// says ta-dah. Big shape: one long S from the tail to the ball, and the ball. The joke is still the ball, which has never fallen, and whiskers
// it is proud of. It wears a sash, as somebody does who has won something. Nobody knows what.
import { T, melt, egg, both, twin, rod, poly, smooth, slope, unit, dot, cross } from '../geo.js';
import { S } from '../colours.js';
import { BOX, stroke } from '../face.js';
import { shout } from '../limbs.js';
import { beach } from '../tour-heads.js';
import { inkEyes, brows, blush, blade, scarf, bone } from '../ink.js';
const { sin, cos, PI, hypot } = Math;
/** cloth laid on a skin: a net of nu by nv pieces. at(u, v) -> [from, way]: which way to look for the skin. slot(i, j): the colour of a piece */
export function sheet(s, f, at, nu, nv, slot, { lift = 0.05, sink = 0.07, loop = false, n: turn = null } = {}) {
  s.g++;
  const hit = (from, way) => {
      const w = unit(way);
      let t = 2.2;
      for (let i = 0; i < 48; i++) t -= f(from[0] + w[0] * t, from[1] + w[1] * t, from[2] + w[2] * t) * 0.62;
      return from.map((v, q) => v + w[q] * t);
    },
    P = [],
    m = loop ? nu : nu + 1;
  for (let i = 0; i < m; i++)
    P.push(
      Array.from({ length: nv + 1 }, (_, j) => {
        const p = hit(...at(i / nu, j / nv)),
          q = slope(f, p, 0.05),
          up = typeof lift === 'function' ? lift(i / nu, j / nv) : lift;
        return { a: p.map((v, k) => v + q[k] * up), b: p.map((v, k) => v - q[k] * sink), n: q };
      }),
    );
  const quad = (a, b, c, d, n, k) => {
    const o = cross(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i])); // prettier-ignore
    dot(o, n) < 0 ? s.quad(a, d, c, b, k) : s.quad(a, b, c, d, k);
  };
  for (let i = 0; i < nu; i++) {
    const [p, q] = [P[i], P[(i + 1) % m]];
    for (let j = 0; j < nv; j++) quad(p[j].a, q[j].a, q[j + 1].a, p[j + 1].a, p[j].n, slot(i, j));
    for (const [j, e] of [[0, 1], [nv, -1]]) {
      const out = p[j].a.map((v, k) => (v - p[j + e].a[k]));
      quad(p[j].a, q[j].a, q[j].b, p[j].b, out, turn ?? slot(i, j ? nv - 1 : 0));
    }
  }
  if (!loop)
    for (const [i, e] of [[0, 1], [nu, -1]])
      for (let j = 0; j < nv; j++) {
        const out = P[i][j].a.map((v, k) => v - P[i + e][j].a[k]);
        quad(P[i][j].a, P[i][j + 1].a, P[i][j + 1].b, P[i][j].b, out, turn ?? slot(i ? nu - 1 : 0, j));
      }
}
const skull = () => melt(0.24, egg(0, 0.16, -0.16, 0.74, 0.7, 0.8), egg(0, -0.26, 0.14, 0.64, 0.42, 0.62), egg(0, -0.2, 0.46, 0.26, 0.2, 0.36)),
  chops = () => melt(0.08, twin(egg(0.2, -0.2, 0.74, 0.29, 0.22, 0.28)), egg(0, -0.4, 0.58, 0.24, 0.16, 0.24)),
  trunk = () => melt(0.24, egg(0, 0.56, -0.18, 0.44, 0.46, 0.46), egg(0, 1.42, 0.1, 0.62, 0.56, 0.52), rod([0, 1.6, 0.06], [0, 2.3, 0.06], 0.38, 0.3)); // prettier-ignore
/** a short fat dab, straight and paler than the fur: dark and curved it would be a second shut eye when it blinks */
const BROW = poly([[-1, -0.75, 0.6], [-1, 0.7, 0.6], [1, 0.9, 0.7], [1, -0.85, 0.7]], 0.4);
/** first prize. For what? For everything. Its face to +z */
function rosette(s, tails = true) {
  const star = Array.from({ length: 20 }, (_, i) => [cos((i / 20) * PI * 2) * (i % 2 ? 0.2 : 0.26), sin((i / 20) * PI * 2) * (i % 2 ? 0.2 : 0.26)]);
  s.push(T().turn('x', PI / 2));
  for (const [x, a] of tails ? [[-0.07, 0.24], [0.08, -0.2]] : []) {
    s.push(T().turn('y', a));
    s.plate(poly([[-0.09, 0], [0.09, 0], [0.1, -0.52], [0, -0.44], [-0.1, -0.52]].map(([p, q]) => [p + x, q])), { y0: -0.02, y1: 0.02, b: 0, top: S.x1, side: S.x1 }); // prettier-ignore
    s.pop();
  }
  s.plate(star, { y0: 0, y1: 0.09, b: 0.025, top: S.x1, side: S.x1 });
  s.plate(poly([[-0.11, -0.11, 0.1], [0.11, -0.11, 0.1], [0.11, 0.11, 0.1], [-0.11, 0.11, 0.1]]), { y0: 0.06, y1: 0.12, b: 0.02, top: S.cream, side: S.cream }); // prettier-ignore
  s.pop();
}
export const SEALION = {
  head: {
    // wide open: is everybody looking?
    pupil: [0.46, 0.68, 2.3, 2],
    rest: [0.02, -0.08],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops();
      s.net(f, BOX(0.95, -0.85, 1, -1.05, 1), h * (bare ? 0.95 : 1.1), S.fur);
      s.net(m, BOX(0.62, -0.7, 0.2, 0.3, 1.15), h * (bare ? 0.6 : 0.85), S.pale);
      s.push(T().move(0, 0.0, 0.97).turn('x', -0.3));
      s.ball(0.17, 0.11, 0.1, S.mark, 12, 7);
      s.pop();
      s.both(() => {
        // ears one forgets, combed back
        blade(s, [[0.66, 0.26, -0.16], [0.88, 0.2, -0.26], [1.04, 0.02, -0.38]], 0.13, S.mark, 0.5, [0, 0, 1], bare);
        // whiskers, combed: they curl up at the end
        blade(s, [[0.4, -0.22, 0.82], [0.6, -0.27, 0.84], [0.82, -0.22, 0.76], [0.94, -0.08, 0.7]], 0.04, S.white, 0.7, [0, 0, 1], bare);
        blade(s, [[0.38, -0.31, 0.8], [0.56, -0.4, 0.8], [0.74, -0.4, 0.72], [0.86, -0.32, 0.66]], 0.036, S.white, 0.7, [0, 0, 1], bare);
      });
      blush(s, f, [0.6, -0.1, 0.62], [0.2, 0.11], { snout: true, spin: 0.14 });
      // half a smile: you may clap now
      stroke(s, m, [[-0.06, -0.43], [0.04, -0.44], [0.15, -0.39], [0.25, -0.29], [0.31, -0.17]], 0.04, S.mark);
      brows(s, f, [0.35, 0.79, 0.6], [0.115, 0.066], -0.26, S.x3, { out: BROW, rings: 2, lift: 0.066 });
      inkEyes(s, f, [0.37, 0.24, 0.84], [0.31, 0.33], bare ? {} : { n: 22 });
      if (!bare) {
        scarf(s, [0, -0.66, 0], [0.82, 0.8], 0.17, 0.04);
        s.push(T().move(-0.92, -0.48, 0.1).turn('y', -0.8).turn('x', -0.85).scale(1.1));
        rosette(s, false);
        s.pop();
      }
      // the ball. Nobody has ever seen it fall
      if (s.hat) return;
      s.push(T().move(0.06, 1.33, -0.06).turn('z', -0.42).turn('x', 0.45).turn('y', 0.9));
      beach(s, 0.5);
      s.pop();
    },
  },
  seat: [0.055, 0.13, 0.36],
  hat: [0, 0.8, -0.1, 0.88, 0.08, 0],
  coat: ['#6f8fc4', '#eef0f4', '#33336e', '#ff6f7d', '#ffffff', '#2a1838', '#ffc94d', '#f2552c', '#bcd6f7'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#ffc233' },
  body: {
    size: 0.08,
    head: [0, 2.74, 0.14],
    armAt: [0.44, 1.62, 0.1],
    foreAt: [0.02, -0.4, 0],
    legAt: [0.18, 0.2, 0.0],
    tailAt: [0, 0.4, -0.5],
    body(s, h) {
      const f = trunk();
      s.net(both(0.04, f, (x, y) => 0.12 - y), [-0.75, 0, -0.8, 0.75, 2.6, 0.7], h * 1.0, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.3 + 0.06 * y - hypot(x, Math.min(0, y - 0.72) * 0.7))]); // prettier-ignore
      // over one shoulder, down to the other hip
      const V = [0, 0.16, 0.84, 1];
      sheet(s, f, (u, v) => {
        const a = u * PI * 2 + 0.6,
          y = 1.38 + 0.46 * sin(a) + (V[Math.round(v * 3)] - 0.5) * 0.34 * (1 - 0.25 * sin(a));
        return [[0, y, 0.04], [sin(a), 0, cos(a)]];
      }, 26, 3, (i, j) => (j === 1 ? S.c : S.cream), { loop: true, lift: 0.045, n: S.cD }); // prettier-ignore
      // the rosette, where the sash ends
      s.push(T().move(-0.34, 1.04, 0.5).turn('y', -0.5).turn('x', -0.1));
      rosette(s);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.02, -0.42, 0]], [0.19, 0.15]), [-0.35, -0.65, -0.35, 0.35, 0.3, 0.35], h * 0.8, S.fur), // prettier-ignore
    fore(s) {
      // a flipper: straight in front, round behind, dipped in ink
      const p = [[0, 0.1, 0], [0.02, -0.22, 0.01], [0.05, -0.6, 0.02], [0.18, -0.98, 0.04]];
      blade(s, p, 0.24, S.fur, 0.5, [0, 0, 1]);
      blade(s, smooth(p, 4).slice(6), 0.245, S.mark, 0.52, [0, 0, 1]);
    },
    leg(s) {
      blade(s, [[-0.02, 0.06, -0.3], [0.06, 0.0, 0.1], [0.22, -0.05, 0.44], [0.42, -0.06, 0.74]], 0.27, S.fur, 0.42, [0, 1, 0]);
      blade(s, [[0.16, -0.03, 0.34], [0.26, -0.04, 0.52], [0.44, -0.05, 0.78]], 0.26, S.mark, 0.42, [0, 1, 0]);
    },
    mouthAt: [0, -0.4, 0.8],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.24, 0.2, { way: [0, -0.36, 0.84], lift: 0.035, tongue: S.pink });
    },
  },
  own: {
    // thank you, thank you
    idle: { roll: -0.07, lean: -0.1, nod: -0.1, tip: 0.16, turn: 0.2, twist: -0.1, aLz: 1.5, aLx: -0.15, fLz: 0.5, fLx: -0.2, aRz: 0.95, aRx: 0.1, fRz: -1.75, fRx: -0.2 }, // prettier-ignore
    happy: { aLz: 1.9, aRz: 1.9, fLz: 0.4, fRz: 0.4, nod: 0 },
    angry: { aLz: 0.9, aRz: 0.9, fLz: -0.4, fRz: -0.4, fLx: 0, fRx: 0, lean: 0.08 },
    attack: { aRx: -1.3, aLx: -1.3, aRz: 0.5, aLz: 0.5, fLx: -0.2, fRx: -0.2, twist: 0, turn: 0, lean: 0.16, nod: -0.1, legL: 0, legR: 0, up: 0.1 }, // prettier-ignore
  },
};
