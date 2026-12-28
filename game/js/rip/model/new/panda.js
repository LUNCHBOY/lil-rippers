// The panda, drawn again in the people's style. It sits. It will get up, but not because you are in a hurry. Big shape: a mountain with two
// half moons for ears and two feet put out in front. The joke stays: the bamboo behind the ear, where a carpenter keeps the pencil.
import { T, poly, curve, melt, both, egg, rod, twin, dot, cross, unit } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, bone, cut } from '../ink.js';
const { PI, sin, cos, abs, hypot } = Math;
/** a flat sheet that stands up with its broad side to you, drawn as seen from in front. Used by the others of this group too */
export const sheet = (s, out, slot, o = {}) => {
  s.push(T().turn('x', PI / 2));
  s.plate(out, { y0: -0.05, y1: 0.05, b: 0.02, bl: 0.015, top: slot, side: slot, edge: slot, low: slot, ...o });
  s.pop();
};
/** a belt or a strap that lies on a body: round c, square to n. k: how thick, flat: how much wider than that */
export const band = (s, f, c, n, k, flat, slot, o = {}) => {
  const w = unit(n),
    e = unit(cross(w, abs(w[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])),
    q = cross(w, e),
    m = o.n || 30;
  const pts = Array.from({ length: m }, (_, i) => {
    const a = (i / m) * PI * 2,
      d = e.map((v, j) => v * cos(a) + q[j] * sin(a));
    let t = 2.2;
    for (let j = 0; j < 50; j++) t -= f(...c.map((v, j) => v + d[j] * t)) * 0.6;
    return c.map((v, j) => v + d[j] * (t + (o.out ?? 0)));
  });
  s.tube(pts, k, slot, o.sides || 6, { loop: true, flat, up: w });
  return pts;
};
/** the same skin, a little further out */
export const over = (f, d) => (x, y, z) => f(x, y, z) - d;
const skull = () => melt(0.26, egg(0, 0.06, -0.04, 1.04, 0.7, 0.74), twin(egg(0.62, -0.28, 0.1, 0.56, 0.42, 0.52))),
  chops = () => melt(0.12, egg(0, -0.27, 0.66, 0.36, 0.22, 0.26), egg(0, -0.18, 0.76, 0.2, 0.14, 0.16)),
  /** from the middle of an eye: the patch hangs down outside. The white of the eye sets the pupil off from it */
  PATCH = [[-0.27, 0.06, 0.18], [-0.16, 0.38, 0.18], [0.16, 0.38, 0.22], [0.4, 0.0, 0.22], [0.48, -0.42, 0.16], [0.22, -0.47, 0.2], [-0.2, -0.24, 0.18]], // prettier-ignore
  /** close round the eye. It has to be there: the skin leaves out whatever has the colour of the lid, and a shut eye needs something light to be seen on */
  MOON = [[-0.17, 0.11, 0.1], [0.01, 0.23, 0.15], [0.21, 0.13, 0.12], [0.23, -0.1, 0.14], [0.04, -0.23, 0.17], [-0.16, -0.12, 0.13]], // prettier-ignore
  /** a bean, thicker at the nose */
  BROW = curve([[-1, 0.1], [-0.75, 0.9], [0, 0.85], [0.8, 0.6], [1, -0.1], [0.7, -0.75], [0, -0.7], [-0.75, -0.75]], 3); // prettier-ignore
const bamboo = (s, a, b, bare) => {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t),
    line = [0, 0.3, 0.32, 0.37, 0.39, 0.68, 0.7, 0.75, 0.77, 1].map(at);
  s.tube(line, (t, i) => ((i > 1 && i < 4) || (i > 5 && i < 8) ? 0.15 : 0.12), S.x1, bare ? 9 : 7);
  for (const [t, z, L] of [[0.97, -0.55, 0.8], [0.98, 0.42, 0.66], [0.73, -1.5, 0.62]]) {
    s.push(T().move(...at(t)).turn('z', z).turn('x', 0.15)); // prettier-ignore
    sheet(s, poly([[0, -0.02], [0.2, L * 0.34, 0.2], [0.05, L], [-0.13, L * 0.42, 0.24]]), S.x2, { y0: -0.03, y1: 0.03, lift: (x) => -abs(x) * 0.3 });
    s.pop();
  }
};
const trunk = () => melt(0.34, egg(0, 0.84, 0.02, 1.0, 0.8, 0.82), egg(0, 1.52, -0.02, 0.74, 0.46, 0.54));
export const PANDA = {
  head: {
    pupil: [0.48, 0.74, 1.9, 3],
    rest: [0.04, -0.24],
    skull,
    chops,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(),
        e0 = bare ? 1 : -1;
      s.net(f, BOX(1.3, -0.85, 0.95, -0.9, 0.85), h * (bare ? 1 : 1.1), S.fur);
      s.net(m, BOX(0.5, -0.65, 0.05, 0.25, 1.05), h * (bare ? 0.65 : 0.85), S.pale);
      s.both((e) => {
        // half moons: straight towards the middle, round outside
        s.push(T().move(0.66, 0.44, -0.12).turn('z', e > 0 ? -0.42 : -0.5));
        sheet(s, poly([[-0.34, 0], [-0.3, 0.42, 0.18], [0.02, 0.62, 0.3], [0.4, 0.42, 0.3], [0.42, 0, 0.1]], 0.35), S.mark, { y0: -0.13, y1: 0.13, b: 0.05, bl: 0.05 }); // prettier-ignore
        s.pop();
        const at = [0.45, 0.04, 0.8];
        s.decal(f, { way: at, out: cut(PATCH, bare ? 0.13 : 0.2), slot: S.mark, lift: bare ? 0.026 : 0.034, rings: bare ? 5 : 3 });
        s.decal(f, { way: at, out: cut(MOON, 0.15), slot: S.white, lift: bare ? 0.038 : 0.054, rings: 2 });
      });
      s.push(T().move(0, -0.12, 0.89).turn('x', -0.3));
      s.ball(0.17, 0.1, 0.08, S.pupil, bare ? 14 : 10, 7);
      s.pop();
      blush(s, f, [0.98, -0.5, 0.52], [0.2, 0.1], { snout: true });
      // a very small mouth. It only ever has to let bamboo in
      s.shut(() => {
        s.decal(m, { way: [0, -0.33, 0.8], size: [0.135, 0.1], out: poly([[-1, 0.8, 0.2], [1, 0.8, 0.2], [0.55, -0.7, 0.6], [-0.55, -0.7, 0.6]]), slot: S.pupil, lift: 0.016, rings: 2 }); // prettier-ignore
        s.decal(m, { way: [0, -0.375, 0.8], size: [0.07, 0.04], out: curve([[-1, -0.4], [0, 1], [1, -0.4], [0, -1]], 3), slot: S.pink, lift: 0.028, rings: 1 }); // prettier-ignore
      });
      brows(s, f, [0.4, 0.75, 0.6], [0.13, 0.066], -0.42, S.mark, { out: BROW, rings: 2 });
      inkEyes(s, over(f, bare ? 0.04 : 0.056), [0.45, 0.04, 0.8], [0.23, 0.255], { lid: S.white, n: bare ? 30 : 22 });
      s.push(T().scale(e0, 1, 1));
      bamboo(s, [1.02, -0.06, 0.42], [1.36, 1.12, -0.3], bare);
      s.pop();
      if (!bare) hat(s, -0.6, 0, 1.12, false);
    },
  },
  seat: [0.053, 0.13, 0.4],
  hat: [0, 0.76, -0.08, 0.92, 0.1, 0],
  coat: ['#fff3e2', '#fffaf0', '#322c5c', '#ff6f7d', '#ffffff', '#2a1838', '#8cc152', '#3f9a5c', '#ffd56b'],
  factory: { a: '#3f4bd1', b: '#fff1d6', c: '#f2552c' },
  body: {
    size: 0.089,
    head: [0, 2.22, 0.12],
    armAt: [0.72, 1.46, 0.06],
    foreAt: [0.02, -0.46, 0],
    legAt: [0.52, 0.44, 0.3],
    body(s, h) {
      const f = trunk();
      s.net(f, [-1.2, -0.05, -0.95, 1.2, 2.1, 1.0], h * 1.15, S.fur, [S.mark, (x, y, z) => y - 1.36 + (z > 0 ? -0.2 * z : 0) + 0.1 * abs(x)]); // prettier-ignore
      // the hat for the sun hangs on its back, on a cord
      s.push(T().move(0, 1.62, -0.78).turn('x', -1.36).turn('z', 0.1));
      hat(s, 0, 0, 1.38, true);
      s.pop();
      const n = [];
      for (let i = 0; i <= 12; i++) {
        const a = ((i / 12) * 2 - 1) * 2.3;
        n.push([sin(a) * 0.62, 1.86 - 0.36 * (0.5 + 0.5 * cos(a)), cos(a) * 0.62]);
      }
      s.tube(n, 0.05, S.cL, 6);
      s.push(T().move(0, 1.44, 0.66));
      s.ball(0.11, 0.11, 0.09, S.c, 10, 7);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.04, -0.46, 0]], [0.3, 0.24]), [-0.45, -0.85, -0.45, 0.45, 0.45, 0.45], h, S.mark), // prettier-ignore
    fore: (s, h) => s.net(melt(0.1, bone([[0, 0, 0], [0, -0.34, 0.02]], [0.24, 0.25]), egg(-0.12, -0.36, 0.2, 0.1, 0.11, 0.12)), [-0.45, -0.75, -0.4, 0.45, 0.4, 0.45], h, S.mark), // prettier-ignore
    leg(s, h) {
      const f = both(0.05, melt(0.12, rod([0, 0.02, 0], [0, -0.34, 0.02], 0.34, 0.27), egg(0, -0.46, 0.1, 0.34, 0.26, 0.38)), (x, y) => -0.64 - y); // prettier-ignore
      s.net(f, [-0.55, -0.8, -0.5, 0.55, 0.55, 0.65], h * 1.05, S.mark);
      // the soles: one big cushion and three small ones
      s.push(T().move(0, -0.645, 0.1).turn('x', PI));
      s.ball(0.17, 0.035, 0.15, S.pink, 14, 5);
      for (const x of [-0.17, 0, 0.17]) (s.push(T().move(x, 0, -0.24 + abs(x) * 0.35)), s.ball(0.07, 0.03, 0.06, S.pink, 9, 4), s.pop());
      s.pop();
    },
    mouthAt: [0, -0.38, 0.84],
    mouth(s) {
      shout(s, chops(), this.mouthAt, 0.23, 0.18, { from: [0, -0.1, 0.1], way: [0, -0.28, 0.8], lift: 0.03, tongue: S.pink });
    },
  },
  own: {
    // sits, leans on one arm, the other paw on what it had for lunch
    idle: { up: -0.42, lean: -0.1, roll: -0.05, tip: 0.13, turn: -0.1, nod: 0.08, legL: -1.5, legR: -1.42, aLz: 0.62, aLx: 0.3, fLz: 0.1, aRz: 0.42, aRx: -0.55, fRz: -0.95, fRx: -0.75 }, // prettier-ignore
    happy: { aLz: 1.7, aRz: 1.7, fLz: 0.5, fRz: 0.5 },
    angry: { aLz: 0.5, aRz: 0.5, lean: 0.1, fat: 0.03 },
    attack: { aRx: -1.4, aLx: -1.4, aRz: 0.5, aLz: 0.5, twist: 0, turn: 0, lean: 0.3, nod: -0.26, legL: 0.3, legR: -0.4 },
  },
};
/** a soft hat with a broad brim, upright, its brim at y. In the toy only the brim: a disc round its neck */
function hat(s, y, z, r, whole) {
  s.push(T().move(0, y, z));
  if (whole) s.lathe([[r * 0.4, 0.1, S.cD], [r * 0.62, 0, S.c], [r * 0.72, -0.05, S.cD], [r * 0.78, -0.08, S.c], [r * 0.93, -0.14, S.cL], [r, -0.15, S.cL], [r * 1.03, -0.08, S.cL], [r * 0.97, -0.02, S.c], [r * 0.62, 0.1, S.cD], [r * 0.58, 0.2, S.c], [r * 0.5, 0.42, S.c], [r * 0.3, 0.5, S.c], [0, 0.52, S.c]], 26); // prettier-ignore
  else s.lathe([[r * 0.7, -0.12, S.cD], [r, -0.14, S.cD], [r * 1.02, -0.07, S.cL], [r * 0.97, 0, S.c], [r * 0.7, 0.12, S.c], [r * 0.55, 0.16, S.cD]], 24); // prettier-ignore
  s.pop();
}
