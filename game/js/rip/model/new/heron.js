// The heron, drawn again in the people's style. The one from Seattle: up before the fog, never in a hurry, the rope of a tree climber round its
// neck. All neck and legs. Big shape: one long line from the toes up to the end of its plume, and wings that hang on it down to the knees.
import { T, melt, egg, rod, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX } from '../face.js';
import { inkEyes, brows, BROWS, blush, bone } from '../ink.js';
import { feather, bill } from './colibri.js';
const { sin, cos, PI, max, min, abs, atan2 } = Math;
const top = egg(0, 0.66, 0.0, 0.82, 0.68, 0.74),
  skull = () => melt(0.3, top, rod([0, 0.3, -0.14], [0, -0.34, -0.3], 0.27, 0.2), rod([0, -0.34, -0.3], [0, -1.05, -0.12], 0.2, 0.29));
/** the cap of ink: a point between the brows, and from there back to where the plume begins */
const soft = (p, q, k) => min(p, q) - (max(0, k - abs(p - q)) ** 2 / k) * 0.25,
  CAP = (x, y, z) => {
    const over = y - (1.0 + 0.62 * min(0.3, abs(x)) - 0.5 * max(0, abs(x) - 0.42) - 0.75 * max(0, 0.16 - z)),
      // behind the eye it comes down as far as the lower lid, and from there it runs back to the plume: the white has a dark neighbour there
      behind = soft((atan2(abs(x), z) - 0.67 - 0.55 * max(0, y - 0.6)) * 0.7, y - 0.5, 0.14);
    return -soft(-over, -behind, 0.16);
  };
const HINGE = [0, 0.4, 0.64],
  /** the spear: straight, long, and polite: it points past you */
  spear = (low) => ({
    at: (t) => [0, 0.41 + 0.05 * (1 - t) ** 5 - 0.1 * t, 0.64 + (low ? 1.42 : 1.5) * t],
    wide: (t) => (low ? 0.14 : 0.165) * (1 - t) ** 0.85 + 0.008,
    high: (t) => (low ? 0.1 : 0.2) * (1 - t) ** 0.8 + 0.008,
    low,
    top: low ? S.x2 : S.gold,
    side: low ? S.x2 : S.x1,
    inside: low ? S.pink : S.pupil,
    hollow: 0.004,
  });
/** two turns of climbing rope, thick as an arm, and the hook on it */
const rope = (s, r, y, e, n, sides, z = -0.14) => {
  for (const [k, dy, a0] of [[1, 0, 0], [1.13, -0.17, 0.3]]) { // prettier-ignore
    const line = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * PI * 2 + a0;
      return [cos(a) * r * k, y + dy - 0.1 * max(0, sin(a)), z + sin(a) * r * k];
    });
    s.tube(line, 0.115, (i) => (i % 6 === 5 ? S.white : S.x2), sides, { loop: true, up: [0, 1, 0] });
  }
  s.push(T().move(e * r * 0.55, y - 0.34, z + r * 1.12).turn('y', e * 0.5).turn('z', e * 0.2));
  s.tube(smooth([[0, 0.24, 0], [0.16, 0.14, 0], [0.15, -0.18, 0], [0.0, -0.32, 0], [-0.12, -0.2, 0], [-0.1, 0.14, 0], [0, 0.24, 0]], 3).slice(0, -1), 0.05, S.x3, 6, { loop: true, up: [0, 0, 1] }); // prettier-ignore
  s.pop();
};
export const HERON = {
  head: {
    pupil: [0.4, 0.62, 2.7, 3],
    rest: [0.05, -0.12],
    skull,
    draw(s, h, bare = false, open = false) {
      const f = skull(),
        e = bare ? 1 : -1;
      s.net(f, BOX(0.95, -1.05, 1.45, -0.85, 0.85), h * (bare ? 0.9 : 1), S.pale, [S.mark, CAP]);
      // the plume: two feathers, longer than sensible
      feather(s, [[-0.08 * e, 1.02, -0.46], [-0.56 * e, 1.34, -0.8], [-1.24 * e, 1.24, -0.94], [-1.86 * e, 0.66, -0.86]], 0.22, bare, S.fur, S.mark, { flat: 0.5 }); // prettier-ignore
      feather(s, [[0.02 * e, 0.84, -0.5], [-0.46 * e, 0.98, -0.9], [-0.94 * e, 0.72, -1.06], [-1.28 * e, 0.16, -1.02]], 0.18, bare, S.mark, S.mark, { flat: 0.5 }); // prettier-ignore
      bill(s, bare ? 9 : 7, spear(false));
      if (!bare && !open) bill(s, 6, spear(true));
      blush(s, f, [0.72, 0.3, 0.46], [0.2, 0.12], { snout: true, spin: 0.1, from: [0, 0.1, 0], on: S.pale });
      brows(s, f, [0.36, 1.03, 0.62], [0.17, 0.075], -0.24, S.fur, { rings: 2, out: BROWS.thin });
      const n = s.f.length,
        home = s.now.back();
      inkEyes(s, f, [0.43, 0.72, 0.8], [0.365, 0.35], { lid: S.pale, ...(bare ? {} : { n: 22 }) });
      // what lies on the ink runs out into ink, not into the pale of the face: that left light specks at the end of the lashes
      for (const t of s.f.slice(n)) {
        const [a, b, c] = t.slice(0, 3).map((q) => home.at(q));
        if (CAP(...a.map((v, i) => (v + b[i] + c[i]) / 3)) > 0) t[3] = S.mark;
      }
      rope(s, bare ? 0.42 : 0.5, bare ? -0.72 : -0.42, e, bare ? 30 : 24, bare ? 8 : 6);
      if (bare) return;
      // its shoulders, drawn up: it is early
      s.both(() => {
        feather(s, [[0.4, -0.62, 0.3], [0.86, -0.34, 0.1], [1.16, 0.06, -0.34]], 0.36, bare, S.fur, S.fur, { flat: 0.4, tip: [0.62, S.mark] });
        feather(s, [[0.4, -0.66, 0.0], [0.86, -0.4, -0.4], [0.98, 0.0, -0.86]], 0.34, bare, S.fur, S.fur, { flat: 0.4, tip: [0.62, S.mark] });
      });
      s.net(egg(0, -0.92, -0.1, 0.9, 0.34, 0.86), BOX(1, -1.0, -0.5, -1.05, 0.85), h * 1.3, S.fur);
    },
  },
  seat: [0.053, 0.128, 0.24],
  // high on a small round skull: the brim stays above the brows and the plume comes out behind it
  hat: [0, 1.28, 0, 0.74, 0.14, 0],
  coat: ['#86a9d8', '#f6f3ea', '#263266', '#ff6f7d', '#ffffff', '#2a1838', '#ffa62b', '#ff6a2c', '#5fdcc0'],
  body: {
    size: 0.065,
    head: [0, 3.24, 0.14],
    armAt: [0.34, 2.28, 0.02],
    legAt: [0.19, 1.4, 0],
    tailAt: [0, 1.6, -0.3],
    body(s, h) {
      // an egg that leans back a little, and out of it the neck. Its breast is white from the throat to a point
      const f = melt(0.3, egg(0, 1.68, -0.08, 0.5, 0.54, 0.52), rod([0, 1.95, 0.02], [0, 2.5, 0.0], 0.36, 0.25));
      s.net(f, [-0.7, 0.95, -0.75, 0.7, 2.85, 0.65], h * 0.95, S.fur, [S.pale, (x, y, z) => (y - 1.36) * 0.34 - abs(x) - max(0, 0.1 - z) * (y > 2.3 ? 0 : 2)]); // prettier-ignore
      // the long thin feathers down its front
      for (const [x, y, w] of [[-0.2, 1.52, 0.12], [0.2, 1.44, 0.12], [0, 1.14, 0.15]]) feather(s, [[x * 0.5, 2.24, 0.34], [x, 1.88, 0.5], [x * 1.2, y, 0.46]], w, true, S.pale, S.pale, { flat: 0.4 }); // prettier-ignore
    },
    arm(s, h) {
      s.net(egg(0.02, -0.1, 0, 0.2, 0.3, 0.24), [-0.3, -0.5, -0.35, 0.35, 0.3, 0.35], h, S.fur);
      // wings that hang as if they had never been in a hurry: three long feathers of ink, and over each a shorter one in blue
      for (const [pts, r, up] of [
        [[[-0.02, 0.04, -0.12], [-0.1, -0.72, -0.18], [-0.12, -1.5, -0.12]], 0.25, [-0.5, 0, 1]],
        [[[0.02, 0.06, 0.0], [0.08, -0.7, 0.0], [0.08, -1.62, 0.06]], 0.28, [0.2, 0, 1]],
        [[[0.0, 0.06, 0.1], [0.06, -0.6, 0.2], [0.02, -1.32, 0.28]], 0.24, [0.5, 0, 1]],
      ]) {
        feather(s, pts, r, true, S.mark, S.mark, { flat: 0.24, up });
        feather(s, pts.map((p) => [p[0], 0.06 + (p[1] - 0.06) * 0.74, p[2]]), r * 1.12, true, S.fur, S.fur, { flat: 0.42, up });
      }
    },
    leg(s, h) {
      s.net(bone([[0, 0.05, 0], [0, -0.3, 0.02]], [0.2, 0.08]), [-0.3, -0.45, -0.3, 0.3, 0.35, 0.3], h * 0.8, S.fur);
      s.tube([[0, -0.26, 0.02], [0, -0.62, -0.05], [0, -0.7, -0.05], [0, -1.28, 0]], (t, i) => [0.06, 0.06, 0.085, 0.055][i], S.x1, 7);
      for (const a of [-0.6, 0, 0.6, PI]) s.tube([[0, -1.24, 0], [sin(a) * 0.22, -1.27, cos(a) * 0.22], [sin(a) * 0.46, -1.31, cos(a) * 0.46]].map(([x, y, z]) => (a === PI ? [x, y, z * 0.6] : [x, y, z])), (t) => 0.115 - 0.04 * t, S.x1, 6); // prettier-ignore
    },
    tail(s) {
      // short and dark at the end: with legs like these nobody steers with the tail
      for (const x of [-0.2, 0.2]) feather(s, [[x * 0.4, 0.2, 0.1], [x, -0.2, -0.24], [x * 1.2, -0.86, -0.42]], 0.22, true, S.fur, S.fur, { tip: [0.6, S.mark] }); // prettier-ignore
    },
    jaw: 0.3,
    mouthAt: HINGE,
    mouth(s) {
      s.push(T().move(...HINGE.map((v) => -v)));
      bill(s, 7, spear(true));
      s.pop();
    },
  },
  own: {
    // it has been standing here since five, the head to one side: take your time
    idle: { aLz: 0.1, aRz: 0.1, aLx: 0.08, aRx: 0.05, fLx: 0, fRx: 0, fRz: 0, tip: 0.16, turn: 0.22, twist: -0.08, nod: 0.04, roll: 0, legL: -0.08, legR: 0.0 }, // prettier-ignore
    happy: { aLz: 2.1, aRz: 2.1 },
    angry: { aLz: 0.5, aRz: 0.5, lean: 0.12 },
    attack: { aLz: 1.9, aRz: 1.9, aLx: 0, aRx: 0, lean: 0.4, nod: -0.3, twist: 0, turn: 0, up: 0.5, legL: -0.7, legR: -0.9 }, // prettier-ignore
  },
};
