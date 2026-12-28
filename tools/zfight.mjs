// Two surfaces in one place: they flicker, because each picture anew it is chance which one is in front.
//   node tools/zfight.mjs mexico orem        every place without names. GAP=1.5 how close, in millimetres. MOST=25 lines a place
// Goes over everything that is drawn, triangle against triangle: same plane, same side, different colour, more than a few square centimetres
// together, and open air in front. Says which piece, where, how large and how far apart.
import { level, drawnOf } from './place.mjs';
import { Out } from '../game/js/map/shape.js';
const { abs, min, max, hypot, round, floor } = Math;
const ALL = ['alley', 'home', 'mexico', 'orem', 'malibu', 'anatolia', 'timp', 'leshan', 'cuando', 'marseille', 'seattle', 'met', 'cincinnati', 'sailport'];
const GAP = (+process.env.GAP || 1.5) / 1000, MOST = +process.env.MOST || 25, LEAST = 0.0012; // prettier-ignore
// which line of the game drew a triangle: every shape asks mesh() for its material first
const mesh = Out.prototype.mesh, lines = new WeakMap(); // prettier-ignore
Error.stackTraceLimit = 14;
Out.prototype.mesh = function (o) {
  const g = mesh.call(this, o), l = lines.get(g) || lines.set(g, []).get(g); // prettier-ignore
  const s = new Error().stack.split('\n').slice(2).map((q) => q.match(/game\/js\/(.*?):(\d+):/)).filter((q) => q && !/map\/(shape|core)\.js/.test(q[1])); // prettier-ignore
  l.push([g.i.length, s.slice(0, 3).map((q) => q[1].split('/').slice(-2).join('/') + ':' + q[2]).join(' < ')]);
  return g;
};
const lineOf = (g, i) => {
  const l = lines.get(g) || [];
  let a = 0, b = l.length; // prettier-ignore
  while (a < b) { const m = (a + b) >> 1; if (l[m][0] <= i) a = m + 1; else b = m; } // prettier-ignore
  return l[a - 1]?.[1] || '?';
};
/** what two triangles in one plane have in common, in square metres, and the middle of it */
const common = (A, B) => {
  let P = A;
  for (let i = 0; i < 3 && P.length; i++) {
    const [ax, ay] = B[i], [bx, by] = B[(i + 1) % 3], s = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax), Q = []; // prettier-ignore
    for (let j = 0; j < P.length; j++) {
      const p = P[j], q = P[(j + 1) % P.length], a = s(p), b = s(q); // prettier-ignore
      if (a >= 0) Q.push(p);
      if (a * b < 0) Q.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    }
    P = Q;
  }
  let S = 0, x = 0, y = 0; // prettier-ignore
  for (let i = 0; i < P.length; i++) (S += P[i][0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * P[i][1]), (x += P[i][0]), (y += P[i][1]);
  return P.length < 3 ? null : { S: S / 2, x: x / P.length, y: y / P.length };
};
export async function fights(id) {
  const { outs } = await level(id), planes = new Map(), T = []; // prettier-ignore
  for (const [name, o] of outs)
    for (const [k, g] of Object.entries(o.geo)) {
      if (/pic$/.test(k)) continue;
      const m = k.split('|')[1], p = g.p, order = m === 'mark' ? 1 : 0; // prettier-ignore
      for (let i = 0; i < g.i.length; i += 3) {
        const [a, b, c] = [g.i[i] * 3, g.i[i + 1] * 3, g.i[i + 2] * 3], u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]; // prettier-ignore
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n); // prettier-ignore
        if (l < LEAST) continue;
        for (let q = 0; q < 3; q++) n[q] /= l;
        const d = n[0] * p[a] + n[1] * p[a + 1] + n[2] * p[a + 2], w = abs(n[0]) > 0.6 ? 0 : abs(n[1]) > 0.6 ? 1 : 2, x = w === 0 ? 1 : 0, y = w === 2 ? 1 : 2, s = (w === 1 ? -1 : 1) * n[w] > 0; // prettier-ignore
        let V = [a, b, c].map((q) => [p[q + x], p[q + y]]);
        if (!s) V.reverse();
        const X = V.map((q) => q[0]), Y = V.map((q) => q[1]), t = { name, g, i, m, order, n, d, w, x, y, V, x0: min(...X), x1: max(...X), y0: min(...Y), y1: max(...Y), c: [g.c[a], g.c[a + 1], g.c[a + 2]] }; // prettier-ignore
        T.push(t);
        const h = n.map((q) => round(q * 60)).join() + ',' + round(d / 0.05);
        (planes.get(h) || planes.set(h, []).get(h)).push(t);
      }
    }
  const { look } = drawnOf(outs), found = new Map(); // prettier-ignore
  for (const l of planes.values()) {
    l.sort((a, b) => a.x0 - b.x0);
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length && l[j].x0 < l[i].x1; j++) {
        const A = l[i], B = l[j]; // prettier-ignore
        if (B.y0 >= A.y1 || B.y1 <= A.y0 || A.order !== B.order || abs(A.d - B.d) > GAP * 4) continue;
        if (A.m === B.m && A.c.every((v, q) => abs(v ** 0.45 - B.c[q] ** 0.45) < 0.02)) continue;
        const o = common(A.V, B.V);
        if (!o || o.S * 1 < LEAST) continue;
        const at = (t) => (t.d - t.n[t.x] * o.x - t.n[t.y] * o.y) / t.n[t.w], a = at(A), b = at(B), gap = abs(a - b) * abs(A.n[A.w]); // prettier-ignore
        if (gap > GAP) continue;
        const P = [0, 0, 0]; (P[A.x] = o.x), (P[A.y] = o.y), (P[A.w] = max(a * A.n[A.w], b * A.n[A.w]) / A.n[A.w]); // prettier-ignore
        if (A.n[1] < -0.9 && P[1] < 0.15) continue; // the underside of what stands on the ground
        const e = 0.006, h = look(P[0] + A.n[0] * e, P[1] + A.n[1] * e, P[2] + A.n[2] * e, ...A.n, 0.12, true); // prettier-ignore
        if (h && h.d < 0.12) continue; // something lies on both
        const key = [lineOf(A.g, A.i) + ' ' + A.m, lineOf(B.g, B.i) + ' ' + B.m].sort().join('  x  '), f = found.get(key) || found.set(key, { S: 0, n: 0, big: 0 }).get(key), S = o.S / abs(A.n[A.w]); // prettier-ignore
        (f.S += S), f.n++;
        if (S > f.big) Object.assign(f, { big: S, P, name: A.name === B.name ? A.name : A.name + ' + ' + B.name, gap, nn: A.n, c: [A.c, B.c] });
      }
  }
  return [...found].sort((a, b) => b[1].S - a[1].S);
}
if (process.argv[1]?.endsWith('zfight.mjs'))
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : ALL) {
    const t = performance.now(), l = await fights(id), hex = (c) => '#' + c.map((v) => round(min(1, v) ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join(''); // prettier-ignore
    console.log(`== ${id}: ${l.length} pairs, ${l.reduce((s, q) => s + q[1].S, 0).toFixed(2)} m2 (${((performance.now() - t) / 1000).toFixed(0)} s)`);
    for (const [k, f] of l.slice(0, MOST)) console.log(`  ${(f.S * 1e4).toFixed(0).padStart(6)} cm2 ${String(f.n).padStart(4)}x  [${f.name}] ${k}  at ${f.P.map((v) => v.toFixed(2))} n ${f.nn.map((v) => v.toFixed(1))} gap ${(f.gap * 1000).toFixed(1)}mm ${f.c.map(hex).join(' ')}`); // prettier-ignore
  }
