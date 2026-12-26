// A place without a page, for tools/level.mjs and tools/climbs.mjs: its solid things, and what is drawn of it.
//
//   const { outs, place, starts, indoor } = await level('alley')      phys = new Solid(place, [])      every shape in phys.cols says whose it is: of
//   const { look, hit, touch, N, .. } = drawnOf(outs, { limbs, extra })      look(x, y, z, dx, dy, dz, far, backs) -> hit.d, hit.t
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { make, placeOf } from '../game/js/map/core.js';
import { limbsOf, lumpMesh } from '../game/js/map/plants.js';
const { abs, min, max, hypot, sin, cos, PI } = Math;
/** the game's own solid world. Each shape remembers which item of the place it belongs to */
export class Solid extends Physics {
  add(c) {
    const n = this.cols.length, r = super.add(c); // prettier-ignore
    for (let i = n; i < this.cols.length; i++) this.cols[i].of = c.of || '?';
    return r;
  }
}
// ---------- the level
export async function level(id) {
  if (id === 'home') {
    const R = await import('../game/js/rip/home/rooms.js'), P = await import('../game/js/rip/home/plan.js'), { garden } = await import('../game/js/rip/home/garden.js'), { rooms, col, more } = R.furnish(); // prettier-ignore
    const outs = [];
    for (const [r, q] of Object.entries(rooms)) for (const o of [q.shell, ...q.things]) outs.push([`${r}/${o === q.shell ? 'shell' : o.item.id}`, o]); // prettier-ignore
    outs.push(['garden', garden()]);
    return { outs, indoor: true, bowl: P.BOWL_AT, place: { name: 'home', surf: R.SURF, col, more, dyn: [], edge: P.EDGE, spawn: R.SPAWN, low: -2 }, starts: [...R.STANDS, ...R.PATHS.points.map(([x, y, z]) => ({ x, y, z }))] }; // prettier-ignore
  }
  let doc, C;
  if (id === 'alley') {
    const M = await import('../game/js/rip/alley/map.js'), P = await import('../game/js/rip/alley/plan.js');
    (doc = M.DOC), (C = { bowl: P.BOWL_AT, edge: P.EDGE, spawn: P.SPAWN, stands: P.STANDS, paths: P.PATHS });
  } else {
    C = (await import(`../game/js/rip/cities/${id}/map.js`)).CITY;
    doc = (await import('../game/js/rip/cities/kit/doc.js')).docOf(C);
  }
  const made = doc.items.map(make), place = placeOf(doc, made); // prettier-ignore
  place.holds = made.flatMap((o) => o.holds || []);
  Object.assign(place, { spawn: C.spawn, edge: C.edge, low: C.low, flow: C.flow });
  const outs = made.map((o) => [o.item.id, o]);
  // the caves are drawn by cavelight.js, not with the rest of the mountain
  if (id === 'timp') {
    const { shapes } = await import('../game/js/rip/cities/timp/cavern.js'),
      it = shapes();
    let r;
    while (!(r = it.next()).done);
    r.value.forEach((b, k) => outs.push(['cave ' + k, { geo: { 'near|cave': { p: b.p, n: b.n, c: b.p.map(() => 0.5), i: b.i } } }]));
  }
  if (id === 'malibu') {
    // the sand and the sea are one sheet of their own (sea.js, needs a page)
    const { sandAt } = await import('../game/js/rip/cities/malibu/ground.js'), g = { p: [], n: [], c: [], i: [] }; // prettier-ignore
    for (let x = -80; x < 80; x += 1) for (let z = -90; z < 24; z += 1) {
      const a = g.p.length / 3, y = (u, v) => max(sandAt(u, v), -0.6); // prettier-ignore
      for (const [u, v] of [[x, z], [x, z + 1], [x + 1, z + 1], [x + 1, z]]) g.p.push(u, y(u, v), v), g.c.push(0.9, 0.8, 0.6); // prettier-ignore
      g.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
    } // prettier-ignore
    for (const [a, b, c, d] of [[-900, 80, -900, 24], [80, 900, -900, 24], [-80, 80, -900, -90]]) {
      const n = g.p.length / 3; // the sea, as far as one can see
      for (const [u, v] of [[a, c], [a, d], [b, d], [b, c]]) g.p.push(u, -0.6, v), g.c.push(0.3, 0.6, 0.7); // prettier-ignore
      g.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    } // prettier-ignore
    outs.push(['sand', { geo: { 'near|sand': g } }]);
  }
  return { outs, indoor: false, bowl: C.bowl, place, starts: [C.spawn, ...(C.stands || []), ...(C.paths?.points || []).map(([x, y, z]) => ({ x, y, z }))] }; // prettier-ignore
}
/** what the pieces do not draw themselves: trunks and crowns of plants, cloth */
function grown(outs) {
  const all = [];
  for (const [name, o] of outs) {
    const wood = { p: [], n: [], c: [], i: [] }, leaf = { p: [], n: [], c: [], i: [] }, cloth = { p: [], n: [], c: [], i: [] }; // prettier-ignore
    const quad = (g, l) => {
      const a = g.p.length / 3;
      for (const q of l) g.p.push(...q);
      g.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
    };
    for (const q of o.plants || []) {
      const { lumps, limbs } = limbsOf(q);
      for (const l of lumps) {
        const { v, i } = lumpMesh(l, q.far), a = leaf.p.length / 3; // prettier-ignore
        for (const p of v) leaf.p.push(...p);
        for (const k of i) leaf.i.push(a + k);
      }
      for (const [a, b, r0, r1] of limbs)
        for (let k = 0; k < 6; k++) {
          const P = (e, r, j) => [e[0] + sin((j * PI) / 3) * r, e[1], e[2] + cos((j * PI) / 3) * r];
          quad(wood, [P(a, r0, k), P(a, r0, k + 1), P(b, r1, k + 1), P(b, r1, k)]);
        }
    }
    for (const q of o.soft || []) if (q.P?.length === 4) quad(cloth, q.P);
    all.push([name, { geo: { 'near|trunk': wood, 'near|leaf': leaf, 'near|cloth': cloth } }]);
  }
  return all;
}
/** what else the game draws there (animals, boats, the bowl), as tools/scenes/climbs-look.mjs has written it down. Nothing if it has not */
export function alsoDrawn(id) {
  const f = `previews/climbs/drawn/${id}.json`;
  if (!fs.existsSync(f)) return null;
  return JSON.parse(fs.readFileSync(f, 'utf8')).map((m) => ['also: ' + m.name, { geo: { [m.key]: { p: m.p, i: m.i } } }]);
}
/** a file of the place that draws such things (it needs a page) and has changed since. Or null */
export function staleOf(id) {
  const dir = id === 'home' || id === 'alley' ? `game/js/rip/${id}` : `game/js/rip/cities/${id}`,
    t = fs.statSync(`previews/climbs/drawn/${id}.json`).mtimeMs;
  for (const n of fs.readdirSync(dir)) if (n.endsWith('.js') && !/^(lines|signs|secrets|people)/.test(n) && fs.statSync(`${dir}/${n}`).mtimeMs > t && /THREE/.test(fs.readFileSync(`${dir}/${n}`, 'utf8'))) return n; // prettier-ignore
  return null;
}
// ---------- what is drawn: triangles, and a tree over them to look along a ray quickly
const NOT = /beam|veil|flame|shade|dust|steam/, // light: nothing one could take for a wall
  TWO = /cloth|leaf|pane|glass/; // seen from both sides, or clear
/** outs: [[name, piece], ..]. limbs: plants and cloth too. extra: more of the same kind as outs */
export function drawnOf(outs, { limbs = false, extra = [] } = {}) {
  const tri = [], of = [], col = [], both = [], key = []; // prettier-ignore
  for (const [name, o] of [...outs, ...(limbs ? grown(outs) : []), ...extra])
    for (const [k, g] of Object.entries(o.geo)) {
      if (NOT.test(k)) continue;
      for (let i = 0; i < g.i.length; i += 3) {
        const a = g.i[i] * 3, b = g.i[i + 1] * 3, c = g.i[i + 2] * 3, p = g.p; // prettier-ignore
        tri.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]);
        of.push(name);
        key.push(k);
        col.push(g.c?.length ? [g.c[a], g.c[a + 1], g.c[a + 2]] : [k.length, 9, 9]);
        both.push(TWO.test(k) ? 1 : 0);
      }
    }
  const N = of.length, V = Float64Array.from(tri), nor = new Float64Array(N * 3), area = new Float64Array(N); // prettier-ignore
  for (let t = 0; t < N; t++) {
    const q = t * 9, ux = V[q + 3] - V[q], uy = V[q + 4] - V[q + 1], uz = V[q + 5] - V[q + 2], vx = V[q + 6] - V[q], vy = V[q + 7] - V[q + 1], vz = V[q + 8] - V[q + 2]; // prettier-ignore
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1e-12;
    nor.set([x / l, y / l, z / l], t * 3);
    area[t] = l / 2;
  }
  // the tree: each box is cut in two at the mean of the middles in it, which needs no sorting
  const order = Int32Array.from({ length: N }, (_, i) => i), mid = new Float64Array(N * 3), boxes = new Float64Array(N * 12 + 12), kids = new Int32Array(N * 6 + 6); // prettier-ignore
  for (let t = 0; t < N; t++) for (let e = 0; e < 3; e++) mid[t * 3 + e] = V[t * 9 + e] + V[t * 9 + 3 + e] + V[t * 9 + 6 + e];
  let count = 0;
  (function build(a, b) {
    const n = count++, o = n * 6; // prettier-ignore
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; // prettier-ignore
    for (let i = a; i < b; i++)
      for (let q = order[i] * 9, e = q + 9; q < e; q += 3) {
        const x = V[q], y = V[q + 1], z = V[q + 2]; // prettier-ignore
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
    (boxes[o] = x0), (boxes[o + 1] = y0), (boxes[o + 2] = z0), (boxes[o + 3] = x1), (boxes[o + 4] = y1), (boxes[o + 5] = z1);
    if (b - a <= 6) return (kids[n * 3] = -1), (kids[n * 3 + 1] = a), (kids[n * 3 + 2] = b), n;
    const x = x1 - x0 >= y1 - y0 && x1 - x0 >= z1 - z0 ? 0 : y1 - y0 >= z1 - z0 ? 1 : 2;
    let mean = 0, l = a, r = b - 1; // prettier-ignore
    for (let i = a; i < b; i++) mean += mid[order[i] * 3 + x];
    mean /= b - a;
    while (l <= r) {
      if (mid[order[l] * 3 + x] < mean) l++;
      else {
        const t = order[l];
        order[l] = order[r];
        order[r--] = t;
      }
    }
    // all in one spot, or one far off from the rest: halves will do
    if (l - a < (b - a) / 50 || b - l < (b - a) / 50) l = (a + b) >> 1;
    const u = build(a, l), v = build(l, b); // prettier-ignore
    (kids[n * 3] = u), (kids[n * 3 + 1] = v);
    return n;
  })(0, N);
  const st = new Int32Array(4096);
  const hit = { d: 0, t: -1 };
  /** the first thing seen along a ray. backs: count the backs of walls too */
  function look(ox, oy, oz, dx, dy, dz, far = 1e4, backs = false) {
    hit.d = far;
    hit.t = -1;
    const B = boxes, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; // prettier-ignore
    let top = 1;
    st[0] = 0;
    while (top) {
      const n = st[--top], o = n * 6; // prettier-ignore
      const a = (B[o] - ox) * ix, b = (B[o + 3] - ox) * ix, c = (B[o + 1] - oy) * iy, d = (B[o + 4] - oy) * iy, e = (B[o + 2] - oz) * iz, f = (B[o + 5] - oz) * iz; // prettier-ignore
      if (min(max(a, b), max(c, d), max(e, f), hit.d) < max(min(a, b), min(c, d), min(e, f), 0)) continue;
      if (kids[n * 3] >= 0) { (st[top++] = kids[n * 3]), (st[top++] = kids[n * 3 + 1]); continue; } // prettier-ignore
      for (let i = kids[n * 3 + 1]; i < kids[n * 3 + 2]; i++) {
        const t = order[i], q = t * 9, face = nor[t * 3] * dx + nor[t * 3 + 1] * dy + nor[t * 3 + 2] * dz; // prettier-ignore
        if (abs(face) < 1e-9 || (face > 0 && !backs && !both[t])) continue;
        const s = ((V[q] - ox) * nor[t * 3] + (V[q + 1] - oy) * nor[t * 3 + 1] + (V[q + 2] - oz) * nor[t * 3 + 2]) / face;
        if (s < 1e-4 || s >= hit.d) continue;
        const x = ox + dx * s, y = oy + dy * s, z = oz + dz * s; // prettier-ignore
        let ok = true;
        for (let w = 0; w < 3 && ok; w++) {
          const p = q + w * 3, r = q + ((w + 1) % 3) * 3, ex = V[r] - V[p], ey = V[r + 1] - V[p + 1], ez = V[r + 2] - V[p + 2], gx = x - V[p], gy = y - V[p + 1], gz = z - V[p + 2]; // prettier-ignore
          ok = (ey * gz - ez * gy) * nor[t * 3] + (ez * gx - ex * gz) * nor[t * 3 + 1] + (ex * gy - ey * gx) * nor[t * 3 + 2] >= -1e-7;
        }
        if (ok) (hit.d = s), (hit.t = t);
      }
    }
    return hit;
  }
  return { N, V, nor, area, of, col, key, look, hit };
}
