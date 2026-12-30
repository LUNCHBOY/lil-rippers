// What somebody has painted on this beach, large: the forest under the water on the shed, the long swell on the wall under the car park, and what
// the boards show on their backs, to whoever is on the way home.
import { word, fill, oval, poly, line, smooth } from '../kit/signs.js';
import { flat, disc } from '../kit/draw.js';
import { WALL } from './plan.js';
const { PI, sin, cos, exp, max } = Math,
  CREAM = '#fff6e4',
  NIGHT = '#22305f',
  range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** pictures for the sheet of signs.js */
export const PICTURES = {
  // the eastern wall of the shed: kelp as tall as the shed itself, and a sea lion that has all day
  kelp: { w: 7.56, h: 2.84, k: 120, draw(x, W, H) {
    const u = H / 10, // the picture is ten high and about 26.6 wide
      at = (P) => P.map(([a, b]) => [a * u, b * u]);
    fill(x, W, H, '#2f86a0');
    // light that comes down in three broad shafts
    for (const [a, w, l, c] of [[3.2, 3.6, 10, '#3d9aac'], [12.4, 5.2, 10, '#3d9aac'], [13.4, 2.6, 8.6, '#56b0b8'], [21.6, 2.8, 9.2, '#3d9aac']]) poly(x, at([[a, 0], [a + w, 0], [a + w - 2.4, l], [a - 3.4, l]]), c);
    // the ground, and stones in it
    poly(x, at([[0, 9.3], ...range(28, (i) => [i, 9.05 + 0.28 * sin(i * 0.7)]), [28, 10], [0, 10]]), '#246b88');
    const kelp = (a, h, s, c, c2, big = 1) => {
      const p = (t) => [a + 0.55 * sin(t * 4 + s) * t + 0.6 * t, 9.6 - h * t], N = Math.round(h * 1.35);
      for (let i = 1; i < N; i++) {
        const t = i / N, [m, n] = p(t), d = i % 2 ? 1 : -1, l = big * (1.5 - 0.5 * t) * (0.85 + 0.25 * sin(i * 2.7 + s));
        poly(x, at(smooth([[m, n], [m + d * l * 0.45, n - 0.5 * big], [m + d * l, n - 0.42], [m + d * l * 0.55, n + 0.04]], 5)), i % 3 ? c : c2);
        oval(x, (m + d * 0.16) * u, (n - 0.08) * u, 0.13 * u, 0.17 * u, c2);
      }
      line(x, at(range(22, (i) => p(i / 21))), c, 0.17 * u);
    };
    kelp(1.0, 7.2, 1, '#2b7a72', '#2b7a72', 0.9), kelp(17.6, 6.2, 3, '#2b7a72', '#2b7a72', 0.9);
    kelp(2.9, 10.4, 0, '#8d8a34', '#c2a83c', 1.15), kelp(20.6, 10.4, 2, '#8d8a34', '#c2a83c', 1.15), kelp(24.4, 8.4, 4.4, '#a1923a', '#d2b84a');
    // the sea lion, on its way up to look at whoever is looking
    const L = (P) => at(P.map(([a, b]) => [5.0 + a * 1.28, 0.7 + b * 1.42]));
    poly(x, L(smooth([[7.9, 3.7], [8.7, 3.5], [9.6, 3.62], [9.2, 4.0], [9.5, 4.6], [8.8, 4.75], [8.0, 4.4]])), '#3a2f52');
    poly(x, L(smooth([[1.0, 1.72], [1.4, 1.2], [2.05, 0.95], [2.8, 1.25], [4.2, 1.55], [5.9, 2.2], [7.3, 3.15], [8.3, 3.85], [8.1, 4.4], [6.6, 4.1], [5.0, 3.75], [3.7, 3.25], [2.8, 2.6], [2.0, 2.25], [1.25, 2.1]])), '#4a3c66');
    poly(x, L(smooth([[2.2, 2.3], [3.0, 2.45], [4.2, 3.05], [5.6, 3.5], [7.0, 4.0], [6.6, 4.1], [5.0, 3.75], [3.7, 3.25], [2.8, 2.6]])), '#77608c');
    poly(x, L(smooth([[4.3, 2.75], [4.95, 3.1], [4.5, 3.9], [3.7, 4.75], [3.1, 4.8], [3.4, 4.0]])), '#33294a');
    const [e, f] = L([[1.95, 1.5]])[0];
    oval(x, e, f, 0.24 * u, 0.25 * u, '#1d1836'), oval(x, e - 0.07 * u, f - 0.08 * u, 0.08 * u, 0.08 * u, CREAM);
    oval(x, ...L([[1.06, 1.68]])[0], 0.17 * u, 0.13 * u, '#1d1836');
    line(x, L([[1.12, 1.88], [1.45, 1.95], [1.8, 1.86]]), '#1d1836', 0.07 * u);
    for (const d of [0, 0.16]) line(x, L([[1.4, 1.74 + d * 0.5], [0.95, 2.05 + d], [0.62, 2.12 + d * 1.6]]), '#c9b8d8', 0.045 * u);
    // its breath, and three orange fish that do not mind
    for (const [a, b, r] of [[5.6, 1.9, 0.26], [5.1, 1.1, 0.19], [5.75, 0.55, 0.14]]) oval(x, a * u, b * u, r * u, r * u, '#bfe6de');
    for (const [a, b, s] of [[16.6, 7.5, 1], [18.5, 6.6, 0.72], [19.3, 8.1, 0.8]]) {
      const q = (P) => at(P.map(([m, n]) => [a + m * s, b + n * s]));
      poly(x, q(smooth([[0.7, 0], [1.6, -0.62], [1.35, 0], [1.6, 0.62]])), '#f07a34'), poly(x, q(smooth([[-1.0, 0.05], [-0.35, -0.68], [0.5, -0.45], [0.95, 0], [0.5, 0.42], [-0.35, 0.62]])), '#ff9a3c');
      oval(x, (a - 0.5 * s) * u, (b - 0.12 * s) * u, 0.12 * s * u, 0.13 * s * u, NIGHT);
    }
  } },
  // the back of the hut's name
  noon: { w: 4.0, h: 0.74, k: 170, draw(x, W, H) {
    fill(x, W, H, NIGHT);
    oval(x, W * 0.11, H * 0.5, H * 0.34, H * 0.34, '#ffd56b'), oval(x, W * 0.133, H * 0.42, H * 0.29, H * 0.29, NIGHT);
    for (const [a, b, r] of [[0.22, 0.24, 0.05], [0.265, 0.72, 0.035], [0.9, 0.3, 0.055], [0.945, 0.7, 0.035]]) oval(x, W * a, H * b, H * r, H * r, CREAM);
    word(x, 'Back at noon', W * 0.56, H * 0.52, H * 0.6, CREAM, { max: W * 0.56 });
  } },
  // the back of the name of the beach: what one reads on the way up to the cars
  bye: { w: 3.65, h: 1.17, k: 170, draw(x, W, H) {
    fill(x, W, H, '#f28a55');
    poly(x, [[0, 0], [W, 0], [W, H * 0.3], ...range(9, (i) => [W * (1 - i / 8), H * (0.3 + 0.03 * sin(i * 1.7))])], '#e5636a');
    oval(x, W * 0.5, H * 0.8, H * 0.5, H * 0.5, '#ffd56b');
    for (const [y, c] of [[0.79, '#c9466a'], [0.88, '#8f3a6c']]) poly(x, [[0, H], [0, H * y], ...range(25, (i) => [(W * i) / 24, H * (y + 0.02 * sin(i * 1.3 + y * 30))]), [W, H]], c);
    word(x, 'See you tomorrow', W * 0.5, H * 0.5, H * 0.34, CREAM, { max: W * 0.86, side: '#a8323a', fat: 0.04 });
  } },
  // the back of the stall: the best kite of all, not for sale
  kite: { w: 2.52, h: 1.72, k: 150, draw(x, W, H) {
    fill(x, W, H, '#7cc4d4');
    for (const [a, b, r] of [[0.16, 0.8, 0.2], [0.3, 0.86, 0.16], [0.03, 0.9, 0.16]]) oval(x, W * a, H * b, W * r * 0.8, H * r * 0.62, '#d9f0ee');
    const O = [W * 0.6, H * 0.36], P = [[0.05, -0.33], [0.24, -0.02], [-0.12, 0.42], [-0.22, -0.12]].map(([a, b]) => [O[0] + a * H, O[1] + b * H]);
    ['#e8452c', '#ffd23e', '#1f8f9f', '#f0608f'].forEach((c, i) => poly(x, [O, P[i], P[(i + 1) % 4]], c));
    line(x, [P[0], O, P[2]], CREAM, H * 0.014), line(x, [P[1], O, P[3]], CREAM, H * 0.014);
    const T = range(30, (i) => { const t = i / 29; return [P[2][0] - t * W * 0.33, P[2][1] + H * (0.02 + 0.1 * t + 0.07 * sin(t * 11))]; });
    line(x, T, CREAM, H * 0.012);
    for (const i of [7, 15, 23]) { const [a, b] = T[i]; for (const s of [-1, 1]) poly(x, [[a, b], [a + s * H * 0.075, b - H * 0.05], [a + s * H * 0.075, b + H * 0.05]], ['#e8452c', '#ffd23e', '#f0608f'][(i / 8) | 0]); }
  } },
  // the wall of the bus stop
  bus: { w: 1.86, h: 1.2, k: 190, draw(x, W, H) {
    fill(x, W, H, '#ffd891');
    oval(x, W * 0.76, H * 0.36, H * 0.2, H * 0.2, '#ff8f5e');
    poly(x, [[0, H * 0.62], ...range(20, (i) => [(W * i) / 19, H * (0.6 - 0.13 * max(0, sin(i * 0.33 + 0.5)))]), [W, H * 0.7], [0, H * 0.7]], '#8f9a56');
    poly(x, [[0, H * 0.68], [W, H * 0.68], [W, H * 0.8], [0, H * 0.8]], '#6b6480');
    const q = (P) => P.map(([a, b]) => [W * 0.36 + a * H, H * 0.52 + b * H]);
    poly(x, q(smooth([[-0.42, -0.16], [-0.36, -0.22], [0.36, -0.22], [0.43, -0.1], [0.45, 0.17], [0.38, 0.2], [-0.38, 0.2], [-0.43, 0.15]], 5)), '#1f8f9f');
    poly(x, q([[-0.43, 0.03], [0.44, 0.03], [0.45, 0.1], [-0.43, 0.1]]), CREAM);
    for (let i = 0; i < 4; i++) poly(x, q(smooth([[-0.36 + i * 0.19, -0.15], [-0.21 + i * 0.19, -0.15], [-0.21 + i * 0.19, -0.02], [-0.36 + i * 0.19, -0.02]], 3)), '#d9f0ee');
    for (const s of [-0.24, 0.26]) oval(x, ...q([[s, 0.2]])[0], H * 0.085, H * 0.085, '#3f3548'), oval(x, ...q([[s, 0.2]])[0], H * 0.04, H * 0.04, CREAM);
    word(x, 'It comes when it comes', W * 0.5, H * 0.9, H * 0.11, '#8f3a3a', { max: W * 0.9 });
  } },
}; // prettier-ignore
/** a pelican that glides to the right, w wide from wing to wing, its breast at x, y */
function pelican(q, x, y, w, z) {
  const f = (P, c, d) => flat(q, P.map(([a, b]) => [x + a * w, y + b * w]), z + d, c); // prettier-ignore
  f(smooth([[-0.02, 0.05], [0.06, 0.12], [-0.12, 0.36], [-0.42, 0.52], [-0.5, 0.48], [-0.3, 0.28]], 4), '#4a4a7c', 0);
  f(smooth([[-0.32, 0.02], [-0.1, 0.1], [0.12, 0.08], [0.2, 0.0], [0.05, -0.07], [-0.16, -0.05]], 4), '#6a6394', 0.005);
  f(smooth([[0.08, 0.06], [0.16, 0.12], [0.25, 0.1], [0.26, 0.04], [0.16, 0.0]], 4), CREAM, 0.01);
  f([[0.24, 0.03], [0.5, -0.04], [0.26, 0.085]], '#ffb347', 0.015);
  f(smooth([[-0.1, 0.05], [0.04, 0.08], [0.1, 0.3], [0.02, 0.56], [-0.05, 0.6], [-0.06, 0.32]], 4), '#4a4a7c', 0.02);
}
/** where the posts of a wall from x0 to x1 stand */
export const postsOf = (x0, x1, pitch = 5.4) => { const n = max(1, Math.round((x1 - x0) / pitch)); return range(n + 1, (i) => x0 + ((x1 - x0) * i) / n); }; // prettier-ignore
/** the wall east of the steps as the beach sees it, in the numbers of the car park: one long swell all along it, that breaks once, and pelicans before it */
export function swell(out, x0, x1) {
  const posts = postsOf(x0, x1),
    near = 50,
    TIP = posts[3] + 2.55, // it breaks in the middle between two posts
    crest = (x) => 0.92 + 0.13 * sin(x * 0.55 + 0.4) + 0.62 * exp(-(((x - TIP) / 1.9) ** 2)) + 0.4 * exp(-(((x - x1 + 14) / 6) ** 2)),
    mid = (x) => 0.62 + 0.09 * sin(x * 0.8 + 2),
    low = (x) => 0.3 + 0.07 * sin(x * 1.15);
  out.in(0, 0, WALL - 0.02, PI, (q) => {
    // strips that go on over the posts, which stand out by six centimetres
    const strip = (a, b, d) => {
      const cuts = [...new Set([...posts.flatMap((p) => [p - 0.17, p + 0.17]), ...range(Math.round((b - a) / 0.42), (i) => a + i * 0.42).filter((x) => x < near || Math.round(x / 0.42) % 4 === 0), b])].filter((x) => x >= a && x <= b).sort((m, n) => m - n); // prettier-ignore
      for (let i = 0; i < cuts.length - 1; i++) {
        const [u, v] = [cuts[i], cuts[i + 1]],
          z = d + (posts.some((p) => u > p - 0.18 && v < p + 0.18) ? 0.06 : 0);
        if (v - u < 0.004) continue;
        [[0.02, low, '#235f8c'], [low, mid, '#2f86a8'], [mid, crest, '#56b0b8'], [crest, (x) => crest(x) + 0.07, CREAM]].forEach(([f, g, c]) => {
          const h = (k, x) => (k.call ? k(x) : k);
          flat(q, [[-v, h(f, v)], [-u, h(f, u)], [-u, h(g, u)], [-v, h(g, v)]], z, c);
        }); // prettier-ignore
      }
    };
    strip(x0 + 0.02, x1 - 0.02, 0.008);
    // where it breaks: the lip comes over, foam on it. To the left as one looks at the wall is +x
    const at = (P) => P.map(([a, b]) => [-TIP + a, b]);
    flat(q, at(smooth([[-1.5, 1.05], [-0.2, 0.78], [1.1, 0.9], [1.62, 1.16], [1.66, 1.42], [1.3, 1.5], [1.06, 1.36], [0.72, 1.66], [0.1, 1.86], [-0.7, 1.66]], 6)), 0.016, '#2f86a8'); // prettier-ignore
    flat(q, at(smooth([[-0.75, 1.62], [0.05, 1.8], [0.72, 1.6], [1.12, 1.24], [1.3, 1.42], [1.6, 1.3], [1.78, 1.5], [1.42, 1.72], [0.9, 1.92], [0.1, 2.04], [-0.55, 1.86]], 6)), 0.022, CREAM); // prettier-ignore
    for (const [a, b, r] of [[1.95, 1.72, 0.09], [2.15, 1.42, 0.06], [1.72, 1.92, 0.06]]) flat(q, disc(-TIP + a, b, r, 12), 0.016, CREAM);
    // the sun behind it, half gone
    const S = -posts[1] - 2.0;
    flat(q, range(25, (i) => (i < 17 ? [S + 0.62 * cos((i / 16) * PI), 1.02 + 0.62 * sin((i / 16) * PI)] : [S - 0.62 + (1.24 * (i - 16)) / 9, crest(-(S - 0.62 + (1.24 * (i - 16)) / 9)) + 0.07])), 0.016, '#ff9a6b'); // prettier-ignore
    // five in a row, low over the water, the first one the largest
    [[posts[2] - 0.95, 1.5, 1.05], [posts[2] + 1.05, 1.62, 0.95], [posts[2] + 2.5, 1.74, 0.86], [posts[2] + 3.85, 1.86, 0.76]].forEach(([x, y, w], i) => pelican(q, -x, y, w, 0.03 + (i % 2) * 0.03)); // prettier-ignore
  });
}
/** a slope or a level drawn as logs laid one on the other. It looks to +z in its own numbers, from x0 to x1, top(x): how high it is there */
export function sleepers(q, x0, x1, top, seed = 0) {
  const H = max(top(x0), top(x1)),
    h = 0.29,
    K = ['#b98f6f', '#a57c60', '#c9a07c', '#ad866a'];
  for (let j = 0; j * h < H - 0.1; j++) {
    const y0 = j * h,
      y1 = Math.min(H, y0 + h) - 0.022,
      fits = range(41, (i) => x0 + ((x1 - x0) * i) / 40).filter((x) => top(x) >= y1 - 0.12);
    if (fits.length < 3) continue;
    const [a, b] = [fits[0], fits.at(-1)],
      n = max(1, Math.round((b - a) / 2.3)),
      e = (i) => (i === 0 ? a : i === n ? b : a + ((b - a) * (i + (((j + seed) % 2) - 0.5) * 0.36)) / n);
    for (let i = 0; i < n; i++) q.span([e(i) + 0.012, y0, 0], [e(i + 1) - 0.012, y1, 0.035 + 0.014 * ((i + j) % 2)], { m: 'wall', c: K[(i * 2 + j * 3 + seed) % 4], s: null, skip: 'z' }); // prettier-ignore
  }
}
