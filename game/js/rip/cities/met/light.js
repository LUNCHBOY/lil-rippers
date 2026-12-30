// Light and shade that are painted, because the sun itself does not get far into a house: beams from the domes, columns with a bright and a dark side,
// what lies in the shade of a balcony, light from the water. All in flat shapes.
import { tone, floorOn, rect } from '../kit/draw.js';
import { face, onWall, W } from './shell.js';
const { PI, cos, sin, hypot, min, max } = Math;
/** where the light of an eye lands, seen from its dome: beside the bowl, not on it */
export const FALL = { x: -0.55, z: -3.2, r: 1.4 };
/** a round post as in rooms.js, bright towards [dx, dz], then half, then dark */
export function pillar(out, x, z, y0, y1, r, [dx, dz], K = ['#ffeccb', '#dcbfa2', '#8f6c80'], s = 'stone') {
  const h = y1 - y0,
    R = [[1.45, 0], [1.45, 0.16], [1.1, 0.24], [1, 0.4], [0.88, h - 0.34], [1.3, h - 0.18], [1.4, h - 0.14], [1.4, h]],
    n = 20,
    d = hypot(dx, dz) || 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, m = (a + b) / 2, k = (cos(m) * dx + sin(m) * dz) / d,
      c = K[k > 0.45 ? 0 : k > -0.3 ? 1 : 2]; // prettier-ignore
    for (let j = 0; j < R.length - 1; j++) {
      const [[p, u], [q, v]] = [R[j], R[j + 1]],
        P = (t, w, y) => [x + cos(t) * w * r, y0 + y, z + sin(t) * w * r];
      face(out, [P(a, p, u), P(b, p, u), P(b, q, v), P(a, q, v)], [x + cos(m) * 9, y0 + (v > u + 0.03 ? (u + v) / 2 : p > q ? h * 2 : -h), z + sin(m) * 9], u === h - 0.34 || j === 1 ? tone(c, -0.08) : c); // prettier-ignore
    }
  }
  out.hard({ t: 'cyl', c: out.P(x, y0 + h / 2, z), r: r * 0.92, h: h / 2 }, { s });
}
/** the underside of a balcony, seen from below: dark fields between paler ribs. A finger's breadth under the slab */
export function under(out, [x0, z0, x1, z1], y, c = '#6a4862', rib = '#947084') {
  const eye = [(x0 + x1) / 2, y - 5, (z0 + z1) / 2],
    F = (a, p, b, q, h, k) => face(out, [[a, h, p], [b, h, p], [b, h, q], [a, h, q]], eye, k),
    n = max(1, Math.round((x1 - x0) / 2.6)),
    m = max(1, Math.round((z1 - z0) / 2.6)),
    [w, d] = [(x1 - x0) / n, (z1 - z0) / m];
  F(x0, z0, x1, z1, y - 0.012, rib);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) F(x0 + i * w + 0.18, z0 + j * d + 0.18, x0 + (i + 1) * w - 0.18, z0 + (j + 1) * d - 0.18, y - 0.024, c); // prettier-ignore
}
/** panels of dark stone on a wall, between its openings, up to y. gaps: [from, to] along the wall */
export function panels(out, k, side, y, gaps, c, y0 = 0.2) {
  onWall(out, k, side, (q, a, b, X) => {
    const G = gaps.map(([u, v]) => [min(X(u), X(v)), max(X(u), X(v))]).sort((g, h) => g[0] - h[0]);
    let x = a;
    for (const [u, v] of [...G, [b, b]]) {
      const p = x + (x > a ? 0.2 : 0.02), e = u - (u < b ? 0.2 : 0.02); // prettier-ignore
      if (e - p > 0.25) {
        q.poly([[p, y0, 0.012], [e, y0, 0.012], [e, y, 0.012], [p, y, 0.012]], W(c));
        const n = max(1, Math.round((e - p) / 1.5)), w = (e - p) / n; // prettier-ignore
        for (let i = 0; i < n; i++) if (w > 0.6) q.poly([[p + i * w + 0.12, y0 + 0.14, 0.018], [p + (i + 1) * w - 0.12, y0 + 0.14, 0.018], [p + (i + 1) * w - 0.12, y - 0.16, 0.018], [p + i * w + 0.12, y - 0.16, 0.018]], W(tone(c, -0.13))); // prettier-ignore
      }
      x = max(x, v);
    }
  });
}
/** the lower part of a wall in a darker stone, with a pale ledge on it, between the openings: a long wall gets a foot to stand on */
export function dado(out, k, side, y, gaps, c, ledge, y0 = 0) {
  onWall(out, k, side, (q, a, b, X) => {
    const G = gaps.map(([u, v]) => [min(X(u), X(v)) - 0.2, max(X(u), X(v)) + 0.2]).sort((g, h) => g[0] - h[0]);
    let x = a;
    for (const [u, v] of [...G, [b, b]]) {
      if (u - x > 0.25) q.poly([[x, y0 + 0.2, 0.012], [u, y0 + 0.2, 0.012], [u, y, 0.012], [x, y, 0.012]], W(c)), q.span([x, y, 0], [u, y + 0.09, 0.05], W(ledge, { cap: tone(ledge, 0.2) })); // prettier-ignore
      x = max(x, v);
    }
  });
}
/** a floor of slabs in two colours, and in two darker ones where dark(x, z) says so. X, Z: lines the shade ends at, so that no slab is half in it */
export function chequer(out, [x0, z0, x1, z1], n, [a, b], [c, d], dark, X, Z, skip, y = 0.004) {
  const lines = (p, q, L) => { const m = Math.round((q - p) / n), G = Array.from({ length: m + 1 }, (_, i) => p + ((q - p) * i) / m); return [G, [...new Set([...G, ...L.filter((v) => v > p + 0.05 && v < q - 0.05)])].sort((u, v) => u - v)]; }, // prettier-ignore
    [GX, SX] = lines(x0, x1, X), [GZ, SZ] = lines(z0, z1, Z), // prettier-ignore
    at = (G, v) => G.findIndex((g, i) => v >= g && v < G[i + 1]);
  for (let i = 0; i < SX.length - 1; i++)
    for (let j = 0; j < SZ.length - 1; j++) {
      const [p, q, u, v] = [SX[i], SX[i + 1], SZ[j], SZ[j + 1]], x = (p + q) / 2, z = (u + v) / 2; // prettier-ignore
      if (skip?.(x, z)) continue;
      const odd = (at(GX, x) + at(GZ, z)) % 2;
      floorOn(out, rect(p, u, q, v), dark(x, z) ? (odd ? d : c) : odd ? b : a, y);
    }
}
