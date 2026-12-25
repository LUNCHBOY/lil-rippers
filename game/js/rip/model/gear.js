// Crowns, weights, tips and cords. Every part is a few bevelled plates in the colours somebody picked. Metres. y 0 is where the tip touches.
//
//   tip 0 to .044   weight .040 to .068   crown .064 to .108   the core sits in the hole in the middle, 0.06 wide
//   GEAR[slot][id](s)   draws the part into a Soup. k: into how many equal turns it falls, for the strokes at speed
import { T, TAU, FLAG, poly, curve, inset, smooth } from './geo.js';
import { S } from './colours.js';
const { PI, sin, cos, abs, min, max, hypot } = Math,
  P = FLAG.pattern;
/** a leaf round a line: width(t) to both sides of it. bend: more on the left (>0) or the right */
function ribbon(line, width, bend = 0) {
  const n = line.length,
    L = [],
    R = [];
  line.forEach((p, i) => {
    const a = line[max(0, i - 1)],
      b = line[min(n - 1, i + 1)],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      w = width(i / (n - 1)),
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l;
    L.push([p[0] + nx * w * (1 + bend), p[1] + ny * w * (1 + bend)]);
    if (w > 1e-4) R.push([p[0] - nx * w * (1 - bend), p[1] - ny * w * (1 - bend)]);
  });
  return [...R, ...L.reverse()].filter(
    (p, i, a) => hypot(p[0] - a[(i + 1) % a.length][0], p[1] - a[(i + 1) % a.length][1]) > 1e-4,
  );
}
const ccw = (p) =>
  p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) < 0
    ? [...p].reverse()
    : p;
const pol = (r, a) => [cos(a) * r, sin(a) * r];
/** the collar every crown has, so that every core fits */
function hub(s, slot = S.c, edge = S.cL, r = 0.07, y = 0.106) {
  s.lathe(
    [
      [0.052, 0.066, S.cD],
      [r - 0.004, 0.066, S.cD],
      [r, 0.071, slot],
      [r, y - 0.006, edge],
      [r - 0.006, y, slot],
      [0.058, y, S.ink],
      [0.052, y - 0.012, S.ink],
      [0.052, 0.066, S.ink],
    ],
    40,
  );
}
/** round-headed screws, small */
const stud = (s, x, z, y, r = 0.006, slot = S.cream) => {
  s.push(T().move(x, y, -z));
  s.lathe(
    [
      [r, 0, slot],
      [r, r * 0.35, slot],
      [r * 0.6, r * 0.75, slot],
      [0, r * 0.75, slot],
    ],
    10,
  );
  s.pop();
};

const crown = {
  // three fat lobes, blunt in front, swept behind
  trio(s) {
    const lobe = curve(
        [[0.03, -0.034], [0.066, -0.062], [0.098, -0.088], [0.128, -0.073], [0.1465, -0.026], [0.147, 0.02], [0.128, 0.05], [0.096, 0.052], [0.064, 0.036], [0.03, 0.038]],
        4,
      ), // prettier-ignore
      fall = (x, z) => -max(0, x - 0.06) * 0.14 - max(0, z + 0.012) * 0.17 - max(0, -z - 0.012) * 0.06,
      cuts = [[0.1, -0.012, 1, 0], [0.06, 0, 0, 1]]; // prettier-ignore
    s.round(3, () => {
      s.plate(lobe, {
        y0: 0.065,
        y1: 0.093,
        b: 0.006,
        bl: 0.005,
        top: S.b,
        side: S.b,
        edge: S.bL,
        low: S.bD,
        lift: fall,
        cuts,
      });
      s.plate(inset(lobe, 0.0125), {
        y0: 0.08,
        y1: 0.104,
        b: 0.0045,
        top: S.a,
        side: S.aD,
        edge: S.aL,
        flag: P,
        lift: fall,
        cuts,
      });
      // what it hits with
      s.plate(poly([[0.094, 0.036, 0.004], [0.132, 0.03, 0.006], [0.127, 0.0625, 0.012], [0.098, 0.064, 0.012]]), { y0: 0.07, y1: 0.1, b: 0.005, bl: 0.004, top: S.c, side: S.c, edge: S.cL, low: S.cD, lift: (x, z) => -z * 0.17 }); // prettier-ignore
    });
    hub(s);
  },
  // five petals that open like a cup
  petal(s) {
    const leaf = curve(
      [[0.04, -0.028], [0.075, -0.05], [0.118, -0.053], [0.144, -0.026], [0.142, 0.014], [0.118, 0.047], [0.075, 0.046], [0.04, 0.026]],
      5,
    ); // prettier-ignore
    const tongue = curve([[0.06, -0.014], [0.09, -0.027], [0.12, -0.024], [0.13, -0.002], [0.119, 0.02], [0.09, 0.022], [0.06, 0.012]], 4); // prettier-ignore
    s.round(5, () => {
      const up = (x, z) => max(0, x - 0.085) * 0.3 + abs(z) * 0.24 - 0.01;
      s.plate(leaf, { y0: 0.07, y1: 0.096, b: 0.0045, bl: 0.004, top: S.a, side: S.aD, edge: S.aL, low: S.aD, flag: P, lift: up, under: (x, z) => up(x, z) * 0.7, cuts: [[0, 0, 1, 0], [0.085, 0, 0, 1]] }); // prettier-ignore
      s.plate(tongue, { y0: 0.085, y1: 0.1005, b: 0.003, top: S.b, side: S.bD, edge: S.bL, flag: FLAG.stick, lift: up, cuts: [[0, 0, 1, 0], [0.085, 0, 0, 1]] }); // prettier-ignore
    });
    hub(s);
  },
  // one thick bumper all the way round, on four bridges
  ring(s) {
    s.lathe(
      [
        [0.098, 0.064, S.aD],
        [0.144, 0.064, S.aD],
        [0.15, 0.071, S.b],
        [0.15, 0.09, S.aL],
        [0.143, 0.099, S.a, P],
        [0.105, 0.108, S.aL],
        [0.098, 0.102, S.aD],
        [0.098, 0.064, S.aD],
      ],
      56,
    );
    const bridge = poly([
      [0.05, -0.024],
      [0.075, -0.0135],
      [0.104, -0.019],
      [0.104, 0.019],
      [0.075, 0.0135],
      [0.05, 0.024],
    ]);
    s.round(4, () => {
      s.plate(bridge, { y0: 0.07, y1: 0.1, b: 0.004, top: S.b, side: S.bD, edge: S.bL });
      s.push(T().turn('y', PI / 4));
      s.plate(poly([[0.112, -0.016, 0.005], [0.138, -0.019, 0.005], [0.138, 0.019, 0.005], [0.112, 0.016, 0.005]]), { y0: 0.09, y1: 0.1075, b: 0.003, top: S.c, side: S.cD, edge: S.cL, lift: (x) => -(x - 0.112) * 0.24 }); // prettier-ignore
      s.pop();
    });
    hub(s);
  },
  // ten raked teeth
  saw(s) {
    const n = 10,
      o = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      o.push(pol(0.106, a), pol(0.15, a + 0.13), pol(0.146, a + 0.19));
    }
    const fall = (x, z) => -max(0, hypot(x, z) - 0.09) * 0.32;
    s.plate(o, {
      y0: 0.068,
      y1: 0.094,
      b: 0.005,
      h: 0.007,
      bl: 0.004,
      top: S.b,
      side: S.bD,
      edge: S.bL,
      low: S.bD,
      lift: fall,
    });
    s.lathe(
      [
        [0.104, 0.08, S.aD],
        [0.104, 0.093, S.aL],
        [0.099, 0.099, S.a, P],
        [0.06, 0.107, S.a],
        [0.05, 0.107, S.a],
      ],
      40,
    );
    hub(s, S.c, S.cL, 0.066, 0.111);
  },
  // four curled claws
  hook(s) {
    const q = (...l) => l.map(([r, d, k]) => [...pol(r, (d * PI) / 180), k]),
      claw = poly(q([0.045, -44], [0.096, -50, 0.02], [0.13, -24, 0.05], [0.1485, 6, 0.05], [0.1475, 32, 0.05], [0.135, 58, 0.0015], [0.119, 34, 0.03], [0.102, 14, 0.026], [0.074, 12, 0.02], [0.045, 26]), 0.2), // prettier-ignore
      slim = poly(q([0.05, -36], [0.094, -40, 0.012], [0.121, -20, 0.05], [0.1345, 5, 0.05], [0.135, 27, 0.04], [0.129, 42, 0.001], [0.117, 16, 0.03], [0.088, -4, 0.03], [0.05, 0]), 0.2), // prettier-ignore
      fall = (x, z) => -max(0, hypot(x, z) - 0.08) * 0.2;
    s.round(4, () => {
      s.plate(claw, {
        y0: 0.065,
        y1: 0.095,
        b: 0.006,
        bl: 0.005,
        top: S.a,
        side: S.aD,
        edge: S.aL,
        low: S.aD,
        lift: fall,
      });
      s.plate(slim, { y0: 0.085, y1: 0.103, b: 0.0035, top: S.b, side: S.bD, edge: S.bL, flag: P, lift: fall });
    });
    hub(s);
  },
  // two great mallets on a bar
  hammer(s) {
    const head = poly([[0.08, -0.079, 0.007], [0.121, -0.0785, 0.012], [0.1465, -0.03, 0.06], [0.1465, 0.03, 0.06], [0.121, 0.0785, 0.012], [0.08, 0.079, 0.007], [0.088, 0]]), // prettier-ignore
      face = (e) => ccw(poly([[0.077, e * 0.055, 0.003], [0.137, e * 0.053, 0.003], [0.1235, e * 0.0825, 0.012], [0.077, e * 0.083, 0.008]])); // prettier-ignore
    s.round(2, () => {
      const fall = (x) => -max(0, x - 0.112) * 0.55,
        cuts = [[0.112, 0, 0, 1]];
      s.plate(poly([[0.03, -0.044], [0.066, -0.026, 0.01], [0.1, -0.036], [0.1, 0.036], [0.066, 0.026, 0.01], [0.03, 0.044]]), { y0: 0.068, y1: 0.1, b: 0.005, top: S.b, side: S.bD, edge: S.bL }); // prettier-ignore
      s.plate(head, {
        y0: 0.062,
        y1: 0.11,
        b: 0.006,
        bl: 0.005,
        top: S.a,
        side: S.aD,
        edge: S.aL,
        low: S.aD,
        flag: P,
        lift: fall,
        cuts,
      });
      for (const e of [-1, 1]) s.plate(face(e), { y0: 0.0605, y1: 0.114, b: 0.0055, bl: 0.004, top: S.c, side: S.c, edge: S.cL, low: S.cD, lift: fall, cuts }); // prettier-ignore
      s.push(T().turn('y', PI / 2));
      s.plate(poly([[0.03, -0.034], [0.08, -0.02, 0.008], [0.09, 0, 0.012], [0.08, 0.02, 0.008], [0.03, 0.034]]), { y0: 0.07, y1: 0.094, b: 0.005, top: S.b, side: S.bD, edge: S.bL, lift: (x) => -max(0, x - 0.05) * 0.3 }); // prettier-ignore
      s.pop();
    });
    hub(s);
  },
  // two wings of three feathers each
  wing(s) {
    const feather = (len, w, a0, sweep) => {
      const line = Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        return pol(0.04 + (len - 0.04) * t ** 0.82, a0 - sweep * t * t);
      });
      return ccw(
        ribbon(line, (t) => w * (0.7 + 0.3 * t) * (t > 0.7 ? Math.sqrt(max(0, 1 - ((t - 0.7) / 0.302) ** 2)) : 1)),
      );
    };
    s.round(2, () => {
      const fall = (k) => (x, z) => -max(0, hypot(x, z) - 0.06) * k;
      s.plate(feather(0.119, 0.0215, -0.78, 0.55), { y0: 0.066, y1: 0.082, b: 0.004, top: S.c, side: S.cD, edge: S.cL, low: S.cD, lift: fall(0.05) }); // prettier-ignore
      s.plate(feather(0.136, 0.0245, -0.26, 0.6), { y0: 0.07, y1: 0.092, b: 0.0045, top: S.b, side: S.bD, edge: S.bL, low: S.bD, lift: fall(0.08) }); // prettier-ignore
      s.plate(feather(0.141, 0.0275, 0.34, 0.72), { y0: 0.074, y1: 0.104, b: 0.005, top: S.a, side: S.aD, edge: S.aL, low: S.aD, flag: P, lift: fall(0.12) }); // prettier-ignore
    });
    hub(s);
  },
  // a briar: long and short thorns out of a twisted stem, with buds
  bramble(s) {
    // four broad thorns and four buds between them, all of one colour: a star
    const thorn = poly([[0.05, -0.052], [0.084, -0.05, 0.03], [0.12, -0.012, 0.09], [0.1455, 0.032, 0.002], [0.106, 0.04, 0.05], [0.084, 0.05, 0.02], [0.05, 0.05]], 0.25), // prettier-ignore
      bud = poly(
        [
          [0.05, -0.03],
          [0.09, -0.026, 0.02],
          [0.1185, 0, 0.004],
          [0.09, 0.026, 0.02],
          [0.05, 0.03],
        ],
        0.25,
      );
    s.round(4, () => {
      s.plate(thorn, { y0: 0.07, y1: 0.099, b: 0.005, bl: 0.004, top: S.a, side: S.aD, edge: S.aL, low: S.aD, flag: P, lift: (x, z) => -0.12 * max(0, x - 0.06) - max(0, z - (x - 0.05) * 0.3) * 0.4, cuts: [[0.05, 0, 1, 0.3]] }); // prettier-ignore
      s.push(T().turn('y', PI / 4));
      s.plate(bud, { y0: 0.068, y1: 0.09, b: 0.004, bl: 0.003, top: S.c, side: S.cD, edge: S.cL, low: S.cD });
      s.pop();
    });
    // the stem: two strands wound round each other
    const N = 48;
    for (const q of [0, PI])
      s.tube(
        Array.from({ length: N }, (_, i) => {
          const a = (i / N) * TAU,
            w = a * 3 + q,
            r = 0.081 + cos(w) * 0.0068;
          return [cos(a) * r, 0.099 + sin(w) * 0.0055, -sin(a) * r];
        }),
        0.0092,
        q ? S.b : S.bL,
        7,
        { loop: true, up: [0, 1, 0] },
      );
    hub(s, S.c, S.cL, 0.07, 0.11);
  },
};

const weight = {
  washer(s) {
    s.lathe(
      [
        [0.03, 0.04, S.aD],
        [0.113, 0.04, S.aD],
        [0.12, 0.047, S.a],
        [0.12, 0.059, S.aL],
        [0.114, 0.066, S.a, P],
        [0.092, 0.066, S.aD],
        [0.088, 0.062, S.b],
        [0.07, 0.062, S.b],
        [0.066, 0.066, S.c],
        [0.045, 0.066, S.ink],
        [0.04, 0.06, S.ink],
        [0, 0.06, S.ink],
      ],
      48,
    );
  },
  cog(s) {
    const n = 8,
      o = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      for (const [r, d] of [[0.092, -0.25], [0.122, -0.175], [0.122, 0.175], [0.092, 0.25]]) o.push(pol(r, a + d)); // prettier-ignore
    }
    s.plate(o, { y0: 0.04, y1: 0.066, b: 0.005, bl: 0.004, top: S.a, side: S.aD, edge: S.aL, low: S.aD, flag: P });
    s.lathe([[0.078, 0.06, S.bD], [0.078, 0.068, S.bL], [0.074, 0.071, S.b], [0.05, 0.071, S.ink], [0.045, 0.064, S.ink], [0, 0.064, S.ink]], 36); // prettier-ignore
    s.round(4, () => stud(s, 0.063, 0, 0.07, 0.0075, S.c), PI / 8);
  },
  brick(s) {
    const q = (k, r) => poly([[-k, -k, r], [k, -k, r], [k, k, r], [-k, k, r]]); // prettier-ignore
    s.plate(q(0.1, 0.022), { y0: 0.036, y1: 0.053, b: 0.003, bl: 0.005, top: S.b, side: S.a, edge: S.b, low: S.aD });
    s.plate(q(0.097, 0.02), { y0: 0.05, y1: 0.057, b: 0.001, top: S.b, side: S.b, edge: S.b });
    s.plate(q(0.1, 0.022), {
      y0: 0.056,
      y1: 0.073,
      b: 0.005,
      bl: 0.003,
      top: S.a,
      side: S.a,
      edge: S.aL,
      low: S.b,
      flag: P,
    });
    s.round(4, () => stud(s, 0.108, 0, 0.072, 0.0085, S.c), PI / 4);
    s.lathe([[0.066, 0.07, S.bL], [0.063, 0.077, S.b], [0.045, 0.077, S.ink], [0.04, 0.07, S.ink], [0, 0.07, S.ink]], 32); // prettier-ignore
  },
  feather(s) {
    const line = Array.from({ length: 9 }, (_, i) => pol(0.04 + 0.083 * (i / 8), -0.75 * (i / 8) ** 1.6)),
      o = ccw(ribbon(line, (t) => 0.012 + 0.012 * sin(t * PI * 0.85) - 0.012 * t ** 3)),
      quill = ccw(ribbon(line.slice(1, 8), (t) => 0.0035 * (1 - t * 0.8)));
    s.round(6, () => {
      const roll = (x, z) => (z + 0.3 * x) * 0.2 + 0.004;
      s.plate(o, {
        y0: 0.05,
        y1: 0.058,
        b: 0.0025,
        top: S.a,
        side: S.aD,
        edge: S.aL,
        low: S.aD,
        flag: P,
        lift: roll,
        under: roll,
      });
      s.plate(quill, { y0: 0.054, y1: 0.0605, b: 0.0012, top: S.b, side: S.b, edge: S.bL, lift: roll });
    });
    s.lathe([[0.04, 0.046, S.cD], [0.056, 0.046, S.cD], [0.06, 0.05, S.c], [0.06, 0.062, S.cL], [0.056, 0.066, S.c], [0, 0.066, S.c]], 32); // prettier-ignore
  },
  halo(s) {
    s.lathe([[0.104, 0.044, S.aD], [0.124, 0.044, S.aD], [0.129, 0.05, S.a], [0.129, 0.06, S.aL], [0.122, 0.067, S.a, P], [0.108, 0.067, S.aL], [0.103, 0.06, S.aD], [0.103, 0.044, S.aD]], 56); // prettier-ignore
    s.round(3, () => {
      s.plate(poly([[0.03, -0.016], [0.07, -0.006], [0.108, -0.012], [0.108, 0.012], [0.07, 0.006], [0.03, 0.016]]), { y0: 0.049, y1: 0.061, b: 0.003, top: S.b, side: S.bD, edge: S.bL, low: S.bD }); // prettier-ignore
      stud(s, 0.115, 0, 0.066, 0.0075, S.c);
    });
    s.lathe(
      [
        [0.04, 0.044, S.cD],
        [0.05, 0.046, S.c],
        [0.05, 0.064, S.c],
        [0, 0.066, S.c],
      ],
      28,
    );
  },
  gyro(s) {
    // a fat ball of a wheel, and one broad ring that hangs crooked round it
    s.lathe([[0.03, 0.036, S.bD], [0.062, 0.038, S.bD], [0.084, 0.048, S.b], [0.086, 0.06, S.bL], [0.076, 0.067, S.b], [0, 0.068, S.b]], 36); // prettier-ignore
    s.push(T().move(0, 0.055, 0).turn('x', 0.125));
    s.lathe([[0.096, -0.008, S.aD], [0.118, -0.01, S.aD], [0.126, -0.004, S.a], [0.126, 0.004, S.aL], [0.119, 0.01, S.a, P], [0.098, 0.01, S.aL], [0.093, 0.004, S.aD], [0.093, -0.004, S.aD]], 48); // prettier-ignore
    s.round(4, (i) => stud(s, 0.108, 0, 0.0095, 0.0085, i % 2 ? S.c : S.cream));
    s.pop();
    // the axle it hangs on
    s.round(2, () => {
      s.push(T().move(0.09, 0.055, 0));
      s.box(0.03, 0.014, 0.018, 0.004, { top: S.c, side: S.cD, edge: S.cL });
      s.pop();
    });
  },
};
/** where every tip goes into the weight */
const neck = (s, y = 0.03, r0 = 0.038, r = r0 * 0.88) =>
  s.lathe([[r * 0.6, y, S.bD], [r - 0.003, y, S.bD], [r, y + 0.004, S.b], [r, 0.041, S.bL], [r - 0.003, 0.044, S.b], [0, 0.044, S.b]], 28); // prettier-ignore
const tip = {
  marble(s) {
    neck(s, 0.027, 0.036);
    s.push(T().move(0, 0.0215, 0));
    s.ball(0.0215, 0.0215, 0.0215, S.a, 20, 14);
    s.pop();
    // the ribbon in the glass
    s.push(T().move(0, 0.0215, 0).turn('z', 0.5));
    s.lathe([[0.0212, -0.005, S.c], [0.0222, -0.002, S.c], [0.0222, 0.003, S.c], [0.0212, 0.006, S.c]], 24); // prettier-ignore
    s.pop();
  },
  cone(s) {
    neck(s, 0.031, 0.041);
    s.lathe([[0, 0, S.c], [0.0045, 0.0015, S.cL], [0.011, 0.012, S.a], [0.029, 0.027, S.aL], [0.031, 0.031, S.aD], [0.02, 0.033, S.aD]], 8); // prettier-ignore
  },
  flat(s) {
    neck(s, 0.03, 0.038);
    s.lathe([[0, 0, S.c], [0.031, 0, S.cL], [0.0345, 0.004, S.c], [0.0345, 0.01, S.aD], [0.026, 0.012, S.aD], [0.024, 0.031, S.aD]], 32); // prettier-ignore
    s.round(8, () => {
      s.push(T().move(0.026, 0.02, 0));
      s.box(0.01, 0.018, 0.0095, 0.002, { top: S.a, side: S.a, edge: S.aL, low: S.aD });
      s.pop();
    });
  },
  rubber(s) {
    neck(s, 0.031, 0.036);
    s.lathe([[0, 0.004, S.ink], [0.012, 0.0, S.a], [0.027, 0.0, S.aL], [0.037, 0.007, S.a], [0.04, 0.015, S.a], [0.037, 0.024, S.aD], [0.028, 0.031, S.aD], [0.01, 0.033, S.aD]], 32); // prettier-ignore
    s.round(10, () => {
      s.push(T().move(0.0385, 0.0145, 0));
      s.box(0.007, 0.017, 0.009, 0.002, { top: S.b, side: S.b, edge: S.bL });
      s.pop();
    });
  },
  needle(s) {
    neck(s, 0.032, 0.032);
    s.lathe([[0, 0, S.c], [0.0022, 0.001, S.c], [0.0065, 0.016, S.a], [0.0085, 0.02, S.c], [0.0145, 0.021, S.cL], [0.0145, 0.0255, S.aD], [0.0105, 0.0265, S.a], [0.02, 0.034, S.a]], 12); // prettier-ignore
  },
  spring(s) {
    neck(s, 0.033, 0.038);
    const n = 44;
    s.tube(
      Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1),
          a = t * TAU * 2.6;
        return [cos(a) * (0.017 + t * 0.011), 0.0095 + t * 0.026, -sin(a) * (0.017 + t * 0.011)];
      }),
      0.0042,
      S.a,
      6,
    );
    s.lathe([[0, 0, S.b], [0.016, 0, S.bL], [0.0205, 0.004, S.b], [0.0205, 0.009, S.bL], [0.017, 0.0115, S.b], [0, 0.0115, S.b]], 24); // prettier-ignore
  },
  wheel(s) {
    neck(s, 0.033, 0.038);
    for (const e of [-1, 1]) {
      s.push(T().move(0, 0.0235, e * 0.0155));
      s.box(0.018, 0.026, 0.006, 0.002, { top: S.a, side: S.a, edge: S.aL, low: S.aD });
      s.pop();
    }
    s.push(
      T()
        .move(0, 0.021, 0)
        .turn('x', PI / 2),
    );
    s.lathe([[0, -0.009, S.b], [0.012, -0.009, S.b], [0.013, -0.0105, S.c], [0.018, -0.0105, S.c], [0.021, -0.006, S.c], [0.021, 0.006, S.c], [0.018, 0.0105, S.c], [0.013, 0.0105, S.b], [0.012, 0.009, S.b], [0, 0.009, S.b]], 24); // prettier-ignore
    s.lathe(
      [
        [0, -0.021, S.cream],
        [0.005, -0.021, S.cream],
        [0.005, 0.021, S.cream],
        [0, 0.021, S.cream],
      ],
      10,
    );
    s.pop();
  },
};

const grip = (s, y0, y1, r = 0.017) => {
  const n = 5,
    h = (y1 - y0) / n;
  for (let i = 0; i < n; i++)
    s.lathe([[0, y0 + i * h, S.aD], [r * 0.86, y0 + i * h, S.aL], [r, y0 + (i + 0.25) * h, i % 2 ? S.b : S.a], [r, y0 + (i + 0.75) * h, i % 2 ? S.bD : S.aD], [r * 0.86, y0 + (i + 1) * h, S.aL], [0, y0 + (i + 1) * h, S.a]], 14); // prettier-ignore
};
const cord = {
  // a wooden peg and a loop of string
  string(s) {
    s.push(
      T()
        .move(0, 0.078, 0)
        .turn('z', PI / 2),
    );
    s.lathe([[0, -0.066, S.aL], [0.013, -0.064, S.a], [0.019, -0.056, S.a], [0.0185, -0.022, S.cL], [0.013, -0.016, S.c], [0.013, 0.016, S.cL], [0.0185, 0.022, S.a], [0.019, 0.056, S.aL], [0.013, 0.064, S.aL], [0, 0.066, S.a]], 18); // prettier-ignore
    s.pop();
    const line = [[0, 0.07, 0.008], [-0.006, 0.045, 0.008], [-0.045, 0.02, 0.006], [-0.055, -0.03, 0], [-0.015, -0.062, -0.004], [0.04, -0.045, 0], [0.045, 0.0, 0.008], [0.0, 0.018, 0.013], [-0.022, -0.018, 0.012], [0.004, -0.05, 0.012], [0.03, -0.088, 0.006], [0.01, -0.115, 0]]; // prettier-ignore
    s.tube(smooth(line, 5), 0.0058, S.b, 7);
    s.push(T().move(0.01, -0.12, 0));
    s.ball(0.013, 0.013, 0.013, S.a, 14, 10);
    s.pop();
  },
  // a toothed strap with a ring to pull
  zip(s) {
    s.push(T().turn('x', PI / 2));
    s.plate(poly([[-0.016, -0.12, 0.012], [0.016, -0.12, 0.012], [0.016, 0.052], [-0.016, 0.052]]), { y0: -0.004, y1: 0.005, b: 0.002, bl: 0.002, top: S.a, side: S.aD, edge: S.aL }); // prettier-ignore
    for (let i = 0; i < 10; i++)
      for (const e of [-1, 1]) {
        s.push(T().move(e * 0.017, 0.001, 0.102 - i * 0.0155));
        s.box(0.014, 0.01, 0.0085, 0.002, { top: S.b, side: S.bD, edge: S.bL });
        s.pop();
      }
    s.plate(poly([[-0.025, 0.04, 0.006], [0.025, 0.04, 0.006], [0.02, 0.068, 0.006], [-0.02, 0.068, 0.006]]), { y0: -0.009, y1: 0.011, b: 0.003, bl: 0.003, top: S.c, side: S.cD, edge: S.cL }); // prettier-ignore
    s.push(T().move(0, 0.001, -0.096));
    s.lathe([[0.02, -0.006, S.bD], [0.033, -0.006, S.bD], [0.037, -0.002, S.b], [0.037, 0.003, S.bL], [0.033, 0.007, S.b], [0.02, 0.007, S.bL], [0.017, 0.003, S.bD], [0.017, -0.003, S.bD], [0.02, -0.006, S.bD]], 28); // prettier-ignore
    s.pop();
    s.pop();
  },
  // fat links and a grip
  chain(s) {
    s.push(
      T()
        .move(0, 0.085, 0)
        .turn('z', PI / 2)
        .move(0, -0.055, 0),
    );
    grip(s, 0, 0.11);
    s.pop();
    const link = (y, turned, slot) => {
      s.push(
        T()
          .move(0, y, 0)
          .turn('y', turned ? 1.15 : -0.35),
      );
      const n = 18,
        p = Array.from({ length: n }, (_, i) => {
          const a = (i / n) * TAU;
          return [cos(a) * 0.0165, sin(a) * 0.017 + Math.sign(sin(a)) * 0.0085, 0];
        });
      s.tube(p, 0.0068, slot, 6, { loop: true, up: [0, 0, 1], half: true });
      s.pop();
    };
    for (let i = 0; i < 6; i++) link(0.047 - i * 0.034, i % 2, i % 2 ? S.b : S.a);
  },
  // a little box with a handle to wind
  crank(s) {
    s.push(T().turn('x', PI / 2));
    s.plate(poly([[-0.05, -0.07, 0.016], [0.05, -0.07, 0.016], [0.05, 0.05, 0.03], [-0.05, 0.05, 0.03]]), { y0: -0.024, y1: 0.022, b: 0.006, bl: 0.005, top: S.a, side: S.aD, edge: S.aL, low: S.aD }); // prettier-ignore
    s.push(T().move(0, 0.022, 0.0));
    s.lathe(
      [
        [0.034, 0, S.c],
        [0.034, 0.005, S.cL],
        [0.031, 0.008, S.c],
        [0.014, 0.008, S.ink],
        [0.012, 0.02, S.ink],
        [0, 0.02, S.ink],
      ],
      28,
    );
    s.push(T().move(0, 0.017, 0).turn('y', 0.6));
    s.plate(poly([[-0.013, -0.013, 0.01], [0.072, -0.01, 0.008], [0.072, 0.01, 0.008], [-0.013, 0.013, 0.01]]), { y0: 0, y1: 0.01, b: 0.0025, bl: 0.002, top: S.b, side: S.bD, edge: S.bL }); // prettier-ignore
    s.push(T().move(0.062, 0.008, 0));
    s.lathe(
      [
        [0.009, 0, S.aD],
        [0.009, 0.008, S.a],
        [0.014, 0.013, S.a],
        [0.014, 0.028, S.aL],
        [0.009, 0.034, S.a],
        [0, 0.035, S.a],
      ],
      16,
    );
    s.pop();
    s.pop();
    s.pop();
    s.pop();
    s.push(T().move(0, -0.088, 0));
    s.box(0.03, 0.036, 0.02, 0.003, { top: S.ink, side: S.ink, edge: S.ink });
    s.pop();
    s.push(T().move(0, -0.112, 0));
    s.box(0.05, 0.02, 0.014, 0.004, { top: S.c, side: S.c, edge: S.cL, low: S.cD });
    s.pop();
  },
};
export const GEAR = { crown, weight, tip, cord };
/** into how many equal turns each part falls, and how many strokes a crown draws at speed */
export const TURNS = { trio: 3, petal: 5, ring: 4, saw: 10, hook: 4, hammer: 2, wing: 2, bramble: 4 };
export const STROKES = { trio: 3, petal: 5, ring: 2, saw: 5, hook: 4, hammer: 2, wing: 2, bramble: 4 };
