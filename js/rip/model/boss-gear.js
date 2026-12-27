// The crowns of the eleven Riplords. Each is the thing its person works with. The same bench and the same room as gear.js: r up to 0.150, y 0.060
// to 0.125, the first arm along +x, and what sticks out furthest is what hits.
import { T, TAU, poly, inset, smooth } from './geo.js';
import { S } from './colours.js';
const { PI, sin, cos, abs, min, max, hypot, sqrt } = Math;
const pol = (r, a) => [cos(a) * r, sin(a) * r],
  /** the same, standing: [x, y, z] of a point at angle a, for tubes */
  on = (r, a, y) => [cos(a) * r, y, -sin(a) * r],
  ccw = (p) =>
    p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) < 0
      ? [...p].reverse()
      : p;
/** the collar every crown has, so that every core fits */
function hub(s, slot = S.c, edge = S.cL, r = 0.068, y = 0.106) {
  s.lathe([[0.052, 0.066, S.cD], [r - 0.004, 0.066, S.cD], [r, 0.071, slot], [r, y - 0.006, edge], [r - 0.006, y, slot], [0.058, y, S.ink], [0.052, y - 0.012, S.ink], [0.052, 0.066, S.ink]], 36); // prettier-ignore
}
const stud = (s, x, z, y, r = 0.006, slot = S.cream) => {
  s.push(T().move(x, y, -z));
  s.lathe([[r, -r * 0.5, slot], [r, r * 0.35, slot], [r * 0.6, r * 0.75, slot], [0, r * 0.75, slot]], 9); // prettier-ignore
  s.pop();
};
/** a leaf round a line: width(t) to both sides of it */
function ribbon(line, width) {
  const n = line.length,
    L = [],
    R = [];
  line.forEach((p, i) => {
    const a = line[max(0, i - 1)],
      b = line[min(n - 1, i + 1)],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      [w, v] = [].concat(width(i / (n - 1), i)),
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l;
    L.push([p[0] + nx * w, p[1] + ny * w]);
    if (w > 1e-4) R.push([p[0] - nx * (v ?? w), p[1] - ny * (v ?? w)]);
  });
  return ccw([...R, ...L.reverse()]);
}
/** a skin stretched round the middle, with a top and an underside. at(u, i) -> [r, y] of the top, u 0..1 from the hub to the rim, i 0..n round;
 *  under(u, i) the same below; slot(u, i) */
function drum(s, n, us, at, under, slot, low) {
  s.g++;
  const p = (f, u, i) => {
      const [r, y] = f(u, i % n);
      return on(r, (i / n) * TAU, y);
    },
    m = us.length - 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const [u, v] = [us[j], us[j + 1]];
      s.quad(p(at, u, i), p(at, v, i), p(at, v, i + 1), p(at, u, i + 1), slot((u + v) / 2, i));
      s.quad(p(under, u, i + 1), p(under, v, i + 1), p(under, v, i), p(under, u, i), low);
    }
    s.quad(p(at, us[m], i), p(under, us[m], i), p(under, us[m], i + 1), p(at, us[m], i + 1), low);
  }
}

export const BOSS_CROWNS = {
  // paper, folded over nine fine ribs, round as a lantern lying on its side: light in the middle, a red band, black lacquer
  boss_alley(s) {
    const n = 36, // four to a fold: rib, slope, valley, slope
      fold = (i) => [0, 0.62, 1, 0.62][i % 4],
      us = [0, 0.2, 0.42, 0.58, 0.64, 0.78, 0.9, 1],
      r = (u, i) => 0.062 + (0.085 - fold(i) * 0.0085 * u) * sin((u * PI) / 2) ** 0.92,
      y = (u, i) => 0.074 + 0.036 * sqrt(max(0, 1 - (u * 0.985) ** 2.6)) - fold(i) * 0.0125 * sin(min(1, u * 1.15) * PI * 0.86);
    drum(
      s,
      n,
      us,
      (u, i) => [r(u, i), y(u, i)],
      (u, i) => [r(u, i) - 0.004 * u, 0.0655 + 0.003 * u],
      (u, i) => (u > 0.64 ? (u > 0.9 ? S.bD : S.b) : u > 0.58 ? S.c : i % 4 === 1 || i % 4 === 2 ? S.aL : S.a),
      S.bD,
    );
    s.round(9, () => {
      s.tube([0.04, 0.24, 0.45, 0.65, 0.82, 0.95, 1].map((u) => [r(u, 0) + 0.0005, y(u, 0) + 0.0008, 0]), (t) => 0.0027 + 0.0008 * t, S.c, 6); // prettier-ignore
      // each ends in a little knob, where the thread is tied
      s.push(T().move(0.1455, 0.0765, 0));
      s.ball(0.0045, 0.0055, 0.0055, S.c, 8, 5);
      s.pop();
    });
    hub(s, S.c, S.cL, 0.067, 0.114);
  },
  // eight marigolds in a ring, orange and yellow by turns, on their own leaves
  boss_mexico(s) {
    const leaf = poly([[0.066, -0.012], [0.09, -0.019, 0.02], [0.112, -0.012, 0.01], [0.13, 0, 0.002], [0.112, 0.012, 0.01], [0.09, 0.019, 0.02], [0.066, 0.012]], 0.5), // prettier-ignore
      // round and full and low, all petals: rows of them, each over the one below, every petal broad and frilled at the tip.
      // [how high up the ball, how many, turned by, how long, half as wide]
      rows = [
        [-0.12, 11, 0, 0.0163, 0.0118],
        [0.3, 10, 0.5, 0.0158, 0.0118],
        [0.72, 8, 0.2, 0.0145, 0.0112],
        [1.1, 5, 0.6, 0.0125, 0.0105],
      ],
      R = 0.0325,
      H = 0.0245,
      Y = 0.0745,
      // a point on the ball: e up, a round, l off it
      ball = (e, a, l) => [cos(e) * cos(a) * (R + l), Y + sin(e) * (H + l), -cos(e) * sin(a) * (R + l)],
      bloom = (c, e, d) => {
        s.lathe([[R * 0.97, 0.066, d], [R, Y, d], [R * 0.82, Y + H * 0.56, d], [R * 0.5, Y + H * 0.85, d], [0, Y + H * 0.98, d]], 11); // prettier-ignore
        rows.forEach(([up, k, at, L, w], q) => {
          for (let n = 0; n < k; n++) {
            const a = ((n + at) / k) * TAU + 0.12 * sin(n * 2.3 + q),
              g = 1 + 0.09 * sin(n * 3.7 + q * 2),
              // u from its root (0) to its tip (1), v across. It leaves the ball on the way out and curls up at the end
              pt = (u, v, l = 0) => {
                const el = up + (1 - u) * (L / H) * 1.25;
                return ball(el, a + (v * w * g) / (R * max(0.34, cos(min(1.25, el)))), 0.0012 + 0.0052 * u * g - abs(v) * 0.0016 + l);
              },
              rim = [pt(0, -0.42), pt(0.55, -0.98), pt(0.92, -0.86), pt(1.02, -0.42), pt(0.93, 0), pt(1.03, 0.42), pt(0.91, 0.86), pt(0.55, 0.98), pt(0, 0.42)], // prettier-ignore
              low = [pt(0.6, -0.8, -0.005), pt(0.9, -0.42, -0.0058), pt(0.9, 0.42, -0.0058), pt(0.6, 0.8, -0.005)], // prettier-ignore
              mid = pt(0.5, 0, 0.0004);
            s.g++;
            for (let m = 0; m < 8; m++) s.tri(mid, rim[m], rim[m + 1], m % 7 ? (m === 3 && (n + q) % 2 ? e : c) : d); // dark at the root, here and there a light frill
            // the thickness of it, in the shade
            for (const [x, y, z] of [[1, 2, 0], [2, 3, 1], [4, 5, 2], [5, 6, 2], [6, 7, 3]]) s.tri(rim[y], rim[x], low[z], d); // prettier-ignore
            s.tri(rim[4], rim[3], low[1], d);
            s.tri(rim[4], low[1], low[2], d);
          }
        });
      };
    s.round(8, (i) => {
      s.push(T().move(0.1118, 0, 0).turn('y', i * 0.7));
      if (i % 2) bloom(S.b, S.bL, S.bD);
      else bloom(S.a, S.aL, S.aD);
      s.pop();
      s.push(T().turn('y', PI / 8));
      s.plate(leaf, { y0: 0.066, y1: 0.083, b: 0.004, bl: 0, top: S.c, side: S.cD, edge: S.cL, low: S.cD, lift: (x, z) => abs(z) * 0.35 - max(0, x - 0.1) * 0.2, cuts: [[0, 0, 1, 0]] }); // prettier-ignore
      s.pop();
    });
    hub(s);
  },
  // six timbers, an iron plate over every corner, and last week's snow
  boss_orem(s) {
    const c = pol(0.1475, PI / 6),
      beam = poly([[0.086, -0.052], [0.1265, -0.074], [0.1275, 0.0735], [0.086, 0.052]]), // prettier-ignore
      plank = inset(beam, 0.0095),
      iron = poly([[0.0905, 0.0205, 0.003], [0.1295, 0.0445, 0.005], [0.1265, 0.0745, 0.013], [0.0985, 0.0885, 0.005], [0.0605, 0.0655, 0.003], [0.0835, 0.0505, 0.002]]), // prettier-ignore
      snow = poly([[0.094, -0.022, 0.009], [0.118, -0.03, 0.011], [0.1235, 0.006, 0.011], [0.108, 0.018, 0.008], [0.095, 0.007, 0.006]], 0.5); // prettier-ignore
    s.round(6, (i) => {
      s.plate(beam, { y0: 0.063, y1: 0.0985, b: 0.0055, bl: 0.004, top: S.a, side: S.aD, edge: S.aL, low: S.aD });
      s.plate(plank, { y0: 0.09, y1: 0.1005, b: 0.0015, top: i % 2 ? S.a : S.aL, side: S.aD, edge: S.aD });
      s.plate(iron, { y0: 0.0615, y1: 0.107, b: 0.0045, bl: 0.003, top: S.b, side: S.bD, edge: S.bL, low: S.bD });
      for (const [x, z] of [[0.1145, 0.0425], [0.0895, 0.0745]]) stud(s, x, z, 0.107, 0.0055, S.bL); // prettier-ignore
      stud(s, c[0] * 0.8, c[1] * 0.8, 0.107, 0.0072, S.c);
      if (i % 2) s.plate(snow, { y0: 0.098, y1: 0.1095, b: 0.0065, h: 0.0055, top: S.cream, side: S.cream, edge: S.cream, lift: (x, z) => -abs(z + 0.006) * 0.12 }); // prettier-ignore
    });
    // three beams carry it
    s.round(3, () => s.plate(poly([[0.05, -0.016], [0.094, -0.016], [0.094, 0.016], [0.05, 0.016]]), { y0: 0.066, y1: 0.094, b: 0.004, top: S.a, side: S.aD, edge: S.aL, low: S.aD })); // prettier-ignore
    hub(s, S.b, S.bL);
  },
  // kelp: seven long blades that trail in the water, each with the little float that holds it up
  boss_malibu(s) {
    const N = 21,
      line = Array.from({ length: N }, (_, i) => {
        const t = i / (N - 1);
        return pol(0.064 + 0.0755 * sin((t * PI) / 2) ** 1.05, 0.62 - 1.16 * t ** 1.25);
      }),
      // a soft frill along both edges
      ruff = (t, i) => {
        const w = 0.0195 * sin(PI * min(1, t * 0.9 + 0.09)) ** 0.7 * (1 - 0.15 * t),
          k = 0.16 * sin(i * 1.35);
        return i === N - 1 ? 0 : [w * (1 + k), w * (1 - k)];
      },
      blade = ribbon(line, ruff),
      vein = ribbon(line.filter((_, i) => i % 3 === 1), (t) => 0.0034 * (1 - t * 0.75)), // prettier-ignore
      roll = (x, z) => {
        const r = hypot(x, z),
          a = Math.atan2(z, x);
        return 0.0036 * sin(a * 7 + r * 60) - max(0, r - 0.1) * 0.14;
      };
    s.round(7, () => {
      s.plate(blade, { y0: 0.0805, y1: 0.0935, b: 0.004, top: S.a, side: S.aD, edge: S.aL, low: S.aD, lift: roll, under: roll }); // prettier-ignore
      s.plate(vein, { y0: 0.09, y1: 0.0955, b: 0.0012, top: S.b, side: S.b, edge: S.b, lift: roll, shut: false });
      s.push(T().move(...on(0.084, 0.92, 0.1)).turn('y', 0.75));
      s.ball(0.0185, 0.013, 0.013, S.c, 11, 7);
      s.pop();
      s.tube([on(0.069, 1.14, 0.101), on(0.0745, 1.06, 0.101), on(0.08, 0.96, 0.1)], 0.0042, S.b, 5); // prettier-ignore
    });
    // the stem they all grow from
    s.tube(Array.from({ length: 35 }, (_, i) => on(0.0705 + 0.0014 * sin((i / 35) * TAU * 7), (i / 35) * TAU, 0.1)), 0.0078, S.b, 6, { loop: true, up: [0, 1, 0] }); // prettier-ignore
    hub(s, S.b, S.bL, 0.068, 0.104);
  },
  // the iron collar of a dog that guards sheep: eight plates on red leather, a blunt spike on each, a glazed bead in every gap
  boss_anatolia(s) {
    s.lathe([[0.066, 0.068, S.bD], [0.11, 0.066, S.bD], [0.1165, 0.072, S.b], [0.1165, 0.093, S.bL], [0.111, 0.0985, S.b], [0.066, 0.1015, S.b]], 48); // prettier-ignore
    const a = 0.3,
      plate = [...Array.from({ length: 5 }, (_, i) => pol(0.124, -a + (i / 4) * 2 * a)), ...Array.from({ length: 4 }, (_, i) => pol(0.083, a * 0.96 - (i / 3) * 2 * a * 0.96))]; // prettier-ignore
    s.round(8, () => {
      s.plate(plate, { y0: 0.0625, y1: 0.1085, b: 0.006, bl: 0.005, top: S.a, side: S.aD, edge: S.aL, low: S.aD, lift: (x) => -max(0, x - 0.095) * 0.3 }); // prettier-ignore
      // blunt, and polished by many hands
      s.push(T().move(0.121, 0.084, 0).turn('z', -PI / 2));
      s.lathe([[0, -0.003, S.aD], [0.0165, -0.003, S.aD], [0.0165, 0.002, S.aL], [0.0135, 0.004, S.a], [0.0078, 0.0225, S.aL], [0.0045, 0.0268, S.cream], [0, 0.028, S.cream]], 12); // prettier-ignore
      s.pop();
      for (const z of [-0.0165, 0.0165]) stud(s, 0.0925, z, 0.1075, 0.0046, S.cream);
      s.push(T().turn('y', PI / 8).move(0.107, 0.1, 0));
      s.ball(0.0088, 0.0088, 0.0088, S.c, 12, 8);
      s.pop();
    });
    hub(s, S.b, S.bL, 0.068, 0.106);
  },
  // two antlers, shed last winter and found by the path, laid round each other. Frost on every point
  boss_timp(s) {
    const beam = smooth([on(0.06, 1.36, 0.087), on(0.078, 1.22, 0.092), on(0.0925, 0.92, 0.0985), on(0.0985, 0.5, 0.102), on(0.101, 0.02, 0.102), on(0.1035, -0.46, 0.1), on(0.11, -0.88, 0.095), on(0.127, -1.16, 0.088), on(0.1465, -1.32, 0.081)], 3), // prettier-ignore
      // from where on the beam, to where: always outwards and a little back
      tines = [
        [1.1, 0.084, 0.147, 0.98, 0.0105],
        [0.72, 0.095, 0.149, 0.52, 0.0112],
        [0.28, 0.1, 0.149, 0.04, 0.0112],
        [-0.18, 0.102, 0.149, -0.44, 0.0105],
        [-0.62, 0.105, 0.148, -0.88, 0.0095],
      ];
    // a left one and a right one: the roots together in front, like a wreath, and every point turned up
    s.both(() => {
      s.push(T().scale(1, 1, -1));
      s.tube(beam, (t) => 0.0142 - 0.0095 * t ** 1.5, (i) => (i > 20 ? S.b : S.a), 9); // prettier-ignore
      for (const [a0, r0, r1, a1, w] of tines) {
        const p = (t, y) => on(r0 + (r1 - r0) * t, a0 + (a1 - a0) * t ** 1.7, y);
        s.tube([p(0, 0.098), p(0.25, 0.0975), p(0.5, 0.099), p(0.72, 0.104), p(0.88, 0.1105), p(1, 0.1185)], (t) => w * (1 - 0.78 * t ** 1.6), (i) => (i > 2 ? S.b : S.a), 8); // prettier-ignore
      }
      // the burr it broke off at
      s.push(T().move(...on(0.074, 1.27, 0.0905)).turn('y', 1.9).turn('z', PI / 2));
      s.lathe([[0, -0.006, S.aL], [0.0175, -0.005, S.aL], [0.02, 0, S.aL], [0.0175, 0.005, S.aD], [0, 0.006, S.aD]], 14, (q) => 1 + 0.1 * cos(q * 7)); // prettier-ignore
      s.pop();
      s.pop();
    });
    // the ring they lie on: dark, so that they stand out
    s.lathe([[0.066, 0.066, S.cD], [0.11, 0.066, S.cD], [0.115, 0.07, S.c], [0.115, 0.078, S.cL], [0.111, 0.0825, S.c], [0.066, 0.086, S.c]], 44); // prettier-ignore
    hub(s);
  },
  // the collar a golden pheasant opens when it wants to be looked at: three rows of feathers, each with a dark hem
  boss_leshan(s) {
    const n = 11,
      feather = (r0, r1, w) => poly([[r0, -w * 0.62], [r1 - w * 0.22, -w, w * 0.34], [r1, -w * 0.4, w * 0.5], [r1, w * 0.4, w * 0.5], [r1 - w * 0.22, w, w * 0.34], [r0, w * 0.62]], 0.62); // prettier-ignore
    [
      [0.084, 0.1485, 0.0375, 0.066, 0, S.a, S.aL, S.aD],
      [0.07, 0.1265, 0.0318, 0.0755, 0.5, S.b, S.bL, S.bD],
      [0.056, 0.104, 0.0255, 0.0845, 0, S.a, S.aL, S.aD],
    ].forEach(([r0, r1, w, y, at, c, e, d], q) => {
      const cup = (x, z) => max(0, x - 0.08) * (0.16 + q * 0.05) - abs(z) * 0.07,
        cuts = [[0, 0, 1, 0]];
      s.round(
        n,
        () => {
          // dark underneath, gold on top of it: what looks out in front is the hem
          s.plate(feather(r0, r1, w), { y0: y, y1: y + 0.011, b: 0.0025, top: S.c, side: S.cD, edge: S.c, low: S.cD, lift: cup, under: cup, cuts, shut: q < 1 }); // prettier-ignore
          s.plate(feather(r0, r1 - 0.0068, w * 0.95), { y0: y + 0.0095, y1: y + 0.0155, b: 0.0028, top: c, side: d, edge: e, lift: cup, cuts, shut: false }); // prettier-ignore
          // a second bar behind the hem, as this bird has it
          const r = r1 - 0.017;
          s.tube([-1, 0, 1].map((z) => [r - abs(z) * w * 0.12, y + 0.0152 + cup(r, z * w * 0.8), z * w * 0.8]), 0.0022, S.c, 4, { flat: 0.6 }); // prettier-ignore
        },
        (at / n) * TAU,
      );
    });
    hub(s, S.b, S.bL, 0.066, 0.11);
  },
  // the back of something very calm: two rows of horny plates, broad and worn, no two the same, each with a keel that rises towards the tail
  boss_cuando(s) {
    const plate = (r0, r1, w, i) => {
        const k = (q) => 1 + 0.05 * sin(i * 2.7 + q * 1.9);
        return poly([[r0, -w * 0.8 * k(1), 0.006], [(r0 + r1) / 2, -w * k(2), 0.008], [r1 - 0.004 * k(5), -w * 0.86 * k(3), 0.012], [r1, 0, 0.004], [r1 - 0.005 * k(7), w * 0.86 * k(4), 0.012], [(r0 + r1) / 2, w * k(5), 0.008], [r0, w * 0.8 * k(6), 0.006]], 0.6); // prettier-ignore
      },
      arch = (w, k, r) => (x, z) => -((z / w) ** 2) * k - max(0, x - r) * 0.36,
      // a fin of horn, swept back: r0 to r1, h high, w thick
      keel = (r0, r1, y, h, w) => {
        const at = [[0, 0.02], [0.3, 0.36], [0.58, 0.72], [0.8, 1], [0.93, 0.86], [1, 0.05]].map(([u, v]) => [r0 + (r1 - r0) * u, v]); // prettier-ignore
        s.g++;
        for (let q = 0; q < at.length - 1; q++) {
          const [[a, p], [b, o]] = [at[q], at[q + 1]],
            wa = q ? w : w * 0.3,
            wb = q < at.length - 2 ? w : w * 0.3;
          s.quad([a, y(a) - 0.003, wa], [b, y(b) - 0.003, wb], [b, y(b) + h * o, w * 0.22], [a, y(a) + h * p, w * 0.22], S.a);
          s.quad([a, y(a) + h * p, w * 0.22], [b, y(b) + h * o, w * 0.22], [b, y(b) + h * o, -w * 0.22], [a, y(a) + h * p, -w * 0.22], S.aL); // prettier-ignore
          s.quad([a, y(a) + h * p, -w * 0.22], [b, y(b) + h * o, -w * 0.22], [b, y(b) - 0.003, -wb], [a, y(a) - 0.003, -wa], S.aD); // prettier-ignore
        }
      };
    // the skin under them
    s.lathe([[0.066, 0.065, S.bD], [0.126, 0.065, S.bD], [0.133, 0.07, S.b], [0.133, 0.077, S.b], [0.122, 0.085, S.b], [0.066, 0.092, S.b]], 45); // prettier-ignore
    s.round(9, (i) => {
      const w = 0.0405 + 0.002 * sin(i * 2.2),
        A = arch(w, 0.009, 0.108);
      s.plate(plate(0.1, 0.1488, w, i), { y0: 0.068, y1: 0.0955, b: 0.004, bl: 0.003, top: S.a, side: S.aD, edge: S.a, low: S.aD, lift: A, cuts: [[0, 0, 1, 0]] }); // prettier-ignore
      keel(0.1, 0.147, (x) => 0.0955 + A(x, 0), 0.021 + 0.002 * sin(i * 1.7), 0.0085);
      s.push(T().turn('y', PI / 9 + 0.03 * sin(i * 3.1)));
      const v = 0.0305 + 0.0015 * sin(i * 1.3),
        C = arch(v, 0.008, 0.088);
      s.plate(plate(0.068, 0.108, v, i + 5), { y0: 0.082, y1: 0.103, b: 0.0035, top: S.a, side: S.aD, edge: S.a, lift: C, cuts: [[0, 0, 1, 0]] }); // prettier-ignore
      keel(0.071, 0.107, (x) => 0.103 + C(x, 0), 0.0175, 0.007);
      s.pop();
    });
    hub(s, S.c, S.cL, 0.066, 0.106);
  },
  // twelve spines with a skin between them, spread as wide as they go. One does not pick it up twice
  boss_marseille(s) {
    const n = 12,
      far = (i) => (i % 2 ? 0.1395 : 0.149),
      bend = (r) => -max(0, r - 0.07) * 3.1,
      up = (r) => 0.086 + 0.0125 * sin((min(1, (r - 0.06) / 0.09) * PI) / 1.7) - max(0, r - 0.125) * 0.2,
      us = [0, 0.3, 0.55, 0.8, 1],
      // between two spines the skin hangs, and its edge swings in
      sag = (i) => [0, 0.8, 1, 0.8][i % 4],
      R = (u, i) => {
        const k = i / 4,
          a = far(Math.floor(k)) - 0.006,
          b = far(Math.floor(k) + 1) - 0.006,
          q = (i % 4) / 4,
          e = a + (b - a) * q - sag(i) * 0.0185;
        return 0.062 + (e - 0.062) * u;
      };
    s.g++;
    for (let i = 0; i < n * 4; i++)
      for (let j = 0; j < us.length - 1; j++) {
        const p = (u, q, d) => {
            const r = R(u, q % (n * 4));
            return on(r, (q / (n * 4)) * TAU + bend(r), up(r) - sag(q) * 0.009 * u - d);
          },
          [u, v] = [us[j], us[j + 1]],
          slot = j === 3 ? S.c : j === 1 ? S.a : S.b;
        s.quad(p(u, i, 0), p(v, i, 0), p(v, i + 1, 0), p(u, i + 1, 0), slot);
        s.quad(p(u, i + 1, 0.013), p(v, i + 1, 0.013), p(v, i, 0.013), p(u, i, 0.013), S.aD);
        if (j === us.length - 2) s.quad(p(v, i, 0), p(v, i, 0.013), p(v, i + 1, 0.013), p(v, i + 1, 0), S.cD);
      }
    s.round(n, (i) => {
      const e = far(i),
        line = Array.from({ length: 8 }, (_, k) => {
          const r = 0.06 + (e - 0.06) * (k / 7);
          return on(r, bend(r), up(r) + 0.002);
        });
      s.tube(line, (t) => 0.0088 * (1 - t) ** 0.55 + 0.0018, (k) => (k > 5 ? S.b : k % 3 === 2 ? S.aD : S.a), 7); // prettier-ignore
    });
    hub(s, S.c, S.cL, 0.066, 0.108);
  },
  // sword ferns: eight fronds that arch over and hang, and between them four that have not unrolled yet
  boss_seattle(s) {
    const frond = (r0, r1, w, m) => {
        // little blades, all pointing a bit forward
        const o = [],
          q = [],
          L = r1 - r0;
        for (let i = 0; i < m; i++) {
          const t = i / m,
            x = r0 + L * t,
            k = w * sin(PI * (0.2 + 0.74 * t)) ** 0.8;
          const [y, z] = [min(r1 - 0.004, x + L * 0.1), min(r1 - 0.002, x + L * 0.16)];
          o.push([x, 0.0035], [y, k], [z, k * 0.93]);
          q.push([x, -0.0035], [y, -k], [z, -k * 0.93]);
        }
        return ccw([...o, [r1, 0], ...q.reverse()]);
      },
      arch = (r) => 0.0185 * sin(PI * min(1, max(0, (r - 0.055) / 0.105))) - max(0, r - 0.125) * 0.3,
      big = frond(0.06, 0.149, 0.0315, 8),
      low = frond(0.072, 0.142, 0.027, 6),
      hang = (x, z) => arch(x) - abs(z) * 0.28;
    s.round(8, () => {
      s.plate(big, { y0: 0.079, y1: 0.0865, b: 0.0016, top: S.a, side: S.aD, edge: S.aL, low: S.aD, lift: hang, under: hang, cuts: [[0, 0, 1, 0]] }); // prettier-ignore
      s.tube([0.058, 0.08, 0.1, 0.12, 0.138].map((x) => [x, 0.0875 + arch(x), 0]), (t) => 0.0036 - 0.002 * t, S.c, 5); // prettier-ignore
      s.push(T().turn('y', PI / 8));
      s.plate(low, { y0: 0.068, y1: 0.0755, b: 0.0016, top: S.b, side: S.bD, edge: S.bL, low: S.bD, lift: hang, under: hang, cuts: [[0, 0, 1, 0]], shut: false }); // prettier-ignore
      s.pop();
    });
    s.round(
      4,
      () => {
        const line = Array.from({ length: 17 }, (_, i) => {
          const t = i / 16,
            a = -0.5 * PI + t * TAU * 1.35,
            r = 0.0125 * (1 - t * 0.78);
          return [0.0835 + cos(a) * r, 0.1085 + sin(a) * r, 0];
        });
        s.tube([[0.066, 0.092, 0], [0.074, 0.0945, 0], ...line], (t) => 0.0052 - 0.0018 * t, S.c, 6); // prettier-ignore
      },
      PI / 8,
    );
    hub(s, S.c, S.cL, 0.067, 0.104);
  },
  // eight leaves off the head of a column, their ends rolled over. Broken more than once: every seam is filled with gold
  boss_cincinnati(s) {
    hub(s);
    s.lathe([[.056,.067,S.ink],[.117,.067,S.ink],[.123,.079,S.a],[.119,.09,S.c],[.058,.095,S.b]],36);
    s.round(3,()=>{
      s.plate([[.061,-.046],[.118,-.056],[.149,-.014],[.149,.014],[.118,.056],[.061,.046]],{y0:.071,y1:.102,b:.005,bl:.003,top:S.a,side:S.b,edge:S.aL,low:S.ink});
      for(const z of [-.028,0,.028]){
        s.tube([[.077,.104,z*.66],[.102,.105,z],[.127,.105,z]],t=>.008-.006*t,S.b,8);
        stud(s,.135-Math.abs(z)*.36,z,.104,.006,S.c);
      }
    });
  },
  boss_met(s) {
    const half = [[0.06, 0.017], [0.069, 0.0255], [0.079, 0.0295], [0.0835, 0.0235], [0.094, 0.031], [0.1045, 0.0305], [0.1085, 0.0235], [0.119, 0.0265], [0.1285, 0.023], [0.1315, 0.0155], [0.142, 0.0125], [0.1475, 0.005]], // prettier-ignore
      leaf = ccw([...half, [0.149, 0], ...half.map(([x, y]) => [x, -y]).reverse()]),
      arch = (r) => 0.021 * sin(PI * min(1, max(0, (r - 0.056) / 0.108))) - max(0, r - 0.128) * 0.42,
      hang = (x, z) => arch(x) - abs(z) * 0.3,
      over = (l, up = 0.0008) => l.map(([x, z]) => [x, 0.0905 + arch(x) - abs(z) * 0.3 + up, -z]);
    s.round(8, (i) => {
      s.plate(leaf, { y0: 0.081, y1: 0.0905, b: 0.0025, top: S.a, side: S.aD, edge: S.aL, low: S.aD, lift: hang, under: hang, cuts: [[0, 0, 1, 0]] }); // prettier-ignore
      // the veins, cut in: darker, three of them
      s.tube(over([[0.064, 0], [0.085, 0], [0.105, 0], [0.125, 0], [0.139, 0]]), (t) => 0.0026 - 0.0012 * t, S.aD, 5); // prettier-ignore
      for (const e of [-1, 1]) s.tube(over([[0.074, 0.003 * e], [0.088, 0.013 * e], [0.1, 0.021 * e]]), (t) => 0.0021 - 0.001 * t, S.aD, 5); // prettier-ignore
      // no two of them broke the same way
      const l = [
        [[0.098, -0.0305], [0.1, -0.014], [0.108, -0.003], [0.104, 0.01], [0.112, 0.024]],
        [[0.073, 0.027], [0.082, 0.012], [0.079, 0.0], [0.088, -0.012], [0.085, -0.024]],
        [[0.12, -0.026], [0.117, -0.008], [0.126, 0.006], [0.122, 0.0255]],
      ][(i * 2) % 3]; // prettier-ignore
      if (i % 4 !== 3) s.tube(over(l, 0.0016), (t) => 0.0034 - 0.0008 * abs(t * 2 - 1), S.b, 6);
      // between two leaves, a bud
      s.push(T().turn('y', PI / 8).move(0.108, 0.0865, 0));
      s.ball(0.0115, 0.0085, 0.0095, S.b, 10, 6);
      s.pop();
    });
    hub(s, S.c, S.cL, 0.067, 0.106);
  },
};
export const BOSS_TURNS = { boss_alley: 9, boss_mexico: 8, boss_orem: 6, boss_malibu: 7, boss_anatolia: 8, boss_timp: 2, boss_leshan: 11, boss_cuando: 9, boss_marseille: 12, boss_seattle: 8, boss_met: 8, boss_cincinnati: 3 }; // prettier-ignore
export const BOSS_STROKES = { boss_alley: 3, boss_mexico: 4, boss_orem: 3, boss_malibu: 4, boss_anatolia: 4, boss_timp: 2, boss_leshan: 4, boss_cuando: 3, boss_marseille: 4, boss_seattle: 4, boss_met: 4, boss_cincinnati: 3 }; // prettier-ignore
/** a sticker has no place on them. If somebody asks all the same: in front, on the rim */
export const BOSS_STICK = Object.fromEntries(Object.keys(BOSS_TURNS).map((id) => [id, [0.76, 0, 0.1, 0.2]]));
