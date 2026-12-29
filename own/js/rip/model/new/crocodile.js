// The crocodile of the Cuando, a Riplord, drawn again in the people's style. It builds boats, the river asks it for advice, and it has a wood
// shaving that it has decided is a haircut. Big shape: a snout as long as a boat, and a body like a pear that nobody has ever pushed over.
import { T, TAU, melt, egg, twin, both, rod, curve, smooth } from '../geo.js';
import { S } from '../colours.js';
import { BOX, mark } from '../face.js';
import { inkEyes, brows, blush, blade, bone } from '../ink.js';
const { hypot, abs, max, min, sin, cos, PI } = Math;
/** to: how far its snout points to one side. In the toy one looks down on it, and a snout that points at you is none */
const Z0 = 0.2,
  Z1 = 1.62,
  skull = (to = 0) => {
    const f = melt(0.2, egg(0, -0.06, -0.12, 0.92, 0.6, 0.7), rod([0, -0.13, Z0], [to, -0.2, 1.36], 0.56, 0.38), egg(to * 1.12, -0.2, 1.44, 0.44, 0.36, 0.34)),
      flat = (x, y, z) => f(x * 0.96, -0.18 + (y + 0.18) * 1.4, z) / 1.2;
    return melt(0.1, flat, twin(egg(0.4, 0.36, 0.1, 0.33, 0.34, 0.32)), twin2(to * 1.16, 0.17, egg(0, 0.04, 1.6, 0.14, 0.13, 0.15)));
  },
  twin2 = (x0, d, f) => (x, y, z) => f(abs(x - x0) - d, y, z),
  /** how far the middle of the snout is to one side */
  mid = (to, z) => (to * max(0, z - Z0)) / (1.36 - Z0),
  /** how high the line of its mouth is: down from the cheek, along the boat, and up again at the bow */
  lip = (z) => -0.27 + 0.2 * max(0, 0.62 - z) ** 1.2 * 2 + 0.05 * sin(z * 3.2),
  /** where its jaw hangs: just behind the corners of its mouth */
  HINGE = [0, -0.15, 0.34],
  /** all below the line of the mouth and before the hinge. Inside it is less than 0 */
  below = (z0) => (x, y, z) => max(y - lip(z), z0 - z),
  BROW = curve([[-1, -0.35], [-0.95, 0.6], [-0.2, 1], [0.7, 0.8], [1.15, -0.1], [0.5, 0.0], [-0.2, -0.1]], 3);
/** a ribbon of points from the corner of the mouth round the bow to the other corner, on the skin. d: how far out */
const round = (f, to, n) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = -1.32 * PI * 0.5 + 1.32 * PI * t, // from one side over the front to the other
      side = Math.abs(t - 0.5) * 2;
    let p;
    if (side > 0.36) {
      const q = t < 0.5 ? -1 : 1,
        z = 1.42 - ((side - 0.36) / 0.64) ** 1.0 * 1.06,
        y = lip(z);
      let x = 1.5;
      for (let k = 0; k < 60; k++) x -= f(mid(to, z) + q * x, y, z) * 0.6;
      p = [mid(to, z) + q * x, y, z, q, 0];
    } else {
      const b = (t - 0.5) / 0.18 * 0.9,
        [u, v] = [sin(b * 1.35), cos(b * 1.35)],
        y = lip(1.42);
      let r = 1.5;
      for (let k = 0; k < 60; k++) r -= f(mid(to, 1.36) + u * r, y, 1.36 + v * r) * 0.6;
      p = [mid(to, 1.36) + u * r, y, 1.36 + v * r, u, v];
    }
    out.push(p);
  }
  return out;
};
export const CROCODILE = {
  head: {
    pupil: [0.49, 0.66, 1.9, 2],
    rest: [-0.01, -0.06],
    skull,
    draw(s, h, bare = false) {
      const e = bare ? 1 : -1,
        to = bare ? 0 : e * 0.8,
        f = skull(to),
        N = bare ? 44 : 30;
      // all of it but the lower jaw, which is a part of its own (mouth). The roof of the mouth is dark
      const low = below(HINGE[2]);
      s.net(both(0.07, f, (x, y, z) => -low(x, y, z)), [-1.12 + min(0, to) * 0.6, -0.8, -0.9, 1.12 + max(0, to) * 0.6, 0.85, 1.95], h * (bare ? 0.92 : 0.68), S.fur, [S.pupil, (x, y, z) => -0.05 - f(x, y, z)]); // prettier-ignore
      // the mouth: one long line, and on it one row of blunt teeth, cut with the scissors out of one strip
      const line = round(f, to, N);
      {
        s.g++;
        for (let i = 2; i < N - 2; i++) {
          const [a, b] = [line[i], line[i + 1]],
            low = (j) => (j % 4 === 0 ? 0.04 : j % 4 === 2 ? 0.14 : 0.13) * (j < 5 || j > N - 5 ? 0.6 : 1),
            at = (p, d, y) => [p[0] + p[3] * d, p[1] + y, p[2] + p[4] * d],
            q = [at(a, 0.035, 0.0), at(a, 0.04, -low(i)), at(b, 0.04, -low(i + 1)), at(b, 0.035, 0.0)];
          s.quad(...q, S.white);
          s.quad(at(a, 0.04, -low(i)), at(a, -0.03, -low(i) + 0.01), at(b, -0.03, -low(i + 1) + 0.01), at(b, 0.04, -low(i + 1)), S.white);
          s.quad(at(b, -0.02, 0), at(b, -0.03, -low(i + 1)), at(a, -0.03, -low(i)), at(a, -0.02, 0), S.white);
        }
        s.tube(line.slice(bare ? 0 : 1, bare ? N + 1 : N).map(([x, y, z, u, v]) => [x + u * 0.02, y + 0.012, z + v * 0.02]), (t) => 0.034 * min(1, 0.3 + 8 * min(t, 1 - t)), S.pupil, 6);
      }
      s.both((q) => {
        blush(s, f, [0.8, -0.04, 0.42], [0.19, 0.085], { snout: false, wrap: false, spin: 0.1 });
      });
      for (const q of [1, -1]) {
        let up = 0.6;
        for (let i = 0; i < 40; i++) up -= f(mid(to, 1.62) + q * 0.17, up, 1.64) * 0.6;
        s.push(T().move(mid(to, 1.62) + q * 0.17, up - 0.025, 1.64).turn('x', 0.35));
        s.ball(0.07, 0.04, 0.05, S.pupil, 8, 5);
        s.pop();
        // plates on the back of its head and down its nose: three pairs, each smaller than the last
        for (const [x, y, z, r] of [[0.17, 0.155, 0.98, 0.1], [0.15, 0.115, 1.28, 0.08], [0.3, 0.3, -0.42, 0.17]]) {
          let top = z < 0 ? y : 0.7;
          if (z > 0) for (let i = 0; i < 40; i++) top -= f(mid(to, z) + q * x, top, z) * 0.6;
          s.push(T().move(mid(to, z) + q * x, z < 0 ? y : top - 0.01, z).turn('y', 0.3 * q));
          s.ball(r, r * 0.62, r * 1.15, S.mark, 6, 4);
          s.pop();
        }
      }
      brows(s, f, [0.03, 0.78, 0.44], [0.24, 0.1], -0.36, S.x1, { from: [0.4, 0.34, 0.1], out: BROW, rings: 2, lift: 0.05 });
      inkEyes(s, f, [-0.02, 0.15, 1], [0.28, 0.27], { from: [0.4, 0.36, 0.1], ...(bare ? {} : { n: 22 }) });
      // where boats are built, shavings fly
      const n = bare ? 34 : 24,
        curl = Array.from({ length: n }, (_, i) => {
          const t = i / (n - 1),
            a = -1.9 + t * TAU * 1.5,
            r = 0.46 * (1 - t * 0.74);
          return [e * (cos(a) * r + 0.3), 0.98 + sin(a) * r, -0.2 + t * 0.12];
        });
      s.tube([[e * -0.12, 0.3, -0.22], [e * -0.04, 0.46, -0.21], ...curl], (t) => 0.24 - 0.09 * t, (i, j) => (j === 1 || j === 2 ? S.x2 : S.x1), 6, { flat: 0.14, up: [1, 0, 0] });
      if (bare) return;
      // its shoulders, and the tail that looks round the other side
      s.net(egg(0, -0.94, -0.12, 0.88, 0.36, 0.84), BOX(1, -1.0, -0.5, -1.05, 0.8), h * 1.3, S.fur);
      s.push(T().scale(-e, 1, 1));
      const p = smooth([[0.2, -0.5, -0.6], [0.8, -0.36, -0.9], [1.26, 0.06, -0.9], [1.4, 0.6, -0.76], [1.24, 1.12, -0.6]], 4),
        r = (t) => 0.34 * (1 - t) ** 0.8 + 0.03;
      s.tube(p, r, S.fur, 8);
      comb(s, p, r, 4, 3, 0.2);
      s.pop();
    },
  },
  seat: [0.053, 0.137, 0.2],
  coat: ['#2f8a63', '#f6e3a8', '#1d5a4e', '#ff7a6a', '#ffffff', '#2a1838', '#f8cf86', '#e29a48', '#b8623a'],
  body: {
    size: 0.082,
    head: [0, 2.6, 0.12],
    armAt: [0.56, 1.88, 0.04],
    foreAt: [0.03, -0.44, 0],
    legAt: [0.28, 0.56, 0.06],
    tailAt: [0, 0.62, -0.44],
    body(s, h) {
      // a pear of a body, heavy and low, and all its front a sandbank
      const f = melt(0.36, egg(0, 1.0, 0.06, 0.72, 0.66, 0.64), egg(0, 1.78, 0.0, 0.52, 0.5, 0.42));
      s.net(f, [-0.95, 0.25, -0.75, 0.95, 2.35, 0.9], h * 1.08, S.fur, [S.pale, (x, y, z) => (z < 0 ? -1 : 0.5 - hypot(x * (1 + 0.16 * max(0, y - 1)), max(0, abs(y - 1.4) - 0.36) * 0.9))]); // prettier-ignore
      // lines across the belly
      const skin = (x, y) => { let z = 1.2; for (let i = 0; i < 40; i++) z -= f(x, y, z) * 0.6; return [x, y, z]; }; // prettier-ignore
      for (const [y, w] of [[1.78, 0.34], [1.54, 0.4], [1.28, 0.44], [1.02, 0.44], [0.76, 0.36]]) s.tube(smooth([-1, -0.5, 0, 0.5, 1].map((x) => skin(x * w, y - 0.06 * (1 - x * x))), 3), (t) => 0.03 * sin(PI * (t * 0.9 + 0.05)) + 0.005, S.x2, 6); // prettier-ignore
      // the rope a boat is tied to: twice over the shoulder
      for (const [d, r] of [[0, 0.077], [0.14, 0.072]]) {
        const pts = Array.from({ length: 34 }, (_, i) => {
          const a = (i / 34) * TAU,
            w = [cos(a) * 0.8 + sin(a) * 0.5, sin(a) * 0.86 - cos(a) * 0.12],
            y = (k) => 1.32 + w[0] * k * 0.7 + d;
          let k = 1.4;
          for (let j = 0; j < 40; j++) k -= f(w[0] * k * 0.8, y(k), w[1] * k * 0.8) * 0.6;
          return [w[0] * k * 0.8 * 1.03, y(k), w[1] * k * 0.8 * 1.05];
        });
        s.tube(pts, r, (i) => (i % 3 === 2 ? S.x1 : S.x2), 7, { loop: true });
      }
      // the comb of its tail begins at the neck, in two rows
      s.both(() => {
        for (const [x, y, z, L] of [[0.42, 1.98, -0.16, 0.2], [0.5, 1.66, -0.2, 0.24], [0.62, 1.32, -0.2, 0.26], [0.68, 0.98, -0.2, 0.26], [0.6, 0.66, -0.2, 0.22]]) blade(s, [[x - 0.12, y - 0.04, z + 0.04], [x + L * 0.4, y + 0.02, z - 0.06], [x + L, y + 0.12, z - 0.14]], 0.15, S.mark, 0.5, [0, 0, 1], false); // prettier-ignore
      });
    },
    arm: (s, h) => s.net(bone([[0, 0.02, 0], [0.06, -0.2, 0], [0.03, -0.44, 0]], [0.25, 0.23, 0.17]), [-0.4, -0.7, -0.4, 0.45, 0.35, 0.4], h * 0.95, S.fur), // prettier-ignore
    fore(s, h) {
      const hand = melt(0.05, egg(0, -0.58, 0.03, 0.18, 0.16, 0.13), ...[-0.55, 0, 0.55].map((a) => rod([sin(a) * 0.1, -0.6, 0.03], [sin(a) * 0.32, -0.6 - cos(a) * 0.26, 0.06], 0.085, 0.07)), rod([-0.06, -0.56, 0.05], [-0.2, -0.6, 0.22], 0.08, 0.065)); // prettier-ignore
      s.net(melt(0.06, bone([[0, 0, 0], [0.01, -0.2, 0], [0, -0.48, 0.02]], [0.17, 0.18, 0.12]), hand), [-0.4, -1.0, -0.3, 0.4, 0.3, 0.4], h * 0.85, S.fur); // prettier-ignore
      // two plates on the outside of it
      for (const y of [-0.06, -0.28]) blade(s, [[0.1, y + 0.1, -0.04], [0.23, y, -0.06], [0.29, y - 0.14, -0.08]], 0.1, S.mark, 0.6, [0, 0, 1], false);
    },
    leg(s, h) {
      s.net(both(0.04, melt(0.1, rod([-0.02, 0.1, 0], [0.04, -0.3, 0.02], 0.31, 0.24), egg(0.06, -0.42, 0.18, 0.3, 0.21, 0.38)), (x, y) => -0.555 - y), [-0.45, -0.67, -0.45, 0.55, 0.5, 0.7], h, S.fur); // prettier-ignore
      for (const a of [-0.5, 0, 0.5]) blade(s, [[0.06 + sin(a) * 0.2, -0.42, 0.22 + cos(a) * 0.2], [0.06 + sin(a) * 0.32, -0.45, 0.22 + cos(a) * 0.36], [0.06 + sin(a) * 0.38, -0.5, 0.22 + cos(a) * 0.44]], 0.1, S.pale, 0.9, [0, 1, 0], false); // prettier-ignore
    },
    tail(s) {
      const p = smooth([[0, 0.06, 0.2], [-0.1, -0.12, -0.4], [-0.5, -0.24, -0.86], [-1.04, -0.14, -0.96], [-1.42, 0.24, -0.8], [-1.5, 0.66, -0.66]], 4),
        r = (t) => 0.4 * (1 - t) ** 0.8 + 0.03;
      s.tube(p, r, S.fur, 10);
      comb(s, p, r, 5, 2, 0.2);
    },
    /** the whole lower half of the boat: how far it drops (radians) */
    jaw: 0.34,
    mouthAt: HINGE,
    mouth(s, h) {
      // in the toy (built coarser) the snout points to one side, and its jaw with it
      const toy = h > 0.1,
        to = toy ? -0.8 : 0,
        f = skull(to),
        N = toy ? 14 : 18,
        side = Math.atan2(to, 1.36 - Z0);
      s.push(T().move(-HINGE[0], -HINGE[1], -HINGE[2]));
      // a hair thinner than the head, so that its root stays inside when it drops
      const low = below(HINGE[2] - 0.1),
        box = [-1.1 + min(0, to) * 0.6, -0.8, 0.1, 1.1, 0.15, 1.95];
      s.net(both(0.05, (x, y, z) => f(x, y, z) + 0.01, low), box, h * (toy ? 0.75 : 1.05), S.pale);
      // what is dark lies on it as a sheet of its own: in two colours the toy would paint its chin like the underside of the top (rlBelly)
      s.net(both(0.03, (x, y, z) => f(x, y, z) + 0.1, (x, y, z) => max(low(x, y, z) - 0.02, lip(z) - 0.12 - y)), box, h * (toy ? 0.75 : 1.05), S.pupil);
      // a few blunt teeth behind its rim, and a tongue as long as a story
      for (const [i, [x, y, z, u, v]] of round(f, to, N).entries()) {
        if (i < 3 || i > N - 3 || i % 2 === 0) continue;
        s.push(T().move(x - u * 0.1, y + 0.02, z - v * 0.1));
        s.ball(0.06, 0.085, 0.06, S.white, 7, 5);
        s.pop();
      }
      s.push(T().move(mid(to, 0.95), lip(0.95) + 0.0, 0.95).turn('y', side));
      s.ball(0.2, 0.09, 0.42, S.pink, 12, 6);
      s.pop();
      s.pop();
    },
  },
  own: {
    // one hand on its belly, the other one open: that is a good question. Let us look at the river first
    idle: { lean: -0.05, nod: 0.04, turn: 0.42, tip: -0.06, twist: -0.1, roll: 0.02, aLz: 0.62, aLx: -0.35, fLx: -0.9, fLz: 0.55, aRz: 0.85, aRx: -0.45, fRx: -0.75, fRz: -1.2 }, // prettier-ignore
    happy: { aLz: 1.4, aRz: 1.4, nod: -0.1 },
    attack: { lean: 0.32, nod: -0.24, ahead: 0.4, twist: 0, turn: 0, aRx: -1.1, aLx: -1.1, aRz: 0.9, aLz: 0.9 },
  },
};
/** the comb of a tail: teeth like those of a saw, cut out of one sheet */
function comb(s, p, r, from, step, tall) {
  for (let i = from; i < p.length - 1; i += step) {
    const [x, y, z] = p[i],
      t = i / (p.length - 1),
      a = p[i - 1],
      b = p[i + 1],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hypot(...d),
      k = r(t),
      up = [-d[1] * d[0], d[0] * d[0] + d[2] * d[2], -d[1] * d[2]],
      m = hypot(...up),
      u = up.map((v) => v / m);
    if (abs(d[1] / l) > 0.95) (u[0] = Math.sign(p[i][0]) || 1), (u[1] = 0), (u[2] = 0);
    const at = (h, f) => [x + u[0] * h - (d[0] / l) * f, y + u[1] * h - (d[1] / l) * f, z + u[2] * h - (d[2] / l) * f];
    s.tube([at(k * 0.7, -0.06), at(k + tall * (1 - t * 0.55), 0.1)], (q) => 0.15 * (1 - q) * (1 - t * 0.5) + 0.012, S.mark, 5, { flat: 0.5, up: [u[2], 0, -u[0]].some(Boolean) ? [u[1], -u[0], 0] : [0, 0, 1] }); // prettier-ignore
  }
}
