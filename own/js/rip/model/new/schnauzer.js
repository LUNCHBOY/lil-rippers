// The schnauzer, drawn again in the people's style. Somebody's grandfather, on his way to see who was at the door.
// Big shape: a square head, brows like two gulls, a moustache like a third one, and a beard cut off straight. The brows say what it thinks.
import { T, FLAG, melt, egg, both, slab, rod, curve } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark } from '../face.js';
import { shout, ring } from '../limbs.js';
import { inkEyes, blush, blade, bone } from '../ink.js';
const { abs, hypot, max, atan2 } = Math;
const skull = () => melt(0.2, slab(0, 0.13, -0.06, 0.74, 0.64, 0.68, 0.46), slab(0, -0.24, 0.6, 0.34, 0.24, 0.44, 0.2)),
  beard = () => melt(0.1, egg(0, -0.5, 0.7, 0.44, 0.3, 0.32), egg(0, -0.3, 0.9, 0.3, 0.2, 0.2));
/** what is drawn in here goes up and down with the mood, and its end at the nose more than the other: as brows() does it, for hair that stands off */
const acts = (s, draw) => {
  const from = s.f.length,
    m = s.now.m,
    k = hypot(m[0], m[1], m[2]);
  draw();
  for (const t of s.f.slice(from)) {
    t[4] = FLAG.brow;
    t[5] = [0, 1, 2].map((i) => [((abs(t[i][0]) / k - 0.55) / 0.5) * 1.5, 0]);
  }
};
/** pale from here down, like long hair that was never cut: the border runs up to a point. at: where on the limb that is, 0 in front, plus outside */
const combed = (y0, tall, at) => (x, y, z) => y0 - y + tall * max(0, 1 - abs(atan2(x, z) - at) / 1.3);
export const SCHNAUZER = {
  head: {
    pupil: [0.52, 0.7, 2, 3],
    rest: [-0.04, -0.06],
    skull,
    draw(s, h, bare = false) {
      const f = skull();
      s.net(f, BOX(0.95, -0.7, 0.95, -0.9, 1.25), h * (bare ? 0.9 : 1.05), S.fur, [S.mark, (x, y, z) => -0.3 - z + 0.12 * y]);
      s.both((e) => {
        // ears that stand up and then think better of it
        const q = e > 0 ? 0.08 : 0;
        blade(s, [[0.4, 0.46, -0.1], [0.56, 0.98, -0.12], [0.76, 1.2 + q, 0.04], [0.94, 0.98, 0.24], [0.98, 0.66 + q, 0.34]], 0.3, (i) => (i > (bare ? 6 : 5) ? S.mark : S.fur), 0.3, [0, 0, 1], bare); // prettier-ignore
        // a wing of a moustache, and it turns up at the end, for one has one's pride
        blade(s, [[0.0, -0.24, 1.02], [0.42, -0.28, 1.06], [0.86, -0.54, 0.86], [1.22, -0.4, 0.6]], 0.26, S.pale, 0.55, [0, 0, 1], bare); // prettier-ignore
        // the brows
        acts(s, () => {
          blade(s, [[0.08, 0.5, 0.7], [0.34, 0.72, 0.86], [0.74, 0.7, 0.8], [1.16, 0.4, 0.56]], 0.2, S.pale, 0.55, [0, 0, 1], bare); // prettier-ignore
          blade(s, [[0.16, 0.6, 0.64], [0.42, 0.94, 0.7], [0.86, 1.02, 0.54]], 0.15, S.x3, 0.55, [0, 0, 1], bare);
        });
      });
      // the beard, cut off straight, two rows of it. In the toy it hangs out over the ring
      for (const [x, y, w, c, z] of [[-0.4, -0.96, 0.18, S.x3, 0.72], [0.4, -0.96, 0.18, S.x3, 0.72], [-0.22, -1.12, 0.19, S.pale, 0.84], [0.22, -1.12, 0.19, S.pale, 0.84], [0, -1.24, 0.2, S.pale, 0.94]]) // prettier-ignore
        s.tube(bare ? [[x * 0.6, -0.34, z - 0.06], [x * 0.9, -0.7, z + 0.04], [x, y, z]] : [[x * 0.6, -0.6, z - 0.14], [x * 0.95, -0.68, z + 0.16], [x * 1.1, y * 0.78, z + 0.32]], (t) => w * (0.7 + 0.45 * t), c, 6, { flat: 0.55, up: [0, 0, 1], half: true }); // prettier-ignore
      s.net(beard(), BOX(0.55, -0.85, 0, 0.35, 1.15), h * (bare ? 0.9 : 1.1), S.pale);
      s.push(T().move(0, -0.02, 1.1).turn('x', -0.15));
      s.ball(0.2, 0.135, 0.11, S.x1, 14, 8);
      s.pop();
      blush(s, f, [0.7, -0.12, 0.62], [0.17, 0.11], { snout: true });
      const open = curve([[-1, 0.8], [0, 0.6], [1, 0.8], [0.7, -0.4], [0, -1], [-0.7, -0.4]], 4);
      s.shut(() => {
        mark(s, beard(), [0, -0.42, 0.96], [0.2, 0.13], 0, S.x1, { out: open, lift: 0.05, from: [0, -0.1, 0.2] });
        mark(s, beard(), [0, -0.47, 0.96], [0.12, 0.06], 0, S.x2, { out: open, lift: 0.066, from: [0, -0.1, 0.2] });
      });
      inkEyes(s, f, [0.36, 0.25, 0.82], [0.215, 0.24], { n: bare ? 26 : 22 });
    },
  },
  seat: [0.056, 0.132, 0.34],
  hat: [0, 0.82, -0.1, 0.86, 0.06, 0],
  coat: ['#a5a3bd', '#fff1d6', '#4f4a6e', '#ff6f7d', '#ffffff', '#2a1838', '#2f2744', '#ff6f7d', '#dccbbd'],
  factory: { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' },
  body: {
    size: 0.082,
    head: [0, 2.5, 0.16],
    armAt: [0.48, 1.66, 0.0],
    foreAt: [0.02, -0.44, 0],
    legAt: [0.24, 0.68, 0],
    tailAt: [0, 0.98, -0.4],
    body(s, h) {
      // a barrel on two legs, all grey, with the dark saddle down its back. There is a stomach in it that was not there in 1984
      const f = melt(0.3, egg(0, 1.04, 0.07, 0.62, 0.52, 0.56), egg(0, 1.56, 0.02, 0.52, 0.42, 0.44), rod([0, 1.7, 0], [0, 2.1, 0.06], 0.36, 0.3));
      s.net(f, [-0.85, 0.4, -0.7, 0.85, 2.45, 0.8], h * 0.95, S.fur, [S.mark, (x, y, z) => -0.2 - z - 0.1 * abs(x)]);
      s.push(T().move(0, 1.9, 0.04).turn('x', 0.12));
      ring(s, 0, 0.45, 0.09, S.c, S.cL, S.cD);
      s.pop();
    },
    arm: (s, h) => s.net(bone([[0, 0, 0], [0.03, -0.44, 0]], [0.22, 0.16]), [-0.35, -0.75, -0.35, 0.4, 0.35, 0.35], h * 0.9, S.fur),
    fore(s, h) {
      const f = melt(0.08, bone([[0, 0, 0], [0, -0.32, 0.02]], [0.16, 0.18]), egg(0, -0.45, 0.04, 0.24, 0.21, 0.23), egg(-0.13, -0.42, 0.2, 0.09, 0.12, 0.1));
      s.net(f, [-0.4, -0.8, -0.35, 0.4, 0.25, 0.45], h * 0.8, S.fur, [S.pale, combed(-0.26, 0.24, 1.2)]);
    },
    leg(s, h) {
      const f = melt(0.09, bone([[0, 0, 0], [0.04, -0.34, 0.02]], [0.27, 0.19]), rod([0.03, -0.34, 0.0], [0.04, -0.54, 0.02], 0.19, 0.25), egg(0.05, -0.56, 0.24, 0.28, 0.18, 0.26));
      s.net(both(0.03, f, (x, y) => -0.68 - y), [-0.45, -0.78, -0.45, 0.5, 0.4, 0.65], h * 0.95, S.fur, [S.pale, combed(-0.36, 0.32, 0.7)]);
    },
    tail: (s) => blade(s, [[0, -0.1, 0.14], [0, 0.1, -0.14], [0.02, 0.44, -0.24], [0.06, 0.74, -0.16]], 0.15, S.mark, 0.9),
    mouthAt: [0, -0.5, 0.98],
    mouth(s) {
      shout(s, beard(), this.mouthAt, 0.27, 0.19, { from: [0, -0.3, 0.4], way: [0, -0.2, 0.7], lift: 0.1, tongue: S.x2 });
    },
  },
  own: {
    // stomach out, both hands behind the back: what was that?
    idle: { roll: 0.02, lean: -0.12, nod: 0.05, tip: 0.11, turn: 0.16, aLz: 0.42, aLx: 0.75, fLz: -1.1, fLx: 0.15, aRz: 0.42, aRx: 0.75, fRz: -1.1, fRx: 0.15, legL: -0.06, legR: 0.02 }, // prettier-ignore
    happy: { aLz: 1.6, aRz: 1.6, fLz: 1.0, fRz: 1.0, tail: 0.5 },
    attack: { aRx: -1.7, aLx: -1.5, aRz: 0.35, aLz: 0.35, lean: 0.36, nod: -0.34, twist: 0, turn: 0, ahead: 0.42 },
  },
};
