// The pelican, drawn again in the people's style. It carries everything: your lunch, its own lunch, the things you forgot on the beach. A bald
// dome, a mullet combed by the sea, brows that have seen every harbour, a belly like a barrel, and under its bill a bag. Big shape: the bag.
import { Soup, T, melt, egg, both, rod, poly, unit } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { inkEyes, brows, blush, bone } from '../ink.js';
import { feather, bill } from './colibri.js';
const { sin, PI, max, min, abs, hypot } = Math;
const skull = () => melt(0.24, egg(0, 0.38, -0.08, 0.68, 0.62, 0.64), egg(0, -0.42, -0.22, 0.58, 0.5, 0.52));
/** the edge where bill and bag meet. It goes up at both ends: that is its smile */
const EDGE = (t) => 0.06 - 0.2 * sin(PI * min(1, t)) - 0.12 * t,
  HINGE = [0, -0.04, 0.5];
const LID = {
  // the last bit of it goes down over the bag, like a thumb
  at: (t) => [0, EDGE(t) - 0.1 * max(0, (t - 0.72) / 0.28) ** 2, 0.42 + 1.62 * (t < 0.72 ? t * 1.1 : 0.792 + 0.208 * sin(((t - 0.72) / 0.28) * PI * 0.5))],
  wide: (t) => (0.37 - 0.1 * sin(PI * min(1, t * 1.2))) * (1 - 0.62 * max(0, (t - 0.7) / 0.3) ** 2.4),
  high: (t) => 0.25 - 0.09 * t - 0.06 * max(0, (t - 0.8) / 0.2),
  rise: (t) => 0.1 * (1 - t) ** 3,
  top: S.gold,
  side: S.x1,
  k: 0.5,
  m: 0.86,
};
/** the bag: as wide as its shoulders, heavy in front */
const sack = melt(0.2, egg(0, -0.52, 1.02, 0.6, 0.46, 0.74), egg(0, -0.3, 1.16, 0.36, 0.32, 0.62)),
  edge = (z) => EDGE(max(0, min(1, (z - 0.42) / 1.62))) + 0.03,
  // its dark top sinks a little towards the throat and stops well before the lip: the light of the skin draws its shine on the lip, not in the dark
  deep = (z) => edge(z) - 0.11 * max(0, 1.6 - z),
  bag = () => both(0.02, sack, (x, y, z) => (y - deep(z)) * 0.92),
  inside = (x, y, z) => min(y - deep(z) + 0.05, -0.11 - sack(x, y, z));
/** the bag as it is drawn. Its top is flat, and the paint puts a slab of light on whatever the sun reaches and the eye only grazes: from in front
 *  that was all of the top at once, a pale strip. So towards the inside the top is lit as if it looked forward, like the front of the bag */
const drawBag = (s, h) => {
  const skin = new Soup(),
    e = 0.01;
  skin.net(bag(), [-0.75, -1.05, 0.2, 0.75, 0.25, 2.05], h, S.x2, [S.pupil, inside]);
  s.g++;
  for (const [a, b, c, slot, flag, uv] of skin.f) {
    const look = [a, b, c].map(([x, y, z]) => {
      const k = max(0, min(1, -sack(x, y, z) / 0.13)),
        out = unit([sack(x + e, y, z) - sack(x - e, y, z), sack(x, y + e, z) - sack(x, y - e, z), sack(x, y, z + e) - sack(x, y, z - e)]);
      return unit([out[0] * (1 - k), out[1] * (1 - k) + k * 0.3, out[2] * (1 - k) + k]);
    });
    s.tri(a, b, c, slot, flag, uv, look);
  }
};
const FISH = poly([[-0.17, -0.2], [-0.08, 0.2, 0.1], [-0.46, 0.5, 0.1], [-0.5, 0.78], [-0.14, 0.68, 0.1], [0, 0.46], [0.14, 0.68, 0.1], [0.5, 0.78], [0.46, 0.5, 0.1], [0.08, 0.2, 0.1], [0.17, -0.2]], 0.5); // prettier-ignore
/** lunch, still looking out */
const lunch = (s, e, bare) => {
  s.push(T().move(e * 0.52, bare ? -0.24 : -0.34, 0.86).turn('z', e * -1.02).turn('y', e * -0.35).scale(0.95).turn('x', PI / 2));
  s.plate(FISH, { y0: -0.07, y1: 0.07, b: 0.04, bl: 0.03, top: S.x3, side: S.x3, edge: S.x3, low: S.x3, cuts: [[0, 0, 0, 1]], lift: (x) => -abs(x) * 0.12 }); // prettier-ignore
  s.pop();
};
/** a brow like a push broom: thick, straight below, two hairs that stick out */
const BROOM = poly([[-1, -0.55, 0.15], [-0.95, 0.5, 0.2], [-0.2, 1, 0.3], [0.7, 0.75], [0.62, 0.35], [1.2, 0.05], [0.75, -0.2], [0.8, -0.8, 0.1], [-0.2, -0.6, 0.2]]); // prettier-ignore
const face = (x, y, z) => min(2.2 * (z + 0.12 + 0.34 * (y - 0.4)), y + 0.42 + 0.35 * abs(x));
export const PELICAN = {
  head: {
    pupil: [0.4, 0.66, 2.7, 3],
    rest: [0, -0.06],
    skull,
    bag,
    draw(s, h, bare = false, open = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.85, -0.95, 1.1, -0.85, 0.7), h * (bare ? 0.92 : 1), S.fur, [S.pale, face]);
      // business in front, the sea behind
      for (const [x, y, w, X, Y, Z] of [[0, 0.74, 0.24, -0.5, 1.02, -1.16], [0.24, 0.5, 0.24, 0.34, 0.72, -1.26], [-0.3, 0.42, 0.24, -0.92, 0.42, -1.02]]) feather(s, [[x * e, y, -0.36], [(x + (X - x) * 0.45) * e, y + 0.24, -0.78], [X * e, Y, Z]], w, bare, S.mark, S.fur, { flat: 0.42, up: [0, 1, 0.4] }); // prettier-ignore
      s.both(() => {
        feather(s, [[0.46, 0.12, -0.22], [0.78, -0.12, -0.44], [1.06, -0.06, -0.7]], 0.22, bare, S.mark, S.fur, { flat: 0.45 });
        feather(s, [[0.42, -0.2, -0.2], [0.72, -0.5, -0.36], [0.98, -0.52, -0.6]], 0.2, bare, S.mark, S.fur, { flat: 0.45 });
      });
      bill(s, bare ? 12 : 9, LID);
      lunch(s, e, bare);
      if (!bare && !open) drawBag(s, h * 0.95);
      blush(s, f, [0.62, 0.12, 0.6], [0.16, 0.085], { snout: true, spin: 0.1, on: S.pale });
      brows(s, f, [0.35, 0.96, 0.56], [0.17, 0.085], -0.44, S.mark, { rings: 2, out: BROOM });
      inkEyes(s, f, [0.335, 0.565, 0.72], [0.28, 0.325], { lid: S.pale, ...(bare ? {} : { n: 22 }) });
      if (bare) return;
      // two shoulders
      s.both(() => {
        s.net(melt(0.1, egg(0.8, -0.5, -0.16, 0.34, 0.34, 0.56), rod([0.86, -0.4, -0.5], [0.8, -0.3, -0.98], 0.24, 0.04)), [0.35, -0.9, -1.1, 1.25, 0, 0.5], h * 1.1, S.fur); // prettier-ignore
      });
    },
  },
  seat: [0.053, 0.13, 0.3],
  hat: [0, 0.94, -0.02, 0.86, 0.04, 0],
  coat: ['#2b8f96', '#fff1d6', '#17506a', '#ff6f7d', '#ffffff', '#2a1838', '#ff9a30', '#ff6a55', '#7cc4f5'],
  factory: { a: '#f2552c', b: '#fff1d6', c: '#3f6fd8' },
  body: {
    size: 0.086,
    head: [0, 2.42, 0.02],
    armAt: [0.52, 1.66, -0.02],
    foreAt: [0.08, -0.42, 0],
    legAt: [0.31, 0.65, 0],
    tailAt: [0, 1.0, -0.76],
    body(s, h) {
      // a barrel that is never quite empty, teal behind and pale in front
      const f = melt(0.32, egg(0, 0.98, 0.04, 0.72, 0.6, 0.66), egg(0, 1.62, -0.06, 0.47, 0.5, 0.42));
      s.net(f, [-0.95, 0.25, -0.85, 0.95, 2.25, 0.95], h * 1.05, S.fur, [S.pale, (x, y, z) => 0.74 - hypot(x * 1.34, (y - 1.06) * (y > 1.06 ? 0.62 : 1.22)) - max(0, 0.24 - z) * 2]); // prettier-ignore
    },
    arm: (s, h) => s.net(bone([[0, 0.02, 0], [0.08, -0.42, 0]], [0.2, 0.15]), [-0.3, -0.7, -0.3, 0.4, 0.3, 0.3], h * 0.8, S.fur),
    fore(s, h) {
      s.net(bone([[0, 0.02, 0], [0, -0.24, 0.02]], [0.15, 0.2]), [-0.3, -0.5, -0.3, 0.3, 0.25, 0.3], h * 0.85, S.fur);
      // three broad feathers: a shovel, if there is something to lift
      feather(s, [[0.08, -0.08, -0.02], [0.24, -0.4, 0.02], [0.3, -0.72, 0.08]], 0.19, true, S.mark, S.mark, { flat: 0.4 });
      feather(s, [[0.0, -0.08, 0.04], [0.04, -0.5, 0.06], [0.02, -0.86, 0.12]], 0.21, true, S.mark, S.mark, { flat: 0.4 });
      feather(s, [[-0.08, -0.08, 0.06], [-0.16, -0.36, 0.08], [-0.24, -0.62, 0.14]], 0.18, true, S.mark, S.mark, { flat: 0.4 });
    },
    leg(s, h) {
      // a short feathered thigh, and a foot that never needed a boat
      s.net(bone([[0, 0.06, 0], [0.01, -0.16, 0.02]], [0.25, 0.12]), [-0.4, -0.4, -0.4, 0.4, 0.4, 0.4], h, S.fur);
      s.tube([[0.01, -0.14, 0.02], [0.01, -0.36, 0.02], [0, -0.57, 0]], 0.08, S.x2, 8); // prettier-ignore
      s.push(T().move(0.02, -0.65, 0.02).turn('y', 0.2));
      s.plate(poly([[-0.1, 0.16, 0.06], [-0.4, -0.5, 0.05], [-0.16, -0.44, 0.04], [0, -0.64, 0.05], [0.16, -0.44, 0.04], [0.4, -0.5, 0.05], [0.1, 0.16, 0.06]]), { y0: 0, y1: 0.17, b: 0.05, top: S.x2, side: S.x2, edge: S.x2 }); // prettier-ignore
      s.pop();
    },
    tail(s) {
      for (const x of [-0.3, 0.3, 0]) feather(s, [[x * 0.2, 0.06, 0.12], [x * 0.7, 0.04, -0.2], [x, 0.16, -0.5]], 0.17, true, S.mark, S.fur, { up: [0, 1, 0.3] }); // prettier-ignore
    },
    /** what drops is the bag. There is always room for one more */
    jaw: 0.42,
    mouthAt: HINGE,
    mouth(s, h) {
      s.push(T().move(...HINGE.map((v) => -v)));
      drawBag(s, h * (h > 0.1 ? 1.15 : 1.05));
      // a tongue, small for such a room
      s.push(T().move(0, -0.2, 0.86).turn('x', 0.12));
      s.ball(0.2, 0.07, 0.34, S.pink, 12, 6);
      s.pop();
      s.pop();
    },
  },
  own: {
    // leans back against the weight of it all, one wing on its hip, the other holds the bag from below
    idle: { up: 0.028, lean: -0.08, roll: -0.02, tip: 0.1, turn: 0.12, twist: 0.1, nod: 0.02, aLz: 0.55, aLx: -0.55, fLx: -1.1, fLz: -0.5, aRz: 0.75, aRx: 0.2, fRz: -1.3, fRx: -0.4, legL: -0.12, legR: 0.06 }, // prettier-ignore
    happy: { aLz: 2.1, aRz: 2.1, fLz: 0.2, fRz: 0.2 },
    angry: { aLz: 0.7, aRz: 0.7, aLx: 0.5, aRx: 0.5, lean: 0.14, mouth: 0.3 },
    attack: { aLz: 1.9, aRz: 1.9, aLx: 0.5, aRx: 0.5, fLx: 0, fRx: 0, lean: 0.4, nod: -0.36, twist: 0, turn: 0, up: 0.4, legL: -0.5, legR: -0.7 }, // prettier-ignore
  },
};
