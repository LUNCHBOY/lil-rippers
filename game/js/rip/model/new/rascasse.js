// The scorpionfish, drawn again in the people's style. Up at four, on the quay at five, heard in the whole harbour at six. Big shape: a head like a rock,
// all mouth, and a headdress of seven spines that takes up as much room as it does. The slate is still stuck in it: not for sale.
import { T, melt, egg, both, twin, poly, curve, rod } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark } from '../face.js';
import { shout } from '../limbs.js';
import { inkEyes, brows, blush, blade, bone, cloth, cut } from '../ink.js';
import { pleat, ray } from './garibaldi.js';
const { sin, cos, PI, abs, max, min, hypot } = Math;
/** a rock: a flat forehead, a ledge over the eyes, and a jaw that is wider than all of it */
const skull = () =>
  melt(
    0.14,
    both(0.1, egg(0, 0.02, -0.08, 0.94, 0.76, 0.76), (x, y, z) => (y - 0.56 - 0.12 * z) * 0.98),
    twin(rod([0.16, 0.46, 0.34], [0.66, 0.42, 0.22], 0.2, 0.24)),
    egg(0, -0.36, 0.16, 1.08, 0.42, 0.66),
  );
/** a brow like a leaf with three points */
const LEAF = poly([[-1, -0.4, 0.2], [-0.95, 0.7, 0.2], [-0.1, 0.8, 0.1], [0.5, 1.5], [0.55, 0.5], [1.35, 0.5], [0.75, -0.5, 0.2], [0, -0.55, 0.3]], 0.6); // prettier-ignore
const MOUTH = curve([[-1, 0.62], [-0.55, 0.32], [0, 0.22], [0.55, 0.36], [1.04, 0.86], [0.82, -0.12], [0.1, -0.86], [-0.7, -0.38]], 4), // prettier-ignore
  TONGUE = curve([[-0.62, -0.34], [-0.2, -0.1], [0.16, -0.24], [0.5, -0.06], [0.74, -0.18], [0.1, -0.78]], 3),
  PATCH = curve([[-0.95, -0.5], [-0.9, 0.5], [-0.3, 1], [0.6, 0.8], [1.15, 0.1], [0.75, -0.8], [-0.2, -1]], 3); // prettier-ignore
const heart = curve([[0, -0.15], [-0.18, 0.02], [-0.16, 0.15], [-0.06, 0.16], [0, 0.09], [0.06, 0.16], [0.16, 0.15], [0.18, 0.02]], 3); // prettier-ignore
const slate = (s) => {
  const q = (w, h, r) => poly([[-w, -h, r], [w, -h, r], [w, h, r], [-w, h, r]], 0.8);
  s.push(T().turn('x', PI / 2));
  s.plate(q(0.38, 0.29, 0.05), { y0: -0.05, y1: 0.03, b: 0.02, top: S.white });
  s.plate(q(0.31, 0.22, 0.02), { y0: 0, y1: 0.05, b: 0.008, top: S.x3 });
  s.plate(heart, { y0: 0.03, y1: 0.07, b: 0.008, top: S.white });
  s.pop();
};
/** the headdress: n spines round a middle, a skin folded between them, and each spine a blade with one light band */
const crown = (s, e, fine) => {
  const LONG = [0.98, 1.24, 1.42, 1.5, 1.38, 1.16, 0.92],
    at = (i, k, z = 0) => {
      const a = (i - 3) * 0.4 * e + 0.06 * e;
      return [sin(a) * k, 0.16 + cos(a) * k, z];
    };
  s.push(T().move(0, 0.02, -0.18).turn('x', -0.16));
  pleat(s, LONG.map((L, i) => ray(at(i, 0.3), at(i, L * 0.5, 0.04), at(i, L * 0.86, -0.04), fine ? 4 : 3, 0.8)), { a: S.x1, b: S.fur, rim: S.x2, web: 0.76, d: 0.025, pleat: 0.03 }); // prettier-ignore
  LONG.forEach((L, i) => {
    const n = fine ? 8 : 6,
      p = [0.36, 0.62, 0.9, 1.22].map((k) => at(i, L * k, k * 0.05));
    blade(s, p, 0.1, (j) => (j > n * 0.3 && j < n * 0.62 ? S.x2 : S.mark), 0.7, [0, 0, 1], fine);
  });
  s.pop();
};
const trunk = () => melt(0.3, egg(0, 1.06, 0.02, 0.76, 0.6, 0.6), egg(0, 1.5, -0.02, 0.62, 0.42, 0.46));
/** the towel that everybody has round the neck at the market */
const towel = (s, y, rx, rz, r, n) =>
  s.tube(Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; return [sin(a) * rx, y - 0.05 * cos(a), cos(a) * rz]; }), (t, i) => r * (0.9 + 0.14 * (i % 2)), (i) => (i % 4 === 3 ? S.c : S.cream), 7, { loop: true }); // prettier-ignore
export const RASCASSE = {
  head: {
    pupil: [0.5, 0.7, 1.9, 3],
    rest: [0.03, -0.18],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(1.25, -0.9, 0.85, -1, 1.0), h * (bare ? 0.92 : 1.05), S.fur, [S.pale, (x, y, z) => -0.6 - y + 0.08 * z]);
      crown(s, e, bare);
      s.both(() => {
        if (!bare) {
          pleat(s, [[0.5, 0.86], [0.12, 1.06], [-0.24, 1.08], [-0.58, 0.9]].map(([a, L]) => ray([0.86, -0.2 + a * 0.2, 0], [0.9 + cos(a) * L * 0.5, -0.14 + sin(a) * L * 0.6, 0.06], [0.88 + cos(a) * L, -0.2 + sin(a) * L, -0.06], 3, 0.6)), { a: S.x1, b: S.mark, rim: S.x2, web: 0.78, d: 0.03, pleat: 0.05 }); // prettier-ignore
        }
        // light patches round the eyes, and one dark stripe that goes out from each
        s.decal(f, { way: [0.37, 0.08, 0.84], size: [0.38, 0.34], out: cut(PATCH.map(([x, y]) => [x, y]), 0.4), slot: S.pale, lift: bare ? 0.034 : 0.045, rings: 5 });
        blade(s, [[0.7, 0.12, 0.62], [0.94, 0.2, 0.34], [1.06, 0.34, 0.06]], 0.11, S.mark, 0.35, [1, 0, 0.6], bare);
        // a beard of three, cut like paper
        for (const [x, y, z, L, w] of bare ? [[0.21, -0.62, 0.64, 0.46, 0.19], [0.62, -0.58, 0.5, 0.36, 0.17]] : [[0.3, -0.6, 0.66, 0.24, 0.12], [0.74, -0.52, 0.46, 0.22, 0.12]]) blade(s, [[x, y, z], [x * 1.05, y - L * 0.5, z + 0.08], [x * 1.2, y - L, z + 0.1]], w, S.mark, 0.4, [0, 0, 1], false); // prettier-ignore
      });
      blush(s, f, [0.98, -0.16, 0.6], [0.14, 0.1], { snout: true, spin: 0.1 });
      // the widest mouth of the morning market
      s.shut(() => {
        const flip = (p) => (e > 0 ? p : p.map(([x, y]) => [-x, y]).reverse());
        s.decal(f, { way: [0, -0.34, 0.9], size: [0.7, 0.25], out: flip(MOUTH), slot: S.pupil, lift: bare ? 0.045 : 0.064, rings: 5, wrap: true });
        s.decal(f, { way: [0, -0.34, 0.9], size: [0.7, 0.25], out: flip(TONGUE), slot: S.pink, lift: bare ? 0.062 : 0.08, rings: 3, wrap: true });
      });
      brows(s, f, [0.44, 0.56, 0.62], [0.25, 0.1], -0.26, S.mark, { out: LEAF, rings: 2, lift: 0.05 });
      inkEyes(s, (x, y, z) => f(x, y, z) - (bare ? 0.034 : 0.045), [0.35, 0.08, 0.84], [0.275, 0.28], { lid: S.pale, ...(bare ? {} : { n: 22 }) });
      // everything on this stall has a slate stuck in it
      s.push(T().move(e * 0.88, 1.0, 0.08).turn('z', e * -0.26).scale(1.12));
      slate(s);
      s.pop();
      if (!bare) towel(s, -0.72, 0.86, 0.84, 0.16, 20);
    },
  },
  seat: [0.052, 0.13, 0.36],
  coat: ['#ee4a34', '#ffe2bd', '#8a1a3c', '#ff6f7d', '#ffffff', '#2a1838', '#ff8a4c', '#fff0d8', '#343a58'],
  body: {
    size: 0.077,
    head: [0, 2.3, 0.1],
    armAt: [0.7, 1.6, 0.02],
    foreAt: [0.03, -0.38, 0],
    legAt: [0.32, 0.77, 0],
    tailAt: [0, 0.9, -0.52],
    body(s, h) {
      const f = trunk();
      s.net(f, [-0.95, 0.35, -0.75, 0.95, 2.0, 0.8], h * 1.05, S.fur);
      // the apron: straight, stiff, too long, three broad stripes
      const cloth3 = (x, y, z) => f(x, max(1.0, y), z) - 0.05 - 0.06 * max(0, 1.2 - y),
        half = (y) => (y > 1.3 ? 0.62 - (y - 1.3) * 0.5 : 0.72);
      s.net(both(0.03, cloth3, (x, y, z) => max(0.5 - y, y - 1.72, -z - 0.1, abs(x) - half(y))), [-0.9, 0.4, -0.25, 0.9, 1.85, 0.95], h * 0.95, S.c, [S.cream, (x) => 0.075 - abs(abs(x) - 0.3)]); // prettier-ignore
      s.tube(Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * PI * 2; return [sin(a) * 0.8, 1.16, 0.02 + cos(a) * 0.645]; }), 0.075, S.cL, 6, { loop: true, up: [0, 0, 1], flat: 0.6 }); // prettier-ignore
      towel(s, 1.84, 0.56, 0.46, 0.13, 22);
      blade(s, [[0.3, 1.82, 0.4], [0.42, 1.6, 0.62], [0.4, 1.26, 0.72]], 0.15, S.cream, 0.35, [0, 0, 1]);
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.04, -0.38, 0]], [0.24, 0.17]), [-0.35, -0.7, -0.35, 0.35, 0.35, 0.35], h * 0.9, S.fur), // prettier-ignore
    fore(s, h) {
      s.net(bone([[0, 0, 0], [0, -0.32, 0.02]], [0.17, 0.2]), [-0.35, -0.6, -0.35, 0.35, 0.25, 0.35], h * 0.9, S.fur);
      // its hands are fans, with the same bands as on its head
      const q = [[-0.95, 0.5], [-0.4, 0.68], [0.12, 0.74], [0.62, 0.66]];
      pleat(s, q.map(([a, L]) => ray([sin(a) * 0.1, -0.26, 0.02], [sin(a) * L * 0.5, -0.3 - cos(a) * L * 0.5, 0.06], [sin(a) * L, -0.3 - cos(a) * L, 0.04], 3, 0.62)), { a: S.x1, b: S.fur, rim: S.x2, web: 0.8, d: 0.03, pleat: 0.03 }); // prettier-ignore
      for (const [a, L] of q) blade(s, [[sin(a) * 0.1, -0.26, 0.04], [sin(a) * L * 0.6, -0.3 - cos(a) * L * 0.6, 0.08], [sin(a) * L * 1.16, -0.3 - cos(a) * L * 1.16, 0.05]], 0.07, S.mark, 0.7, [0, 0, 1], false); // prettier-ignore
    },
    leg(s, h) {
      s.net(bone([[0, 0, 0], [0.04, -0.26, 0.02]], [0.27, 0.18]), [-0.4, -0.55, -0.4, 0.4, 0.35, 0.4], h, S.fur);
      // rubber boots, white as everybody's on the quay
      const boot = melt(0.1, bone([[0.04, -0.28, -0.02], [0.05, -0.56, 0]], [0.23, 0.2]), egg(0.07, -0.58, 0.2, 0.26, 0.2, 0.34));
      s.net(both(0.02, boot, (x, y) => max(-0.66 - y, y + 0.24)), [-0.4, -0.8, -0.4, 0.45, -0.15, 0.7], h * 0.85, S.white);
      s.push(T().move(0.06, 0, 0));
      s.plate(poly([[-0.2, 0.24, 0.14], [-0.28, -0.3, 0.2], [-0.16, -0.58, 0.16], [0.18, -0.58, 0.16], [0.3, -0.3, 0.2], [0.2, 0.24, 0.14]], 0.6), { y0: -0.72, y1: -0.62, b: 0.02, top: S.c, side: S.c, edge: S.c }); // prettier-ignore
      s.pop();
    },
    tail(s) {
      s.tube([[0, 0, 0.16], [-0.12, 0, -0.16], [-0.3, 0.06, -0.3]], (t) => 0.27 - 0.13 * t, S.fur, 9);
      pleat(s, [-0.5, 0, 0.5, 1.0].map((a) => ray([-0.26, 0.04 + a * 0.06, -0.28], [-0.62, 0.02 + a * 0.4, -0.36], [-0.36 - cos(a * 0.8) * 0.8, 0.02 + sin(a) * 0.86, -0.3], 3, 0.62)), { a: S.x1, b: S.mark, rim: S.x2, web: 0.78, d: 0.03 }); // prettier-ignore
    },
    mouthAt: [0, -0.45, 0.86],
    mouth(s) {
      shout(s, skull(), this.mouthAt, 0.6, 0.25, { way: [0, -0.45, 0.9], lift: 0.075, tongue: S.pink });
    },
  },
  own: {
    // one hand on the apron, the other one out: ladies, gentlemen, look at this
    idle: { roll: 0.07, tip: -0.09, twist: -0.12, turn: 0.18, nod: -0.05, aLz: 1.5, aLx: -0.35, fLz: 0.6, fLx: -0.3, aRz: 0.85, aRx: 0.15, fRz: -1.5, fRx: -0.35, legL: -0.12, legR: 0.08 }, // prettier-ignore
    happy: { aLz: 1.9, aRz: 1.9, fLz: 0.5, fRz: 0.5 },
    angry: { aLz: 0.8, aRz: 0.8, fLz: -1.4, fRz: -1.4, fLx: -0.3, fRx: -0.3, lean: 0.1 },
    attack: { aLz: 1.7, aRz: 1.7, fLz: 0.4, fRz: 0.4, lean: 0.24, nod: -0.2, up: 0.3, twist: 0, turn: 0, legL: 0.4, legR: -0.4 },
  },
};
