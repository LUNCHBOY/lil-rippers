// The bulldog, drawn again in the people's style. The strongest one in the street, and the softest. Big shape: a wide flat head, all jaw,
// shoulders wider than the jaw, and hardly any legs. The joke is the underbite: one tooth stands up from below, over the lip. It carries everybody's shopping, and one gold tag.
import { T, melt, egg, twin, both, rod, slab, poly, curve, circle } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { shout, toes } from '../limbs.js';
import { inkEyes, brows, BROWS, blush, blade, bone } from '../ink.js';
const { PI, min, max, abs, hypot } = Math;
const skull = () =>
    both(0.16, melt(0.2, egg(0, 0.12, -0.08, 0.98, 0.72, 0.66), twin(egg(0.56, -0.32, 0, 0.52, 0.42, 0.56))), (x, y, z) => (y - 0.66 - 0.16 * z) * 0.98),
  // two heavy lips that hang down from right under the nose, cut off straight below and at the side
  chops = (low = 0.76) =>
    both(
      0.05,
      melt(0.07, egg(0, -0.08, 0.48, 0.26, 0.22, 0.27), twin(rod([0.2, -0.12, 0.5], [0.74, -0.52, 0.36], 0.22, 0.34))),
      (x, y) => Math.max(-low - 0.12 * abs(x) - y, (abs(x) - 1.05 + 0.2 * (y + 0.6)) * 0.98),
    ),
  // the lower jaw, a drawer somebody left open. Its rim is the smile: it goes up to both sides
  bowl = egg(0, -0.57, 0.44, 0.64, 0.3, 0.5),
  jaw = () => both(0.04, bowl, (x, y) => (y - rim(x)) * 0.9),
  rim = (x) => -0.46 + 0.75 * x * x,
  /** what is inside its lip is mouth */
  inside = (x, y, z) => min(y - rim(x) + 0.05, -0.055 - bowl(x, y, z)),
  /** lips and jaw as one calm skin: what an open mouth is drawn on */
  muzzle = () => melt(0.2, chops(), bowl, egg(0, -0.36, 0.54, 0.42, 0.2, 0.32)),
  /** the patch over one eye: straight on the inside, up to the ear */
  patch = (x, y, z) => min(z + 0.35, x - 0.25 + 0.12 * y, y + 0.1 - 0.3 * (x - 0.4) + 0.5 * (x - 0.4) ** 2);
const TAPER_UP = curve([[0, 1], [0.9, -0.2], [0.8, -1], [-0.8, -1], [-0.9, -0.2]], 2);
/** the one fold: a fat roll over the nose */
const ROLL = curve([[-1, -0.7], [-0.8, 0.35], [0, 1], [0.8, 0.35], [1, -0.7], [0.5, -0.35], [0, -0.1], [-0.5, -0.35]], 3); // prettier-ignore
const LIPS = curve([[-1, 1], [-0.55, 0.3], [0, 0.1], [0.5, 0.35], [1.04, 1.3], [0.75, -0.2], [0, -1], [-0.75, -0.5]], 4); // prettier-ignore
/** a fist: one block, a thumb across it, and two cuts between the fingers */
const FIST = melt(0.04, slab(0, -0.68, 0, 0.3, 0.25, 0.25, 0.14), rod([-0.27, -0.5, 0.16], [0.02, -0.58, 0.27], 0.11, 0.09));
/** the tooth, from below, friendly: broad and blunt, with a dark edge so that it can be seen on a pale lip */
const tooth = (s, x, y, z, k = 1) => {
  s.push(T().move(x, y, z).turn('z', -0.06).turn('x', PI / 2 - 0.12).scale(k));
  s.plate(poly([[-0.12, -0.08], [0.12, -0.08], [0.11, 0.235, 0.07], [-0.11, 0.235, 0.07]]), { y0: -0.03, y1: 0.0, b: 0, top: S.x1, side: S.x1 }); // prettier-ignore
  s.plate(poly([[-0.095, -0.08], [0.095, -0.08], [0.085, 0.21, 0.055], [-0.085, 0.21, 0.055]]), { y0: -0.02, y1: 0.06, b: 0.02, top: S.white, side: S.white, edge: S.white }); // prettier-ignore
  s.pop();
};
/** on the skin of its chest, at this height */
const tagAt = (f, y, z = 1.5) => {
  for (let i = 0; i < 40; i++) z -= f(0, y, z) * 0.7;
  return [0, y, z + 0.03];
};
export const BULLDOG = {
  head: {
    pupil: [0.47, 0.7, 1.9, 3],
    rest: [0.03, -0.1],
    skull,
    draw(s, h, bare = false) {
      const f = skull(),
        m = chops(bare ? 0.76 : 0.64);
      s.net(f, BOX(1.15, -0.85, 0.85, -0.9, 0.75), h * (bare ? 0.98 : 1.05), S.fur, [S.mark, patch]);
      s.net(m, BOX(1.15, -0.95, 0.25, 0.0, 0.95), h * (bare ? 0.75 : 0.9), S.pale);
      s.net(jaw(), BOX(0.75, -0.95, -0.1, 0.1, 1.15), h * (bare ? 0.7 : 0.85), S.fur, [S.x1, inside]);
      s.both((e) => {
        // small ears, far out, folded forwards like paper: a flat sheet up, a crease, and the corner down over it
        const at = () => T().move(0.68, 0.42, 0.04).turn('z', e > 0 ? -0.1 : 0.12).turn('y', 0.3).scale(0.66);
        s.push(at().turn('x', PI / 2));
        s.plate(poly([[-0.2, -0.1], [0.3, -0.3], [0.62, 0.16], [0.12, 0.42]]), { y0: -0.06, y1: 0.06, b: 0.02, bl: 0.02, top: S.x2, side: S.mark, edge: S.mark, low: S.mark }); // prettier-ignore
        s.pop();
        s.push(at().move(0, 0, 0.23).turn('x', PI / 2 - 0.36));
        s.plate(poly([[0.08, 0.5], [0.3, 0.06], [0.62, -0.38], [0.84, -0.14], [0.82, 0.06], [0.64, 0.24]]), { y0: -0.05, y1: 0.06, b: 0.02, bl: 0.02, top: S.mark, side: S.mark, edge: S.mark }); // prettier-ignore
        s.pop();
      });
      s.decal(f, { way: [0, 0.4, 0.66], size: [0.2, 0.12], out: ROLL, slot: S.x3, lift: 0.03, bulge: 0.03, rings: 3 });
      // the nose: short, wide, pushed in between the eyes
      s.push(T().move(0, 0.13, 0.7).turn('x', -0.25));
      s.ball(0.195, 0.125, 0.1, S.pupil, bare ? 16 : 12, 8);
      s.pop();
      blush(s, f, [0.9, -0.05, 0.5], [0.22, 0.12], { snout: true, spin: -0.1, on: (e) => (e > 0 ? S.mark : S.fur) });
      // the dark behind the lips
      s.push(T().move(0, -0.41, 0.4));
      s.ball(0.44, 0.17, 0.27, S.x1, 12, 6);
      s.pop();
      s.shut(() => {
        s.decal(m, { way: [0, -0.36, 0.7], size: [0.52, 0.22], out: LIPS, slot: S.x1, lift: 0.025, rings: 4, wrap: true });
        s.tube([[-0.18, -0.4, 0.6], [-0.18, -0.4, 0.84], [-0.18, -0.47, 0.96], [-0.19, -0.6, 1.0], [-0.2, -0.7, 0.98], [-0.2, -0.74, 0.96]], (t) => (t > 0.95 ? 0.07 : 0.135), S.pink, 8, { flat: 0.4 }); // prettier-ignore
        tooth(s, 0.24, -0.41, 0.85);
      });
      brows(s, f, [0.54, 0.61, 0.62], [0.19, 0.085], -0.36, S.pupil, { out: BROWS.heavy, rings: 2 });
      inkEyes(s, f, [0.55, 0.2, 0.62], [0.215, 0.25], { lid: S.mark, lidR: S.fur, n: bare ? 26 : 22 });
    },
  },
  seat: [0.054, 0.13, 0.4],
  hat: [0, 0.8, -0.08, 0.95, 0.08, 0],
  coat: ['#f0bd86', '#fff1d6', '#b5623c', '#ff6f7d', '#ffffff', '#2a1838', '#6b1c33', '#8a4034', '#d99258'],
  body: {
    size: 0.086,
    head: [0, 2.56, 0.18],
    armAt: [0.94, 1.7, 0.0],
    foreAt: [0.02, -0.52, 0],
    legAt: [0.25, 0.76, 0],
    tailAt: [0, 0.8, -0.3],
    body(s, h) {
      // a chest like a barrel, and hardly anything under it
      const f = melt(0.4, egg(0, 1.52, 0.04, 0.92, 0.52, 0.58), egg(0, 0.92, 0, 0.48, 0.4, 0.42));
      s.net(f, [-1.05, 0.4, -0.7, 1.05, 2.15, 0.8], h * 1.05, S.fur, [S.pale, (x, y, z) => 0.54 - hypot(x * (1.5 - 0.42 * min(1, max(0, y - 0.7))), (y - 1.38) * 0.76) - max(0, 0.2 - z) * 2]); // prettier-ignore
      // the gold tag, right under the chin
      s.push(T().move(...tagAt(f, 1.62)).turn('x', PI / 2 - 0.12));
      s.plate(circle(0.14, 18), { y0: -0.03, y1: 0.035, b: 0.015, bl: 0.015, top: S.gold, side: S.gold, edge: S.cream });
      s.pop();
    },
    arm: (s, h) => s.net(bone([[-0.06, 0.0, 0], [0.03, -0.22, 0], [0.02, -0.52, 0]], [0.34, 0.3, 0.19]), [-0.5, -0.8, -0.45, 0.45, 0.45, 0.45], h * 0.95, S.fur), // prettier-ignore
    fore(s, h) {
      // the white runs from the fist up to a point
      s.net(melt(0.06, bone([[0, 0, 0], [0, -0.44, 0.02]], [0.19, 0.23]), FIST), [-0.45, -1.0, -0.4, 0.45, 0.3, 0.45], h * 0.95, S.fur, [S.pale, (x, y) => max(-0.6 - y, -0.26 - y - 1.3 * abs(x)) * 0.6]); // prettier-ignore
      for (const x of [-0.08, 0.1]) s.decal(FIST, { from: [x, -0.8, 0], way: [0, 0, 1], size: [0.02, 0.085], out: TAPER_UP, slot: S.x3, lift: 0.012, rings: 1 });
    },
    leg(s, h) {
      const f = melt(0.07, bone([[0, 0, 0], [0.13, -0.26, 0.03], [0.05, -0.54, -0.02]], [0.3, 0.22, 0.15]), egg(0.05, -0.58, 0.03, 0.25, 0.2, 0.27), egg(0.08, -0.63, 0.2, 0.3, 0.19, 0.22), ...[-0.13, 0.08, 0.29].map((x) => egg(x, -0.65, x === 0.08 ? 0.42 : 0.36, 0.12, 0.14, 0.15))); // prettier-ignore
      s.net(both(0.03, f, (x, y) => -0.76 - y), [-0.4, -0.85, -0.4, 0.55, 0.4, 0.7], h * 0.9, S.fur, [S.pale, (x, y) => max(-0.54 - y, -0.42 - y - 0.8 * abs(x - 0.06)) * 0.7]); // prettier-ignore
      toes(s, 0.08, -0.62, 0.49, 1.4, S.x3);
    },
    tail(s) {
      blade(s, [[0, 0, 0.1], [0, -0.03, -0.2], [0.05, 0.14, -0.42], [0.16, 0.38, -0.44]], 0.14, S.mark, 0.8);
    },
    mouthAt: [0, -0.42, 0.86],
    mouth(s) {
      shout(s, muzzle(), this.mouthAt, 0.42, 0.24, { way: [0, -0.36, 0.86], lift: 0.035, tongue: S.pink });
      s.push(T().move(0, 0.42, -0.86));
      tooth(s, 0.22, -0.52, 0.95);
      s.pop();
    },
  },
  own: {
    // chest out, chin up, one arm shown to anybody who asks and to everybody who does not
    idle: { up: 0.006, roll: -0.04, lean: -0.05, nod: -0.06, tip: 0.12, turn: -0.1, aLz: 1.05, aLx: 0.2, fLz: -1.72, fLx: -0.2, aRz: 1.45, aRx: -0.15, fRz: 1.8, fRx: 0, legL: 0.01, legR: -0.1 }, // prettier-ignore
    attack: { aRx: -1.55, aLx: 0.7, lean: 0.42, nod: -0.36, ahead: 0.45 },
  },
};
