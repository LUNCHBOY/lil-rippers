// Which things in the museum can throw a shadow at all. Most rooms have a roof: what no sun reaches is in the shade of the walls already, and
// drawing it once more for the shadow pictures changes nothing in them. Same for the picture from straight above, which sees the roof.
//   const order = shade(shells, dirs)     shells: the geo of all rooms without their things. dirs: where each light is
//   order(p, i)    -> for every triangle of the list a number: bit 0 the first light reaches it, bit 1 the second
// Pure, runs in node. On the safe side everywhere: a triangle that is close to an edge of the light counts as lit.
const { floor, ceil, min, max, hypot } = Math,
  CELL = 0.2,
  NEAR = 0.04; // so far behind a wall it is behind it
/** the shells as one light sees them: how far towards the light the first thing is, for each square of 20 cm */
function view(shells, d) {
  const l = hypot(d[0], d[2]),
    u = l > 1e-3 ? [d[2] / l, 0, -d[0] / l] : [1, 0, 0],
    v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]],
    to = (p, a, e) => p[a] * e[0] + p[a + 1] * e[1] + p[a + 2] * e[2],
    flat = ({ p }) => {
      const q = new Float32Array(p.length);
      for (let a = 0; a < p.length; a += 3) (q[a] = to(p, a, u) / CELL), (q[a + 1] = to(p, a, v) / CELL), (q[a + 2] = to(p, a, d));
      return q;
    },
    all = shells.map((g) => ({ q: flat(g), i: g.i }));
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const { q } of all) for (let a = 0; a < q.length; a += 3) (x0 = min(x0, q[a])), (x1 = max(x1, q[a])), (y0 = min(y0, q[a + 1])), (y1 = max(y1, q[a + 1]));
  (x0 = floor(x0) - 2), (y0 = floor(y0) - 2);
  const w = ceil(x1) + 3 - x0,
    h = ceil(y1) + 3 - y0,
    top = new Float32Array(w * h).fill(-1e9);
  /** every square whose middle is in the triangle, with its depth there. each() may say stop */
  const over = (q, a, b, c, each) => {
    const [ax, ay, bx, by, cx, cy] = [q[a] - x0, q[a + 1] - y0, q[b] - x0, q[b + 1] - y0, q[c] - x0, q[c + 1] - y0],
      n = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(n) < 1e-6) return;
    for (let y = max(0, ceil(min(ay, by, cy) - 0.5)); y <= min(h - 1, max(ay, by, cy) - 0.5); y++)
      for (let x = max(0, ceil(min(ax, bx, cx) - 0.5)); x <= min(w - 1, max(ax, bx, cx) - 0.5); x++) {
        const s = ((x + 0.5 - ax) * (cy - ay) - (cx - ax) * (y + 0.5 - ay)) / n,
          t = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / n;
        if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue;
        if (each(y * w + x, q[a + 2] + s * (q[b + 2] - q[a + 2]) + t * (q[c + 2] - q[a + 2]))) return true;
      }
  };
  for (const { q, i } of all) for (let t = 0; t < i.length; t += 3) over(q, i[t] * 3, i[t + 1] * 3, i[t + 2] * 3, (k, z) => void (z > top[k] && (top[k] = z)));
  // the light creeps one square into the shade
  const low = new Float32Array(w * h).fill(-1e9);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      let m = 1e9;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) m = min(m, top[(y + a) * w + x + b]);
      low[y * w + x] = m;
    }
  const free = (k, z) => !(low[k] > z + NEAR),
    at = (q, a) => {
      const x = floor(q[a] - x0),
        y = floor(q[a + 1] - y0);
      return x < 1 || y < 1 || x > w - 2 || y > h - 2 || free(y * w + x, q[a + 2]);
    };
  return (g) => {
    const q = flat(g);
    return (a, b, c) => at(q, a) || at(q, b) || at(q, c) || !!over(q, a, b, c, free);
  };
}
export function shade(shells, dirs) {
  const views = dirs.map((d) => view(shells, d));
  return (p, i) => {
    const see = views.map((f) => f({ p })),
      out = new Uint8Array(i.length / 3);
    for (let t = 0; t < i.length; t += 3) see.forEach((f, k) => f(i[t] * 3, i[t + 1] * 3, i[t + 2] * 3) && (out[t / 3] |= 1 << k));
    return out;
  };
}
