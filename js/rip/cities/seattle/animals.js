// Who else is on the trail: the otter that naps in the kelp, a seal on the logs, a heron that waits, banana slugs, and far out the fins of three orcas.
// Drawn here, moved by life.js.
import { whole, lump, soft, patch } from '../kit/pets.js';
import { HUE, tone } from '../kit/draw.js';
const { sin, cos, PI } = Math,
  INK = '#2b2547',
  WHISK = (out, x, y, z, s, l = 0.11) => { for (const a of [-0.035, 0, 0.035]) out.rod([s * x, y + a * 0.4, z], [s * (x + l), y + a, z + 0.01], 0.0035, { m: 'thin', c: '#fff3e2', s: null, seg: 3, open: 1 }); }; // prettier-ignore
/** on its back, head to -z, feet to +z, its belly up. The water is at 0. Paws are pieces of their own */
export function otter(out) {
  const C1 = '#7d5148',
    C2 = '#e2c0a0',
    B = lump([0, 0.03, 0.1], [0.23, 0.15, 0.5], 0.95),
    H = lump([0, 0.17, -0.5], [0.165, 0.15, 0.155], 0.95);
  whole(out, B, C1, 16, 12);
  whole(out, lump([0, 0.085, 0.08], [0.165, 0.115, 0.38]), '#a87460', 14, 10);
  soft(out, [[0, 0.1, -0.2], [0, 0.14, -0.36], [0, 0.16, -0.48]], [0.16, 0.13], C1, 12, 8); // prettier-ignore
  whole(out, H, C2, 18, 12);
  // its muzzle looks up and at its toes
  whole(out, lump([0, 0.255, -0.425], [0.082, 0.055, 0.075]), '#fff1d6', 13, 9);
  out.ball([0, 0.3, -0.45], 0.027, { m: 'prop', c: INK, s: null, seg: 9, rings: 6 });
  for (const s of [-1, 1]) {
    // asleep: two bows, turned like a smile
    soft(out, [-1, -0.5, 0, 0.5, 1].map((t) => [s * 0.082 + t * 0.03, 0.3 - Math.abs(s * 0.082 + t * 0.03) * 0.42, -0.5 + 0.014 * (1 - t * t)]), [0.0065, 0.0065], INK, 5, 9); // prettier-ignore
    patch(out, H, s * 0.75, 0.95, 0.16, 0.11, '#f0a58c', 0.004);
    whole(out, lump([s * 0.145, 0.16, -0.565], [0.03, 0.03, 0.022]), C1, 8, 6);
    WHISK(out, 0.065, 0.26, -0.42, s, 0.1);
    // feet
    soft(out, [[s * 0.1, 0.08, 0.5], [s * 0.13, 0.14, 0.62], [s * 0.15, 0.25, 0.68]], [0.06, 0.05], tone(C1, -0.2), 9, 8); // prettier-ignore
  }
  soft(
    out,
    [-1, -0.5, 0, 0.5, 1].map((t) => [t * 0.035, 0.287 - 0.012 * t * t, -0.385 + 0.014 * t * t]),
    [0.005, 0.005],
    '#8a3a48',
    5,
    9,
  );
  soft(
    out,
    [
      [0, 0.0, 0.55],
      [0, 0.0, 0.8],
      [0.06, 0.03, 1.0],
    ],
    [0.07, 0.03],
    tone(C1, -0.12),
    9,
    8,
  );
}
/** what it holds on its belly: a paw each, and a shell */
export function paw(out, s) {
  soft(out, [[s * 0.16, 0.12, -0.18], [s * 0.15, 0.22, -0.1], [s * 0.06, 0.25, -0.05]], [0.05, 0.042], '#6d443f', 9, 8); // prettier-ignore
}
export function shell(out) {
  out.lathe([0, 0.235, -0.04], [[0, 0], [0.06, 0.012], [0.085, 0.035], [0.07, 0.06], [0, 0.075]], { m: 'wall', c: '#f0a58c', s: null, seg: 11 }); // prettier-ignore
  for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; out.rod([0, 0.313, -0.07], [sin(a) * 0.07, 0.29, -0.07 + cos(a) * 0.075], 0.005, { m: 'thin', c: '#fff1d6', s: null, seg: 3, open: 1 }); } // prettier-ignore
}
/** ribbons of kelp that lie on the water, and bulbs */
export function kelp(out) {
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.5 + 0.75 * ((i * 0.618) % 1),
      L = Array.from({ length: 7 }, (_, k) => [cos(a) * r + sin(a) * (k - 3) * 0.24 + 0.09 * sin(k * 1.3 + i), 0.012 + 0.006 * (i % 3), sin(a) * r - cos(a) * (k - 3) * 0.24 + 0.09 * cos(k * 1.1 + i)]), // prettier-ignore
      c = ['#8a7a3a', '#6d6a34', '#a5903e'][i % 3];
    for (let k = 0; k < 6; k++) { const [p, q] = [L[k], L[k + 1]], w = 0.07 * sin(((k + 0.5) / 6) * PI) + 0.02, l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = [(-(q[2] - p[2]) / l) * w, ((q[0] - p[0]) / l) * w]; out.poly([[p[0] + n[0], p[1], p[2] + n[1]], [q[0] + n[0], q[1], q[2] + n[1]], [q[0] - n[0], q[1], q[2] - n[1]], [p[0] - n[0], p[1], p[2] - n[1]]], { m: 'wall', c, s: null, two: 1 }); } // prettier-ignore
    if (i % 3 === 0) out.ball(L[0], 0.06, { m: 'wall', c: '#b9a24a', s: null, seg: 8, rings: 6 });
  }
}
/** a harbour seal, lying like a banana, head and tail up. Looks to +z */
export function seal(out) {
  const c = '#b9b0b8',
    P = [[0, 0.34, 0.62], [0, 0.24, 0.42], [0, 0.19, 0.1], [0, 0.17, -0.25], [0, 0.2, -0.55], [0, 0.33, -0.8]]; // prettier-ignore
  const R = [0.14, 0.2, 0.245, 0.22, 0.13, 0.05];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 12; j++) {
      const q = (k, a) => [P[k][0] + sin(a) * R[k] * 1.08, P[k][1] + cos(a) * R[k], P[k][2]], [a, b] = [(j / 12) * 2 * PI, ((j + 1) / 12) * 2 * PI], m = (a + b) / 2; // prettier-ignore
      out.poly([q(i, a), q(i, b), q(i + 1, b), q(i + 1, a)], {
        m: 'wall',
        c: cos(m) < -0.3 ? '#e6dfe2' : (i * 5 + j * 3) % 7 === 0 ? '#8d8494' : c,
        s: null,
      });
    }
  const H = lump([0, 0.42, 0.68], [0.145, 0.135, 0.15], 0.95);
  whole(out, H, c, 16, 11), whole(out, lump([0, 0.39, 0.8], [0.08, 0.055, 0.06]), '#f0e8e6', 12, 8);
  out.ball([0, 0.425, 0.86], 0.024, { m: 'prop', c: INK, s: null, seg: 9, rings: 6 });
  for (const s of [-1, 1]) {
    patch(out, H, s * 0.55, 1.36, 0.17, 0.23, INK, 0.005), patch(out, H, s * 0.55 - 0.05, 1.24, 0.055, 0.08, '#ffffff', 0.009), patch(out, H, s * 0.92, 1.8, 0.17, 0.1, '#e8a0a0', 0.003); // prettier-ignore
    WHISK(out, 0.06, 0.39, 0.84, s);
    out.poly(
      [
        [s * 0.2, 0.16, 0.36],
        [s * 0.4, 0.05, 0.3],
        [s * 0.42, 0.05, 0.16],
        [s * 0.22, 0.14, 0.18],
      ],
      { m: 'wall', c: '#8d8494', s: null, two: 1 },
    );
    out.poly(
      [
        [0, 0.32, -0.76],
        [s * 0.16, 0.46, -0.98],
        [s * 0.05, 0.42, -1.0],
      ],
      { m: 'wall', c: '#8d8494', s: null, two: 1 },
    );
  }
  soft(
    out,
    [-1, -0.5, 0, 0.5, 1].map((t) => [t * 0.05, 0.368 + 0.014 * t * t, 0.855 - 0.02 * t * t]),
    [0.005, 0.005],
    '#8a3a48',
    5,
    9,
  );
}
/** a great blue heron, 1.25 m high, standing in the shallows, looking to +z. Its neck and head are a piece of their own */
export function heron(out) {
  const c = '#8fa6c4';
  whole(out, lump([0, 0.74, -0.04], [0.12, 0.13, 0.25]), c, 14, 10);
  for (const s of [-1, 1]) {
    whole(out, lump([s * 0.095, 0.75, -0.1], [0.04, 0.1, 0.24]), tone(c, -0.22), 9, 8);
    out.rod([s * 0.05, 0, 0.0], [s * 0.05, 0.36, -0.03], 0.011, { m: 'prop', c: '#c98a5c', s: null, seg: 5 }), out.rod([s * 0.05, 0.36, -0.03], [s * 0.05, 0.66, 0.0], 0.014, { m: 'prop', c: '#c98a5c', s: null, seg: 5 }); // prettier-ignore
    for (let i = 0; i < 3; i++)
      out.rod([s * 0.05, 0.01, 0], [s * 0.05 + (i - 1) * 0.05, 0.006, 0.09], 0.007, {
        m: 'prop',
        c: '#c98a5c',
        s: null,
        seg: 4,
      });
  }
  for (let i = -2; i <= 2; i++) out.poly([[i * 0.022 - 0.018, 0.74, -0.24], [i * 0.022 + 0.018, 0.74, -0.24], [i * 0.03, 0.6, -0.42]], { m: 'wall', c: i % 2 ? '#4f6488' : '#5f769c', s: null, two: 1 }); // prettier-ignore
}
/** from its shoulders up, at y 0.8 */
export function heronNeck(out) {
  soft(out, [[0, 0, 0.12], [0, 0.1, 0.2], [0, 0.22, 0.14], [0, 0.33, 0.08], [0, 0.43, 0.12]], [0.06, 0.036], '#d3dbe8', 10, 14); // prettier-ignore
  const H = lump([0, 0.455, 0.15], [0.043, 0.045, 0.07]);
  whole(out, H, '#fffaf0', 12, 8);
  for (const s of [-1, 1]) patch(out, H, s * 0.85, 1.3, 0.2, 0.22, INK, 0.004), patch(out, H, s * 0.85 - 0.06, 1.2, 0.07, 0.08, '#ffffff', 0.007), soft(out, [[s * 0.025, 0.485, 0.17], [s * 0.034, 0.488, 0.09], [s * 0.02, 0.48, -0.06]], [0.014, 0.004], '#33406a', 6, 8); // prettier-ignore
  out.rod([0, 0.45, 0.2], [0, 0.44, 0.4], 0.017, { m: 'prop', c: '#ffc24a', s: null, seg: 6, r2: 0.003 });
}
/** a banana slug as long as a hand and a half, looking to +z */
export function slug(out) {
  const c = '#ffd23e',
    S = 1.5;
  soft(out, [[0, 0.012, -0.12 * S], [0, 0.022, -0.05 * S], [0, 0.026, 0.02 * S], [0, 0.024, 0.08 * S], [0, 0.04, 0.115 * S]], [0.03, 0.017], c, 9, 12); // prettier-ignore
  whole(out, lump([0, 0.04, 0.03 * S], [0.026, 0.02, 0.05]), '#f2b63a', 10, 7);
  for (const [x, z, r] of [[0.02, -0.06, 0.009], [-0.018, -0.1, 0.008], [0.008, -0.12, 0.006]]) out.ball([x, 0.045 - Math.abs(x) * 0.6, z], r, { m: 'wall', c: '#8a5a3c', s: null, seg: 6, rings: 4 }); // prettier-ignore
  for (const s of [-1, 1]) out.rod([s * 0.008, 0.055, 0.17], [s * 0.022, 0.1, 0.19], 0.004, { m: 'prop', c, s: null, seg: 5 }), out.ball([s * 0.022, 0.102, 0.19], 0.009, { m: 'prop', c: INK, s: null, seg: 7, rings: 5 }); // prettier-ignore
}
/** the back and the fin of an orca at the surface, 7 m long, going to +x */
export function fin(out, k = 1) {
  const n = 8,
    c = '#24304f',
    y = (t) => 0.75 * sin(PI * t) ** 0.8,
    p = (t, s) => [-2.6 + 5.2 * t, s ? -0.15 : y(t), s * 0.8 * sin(PI * t)];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [a, b] = [i / n, (i + 1) / n], P = [p(a, 0), p(a, s), p(b, s), p(b, 0)]; out.poly(P, { m: 'glow', c: s > 0 ? c : tone(c, 0.12), s: null, two: 1 }); } // prettier-ignore
  out.poly(
    [
      [-0.75, 0.68, 0],
      [0.45, 0.7, 0],
      [-0.2, 1.7 * k, 0],
      [-0.62, 2.35 * k, 0],
      [-0.62, 1.4 * k, 0],
    ],
    { m: 'glow', c, s: null, two: 1 },
  );
  for (const s of [-1, 1]) out.poly([[1.5, 0.42, s * 0.34], [1.95, 0.3, s * 0.32], [1.7, 0.14, s * 0.5], [1.3, 0.24, s * 0.52]], { m: 'glow', c: '#ffffff', s: null, two: 1 }), out.poly([[-1.2, 0.5, s * 0.25], [-0.75, 0.62, s * 0.2], [-0.9, 0.35, s * 0.52], [-1.4, 0.3, s * 0.45]], { m: 'glow', c: '#aebdd4', s: null, two: 1 }); // prettier-ignore
}
/** a ferry, 100 m long, white over green, the same at both ends. It goes to +x. Flat, for far off */
export function ferry(out) {
  const g = (P, c, z = 0) => out.poly(P.map(([x, y]) => [x, y, z]), { m: 'glow', c, s: null, two: 1 }), // prettier-ignore
    R = (x0, y0, x1, y1, c, z) => g([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, z); // prettier-ignore
  g([[-50, 3.4], [-46, 0], [46, 0], [50, 3.4], [49, 7.6], [-49, 7.6]], '#fffaf0'), g([[-48.4, 1.7], [-46, 0], [46, 0], [48.4, 1.7]], '#2f6b5e', 0.1), R(-47.6, 5.4, 47.6, 6.1, '#2f8a6c', 0.1); // prettier-ignore
  R(-43, 2.5, 43, 4.6, '#33425f', 0.15); // the open deck with the cars
  for (let i = 0; i < 15; i++)
    R(-41 + i * 5.7, 2.5, -37.6 + i * 5.7, 3.7, ['#e8452c', '#ffd56b', '#8fc7d6', '#fff1d6', '#5f8a6c'][i % 5], 0.2);
  R(-39, 7.6, 39, 11, '#f4eee6'),
    R(-37, 8.6, 37, 10, '#6d86a6', 0.1),
    R(-30, 11, 30, 13.6, '#fffaf0'),
    R(-28, 11.8, 28, 13, '#7f97b4', 0.1);
  for (const s of [-1, 1]) R(s * 31 - 4, 11, s * 31 + 4, 16.4, '#fffaf0', 0.2), R(s * 31 - 3.4, 13.8, s * 31 + 3.4, 15.4, '#5f7a9c', 0.3), R(s * 31 - 4.4, 16.4, s * 31 + 4.4, 17, '#2f8a6c', 0.2); // prettier-ignore
  R(-4, 13.6, 4, 21, '#fffaf0', 0.1),
    R(-4, 18.6, 4, 21, '#2f8a6c', 0.2),
    R(-14, 13.6, -13.4, 24, '#cfd6e0'),
    R(13.4, 13.6, 14, 24, '#cfd6e0');
}
/** the white that a ferry pushes before it and draws behind it */
export function wake(out) {
  const g = (P, c) =>
    out.poly(
      P.map(([x, z]) => [x, 0.3, z]),
      { m: 'glow', c, s: null, two: 1 },
    );
  g(
    [
      [-50, -3],
      [-50, 3],
      [-150, 9],
      [-150, 6.5],
      [-88, 1],
      [-150, -5],
      [-150, -8],
    ],
    '#d9e9ea',
  ),
    g(
      [
        [52, 0],
        [40, 7],
        [-30, 13],
        [36, 4.4],
      ],
      '#f4fbf8',
    );
}
export { HUE, cos };
