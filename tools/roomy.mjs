// How much room a place gives: along its ways, how far one sees free floor at knee height, how wide the way is, and how many things stand within 5 m.
// The Met is the yardstick.   node tools/roomy.mjs [place ..]      WORST=6 also lists the tightest spots
import fs from 'fs';
const root = new URL('../game/js/rip/', import.meta.url), at = (p) => new URL(p, root).href;
const { solid } = await import(at('cities/kit/check.js'));
const ids = process.argv[2] ? process.argv.slice(2) : fs.readdirSync(new URL('cities/', root)).filter((d) => d !== 'kit');
const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
for (const id of ids) {
  const M = await import(at(`cities/${id}/map.js`)), C = M.CITY || Object.values(M).find((v) => v?.spawn), { outs, phys } = solid(C), P = C.paths.points, S = [];
  // things: what is low enough to stand in the way, seen as clusters of corners in cells of 0.5 m
  const cells = new Map();
  for (const o of outs) for (const [k, g] of Object.entries(o.geo)) if (k.startsWith('near') && !/ground|pic/.test(k)) for (let i = 0; i < g.p.length; i += 9) { const y = g.p[i + 1], c = Math.floor(g.p[i] * 2) + ',' + Math.floor(g.p[i + 2] * 2); const l = cells.get(c) || cells.set(c, []).get(c); l.push(y); }
  for (const [a, b] of C.paths.links) { const p = P[a], q = P[b], n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[2] - q[2]) / 2)); for (let i = 0; i < n; i++) S.push([0, 1, 2].map((k) => p[k] + ((q[k] - p[k]) * i) / n)); }
  const free = [], wide = [], full = [], spots = [];
  for (const [x, y, z] of S) {
    const D = Array.from({ length: 24 }, (_, i) => { const h = phys.ray(x, y + 0.5, z, Math.sin((i * Math.PI) / 12), 0, Math.cos((i * Math.PI) / 12), 20); return typeof h === 'number' ? h : (h?.t ?? h?.d ?? 20); }).map((d) => (d > 0 && d < 20 ? d : 20));
    let w = 99; for (let i = 0; i < 12; i++) w = Math.min(w, D[i] + D[i + 12]);
    let n = 0; for (let i = -10; i < 10; i++) for (let j = -10; j < 10; j++) if (i * i + j * j < 100) { const l = cells.get(Math.floor(x * 2 + i) + ',' + Math.floor(z * 2 + j)); if (l?.some((v) => v > y + 0.12 && v < y + 2)) n++; }
    const f = D.reduce((a, b) => a + b) / 24; free.push(f), wide.push(w), full.push((n / 314) * 100), spots.push([f - n / 60, x, y, z, f, w, n]);
  }
  console.log(id.padEnd(11), `free view ${med(free).toFixed(1).padStart(5)} m   narrowest ${med(wide).toFixed(1).padStart(5)} m   floor with things on it ${med(full).toFixed(0).padStart(3)} %   ways ${S.length * 2} m`);
  if (+process.env.WORST) for (const s of spots.sort((a, b) => a[0] - b[0]).slice(0, +process.env.WORST)) console.log('     ', s.slice(1, 4).map((v) => v.toFixed(1)).join(', '), ` view ${s[4].toFixed(1)}  wide ${s[5].toFixed(1)}  full ${((s[6] / 314) * 100).toFixed(0)}%`);
}
