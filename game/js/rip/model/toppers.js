// What a creature has on its head: 32 small things, each at most 400 triangles. They become part of the head's own shape (build.js), so they
// cost no draw and take part in no collision. No three here, tests weigh them in node.
//
//   TOPS[id] = { paint: [four colours of its own], draw(s) }    a head is about 2 wide in these units. y 0 is where it rests
//   FIT[core] = [x, y, z, size, back, side]    the point on the head where it rests, how large, how far it leans back and to the side
//   crownOf(s, core, topper)     puts it on a head that is drawn in the same Soup coordinates
import { T, TAU, poly } from './geo.js';
import { S } from './colours.js';
import { WORLD_TOP } from './world-heads.js';
import { SCHNAUZER } from './schnauzer.js';
import { over } from './new/index.js';
const { PI, sin, cos, abs, min } = Math,
  [A, B, C, D] = [S.t1, S.t2, S.t3, S.t4];
const put = (s, t, f) => (s.push(t), f(), s.pop());
const ball = (s, x, y, z, r, slot, nu = 8, nv = 6, ry = r, rz = r) =>
  put(s, T().move(x, y, z), () => s.ball(r, ry, rz, slot, nu, nv));
/** a turned shape whose colour changes from one slice to the next, as on a balloon */
const slices = (s, line, n, slot) => {
  s.g++;
  const at = ([r, y], i) => [cos((i / n) * TAU) * r, y, -sin((i / n) * TAU) * r];
  for (let j = 0; j + 1 < line.length; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [at(line[j], i), at(line[j], i + 1), at(line[j + 1], i + 1), at(line[j + 1], i)],
        k = slot(i);
      if (line[j][0] < 1e-6) s.tri(a, c, d, k);
      else if (line[j + 1][0] < 1e-6) s.tri(a, b, c, k);
      else s.quad(a, b, c, d, k);
    }
};
/** a leaf: long in x from 0 to l, wide in z, thick in the middle */
const leaf = (s, l, w, slot, thick = 0.06, up = 0) => {
  s.g++;
  const n = 5,
    edge = (i, e) => {
      const t = i / n;
      return [l * t, up * sin(t * PI * 0.5) * l - 0.02, e * w * sin(PI * min(1, t ** 0.8 * 0.96 + 0.04))];
    },
    mid = (i, e) => {
      const p = edge(i, 0);
      return [p[0], p[1] + e * thick * sin(PI * (i / n)), 0];
    };
  for (let i = 0; i < n; i++)
    for (const e of [-1, 1])
      for (const q of [-1, 1]) {
        const f = [edge(i, e), edge(i + 1, e), mid(i + 1, q), mid(i, q)];
        if (e * q < 0) f.reverse();
        s.quad(...f, slot);
      }
};
/** a leaf of eight triangles, along +x, seen from both sides */
const fold = (s, l, w, c) => {
  const [a, b, d, e, m] = [[0, 0, 0], [l * 0.45, 0.02, w], [l, 0, 0], [l * 0.45, 0.02, -w], [l * 0.45, 0.07, 0]]; // prettier-ignore
  s.g++;
  for (const [p, q] of [[a, b], [b, d], [d, e], [e, a]]) s.tri(m, p, q, c), s.tri([m[0], m[1] - 0.02, m[2]], q, p, c); // prettier-ignore
};
export const TOPS = {
  // ---- for sale from the start
  party: {
    paint: ['#e8447a', '#ffd56b', '#4fc3c9', '#fff1d6'],
    draw(s) {
      put(s, T().turn('z', -0.1), () => {
        s.lathe([[0.5, -0.12, A], [0.42, 0.12, B], [0.32, 0.4, A], [0.22, 0.68, B], [0.13, 0.94, A], [0.02, 1.24, A]], 12); // prettier-ignore
        s.lathe([[0.5, -0.12, C], [0.57, -0.08, C], [0.53, 0.02, C], [0.44, 0.04, C]], 12); // prettier-ignore
        ball(s, 0, 1.28, 0, 0.17, D, 8, 6);
      });
    },
  },
  acorn: {
    paint: ['#c9793a', '#7a4630', '#9c6040', '#5a3a2c'],
    draw(s) {
      put(s, T().turn('z', 0.16), () => {
        s.lathe([[0, -0.1, A], [0.14, -0.04, A], [0.4, 0.2, A], [0.47, 0.46, A], [0.44, 0.66, A]], 12); // prettier-ignore
        s.lathe([[0.4, 0.54, D], [0.6, 0.56, B], [0.62, 0.68, C], [0.55, 0.82, B], [0.4, 0.98, C], [0.2, 1.08, B], [0, 1.1, B]], 12); // prettier-ignore
        s.tube([[0, 1.04, 0], [0.03, 1.22, 0], [0.14, 1.34, 0]], 0.075, D, 6); // prettier-ignore
      });
    },
  },
  flower: {
    paint: ['#ff8fb0', '#ffc94d', '#4fa04a', '#e8447a'],
    draw(s) {
      s.tube([[0, -0.1, 0], [0.02, 0.3, -0.03], [0, 0.6, 0.04]], 0.065, C, 5); // prettier-ignore
      put(s, T().move(0.02, 0.16, 0).turn('z', 0.5).turn('y', 0.3), () => leaf(s, 0.46, 0.15, C)); // prettier-ignore
      put(s, T().move(0, 0.72, 0.08).turn('x', 1.05), () => {
        for (let i = 0; i < 5; i++)
          put(s, T().turn('y', (i / 5) * TAU + 0.31).move(0.35, 0, 0), () => s.ball(0.28, 0.075, 0.25, A, 8, 4)); // prettier-ignore
        ball(s, 0, 0.05, 0, 0.2, B, 8, 6, 0.13);
      });
    },
  },
  chefhat: {
    paint: ['#fffaf0', '#e9dcd6', '#f2552c', '#ffffff'],
    draw(s) {
      s.lathe([[0.5, -0.14, B], [0.52, -0.1, A], [0.5, 0.42, B]], 14); // prettier-ignore
      s.lathe([[0.46, 0.38, B], [0.74, 0.54, A], [0.8, 0.78, A], [0.62, 1.0, A], [0.3, 1.06, A], [0, 1.02, A]], 16, (a) => 1 + 0.09 * cos(a * 4)); // prettier-ignore
    },
  },
  mushroom: {
    paint: ['#ea3a36', '#fff1d6', '#f0cfa8', '#ffffff'],
    draw(s) {
      s.lathe([[0.3, -0.12, B], [0.23, 0.2, B], [0.24, 0.42, C], [0.6, 0.4, C], [0.76, 0.42, A], [0.72, 0.6, A], [0.5, 0.86, A], [0.24, 0.98, A], [0, 1.0, A]], 12); // prettier-ignore
      for (const [a, b, r] of [[0.7, 0.62, 0.13], [2.4, 0.7, 0.16], [4.1, 0.55, 0.13], [5.3, 0.78, 0.15], [1.6, 1.25, 0.12]]) // prettier-ignore
        put(s, T().move(0, 0.42, 0).turn('y', a).move(cos(b) * 0.7, sin(b) * 0.555, 0).turn('z', b - PI / 2), () => s.lathe([[r, -0.05, D], [r * 0.8, 0.045, D], [0, 0.06, D]], 6)); // prettier-ignore
    },
  },
  sprout: {
    paint: ['#5fbf4a', '#8fd968', '#3f8f45', '#8a5148'],
    draw(s) {
      s.tube([[0, -0.1, 0], [0.03, 0.26, 0], [0, 0.6, 0]], (t) => 0.085 - 0.02 * t, C, 6); // prettier-ignore
      put(s, T().move(0, 0.56, 0).turn('y', -0.25).turn('z', 0.42), () => leaf(s, 0.82, 0.3, B, 0.09, 0.1)); // prettier-ignore
      put(s, T().move(0, 0.56, 0).turn('y', PI + 0.25).turn('z', 0.62), () => leaf(s, 0.66, 0.25, A, 0.09, 0.1)); // prettier-ignore
      s.lathe([[0.3, -0.1, D], [0.22, 0.03, D], [0, 0.08, D]], 8); // prettier-ignore
    },
  },
  crown: {
    paint: ['#ffc53d', '#f2962a', '#e8325a', '#3f7fd8'],
    draw(s) {
      s.lathe([[0.56, -0.12, B], [0.6, -0.08, A], [0.6, 0.06, A], [0.56, 0.1, B]], 15); // prettier-ignore
      const n = 5,
        N = n * 4,
        up = [1, 0.62, 0.36, 0.62],
        at = (i, r, y) => [cos((i / N) * TAU) * r, y, -sin((i / N) * TAU) * r];
      s.g++;
      for (let i = 0; i < N; i++) {
        const h = up[i % 4] * 0.72,
          k = up[(i + 1) % 4] * 0.72,
          wall = (r) => [at(i, r, 0.05), at(i + 1, r, 0.05), at(i + 1, r + k * 0.17, k), at(i, r + h * 0.17, h)],
          o = wall(0.56),
          q = wall(0.5);
        s.quad(...o, A);
        s.quad(q[3], q[2], q[1], q[0], B);
        s.quad(o[3], o[2], q[2], q[3], A);
      }
      for (let i = 0; i < n; i++) put(s, T().turn('y', (i / n) * TAU), () => ball(s, 0.66, 0.76, 0, 0.085, i % 2 ? D : C, 5, 4)); // prettier-ignore
    },
  },
  // ---- opened by a secret
  nightcap: {
    paint: ['#4a63c8', '#fff1d6', '#ffd56b', '#6f86de'],
    draw(s) {
      s.lathe([[0.5, -0.14, B], [0.63, -0.1, B], [0.67, 0.02, B], [0.6, 0.13, B], [0.48, 0.15, B]], 12); // prettier-ignore
      const line = [[0, 0.06, 0], [0, 0.36, 0], [0.08, 0.64, 0], [0.26, 0.86, 0.02], [0.52, 0.92, 0.06], [0.74, 0.78, 0.12], [0.84, 0.54, 0.16]]; // prettier-ignore
      s.tube(line, (t) => 0.53 * (1 - t) ** 0.75 + 0.06, (i) => (i & 1 ? D : A), 9); // prettier-ignore
      ball(s, 0.87, 0.38, 0.17, 0.18, C, 8, 6);
    },
  },
  lantern: {
    paint: ['#ea3a2c', '#ff7a3c', '#2a2140', '#ffc94d'],
    draw(s) {
      s.lathe([[0, -0.1, C], [0.3, -0.1, C], [0.32, 0.06, B], [0.52, 0.2, A], [0.6, 0.36, B], [0.62, 0.52, A], [0.6, 0.68, B], [0.52, 0.84, A], [0.32, 0.98, C], [0.3, 1.1, C], [0, 1.1, C]], 12); // prettier-ignore
      s.tube([[-0.2, 1.08, 0], [-0.13, 1.32, 0], [0.13, 1.32, 0], [0.2, 1.08, 0]], 0.04, D, 4); // prettier-ignore
      put(s, T().move(0, 0.52, 0.615).turn('x', PI / 2), () => s.lathe([[0.17, -0.03, D], [0.15, 0.03, D], [0, 0.04, D]], 8)); // prettier-ignore
    },
  },
  kettle: {
    paint: ['#2f8a8c', '#1c5a6a', '#f2b23c', '#5cc0b8'],
    draw(s) {
      s.lathe([[0, -0.1, B], [0.5, -0.1, B], [0.66, 0.0, A], [0.68, 0.2, A], [0.52, 0.46, D], [0.36, 0.54, B], [0.32, 0.6, A], [0, 0.68, A]], 12); // prettier-ignore
      ball(s, 0, 0.74, 0, 0.1, C, 6, 4);
      s.tube([[0.54, 0.12, 0], [0.82, 0.26, 0], [0.96, 0.52, 0]], (t) => 0.15 - 0.08 * t, B, 6); // prettier-ignore
      s.tube([[-0.5, 0.38, 0], [-0.5, 0.86, 0], [-0.26, 1.14, 0], [0.26, 1.14, 0], [0.5, 0.86, 0], [0.5, 0.38, 0]], (t) => (abs(t - 0.5) < 0.15 ? 0.085 : 0.05), (i) => (i === 2 ? C : B), 5); // prettier-ignore
    },
  },
  marigold: {
    paint: ['#ff9a1f', '#f26a1b', '#ffc02e', '#3f9048'],
    draw(s) {
      const k = (n, d) => (a) => 1 + 0.12 * cos(a * n + d);
      s.lathe([[0.2, -0.12, D], [0.36, 0.06, D], [0.3, 0.12, D]], 8); // prettier-ignore
      s.lathe([[0.2, 0.0, B], [0.82, 0.2, B], [0.7, 0.32, B], [0.3, 0.34, B]], 16, k(8, 0)); // prettier-ignore
      s.lathe([[0.3, 0.22, A], [0.68, 0.4, A], [0.54, 0.52, A], [0.2, 0.5, A]], 16, k(8, PI)); // prettier-ignore
      s.lathe([[0.2, 0.42, C], [0.46, 0.58, C], [0.3, 0.7, C], [0, 0.68, C]], 12, k(6, 0)); // prettier-ignore
    },
  },
  icecream: {
    paint: ['#ff9fc0', '#e0984e', '#fff1d6', '#b86a34'],
    draw(s) {
      // it was held the wrong way up
      s.lathe([[0.66, -0.3, A], [0.74, -0.2, A], [0.68, 0.06, A], [0.52, 0.3, A], [0.3, 0.4, A]], 15, (a) => 1 + 0.07 * cos(a * 5 + 1)); // prettier-ignore
      put(s, T().move(0.04, 0.26, 0).turn('z', -0.24), () => s.lathe([[0.42, 0.0, D], [0.47, 0.06, D], [0.42, 0.14, B], [0.31, 0.38, D], [0.28, 0.44, B], [0.17, 0.68, D], [0.14, 0.74, B], [0, 1.04, B]], 10)); // prettier-ignore
      for (const [a, r] of [[1.9, 0.09], [0.6, 0.11], [2.9, 0.08]]) put(s, T().turn('y', a - 0.2), () => ball(s, 0.66, -0.32, 0, r, A, 6, 4, r * 1.5)); // prettier-ignore
      for (const [a, y] of [[1.2, 0.1], [2.2, 0.16], [0.3, 0.14]]) put(s, T().turn('y', a).move(0.66, y, 0).turn('z', 0.5).turn('x', a * 2), () => s.box(0.05, 0.05, 0.17, 0, C)); // prettier-ignore
    },
  },
  beanie: {
    paint: ['#f2552c', '#fff1d6', '#3f4bd1', '#ffd56b'],
    draw(s) {
      s.lathe([[0.62, -0.26, C], [0.74, -0.2, C], [0.76, 0.02, C], [0.7, 0.08, C], [0.66, 0.08, A], [0.64, 0.24, B], [0.58, 0.38, A], [0.44, 0.56, B], [0.32, 0.64, A], [0, 0.74, A]], 14); // prettier-ignore
      ball(s, 0, 0.84, 0, 0.21, D, 8, 6);
    },
  },
  bone: {
    paint: ['#fff3da', '#e8d2ac', '#e8447a', '#ffffff'],
    draw(s) {
      put(s, T().move(0, 0.16, 0).turn('z', 0.1).turn('y', 0.1), () => {
        s.tube([[-0.66, 0, 0], [-0.3, 0, 0], [0.3, 0, 0], [0.66, 0, 0]], (t) => 0.13 + 0.05 * abs(t * 2 - 1), A, 8); // prettier-ignore
        for (const e of [-1, 1]) for (const q of [-1, 1]) ball(s, e * 0.76, q * 0.17, 0, 0.215, A, 7, 5);
        // a ribbon that somebody tied round it
        put(s, T().turn('z', PI / 2), () => s.lathe([[0.15, -0.09, C], [0.18, 0, C], [0.15, 0.09, C]], 8)); // prettier-ignore
      });
    },
  },
  sunhat: {
    paint: ['#ffdf8c', '#e9b35a', '#ff6a57', '#fff1d6'],
    draw(s) {
      const f = (a) => 1 + 0.045 * cos(a * 3 + 0.6);
      s.lathe([[0.4, -0.12, B], [1.02, -0.14, B], [1.12, -0.1, A], [0.84, -0.0, B], [0.8, 0.0, A], [0.56, 0.05, C], [0.55, 0.2, A], [0.5, 0.4, A], [0.3, 0.54, A], [0, 0.58, A]], 16, f); // prettier-ignore
      for (const [e, a] of [[-1, 0.4], [1, -0.4]]) put(s, T().turn('y', -0.9).move(0.56, 0.12, 0).turn('y', PI / 2).turn('z', a * e).move(e * 0.15, 0, 0), () => s.ball(0.17, 0.1, 0.06, C, 6, 4)); // prettier-ignore
    },
  },
  snorkel: {
    paint: ['#ffb02e', '#8fe0f2', '#263a6e', '#ff5a3c'],
    draw(s) {
      // the mask pushed up on the forehead, the tube still beside it
      s.lathe([[0.58, -0.16, C], [0.65, -0.16, C], [0.68, -0.08, C], [0.66, 0.04, C], [0.58, 0.05, C], [0.58, -0.16, C]], 14); // prettier-ignore
      put(
        s,
        T()
          .move(0, 0.12, 0.62)
          .turn('x', PI / 2 - 0.45),
        () => {
          s.plate(poly([[-0.56, -0.24, 0.16], [-0.12, -0.24, 0.08], [0, -0.1], [0.12, -0.24, 0.08], [0.56, -0.24, 0.16], [0.52, 0.27, 0.2], [-0.52, 0.27, 0.2]], 0.9), { y0: -0.16, y1: 0.1, b: 0.05, top: A, side: A, edge: A }); // prettier-ignore
          for (const e of [-1, 1]) s.plate(poly([[e * 0.09, -0.06], [e * 0.42, -0.14, 0.08], [e * 0.41, 0.17, 0.1], [e * 0.07, 0.17, 0.05]], 0.9), { y0: 0.05, y1: 0.135, b: 0, top: B, side: B }); // prettier-ignore
        },
      );
      s.tube([[0.74, -0.34, 0.3], [0.78, 0.08, 0.12], [0.8, 0.58, 0], [0.76, 1.04, -0.1]], 0.1, (i) => (i > 1 ? D : A), 7); // prettier-ignore
    },
  },
  balloon: {
    paint: ['#f2552c', '#ffd56b', '#a86a3c', '#3f7fd8'],
    draw(s) {
      put(s, T().scale(1.08), () => {
        slices(s, [[0.13, 0.36], [0.34, 0.56], [0.54, 0.82], [0.58, 1.02], [0.48, 1.24], [0.26, 1.38], [0, 1.42]], 12, (i) => [A, B, D, B][i % 4]); // prettier-ignore
        s.lathe([[0.17, -0.12, C], [0.21, 0.16, D], [0.21, 0.21, C], [0.14, 0.21, S.ink], [0, 0.18, S.ink]], 8); // prettier-ignore
        for (let i = 0; i < 4; i++) put(s, T().turn('y', (i / 4) * TAU + 0.4), () => s.tube([[0.17, 0.18, 0], [0.16, 0.42, 0]], 0.022, C, 3)); // prettier-ignore
      });
    },
  },
  teaglass: {
    paint: ['#c8441e', '#fff1d6', '#ffc53d', '#e8323a'],
    draw(s) {
      s.lathe([[0, -0.1, B], [0.36, -0.1, B], [0.66, 0.04, D], [0.6, 0.06, B], [0.46, 0.03, D], [0.36, 0.0, B], [0.2, 0.02, B]], 12); // prettier-ignore
      s.lathe([[0.18, 0.02, B], [0.32, 0.06, A], [0.34, 0.24, A], [0.26, 0.44, A], [0.29, 0.62, A], [0.36, 0.78, B], [0.39, 0.88, C], [0.4, 0.95, C], [0.35, 0.95, A], [0.32, 0.86, A], [0, 0.86, A]], 10); // prettier-ignore
      put(s, T().move(0.49, 0.13, 0.12).turn('y', 0.5), () => s.box(0.14, 0.14, 0.14, 0.02, B));
    },
  },
  ranger: {
    paint: ['#c79a5e', '#a87a44', '#5a3426', '#ffc53d'],
    draw(s) {
      s.lathe([[0.4, -0.12, B], [1.0, -0.09, B], [1.06, -0.02, A], [0.94, 0.0, A], [0.56, 0.0, C], [0.56, 0.15, A], [0.5, 0.16, A]], 16); // prettier-ignore
      // four dents, as if somebody had taken it by the top
      s.lathe([[0.51, 0.13, A], [0.49, 0.36, A], [0.41, 0.64, A], [0.24, 0.84, B], [0, 0.8, B]], 16, (a) => 1 + 0.12 * cos(a * 4)); // prettier-ignore
      put(s, T().move(0, 0.08, 0.57).turn('x', PI / 2), () => s.lathe([[0.1, -0.02, D], [0.08, 0.04, D], [0, 0.05, D]], 6)); // prettier-ignore
    },
  },
  marshmallow: {
    paint: ['#fff8ec', '#e2a05a', '#8a4a2c', '#6a4030'],
    draw(s) {
      // two of them on a twig, golden where the fire was
      put(s, T().move(0.02, 0.0, 0).turn('z', -0.42), () => {
        s.tube([[0, -0.16, 0], [0, 0.6, 0], [0.02, 1.5, 0]], 0.05, D, 5); // prettier-ignore
        for (const [y, k] of [[0.1, 1], [0.66, 0.94]]) // prettier-ignore
          put(s, T().move(0, y, 0).turn('y', y * 3).scale(k), () => s.lathe([[0, 0, A], [0.3, 0, A], [0.38, 0.08, A], [0.4, 0.26, B], [0.37, 0.42, C], [0.29, 0.5, C], [0, 0.51, C]], 12)); // prettier-ignore
      });
    },
  },
  bamboohat: {
    paint: ['#e6c67a', '#c79a4c', '#8a5a34', '#f4dfa4'],
    draw(s) {
      s.lathe([[0.5, -0.06, C], [1.08, -0.18, C], [1.1, -0.13, C], [1.04, -0.09, A], [0.82, 0.05, B], [0.76, 0.08, A], [0.56, 0.23, B], [0.5, 0.27, A], [0.3, 0.43, B], [0.24, 0.48, D], [0, 0.66, D]], 18); // prettier-ignore
    },
  },
  teapot: {
    paint: ['#fffaf0', '#3f6fc4', '#e9e0da', '#e8323a'],
    draw(s) {
      s.lathe([[0, -0.1, C], [0.3, -0.1, C], [0.34, -0.04, B], [0.56, 0.12, A], [0.62, 0.28, B], [0.61, 0.42, A], [0.46, 0.62, B], [0.36, 0.67, A], [0.2, 0.78, A], [0, 0.8, A]], 12); // prettier-ignore
      ball(s, 0, 0.88, 0, 0.105, B, 6, 4);
      s.tube([[0.52, 0.16, 0], [0.78, 0.24, 0], [0.86, 0.5, 0], [1.04, 0.64, 0]], (t) => 0.15 - 0.075 * t, A, 6); // prettier-ignore
      s.tube([[-0.5, 0.5, 0], [-0.82, 0.58, 0], [-0.96, 0.34, 0], [-0.8, 0.12, 0], [-0.54, 0.1, 0]], 0.07, B, 5); // prettier-ignore
    },
  },
  nest: {
    paint: ['#b07a44', '#7a4c30', '#7fd0e0', '#d8a45c'],
    draw(s) {
      s.lathe([[0.3, -0.12, B], [0.66, 0.04, A], [0.74, 0.24, D], [0.62, 0.36, A], [0.5, 0.3, B], [0.36, 0.16, B], [0, 0.12, B]], 12, (a) => 1 + 0.05 * cos(a * 6)); // prettier-ignore
      for (let i = 0; i < 6; i++) put(s, T().turn('y', i * 1.047 + 0.3).move(0.68, 0.14 + (i % 3) * 0.07, 0).turn('x', (i & 1 ? 1 : -1) * 0.4), () => s.tube([[0, 0, -0.44], [0.1, 0.03, 0], [-0.02, 0.05, 0.46]], 0.035, i % 2 ? D : B, 3)); // prettier-ignore
      for (const [x, z, t] of [[-0.2, 0.08, 0.3], [0.2, 0.12, -0.3], [0, -0.2, 0]]) put(s, T().move(x, 0.38, z).turn('z', t), () => s.ball(0.17, 0.235, 0.17, C, 6, 5)); // prettier-ignore
    },
  },
  camera: {
    paint: ['#33305c', '#d98a4e', '#e6e4ea', '#8fd8f0'],
    draw(s) {
      put(s, T().move(0, 0.3, 0), () => {
        s.box(1.14, 0.34, 0.42, 0.04, { top: A, side: B, edge: A, low: A });
        put(s, T().move(0, 0.25, 0), () => s.box(1.12, 0.2, 0.4, 0.04, { top: C, side: C, edge: C, low: C }));
        put(s, T().move(0, -0.23, 0), () => s.box(1.12, 0.16, 0.4, 0.03, { top: A, side: A, edge: A, low: A }));
        put(s, T().move(0, 0.38, 0), () => s.box(0.38, 0.16, 0.34, 0.04, { top: A, side: A, edge: A }));
        put(s, T().move(-0.4, 0.38, 0), () => s.lathe([[0.1, -0.04, S.ink], [0.1, 0.06, B], [0, 0.07, B]], 8)); // prettier-ignore
        put(s, T().move(0, 0.02, 0.2).turn('x', PI / 2), () => s.lathe([[0.27, 0, C], [0.28, 0.16, C], [0.25, 0.26, A], [0.18, 0.26, A], [0.15, 0.2, D], [0, 0.24, D]], 12)); // prettier-ignore
        put(s, T().move(0.41, 0.25, 0.2), () => s.box(0.2, 0.11, 0.05, 0, D));
      });
    },
  },
  captain: {
    paint: ['#fffaf0', '#26346e', '#ffc53d', '#1c2450'],
    draw(s) {
      s.lathe([[0.56, -0.14, D], [0.6, -0.1, B], [0.6, 0.14, C], [0.62, 0.2, A], [0.86, 0.36, A], [0.88, 0.46, A], [0.7, 0.54, A], [0, 0.58, A]], 16); // prettier-ignore
      // its peak
      const n = 7,
        at = (i, r, y) => [
          sin(((i / n) * 2 - 1) * 0.92) * r,
          y - (r > 0.6 ? 0.16 : 0),
          cos(((i / n) * 2 - 1) * 0.92) * r,
        ],
        far = (k) => 0.61 + 0.42 * sin(PI * (0.12 + 0.76 * (k / n)));
      s.g++;
      for (let i = 0; i < n; i++) {
        const [f, g] = [far(i), far(i + 1)];
        s.quad(at(i, 0.57, -0.02), at(i, f, -0.02), at(i + 1, g, -0.02), at(i + 1, 0.57, -0.02), D);
        s.quad(at(i + 1, 0.57, -0.07), at(i + 1, g, -0.07), at(i, f, -0.07), at(i, 0.57, -0.07), D);
        s.quad(at(i, f, -0.02), at(i, f, -0.07), at(i + 1, g, -0.07), at(i + 1, g, -0.02), C);
      }
      put(s, T().move(0, 0.2, 0.68).turn('x', PI / 2 - 0.5), () => s.lathe([[0.15, -0.05, C], [0.13, 0.05, C], [0, 0.07, C]], 6)); // prettier-ignore
    },
  },
  sailboat: {
    paint: ['#e8323a', '#fff8ec', '#3f7fd8', '#8a5a3c'],
    draw(s) {
      put(s, T().move(0, 0.1, 0).turn('y', 0.35), () => {
        const hull = poly([[-0.72, -0.17], [0.5, -0.24, 0.2], [0.86, 0, 0.02], [0.5, 0.24, 0.2], [-0.72, 0.17]], 0.8); // prettier-ignore
        s.plate(hull, { y0: -0.18, y1: 0.18, b: 0.03, bl: 0.12, top: D, side: A, edge: B, low: A });
        s.tube([[0.06, 0.14, 0], [0.06, 1.36, 0]], 0.04, D, 5); // prettier-ignore
        const sail = (y, p, slot) =>
          put(
            s,
            T()
              .move(0.06, y, 0)
              .turn('x', -PI / 2),
            () =>
            s.plate(poly(p, 1), { y0: -0.03, y1: 0.03, b: 0, top: slot, side: slot }), // prettier-ignore
          );
        sail(0, [[-0.06, 0.32], [-0.06, 1.3], [-0.42, 0.8], [-0.72, 0.32]].map(([u, v]) => [u, -v]), B); // prettier-ignore
        sail(0, [[0.07, 0.36], [0.68, 0.32], [0.32, 0.74], [0.07, 1.14]].map(([u, v]) => [u, -v]), C); // prettier-ignore
        sail(1.36, [[0, 0], [0, -0.18], [-0.3, -0.09]].map(([u, v]) => [u, -v]), A); // prettier-ignore
      });
    },
  },
  birdhouse: {
    paint: ['#5cb8c4', '#e8543a', '#fff1d6', '#8a5a3c'],
    draw(s) {
      put(s, T().turn('y', -0.3), () => {
        const front = [[-0.36, -0.1], [0.36, -0.1], [0.42, 0.52], [0, 0.94], [-0.42, 0.52]]; // prettier-ignore
        put(s, T().turn('x', PI / 2), () => s.plate(poly(front), { y0: -0.34, y1: 0.34, b: 0.02, bl: 0.02, top: A, side: A, edge: C, low: A })); // prettier-ignore
        for (const e of [-1, 1]) put(s, T().move(e * 0.27, 0.77, 0).turn('z', -e * 0.785), () => s.box(0.78, 0.09, 0.96, 0.02, { top: B, side: B, edge: B, low: B })); // prettier-ignore
        put(s, T().move(0, 0.42, 0.34).turn('x', PI / 2), () => s.lathe([[0.2, -0.02, C], [0.19, 0.04, C], [0.14, 0.04, S.ink], [0, 0.02, S.ink]], 10)); // prettier-ignore
        put(s, T().move(0, 0.12, 0.34).turn('x', PI / 2), () => s.lathe([[0.045, -0.02, D], [0.045, 0.24, D], [0, 0.25, D]], 6)); // prettier-ignore
      });
    },
  },
  umbrella: {
    paint: ['#ffc93c', '#fff1d6', '#8a5a3c', '#f2552c'],
    draw(s) {
      put(s, T().turn('z', 0.14), () => {
        // its cloth is tight between the ribs: every slice hangs in an arch
        const n = 8,
          line = [[0.98, 0.5], [0.86, 0.76], [0.52, 1.02], [0, 1.14]], // prettier-ignore
          at = ([r, y], k) => {
            const a = (k / 2 / n) * TAU,
              q = r * (k % 2 ? 0.93 : 1);
            return [cos(a) * q, y + (k % 2 && r > 0.9 ? 0.09 : 0), -sin(a) * q];
          };
        s.g++;
        for (let j = 0; j < 3; j++)
          for (let k = 0; k < n * 2; k++) {
            const [a, b, c, d] = [at(line[j], k), at(line[j], k + 1), at(line[j + 1], k + 1), at(line[j + 1], k)],
              f = (k >> 1) & 1 ? B : A;
            if (j === 2) s.tri(a, b, c, f), s.tri(c, b, a, D);
            else s.quad(a, b, c, d, f), s.quad(d, c, b, a, D);
          }
        s.tube([[0, -0.14, 0], [0, 0.5, 0], [0, 1.32, 0]], (t) => (t > 0.9 ? 0.03 : 0.05), C, 5); // prettier-ignore
      });
    },
  },
  laurel: {
    paint: ['#4fa85e', '#83c96a', '#8a5a3c', '#ffd56b'],
    draw(s) {
      put(s, T().move(0, 0.02, 0).turn('x', 0.08), () => {
        // two branches from the back to the front, open over the brow, with gold berries
        for (const e of [-1, 1]) {
          const at = (t) => [e * sin(t) * 0.62, 0.08 + 0.1 * t, -cos(t) * 0.62];
          s.tube([0.1, 0.8, 1.5, 2.2, 2.75].map(at), 0.035, C, 3); // prettier-ignore
          for (let i = 0; i < 6; i++) {
            const t = 0.35 + i * 0.44, [x, y, z] = at(t); // prettier-ignore
            // flat, with a fold: there are 24 of them
            for (const u of [0, 1])
              put(s, T().move(x, y, z).turn('y', -(e * t) + (e > 0 ? PI : 0) + e * (u ? 0.5 : -0.35)).turn('z', u ? 0.75 : 0.3), () => fold(s, 0.44, 0.16, u ? B : A)); // prettier-ignore
            if (i % 3 === 1) ball(s, x * 1.06, y + 0.1, z * 1.06, 0.06, D, 5, 4);
          }
        }
      });
    },
  },
  knight: {
    paint: ['#c3cbe0', '#e8443f', '#8d96b8', '#ffd56b'],
    draw(s) {
      put(s, T().move(0, -0.02, 0).turn('x', -0.06), () => {
        s.lathe([[0.56, -0.12, C], [0.6, -0.06, C], [0.58, 0.02, A], [0.55, 0.26, A], [0.42, 0.52, A], [0.2, 0.68, A], [0, 0.72, A]], 14); // prettier-ignore
        // the visor is up, so that one sees who is in there
        put(s, T().move(0, 0.3, 0.1).turn('x', -0.62), () => s.lathe([[0.6, -0.02, C], [0.63, 0.04, C], [0.6, 0.2, C], [0.52, 0.24, C]], 14)); // prettier-ignore
        for (const e of [-1, 1]) put(s, T().move(e * 0.6, 0.27, 0.06).turn('z', -e * PI / 2), () => s.lathe([[0.1, -0.02, D], [0.08, 0.06, D], [0, 0.08, D]], 8)); // prettier-ignore
        s.tube([[0, 0.66, 0], [0, 0.98, -0.06], [0, 1.14, -0.34], [0, 1.0, -0.66], [0, 0.72, -0.8]], (t) => 0.07 + 0.13 * sin(PI * min(1, t * 0.85 + 0.12)), B, 8); // prettier-ignore
      });
    },
  },
};
// ---- from a ranked season
Object.assign(TOPS, {
  goldcup: {
    paint: ['#ffdc5e', '#f7ae35', '#e8443f', '#fff6e0'],
    draw(s) {
      s.lathe([[0.4, -0.12, C], [0.42, 0.06, C], [0.34, 0.1, C], [0.14, 0.13, B], [0.09, 0.3, A], [0.16, 0.38, B], [0.4, 0.52, A], [0.56, 0.78, A], [0.6, 1.12, A], [0.66, 1.16, D], [0.63, 1.22, D], [0.54, 1.18, B], [0.45, 0.8, B], [0, 0.62, B]], 11); // prettier-ignore
      for (const e of [-1, 1]) s.tube([[e * 0.52, 1.04, 0], [e * 0.86, 1.06, 0], [e * 0.86, 0.74, 0], [e * 0.44, 0.58, 0]], 0.06, B, 5); // prettier-ignore
    },
  },
  // it stands on the one bolt it throws
  stormcloud: {
    paint: ['#6d78b8', '#ffd23d', '#8f9ad6', '#f2962a'],
    draw(s) {
      for (const [x, y, z, r, c] of [[-0.42, 0.86, 0, 0.32, A], [0.42, 0.88, 0.02, 0.34, A], [0, 0.84, -0.06, 0.4, A], [-0.12, 1.14, 0, 0.36, C], [0.24, 1.1, -0.04, 0.3, C]]) ball(s, x, y, z, r, c, 7, 5, r * 0.88); // prettier-ignore
      const l = [[0.16, 0.86], [-0.24, 0.32], [0, 0.34], [-0.14, -0.14], [0.3, 0.48], [0.06, 0.46], [0.36, 0.86]], // prettier-ignore
        n = l.length,
        p = (i, e) => [l[i % n][0], l[i % n][1], 0.12 + e * 0.07];
      s.g++;
      for (const e of [-1, 1])
        for (const [a, b, c] of [[0, 1, 5], [1, 2, 5], [0, 5, 6], [2, 3, 4], [2, 4, 5]]) e > 0 ? s.tri(p(a, e), p(b, e), p(c, e), B) : s.tri(p(c, e), p(b, e), p(a, e), B); // prettier-ignore
      for (let i = 0; i < n; i++) s.quad(p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1), D);
    },
  },
});
/** what stands on a narrow foot: between two eyes on stalks it goes down to the head itself (a seventh number in FIT, how much lower) */
const SLIM = new Set(['flower', 'sprout', 'balloon', 'umbrella', 'marshmallow', 'mushroom', 'acorn', 'goldcup', 'stormcloud']);
/** where it rests on each head. Creatures with a place of their own say so in their file (WORLD_TOP) */
export const FIT = {
  cat: [0, 0.78, -0.08, 0.95, 0.1, 0],
  crab: [0, 1.12, 0.22, 0.9, 0.08, 0, 0.38],
  gull: [0, 1.02, -0.05, 0.9, 0.12, 0],
  puffer: [0, 0.88, -0.05, 1, 0.08, 0],
  bulldog: [0, 0.84, -0.08, 1, 0.06, 0],
  moth: [0, 0.72, -0.1, 0.9, 0.15, 0],
  chili: [0.2, 0.8, 0.0, 0.8, 0.05, 0.4],
  octopus: [0, 1.2, -0.08, 1.05, 0.08, 0.12],
  axolotl: [0, 0.7, -0.08, 0.95, 0.08, 0],
  colibri: [0, 0.86, -0.05, 0.9, 0.1, 0],
  bee: [0, 0.82, -0.08, 0.95, 0.12, 0],
  sealion: [0, 0.84, -0.06, 0.95, 0.08, 0],
  pelican: [0, 0.98, -0.06, 0.95, 0.05, 0],
  horse: [0, 0.94, -0.06, 0.9, 0.08, 0],
  raptor: [0, 0.88, -0.04, 0.9, 0.05, 0],
  tortoise: [0, 0.62, 0.08, 0.85, 0.15, 0.08],
  frog: [0, 0.74, -0.12, 0.9, 0.12, 0, 0.27],
  hedgehog: [0, 0.6, 0.02, 0.95, 0.15, 0],
  raccoon: [0, 0.74, -0.06, 0.95, 0.1, 0],
  snail: [0, 0.48, 0.05, 0.85, 0.15, 0],
  bat: [0, 0.7, -0.05, 0.95, 0.08, 0],
  goat: [0, 0.84, 0.02, 0.8, 0.0, 0],
  dumpling: [0, 0.8, -0.02, 0.9, 0.05, 0],
  dragon: [0, 0.8, -0.04, 0.9, 0.05, 0],
  // Riplords wear nothing, but should one ever
  elk: [0, 0.8, 0, 0.8, 0, 0],
  ...WORLD_TOP,
  schnauzer: SCHNAUZER.hat,
};
over(FIT, 'hat');
/** nothing for `none` or a name nobody knows */
export function crownOf(s, core, topper) {
  const o = TOPS[topper];
  if (!o) return;
  const [x, y, z, k, back, side, hollow = 0] = FIT[core] || FIT.cat;
  s.push(T().move(x, y - (SLIM.has(topper) ? hollow : 0), z).turn('z', -side).turn('x', -back).scale(k)); // prettier-ignore
  o.draw(s);
  s.pop();
}
