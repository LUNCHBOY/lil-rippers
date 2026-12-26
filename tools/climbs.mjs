// Goes to every edge of a place that a player can get to and tries to climb it the way players do. docs/PARKOUR.md says what has to happen
// ("The promise"); here is what happens. No page. The same answer every time.
//
//   node tools/climbs.mjs <place> [quick=1] [more=1] [only=x,y,z,r [show=1]] [out=file]
//
// 1 where a player can get to: on foot, and from there with every climb and jump that works, over and over
// 2 the edges there, from the solid shapes alone. The mover is not asked: otherwise it would only prove itself
// 3 each edge tried: standing, walking, running, sprinting, jumping early, on time and late, from square, 30 and 55 degrees, in the middle
//   and near both ends
//   (show=1 prints the way of every try that fails, a line every 4 ticks: gap to the edge, height under it, what the body does)
//   A try that ought to work and does not is made again in an empty yard, at an edge of the same height, width, thickness and length:
//   MOVER    it fails there too: the rules in sim/mover.js. Nothing to repair in the place
//   HERE     it works there: something round this edge is in the way. It is tried with each neighbour taken away; the list says which
//   PLACE    an edge where nothing can work, or that one nearly reaches: the place has to change
// 4 on the way and with people who run into everything:
//   PHASE    the core of the body was in something solid      WARP    moved further in a tick than its speed allows
//   TRAP     no way out of a small spot                       JITTER  shakes while pushing into a corner
// 5 what is drawn against what is solid, where a body gets to:
//   GHOST    a body stands in something drawn as solid         UNSEEN  something solid stops it that is not drawn
//   FLOAT    stands above or in what is drawn as the floor     BORDER  the end of the place, and nothing there to see
// Animals, boats and the bowl are drawn by the game itself: DRAWN=<place> node tools/look.mjs tools/scenes/climbs-look.mjs writes them down
// once. The same file takes a picture of any line of the list.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { level, drawnOf, alsoDrawn, staleOf, Solid } from './place.mjs';
import { pack, BTN } from '../game/js/sim/input.js';
import { TICK } from '../game/js/sim/sim.js';
import { MOVE } from '../game/js/sim/state.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { become } from '../game/js/net/cast.js';
import { inside } from '../game/js/rip/roam/near.js';
import { hash } from '../game/js/sim/dmath.js';
const { abs, min, max, hypot, floor, ceil, round, sin, cos, atan2, sqrt, PI } = Math,
  arg = Object.fromEntries(process.argv.slice(3).map((a) => a.split('='))),
  id = process.argv[2] || 'alley',
  QUICK = arg.quick === '1',
  MORE = arg.more === '1',
  ONLY = arg.only?.split(',').map(Number),
  T0 = Date.now(),
  clock = {},
  // seconds since the start
  lap = (k) => (clock[k] = ((Date.now() - T0) / 1000).toFixed(0));
// ---------- the promise, in metres over the feet
const STEP = 0.42, LOW = 1.22, REACH = 2.05, HIGH = 3, SEEN = 3.2; // prettier-ignore
/** soft or not a thing one could walk against: a body may be in it. By what it is made of, and by name. The only list of exceptions */
const SOFT = /cloth|leaf|mark|pic|water|pane/,
  SOFT_NAMES = /wires|flores|^\w+\/(fig|tub) \d|^(fig|tub) \d|strings|lantern|bunting|river|water|pool|falls|lilies|reeds|papyrus|straw|shadows|sand and sea|butterfl|grass|flower|jets/;
/** solid, but nobody means to climb it: crowns of trees, bushes. By surface */
const GREEN = /^(palm|plant|trees|thorn|reed|leaf|leaves|bush|hedge)$/;
const NAME = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k.toLowerCase()]));
const { outs, place, starts, bowl } = await level(id),
  also = alsoDrawn(id),
  { N, of, key, look, hit } = drawnOf(outs, { limbs: true, extra: also || [] });
let phys = new Solid(place, []),
  sim = simOf(place, phys),
  p = sim.players[0],
  yard = false, // in the empty yard: no border
  quiet = false; // nothing is noted down
{
  const old = also && staleOf(id);
  if (old) console.error(`${id}: ${old} is newer than what was written down of its animals, boats and so on. If those have changed: DRAWN=${id} node tools/look.mjs tools/scenes/climbs-look.mjs`);
}
const out = [], say = (s = '') => out.push(s); // prettier-ignore
/** the first drawn thing that is not soft, however much soft is in front of it */
function hard(x, y, z, dx, dy, dz, far) {
  let a = 0;
  for (let k = 0; k < 8; k++) {
    look(x + dx * a, y + dy * a, z + dz * a, dx, dy, dz, far - a, true);
    if (hit.t < 0 || !soft(hit.t)) return void (hit.d += a);
    a += hit.d + 0.002;
  }
  hit.t = -1;
}
const soft = (t) => SOFT.test(key[t]) || SOFT_NAMES.test(of[t]);
/** may a player be here? The same limits as in the game: the ring round the place, and water that carries one back */
const at0 = { x: 0, y: 0, z: 0 };
const within = (x, y, z) => {
  if (yard) return true;
  (at0.x = x), (at0.y = y), (at0.z = z);
  if (place.flow) {
    place.flow(at0);
    if (abs(at0.x - x) + abs(at0.z - z) > 0.004) return false;
  }
  return !place.edge || inside(place.edge, at0);
};
const near = (x, y, z) => { const h = phys.near(x, y, z, 0, 'feet', true); return h.s === null ? 9 : h.d; }; // prettier-ignore

// ---------- the solid world as columns: what is cut by a straight line up through (x, z). Exact, shape by shape
const CELL = 0.5;
function columns(phys) {
  const cols = new Map();
  for (const k of phys.cols) {
    if (k.airy) continue;
    let ex = k.hx, ez = k.hz; // prettier-ignore
    if (k.t === 'box' && k.r) (ex = abs(k.r[0]) * k.hx + abs(k.r[3]) * k.hy + abs(k.r[6]) * k.hz), (ez = abs(k.r[2]) * k.hx + abs(k.r[5]) * k.hy + abs(k.r[8]) * k.hz); // prettier-ignore
    else if (k.t === 'cyl' || k.t === 'cup') ex = ez = k.rad + (k.wall || 0);
    (k.ex = ex + 1e-6), (k.ez = ez + 1e-6);
    for (let a = floor((k.x - ex) / CELL); a <= floor((k.x + ex) / CELL); a++)
      for (let b = floor((k.z - ez) / CELL); b <= floor((k.z + ez) / CELL); b++) {
        const q = a * 65536 + b;
        (cols.get(q) || cols.set(q, []).get(q)).push(k);
      }
  }
  return cols;
}
let cols = columns(phys);
let lo = 0, hi = 0; // prettier-ignore
/** the part of the line that lies in shape k, over (x, z): lo..hi */
function cut(k, X, Z) {
  const x = X - k.x, z = Z - k.z; // prettier-ignore
  if (abs(x) > k.ex || abs(z) > k.ez) return false;
  lo = -1e9;
  hi = 1e9;
  if (k.t === 'box') {
    const r = k.r;
    if (!r) return abs(x) <= k.hx && abs(z) <= k.hz && ((lo = k.y - k.hy), (hi = k.y + k.hy), true);
    for (let i = 0; i < 3; i++) {
      const a = r[i * 3] * x + r[i * 3 + 2] * z, b = r[i * 3 + 1], h = i ? (i === 1 ? k.hy : k.hz) : k.hx; // prettier-ignore
      if (abs(b) < 1e-9) {
        if (abs(a) > h) return false;
      } else (lo = max(lo, min((-h - a) / b, (h - a) / b))), (hi = min(hi, max((-h - a) / b, (h - a) / b)));
    }
  } else if (k.t === 'tri') {
    const [ex, ey, ez] = k.e, [fx, fy, fz] = k.f, D = ex * fz - ez * fx, a = x - k.ax, b = z - k.az; // prettier-ignore
    if (abs(D) < 1e-9) return false;
    const u = (a * fz - b * fx) / D, v = (ex * b - ez * a) / D; // prettier-ignore
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) return false;
    lo = hi = k.ay + u * ey + v * fy;
  } else if (k.t === 'rod') {
    const w = x * k.ux + z * k.uz, ax = x - w * k.ux, ay = -w * k.uy, az = z - w * k.uz, bx = -k.uy * k.ux, by = 1 - k.uy * k.uy, bz = -k.uy * k.uz; // prettier-ignore
    const a = bx * bx + by * by + bz * bz, b = ax * bx + ay * by + az * bz, c = ax * ax + ay * ay + az * az - k.rad * k.rad, d = b * b - a * c; // prettier-ignore
    if (a < 1e-9) {
      if (c > 0) return false;
    } else if (d < 0) return false;
    else (lo = (-b - sqrt(d)) / a), (hi = (-b + sqrt(d)) / a);
    if (abs(k.uy) < 1e-9) {
      if (abs(w) > k.l) return false;
    } else (lo = max(lo, min((-k.l - w) / k.uy, (k.l - w) / k.uy))), (hi = min(hi, max((-k.l - w) / k.uy, (k.l - w) / k.uy)));
  } else {
    const l = hypot(x, z);
    if (k.t === 'ball') {
      if (l > k.rad) return false;
      hi = sqrt(k.rad * k.rad - l * l);
      lo = -hi;
    } else {
      if (k.t === 'cup' ? abs(l - k.rad) > k.wall : l > k.rad) return false;
      lo = -k.hy;
      hi = k.hy;
    }
  }
  if (lo > hi) return false;
  lo += k.y;
  hi += k.y;
  return true;
}
const NO = -1e9;
/** the highest top at or under y. NO: nothing there. IN: y itself is in something */
const IN = 1e9;
function under(x, z, y) {
  let best = NO;
  for (const k of cols.get(floor(x / CELL) * 65536 + floor(z / CELL)) || []) {
    if (!cut(k, x, z) || lo > y) continue;
    if (hi > y) return IN;
    if (hi > best) best = hi;
  }
  return best;
}
/** is there room for a body with its feet at y? high: how tall it is */
function room(x, y, z, high = 1.74, r = 0.24) {
  for (let c = STEP + r; ; c += 0.36) {
    const h = min(c, high - r);
    if (near(x, y + h, z) < r) return false;
    if (c >= high - r) return true;
  }
}
const steep = (x, y, z) => { const h = phys.near(x, y + 0.03, z, 0, 'feet', true); return h.s !== null && h.d < 0.05 && h.ny < 0.6; }; // prettier-ignore
/** the shapes that stand within half a metre of (x, z), at any height */
function about(x, z) {
  const l = new Set();
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const k of cols.get((floor(x / CELL) + a) * 65536 + floor(z / CELL) + b) || []) l.add(k); // prettier-ignore
  return l;
}
/** the item of the place that a point lies on */
function whose(x, y, z) {
  let best = 0.6, o = '?'; // prettier-ignore
  for (const k of about(x, z)) {
    const d = abs(phys._d(k, x, y, z));
    if (d < best) (best = d), (o = k.of);
  }
  return o;
}

// ---------- 1 where one can get to: spots a quarter of a metre apart, one over the other where there are floors
const GRID = 0.25,
  nodes = [],
  colsOf = new Map(), // the spots of one column
  todo = [],
  drops = []; // where the floor ends: from there one may jump
const colKey = (i, k) => i * 65536 + k;
const nodeAt = (x, y, z, tol = 0.25) => {
  for (const n of colsOf.get(colKey(round(x / GRID), round(z / GRID))) || []) if (abs(n.y - y) <= tol) return n;
  return null;
};
function add(i, k, y, how) {
  const x = i * GRID, z = k * GRID, q = colKey(i, k), l = colsOf.get(q) || []; // prettier-ignore
  for (const n of l) if (abs(n.y - y) < 0.25) return null;
  if (!room(x, y, z) || steep(x, y, z) || !within(x, y, z)) return null;
  const n = { i, k, x, y, z, how, n: nodes.length, area: 0 };
  l.push(n);
  colsOf.set(q, l);
  nodes.push(n);
  todo.push(n);
  return n;
}
/** somebody stands there now: every spot round it that has room counts */
function reached(x, y, z, how) {
  for (const i of new Set([floor(x / GRID), ceil(x / GRID)]))
    for (const k of new Set([floor(z / GRID), ceil(z / GRID)])) {
      const f = under(i * GRID, k * GRID, y + STEP);
      if (f > NO && f < IN && abs(f - y) < STEP) add(i, k, f, how);
    }
}
const EIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // prettier-ignore
function flood() {
  while (todo.length) {
    const n = todo.pop();
    for (const [a, b] of EIGHT) {
      const i = n.i + a, k = n.k + b, x = i * GRID, z = k * GRID, f = under(x, z, n.y + STEP); // prettier-ignore
      if (f === IN) continue;
      if (f > n.y - STEP) add(i, k, f, 'walk');
      else if (room(x, n.y, z) && within(x, n.y, z)) {
        if (n.y - f > 0.7) drops.push([n, a, b]);
        if (f > (place.low ?? 0) - 1) add(i, k, f, 'drop');
      }
    }
  }
}

// ---------- one person who does as they are told, watched all the time
const found = new Map();
/** the same thing in the same corner only once, with how often and the worst of it */
function note(kind, what, x, y, z, bad = 1, how = '', step = 1.2) {
  if (yard || quiet) return;
  const k = `${kind} ${what} ${round(x / step)} ${round(y / step)} ${round(z / step)}`, f = found.get(k); // prettier-ignore
  if (!f) found.set(k, { kind, what, n: 1, bad, how, at: [x, y, z] });
  else if ((f.n++, bad > f.bad)) (f.bad = bad), (f.how = how), (f.at = [x, y, z]);
}
let doing = '', // for the list: how to do it again
  ticks = 0;
/** stands there, and has come to rest */
const put = (x, y, z) => {
  sim.join(0, x, y, z);
  for (let t = 0; t < 3; t++) sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 })]);
};
function tick(yaw, b, mag = 1) {
  const x = p.x, y = p.y, z = p.z, v0 = hypot(p.vx + p.mvx, p.vz + p.mvz), w0 = abs(p.vy) + abs(p.gv), m0 = p.mode; // prettier-ignore
  sim.step([pack({ b, mx: 0, mz: mag, yaw, pitch: 0 })]);
  ticks++;
  // further than its speed allows. Out of a wall it is pushed at most 0.19 m by the rules, and up a kerb at most a step
  const d = hypot(p.x - x, p.z - z), v = max(v0, hypot(p.vx + p.mvx, p.vz + p.mvz)), up = p.y - y, w = max(w0, abs(p.vy) + abs(p.gv)); // prettier-ignore
  const far = max(d - min(v, 12) * TICK - 0.1, abs(up) - min(w, 25) * TICK - 0.15);
  const [hx, , hz] = sim.respawn;
  if (far > 3 && hypot(p.x - hx, p.z - hz) < 0.5) note('WARP', 'FELL OUT of the place, and was put back at the start', x, y, z, far, doing, 2.5);
  else if (far > 0) note('WARP', NAME[m0] + (p.mode === m0 ? '' : ' > ' + NAME[p.mode]), x, y, z, far, `${doing}, ${hypot(d, up).toFixed(2)} m to ${spotOf(p)}`, 2.5);
  // the core of the body: what is lower than a step is under its feet, and in the air the feet are tucked in
  const hiY = 1.74 - 0.76 * p.low - 0.2, air = p.mode === MOVE.AIR || p.mode >= MOVE.WALLRUN && p.mode <= MOVE.HANG; // prettier-ignore
  for (let h = min(air ? 0.55 : 0.68, hiY); ; h += 0.35) {
    const c = min(h, hiY), q = near(p.x, p.y + c, p.z); // prettier-ignore
    if (q < 0.1) {
      note('PHASE', `${NAME[p.mode]}, in ${whose(p.x, p.y + c, p.z)}`, p.x, p.y, p.z, 0.2 - q, `${doing}, ${c.toFixed(1)} m over the feet`, 2.5);
      break;
    }
    if (h >= hiY) break;
  }
  return d;
}
const spotOf = (o) => [o.x, o.y, o.z].map((v) => v.toFixed(2)).join(' ');
const stands = () => p.mode === MOVE.GROUND || p.mode === MOVE.LAND || p.mode === MOVE.ROLL || p.mode === MOVE.SLIDE;

// ---------- 2 the edges, from the shapes
const edges = []; // points along every rim of every shape: x, y, z and the way out (nx, nz)
{
  const GAP = 0.3;
  const line = (a, b, nx, nz, k) => {
    const L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = hypot(nx, nz); // prettier-ignore
    if (L < 0.02 || l < 1e-6 || abs(b[1] - a[1]) > L * 0.5) return;
    const n = max(1, round(L / GAP)), e = min(0.08, L / 4) / L; // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const t = n === 1 && L < 0.25 ? 0.5 : e + ((1 - 2 * e) * i) / n;
      edges.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, nx: nx / l, nz: nz / l, k });
      if (n === 1 && L < 0.25) break;
    }
  };
  const mesh = new Map(), mm = (v) => v.map((c) => round(c * 500)).join(); // prettier-ignore
  const tris = [];
  for (const k of phys.cols) {
    if (k.airy || GREEN.test(k.s)) continue;
    if (k.t === 'box') {
      const r = k.r || [1, 0, 0, 0, 1, 0, 0, 0, 1], h = [k.hx, k.hy, k.hz], ax = [0, 1, 2].map((i) => [r[i * 3], r[i * 3 + 1], r[i * 3 + 2]]); // prettier-ignore
      // the side that looks up most is its top
      let t = 1;
      for (const i of [0, 2]) if (abs(ax[i][1]) > abs(ax[t][1]) + 1e-6) t = i;
      const s = ax[t][1] < 0 ? -1 : 1, [u, v] = [0, 1, 2].filter((i) => i !== t); // prettier-ignore
      const P = (a, b) => [0, 1, 2].map((c) => [k.x, k.y, k.z][c] + ax[t][c] * h[t] * s + ax[u][c] * h[u] * a + ax[v][c] * h[v] * b);
      for (const q of [1, -1]) line(P(q, -1), P(q, 1), ax[u][0] * q, ax[u][2] * q, k), line(P(-1, q), P(1, q), ax[v][0] * q, ax[v][2] * q, k);
    } else if (k.t === 'cyl' || k.t === 'cup' || k.t === 'ball') {
      // a ball is climbed where it gets steeper than one can stand on
      const R = k.t === 'ball' ? k.rad * 0.75 : k.rad + (k.wall || 0), y = k.y + (k.t === 'ball' ? k.rad * 0.66 : k.hy), n = max(8, round((R * 2 * PI) / GAP)); // prettier-ignore
      if (R > 0.02) for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; edges.push({ x: k.x + sin(a) * R, y, z: k.z + cos(a) * R, nx: sin(a), nz: cos(a), k }); } // prettier-ignore
    } else if (k.t === 'rod' && abs(k.uy) < 0.5) {
      const l = hypot(k.ux, k.uz), nx = k.uz / l, nz = -k.ux / l; // prettier-ignore
      for (const s of [1, -1]) {
        const o = [nx * s * k.rad * 0.7, k.rad * 0.7, nz * s * k.rad * 0.7];
        line([k.x - k.ux * k.l + o[0], k.y - k.uy * k.l + o[1], k.z - k.uz * k.l + o[2]], [k.x + k.ux * k.l + o[0], k.y + k.uy * k.l + o[1], k.z + k.uz * k.l + o[2]], nx * s, nz * s, k);
      }
    } else if (k.t === 'tri') {
      const A = [k.x + k.ax, k.y + k.ay, k.z + k.az], B = A.map((v, i) => v + k.e[i]), C = A.map((v, i) => v + k.f[i]); // prettier-ignore
      const n = [k.e[1] * k.f[2] - k.e[2] * k.f[1], k.e[2] * k.f[0] - k.e[0] * k.f[2], k.e[0] * k.f[1] - k.e[1] * k.f[0]], ny = abs(n[1]) / hypot(...n); // prettier-ignore
      for (const [a, b, c] of [[A, B, C], [B, C, A], [C, A, B]]) { // prettier-ignore
        const q = [mm(a), mm(b)].sort().join('|');
        if (ny > 0.6) mesh.set(q, (mesh.get(q) || 0) + 1);
        tris.push([a, b, c, ny, q, k]);
      }
    }
  }
  // the rim of a skin: where only one flat triangle ends. Or the upper side of a wall that has no top
  for (const [a, b, c, ny, q, k] of tris) {
    const dx = b[0] - a[0], dz = b[2] - a[2], s = (c[0] - a[0]) * dz - (c[2] - a[2]) * dx > 0 ? -1 : 1; // prettier-ignore
    if (ny > 0.6) mesh.get(q) === 1 && line(a, b, dz * s, -dx * s, k);
    else if (ny < 0.3 && !mesh.has(q) && c[1] < min(a[1], b[1]) - 0.2) line(a, b, dz, -dx, k), line(a, b, -dz, dx, k);
  }
}
/** is it an edge at all: air over it, and lower ground in front? How deep is what lies behind it? */
function rim(e) {
  const { x, y, z, nx, nz } = e;
  if (y < (place.low ?? 0) - 1 || (ONLY && hypot(x - ONLY[0], y - ONLY[1], z - ONLY[2]) > ONLY[3] + 6)) return false;
  const top = under(x - nx * 0.012, z - nz * 0.012, y + 0.06);
  if (top === IN || abs(top - y) > 0.08) return false;
  if (near(x - nx * 0.02, y + 0.14, z - nz * 0.02) < 0.07) return false;
  for (const o of [0.07, 0.15, 0.25]) if (under(x + nx * o, z + nz * o, y + 0.1) > y - 0.3) return false;
  // inwards: how wide the top is, and whether a wall goes on up from it
  e.wide = 9;
  e.wall = false;
  for (let q = 0.03, last = y; q < 1.3; q += 0.04) {
    const f = under(x - nx * q, z - nz * q, last + 0.35);
    if (f === IN || near(x - nx * q, last + 0.4, z - nz * q) < 0.02) { e.wide = q; e.wall = true; break; } // prettier-ignore
    if (f < last - 0.35) { e.wide = q; break; } // prettier-ignore
    last = f;
  }
  return !(e.wall && e.wide < 0.12); // a moulding on a wall is no edge
}
/** where somebody stands in front of it: the nearest spot, the highest if there are several. Leaves e.g (its floor), e.d and e.h */
function front(e) {
  for (const d of [0.4, 0.55, 0.7, 0.9]) {
    const x = e.x + e.nx * d, z = e.z + e.nz * d; // prettier-ignore
    let n = null;
    for (const [i, k] of [[floor(x / GRID), floor(z / GRID)], [ceil(x / GRID), floor(z / GRID)], [floor(x / GRID), ceil(z / GRID)], [ceil(x / GRID), ceil(z / GRID)]]) // prettier-ignore
      for (const q of colsOf.get(colKey(i, k)) || []) if (q.y < e.y - STEP - 0.03 && q.y > e.y - SEEN && (!n || q.y > n.y)) n = q;
    if (!n) continue;
    const g = under(x, z, n.y + STEP);
    if (g === IN || abs(g - n.y) > 0.3 || !room(x, g, z, 1.74, 0.23)) continue;
    // nothing over the head on the way up, and the edge can be seen from there
    let ok = true;
    for (let y = g + 1.5; y < e.y + 0.2 && ok; y += 0.2) ok = near(x, y, z) > 0.2;
    for (let q = 0.03; q < d && ok; q += 0.1) ok = near(e.x + e.nx * q, e.y + 0.1, e.z + e.nz * q) > 0.03;
    if (!ok) continue;
    e.g = g;
    e.d = d;
    e.h = e.y - g;
    return true;
  }
  return false;
}
/** what is behind it, by looking alone: a place to stand, to crouch, the other side. Or what is in the way */
function behind(e) {
  const { x, y, z, nx, nz } = e, o = { stand: false, low: false, over: false, border: false, way: true, why: '' }; // prettier-ignore
  const at = (q, s) => [x - nx * q + nz * s, z - nz * q - nx * s];
  let clutter = false, ceiling = false; // prettier-ignore
  for (const q of [0.22, 0.34, 0.46, 0.6])
    for (const s of [0, 0.15, -0.15, 0.3, -0.3]) {
      const [a, b] = at(q, s), f = under(a, b, y + 0.35); // prettier-ignore
      if (f === IN || f < y - 0.3 || steep(a, f, b)) { if (f === IN) clutter = true; continue; } // prettier-ignore
      // both feet: the top of a railing is no place to stand
      if (![0.13, -0.13].every((w) => { const [c, d] = at(q, s + w), g = under(c, d, y + 0.35); return g < IN && abs(g - f) < 0.2; })) continue; // prettier-ignore
      const high = room(a, f, b, 1.74), low = high || room(a, f, b, 1); // prettier-ignore
      if (!low) { near(a, f + 1.5, b) < 0.24 && near(a, f + 0.9, b) < 0.24 ? 0 : near(a, f + 0.75, b) >= 0.24 ? (ceiling = true) : (clutter = true); continue; } // prettier-ignore
      if (!within(a, f, b)) { o.border = true; continue; } // prettier-ignore
      if (high) o.stand = true;
      else o.low = true;
    }
  if (e.wide <= 1.15 && !e.wall)
    for (const s of [0, 0.3, -0.3]) {
      const [a, b] = at(e.wide + 0.42, s), [c, d] = at(e.wide / 2, s), f = under(a, b, y + 0.1); // prettier-ignore
      if (f === IN || !room(a, max(f, y - 0.75), b, 1.74) || near(c, y + 0.35, d) < 0.17 || near(c, y + 0.8, d) < 0.17) continue;
      if (within(a, f, b)) o.over = true;
      else o.border = true;
    }
  // the way up: the body in front of the edge, as high as it has to get
  const w = o.stand || o.over ? 1.3 : 0.85;
  for (const q of [0.34, 0.1]) for (let c = 0.3; c <= w; c += 0.2) if (near(x + nx * q, y + c, z + nz * q) < 0.17) o.way = false;
  o.hang = near(x + nx * 0.34, y - 0.2, z + nz * 0.34) > 0.18 && near(x + nx * 0.34, y - 0.6, z + nz * 0.34) > 0.18 && near(x + nx * 0.34, y - 1, z + nz * 0.34) > 0.18;
  if (!o.stand && !o.low && !o.over) o.why = o.border ? 'border' : !o.way ? 'overhang' : e.wall && e.wide < 0.5 ? 'wall' : ceiling ? 'ceiling' : clutter ? 'cluttered' : 'narrow'; // prettier-ignore
  else if (!o.way) o.why = 'overhang';
  return o;
}

// ---------- 3 a try
const TRIES = {
  //        from, m   buttons            jump at, m       least run-up
  stand: { from: 0, b: 0 },
  walk: { from: 1.2, b: 0, mag: 0.5, least: 0.7 },
  run: { from: 2.2, b: 0, least: 1 },
  sprint: { from: 3.4, b: BTN.SPRINT, least: 2 },
  'jump standing': { from: 0, b: 0, jump: 9 },
  'jump early': { from: 3.2, b: 0, jump: 1.9, least: 2.6 },
  'jump on time': { from: 2.4, b: 0, jump: 1.15, least: 1.8 },
  'jump late': { from: 2.2, b: 0, jump: 0.55, least: 1.2 },
  'jump sprinting': { from: 3.4, b: BTN.SPRINT, jump: 1.5, least: 2.4 },
};
const ROWS = [
  { name: `${STEP} to ${LOW}`, from: STEP + 0.03, to: LOW - 0.03, tries: ['stand', 'walk', 'run', 'sprint', 'jump on time', 'jump standing'], few: ['stand', 'run', 'jump on time'], weight: 3 },
  { name: `${LOW} to ${REACH}`, from: LOW - 0.03, to: REACH - 0.02, tries: ['sprint', 'jump standing', 'jump early', 'jump on time', 'jump late'], few: ['sprint', 'jump standing', 'jump on time'], weight: 2 },
  { name: `${REACH} to ${HIGH}`, from: REACH - 0.02, to: HIGH, tries: ['jump standing', 'jump early', 'jump on time', 'jump late', 'jump sprinting'], few: ['jump standing', 'jump on time', 'jump late'], weight: 1 },
]; // prettier-ignore
const rowOf = (h) => ROWS.find((r) => h >= r.from && h < r.to);
/** can one walk here from the last spot, whose floor is at g? The floor, or null */
const step = (x, z, g) => { const f = under(x, z, g + STEP); return f === IN || f < g - STEP || !room(x, f, z, 1.74, 0.23) || !within(x, f, z) ? null : f; }; // prettier-ignore
/** -> { res: up | over | hang | none | past | under, .. } or null when there is no room to try it like this */
function attempt(e, deg, kind, side = [-0.6, 0.6], most = 9) {
  const T = TRIES[kind], a = atan2(-e.nx, -e.nz) + (deg * PI) / 180, dx = sin(a), dz = cos(a), c = cos((deg * PI) / 180); // prettier-ignore
  const start = max(0.36, e.d > 0.42 ? e.d : 0) / c;
  // the way there, backwards from the edge
  let far = start, g = step(e.x - dx * far, e.z - dz * far, e.g); // prettier-ignore
  if (g === null) return null;
  while (far < start + min(T.from, most)) {
    const f = step(e.x - dx * (far + 0.2), e.z - dz * (far + 0.2), g);
    if (f === null) break;
    far += 0.2;
    g = f;
  }
  if (far - start < (T.least || 0)) return null;
  put(e.x - dx * far, g, e.z - dz * far);
  doing = `${kind} ${deg}° at ${[e.x, e.y, e.z].map((v) => v.toFixed(2)).join(' ')}`;
  let left = 0, was = far * c, reach = 0, began = '', res = 'none', hung = 0, way_ = ''; // prettier-ignore
  const end = ((far - start) / (T.mag ? 2.6 : 5) + (T.jump ? 1.5 : 1.1)) / TICK;
  for (let t = 0; t < end; t++) {
    const to = (e.x - p.x) * dx + (e.z - p.z) * dz;
    if (T.jump && !left && !p.jumps && to <= T.jump) left = 24;
    tick(a, T.b | (left > 1 ? BTN.JUMP : 0), T.mag || 1);
    if (left > 1) left--;
    const gap = (p.x - e.x) * e.nx + (p.z - e.z) * e.nz, u = (p.x - e.x) * e.nz - (p.z - e.z) * e.nx; // prettier-ignore
    if (arg.show && t % 4 === 0) way_ += `${gap.toFixed(2)}/${(e.y - p.y).toFixed(2)}${NAME[p.mode].slice(0, 2)} `;
    if (p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE || p.mode === MOVE.HANG) began = NAME[p.mode];
    // for how many ticks were the hands near enough?
    if (gap < 0.6 && gap > 0.05 && e.y - p.y < REACH - 0.03 && u > side[0] && u < side[1]) reach++;
    if (stands() && p.y > e.y - 0.2 && p.y < e.y + 0.6 && gap < 0.3) { res = 'up'; break; } // prettier-ignore
    if (was >= -0.05 && gap < -0.05) {
      // over the line of the edge: above it, beside it, or below
      if (p.y < e.y - 0.62) { res = u < side[0] - 0.15 || u > side[1] + 0.15 ? 'past' : 'under'; break; } // prettier-ignore
    }
    if (gap < -0.25 && p.mode !== MOVE.VAULT && p.mode !== MOVE.MANTLE && ((e.wide < 1.2 && gap < -e.wide - 0.1) || (p.y < e.y - 0.3 && (stands() || e.wide > 1.2)))) { res = 'over'; break; } // prettier-ignore
    if (p.mode === MOVE.HANG && ++hung > 45) { res = 'hang'; break; } // prettier-ignore
    was = gap;
  }
  return { res, reach, began, way: way_, run: far - start, x: p.x, y: p.y, z: p.z };
}
/** the same try at the same edge in an empty yard: a floor, a top of that size, a wall behind it if there is one. Does it work there? */
const GOOD = { up: 1, over: 1 },
  yards = new Map(),
  tried_ = new Map();
function inYard(e, deg, kind, side, run) {
  const r1 = (v, s) => round(v / s) * s,
    deep = e.wide > 1.2 ? 2.5 : max(0.04, r1(e.wide, 0.04)), h = r1(e.h, 0.02), a = r1(side[0], 0.1) - 0.08, b = r1(side[1], 0.1) + 0.08; // prettier-ignore
  // how thick it is: downwards from the top until there is air again
  let thick = 0.06;
  while (thick < e.h && near(e.x - e.nx * min(0.1, e.wide / 2), e.y - thick, e.z - e.nz * min(0.1, e.wide / 2)) < 0.02) thick += 0.06;
  thick = thick > e.h - 0.3 ? h : r1(thick, 0.06);
  const k = [h, deep, thick, a, b, e.wall].map((v) => +(+v).toFixed(2)).join(), kk = `${k} ${deg} ${kind} ${round(run / 0.2)}`; // prettier-ignore
  if (tried_.has(kk)) return tried_.get(kk);
  if (!yards.has(k)) {
    const box = (x, y, z, hx, hy, hz) => ({ t: 'box', s: 'yard', c: [x, y, z], h: [hx, hy, hz], of: 'yard' });
    const col = [box(0, -0.5, 0, 14, 0.5, 14), box((a + b) / 2, h - thick / 2, -deep / 2, max(0.1, (b - a) / 2), thick / 2, deep / 2)];
    if (e.wall) col.push(box((a + b) / 2, h / 2 + 1.5, -deep - 0.2, (b - a) / 2 + 1, h / 2 + 1.5, 0.2));
    const place = { name: 'yard', surf: { yard: { label: 'a yard', mat: 'wood', floor: 'wood' } }, col, more: [], dyn: [], low: -2, spawn: { x: 0, y: 0, z: 5 } }, ph = new Solid(place, []); // prettier-ignore
    yards.set(k, { ph, s: simOf(place, ph), c: columns(ph) });
  }
  const was = [phys, sim, p, cols, doing, ticks], y = yards.get(k); // prettier-ignore
  (phys = y.ph), (sim = y.s), (p = sim.players[0]), (cols = y.c), (yard = true);
  const r = attempt({ x: 0, y: h, z: 0, nx: 0, nz: 1, g: 0, h, d: e.d, wide: e.wide, wall: e.wall }, deg, kind, side, run + 0.01);
  yard = false;
  [phys, sim, p, cols, doing, ticks] = was;
  const ok = !!r && (!!GOOD[r.res] || r.res === 'hang');
  tried_.set(kk, r && { ok, res: r.res });
  return tried_.get(kk);
}
/** what stands so close to an edge that a body on its way up touches it: item and where -> its shapes */
function beside(e) {
  const by = new Map();
  const at = (where, x, y, z) => {
    for (const k of about(x, z)) {
      if (k === e.k || phys._d(k, x, y, z) > 0.3) continue;
      // the floor one stands on
      if (cut(k, x, z) && hi < e.g + 0.2) continue;
      if ([...by.values()].some((l) => l.includes(k))) continue;
      const w = `${k.of} ${where}`;
      (by.get(w) || by.set(w, []).get(w)).push(k);
    }
  };
  for (const y of [0.35, 0.7, 1.1, 1.5]) for (const q of [0.25, 0.5]) at(y > 1 ? 'over it' : 'on it', e.x - e.nx * q, e.y + y, e.z - e.nz * q);
  for (const s of [0, 0.35, -0.35]) for (let y = e.g + 0.5; y < e.y + 1.5; y += 0.25) at(s ? 'beside the way up' : 'in the way up', e.x + e.nx * 0.34 + e.nz * s, y, e.z + e.nz * 0.34 - e.nx * s);
  for (const s of [0, 0.35, -0.35]) at('behind it', e.x - e.nx * 0.3 + e.nz * s, e.y - 0.1, e.z - e.nz * 0.3 - e.nx * s);
  return by;
}
/** the same try again with one neighbour after the other taken away. Which one is it? */
function culprit({ s, deg, kind, want }) {
  const { e } = s, by = beside(e), A = phys.at, num = new Map(phys.cols.map((k, i) => [k, i])); // prettier-ignore
  const without = (l) => {
    const was = l.map((k) => A[num.get(k) * 4]);
    for (const k of l) A[num.get(k) * 4] = 1e9;
    quiet = true;
    const r = attempt(e, deg, kind, s.side);
    quiet = false;
    l.forEach((k, i) => (A[num.get(k) * 4] = was[i]));
    return r && (GOOD[r.res] || (r.res === 'hang' && want === 'hang'));
  };
  const it = [...by].filter(([, l]) => without(l)).map((v) => v[0]);
  if (it.length) return 'works without: ' + it.slice(0, 3).join(', or ');
  if (by.size > 1 && without([...by.values()].flat())) return 'works only without all of: ' + [...by.keys()].slice(0, 5).join(', ');
  return 'no neighbour is to blame: the mover, or this edge is crooked, or the ground before it uneven';
}
// ---------- on foot, by climbing, and by jumping off, until nothing new is found
const every = [];
{
  for (const s of starts) {
    const y = under(s.x, s.z, (s.y || 0) + STEP);
    if (y > NO && y < IN) reached(s.x, y, s.z, 'start');
  }
  flood();
  let rest = edges.filter((e) => rim(e));
  lap('edges');
  const tried = new Set(), leapt = new Set(), WIDE = QUICK ? 3 : 1.2; // prettier-ignore
  for (let round_ = 0; round_ < (QUICK ? 3 : 9); round_++) {
    const n = nodes.length;
    const now = [];
    rest = rest.filter((e) => !(front(e) && now.push(e)));
    every.push(...now);
    for (const e of now) {
      const k = `${round(e.x / WIDE)} ${round(e.y / 0.3)} ${round(e.z / WIDE)} ${round(e.nx)} ${round(e.nz)}`;
      if (tried.has(k) || e.h > HIGH + 0.05) continue;
      // known already up there
      if (nodeAt(e.x - e.nx * 0.4, e.y, e.z - e.nz * 0.4) && (e.wide > 1 || e.wall)) continue;
      tried.add(k);
      for (const kind of e.h < LOW - 0.03 ? ['run', 'stand'] : e.h < REACH ? ['jump standing', 'sprint'] : ['jump on time', 'jump standing']) {
        const r = attempt(e, 0, kind);
        if (r?.res !== 'up' && r?.res !== 'over') continue;
        for (let t = 0; t < 60 && !stands(); t++) tick(p.look, 0, 0);
        if (stands()) reached(p.x, p.y, p.z, 'climb');
        break;
      }
    }
    flood();
    for (const [f, a, b] of drops.splice(0)) {
      const k = `${round(f.x / WIDE)} ${round(f.y / 0.5)} ${round(f.z / WIDE)} ${QUICK ? '' : a + ' ' + b}`;
      if (leapt.has(k)) continue;
      leapt.add(k);
      const l = hypot(a, b), w = atan2(a, b); // prettier-ignore
      let back = 0;
      while (back < 2 && nodeAt(f.x - (a / l) * (back + 0.25), f.y, f.z - (b / l) * (back + 0.25), 0.3)) back += 0.25;
      put(f.x - (a / l) * back, f.y, f.z - (b / l) * back);
      doing = `a leap from ${spotOf(f)}`;
      let up = 0;
      for (let t = 0; t < 130; t++) {
        const to = (f.x - p.x) * (a / l) + (f.z - p.z) * (b / l);
        if (!up && to < 0.12) up = 30;
        tick(w, BTN.SPRINT | (up > 1 ? BTN.JUMP : 0));
        if (up > 1) up--;
        if (up === 1 && stands()) break;
      }
      if (stands()) reached(p.x, p.y, p.z, 'leap');
    }
    flood();
    if (nodes.length === n && round_) break;
  }
  lap('reach');
}

// ---------- neighbours are one finding
const groups = [];
{
  const g = new Map(), up = every.map((_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; // prettier-ignore
  every.forEach((e, i) => {
    const k = `${floor(e.x)} ${floor(e.z)}`;
    (g.get(k) || g.set(k, []).get(k)).push(i);
  });
  every.forEach((e, i) => {
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (const j of g.get(`${floor(e.x) + a} ${floor(e.z) + b}`) || []) {
          if (j <= i) continue;
          const f = every[j], d = hypot(e.x - f.x, e.z - f.z); // prettier-ignore
          if (d < 0.5 && abs(e.y - f.y) < 0.1 + d * 0.3 && abs(e.g - f.g) < 0.3 && e.nx * f.nx + e.nz * f.nz > -0.2 && e.k.of === f.k.of) up[root(j)] = root(i);
        }
  });
  const by = new Map();
  every.forEach((e, i) => {
    const r = root(i);
    (by.get(r) || by.set(r, []).get(r)).push(e);
  });
  for (const l of by.values()) {
    if (ONLY && !l.some((e) => hypot(e.x - ONLY[0], e.y - ONLY[1], e.z - ONLY[2]) < ONLY[3])) continue;
    groups.push(l);
  }
}
/** one side of a finding after the other: what looks the same way, in a row */
function sidesOf(l) {
  const left = [...l], all = []; // prettier-ignore
  while (left.length) {
    const e = left[0], same = left.filter((f) => f.nx * e.nx + f.nz * e.nz > 0.94 && abs((f.x - e.x) * e.nx + (f.z - e.z) * e.nz) < 0.25); // prettier-ignore
    for (const f of same) left.splice(left.indexOf(f), 1);
    const u = (f) => f.x * e.nz - f.z * e.nx;
    same.sort((a, b) => u(a) - u(b));
    all.push({ e: same, a: u(same[0]), b: u(same.at(-1)), u });
  }
  return all.sort((a, b) => b.b - b.a - (a.b - a.a));
}

// ---------- every finding, tried
const res = [],
  here = [],
  placeBad = [],
  tally = ROWS.map(() => ({ n: 0, ok: 0, edges: 0, whole: 0 }));
let slim = 0;
/** the solid edge against the drawn one: how far the first drawn thing at the edge lies behind it (or before it: less than 0), and how much lower */
function drawnAt(e) {
  let deep = 9, low = 9; // prettier-ignore
  for (const h of [0.04, 0.1, 0.16, 0.22, 0.3])
    for (const s of [0, 0.13, -0.13]) {
      look(e.x + e.nx * 0.6 + e.nz * s, e.y - h, e.z + e.nz * 0.6 - e.nx * s, -e.nx + 1e-9, 1e-9, -e.nz, 2, true);
      const d = hit.t < 0 ? 9 : hit.d - 0.6;
      if (abs(d) < abs(deep) - 0.05) (deep = d), (low = h);
    }
  return [deep, low];
}
for (const l of groups) {
  const sides = sidesOf(l), long = max(...sides.map((s) => s.b - s.a)), wide = max(...l.map((e) => (e.wall ? 9 : e.wide))); // prettier-ignore
  // a pole or a peg: nobody means to climb it
  if (long < 0.28 || (long < 0.4 && wide < 0.2)) { slim++; continue; } // prettier-ignore
  const spots = [];
  for (const s of sides) {
    if (s.b - s.a < 0.28 && sides.length > 1 && long > 0.5) continue;
    const pick = (u, tag) => {
      const e = s.e.reduce((a, b) => (abs(s.u(a) - u) <= abs(s.u(b) - u) ? a : b)), w = s.u(e); // prettier-ignore
      if (!spots.some((o) => o.e === e)) spots.push({ e, tag, side: [s.a - w, s.b - w] });
    };
    pick((s.a + s.b) / 2, 'middle');
    if (s.b - s.a > 1.1 && !QUICK) pick(s.a + 0.3, 'end'), pick(s.b - 0.3, 'end');
    if (s.b - s.a > 7 && !QUICK) for (let u = s.a + 2.5; u < s.b - 2; u += 3) pick(u, 'middle');
  }
  const F = { l, tries: 0, ok: 0, fails: [], spots: 0, blocked: new Map(), e: l[0], score: 0, long };
  let row = null;
  for (const s of spots.slice(0, QUICK ? 3 : 12)) {
    const { e } = s, B = behind(e), R = rowOf(e.h), [df, du] = drawnAt(e); // prettier-ignore
    const says = (what, w = 1) => { const q = F.blocked.get(what); q ? (q.n += w) : F.blocked.set(what, { n: w, e }); }; // prettier-ignore
    const can = B.stand || B.low || B.over || B.border;
    if (df > 0.8) says('nothing is drawn at the solid edge');
    else if (df > 0.2) says(`solid sticks out ${df.toFixed(1)} m of what is drawn`);
    else if (df < -0.2) says('the solid edge lies inside what is drawn');
    else if (du > 0.25) says('the solid edge is higher than the drawn one');
    if (can && e.h > 1.95 && e.h < 2.15) says('unlucky height: nearly reached with a sprint');
    if (can && e.h > 2.95) says('unlucky height: nearly reached with a jump');
    if (e.h > STEP && e.h < HIGH) {
      if (B.why === 'border') says('the border of the place cuts it off');
      else if (B.why === 'cluttered') says('too cluttered to stand on');
      else if (B.why === 'ceiling' && !e.wall) says('no room under what is above');
      else if (B.why === 'overhang' && (B.stand || B.low || B.over)) says('something overhead blocks the way up');
    }
    if (!R) continue;
    const free = B.way && (B.stand || B.low || (B.over && e.h < REACH)),
      want = free ? 'up' : e.h >= REACH && B.hang && !B.border ? 'hang' : '';
    if (!want) continue;
    F.spots++;
    row ||= R;
    const angles = long < 0.7 ? [0, 30] : QUICK ? [0, 40] : s.tag === 'middle' ? [0, 30, -55] : [0, s.side[1] < 0.5 ? 55 : -55];
    for (const deg of angles)
      for (const kind of QUICK ? R.few : R.tries) {
        const r = attempt(e, deg, kind, s.side);
        if (!r) continue;
        // never near enough for the hands: that is distance and timing, not a broken promise. A jump that goes under a slab neither
        if (R === ROWS[2] && !GOOD[r.res] && r.res !== 'hang' && r.reach < 3) continue;
        const ok = GOOD[r.res] || (r.res === 'hang' && want === 'hang');
        F.tries++;
        if (ok) F.ok++;
        else {
          const why = r.res === 'hang' ? 'hangs, though there is room to stand' : r.res === 'past' ? 'slides past the end' : r.res === 'under' ? (e.h > REACH ? 'goes under it' : 'goes THROUGH it') : r.began ? `${r.began} begins and leads back` : 'nothing begins'; // prettier-ignore
          if (arg.show) say(`${doing}: ${why}\n   ${r.way}`);
          F.fails.push({ s, deg, kind, why, want, B, r, open: !!inYard(e, deg, kind, s.side, r.run)?.ok });
        }
      }
  }
  if (F.blocked.size) placeBad.push(F);
  if (!F.tries) continue;
  const t = tally[ROWS.indexOf(row)];
  t.edges++;
  t.n += F.tries;
  t.ok += F.ok;
  if (F.ok === F.tries) t.whole++;
  F.row = row;
  F.score = (F.fails.length / F.tries) * row.weight * sqrt(min(9, max(0.5, F.spots))) * (F.fails.some((f) => /THROUGH/.test(f.why)) ? 2 : 1);
  // whose fault: most of what fails here works in the empty yard, or not
  F.here = F.fails.filter((f) => f.open).length * 2 > F.fails.length;
  if (F.fails.length) (F.here ? here : res).push(F);
}
lap('tries');

// ---------- 4 people who run into everything
const PEOPLE = ['p01', 'p04', 'p09', 'p14', 'p02'];
/** from where p is: does any way lead out? */
function caught() {
  const s = sim.save(), x = p.x, y = p.y, z = p.z, was = doing; // prettier-ignore
  let free = false;
  doing = 'trying to get out at ' + spotOf(p);
  for (let k = 0; k < 24 && !free; k++) {
    sim.load(s);
    for (let t = 0; t < 80 && !free; t++) {
      tick((k * PI) / 6, (k > 11 ? BTN.SPRINT : 0) | (t % 40 < 24 && k > 5 ? BTN.JUMP : 0));
      free = hypot(p.x - x, p.z - z) > 0.9 || abs(p.y - y) > 1.6;
    }
  }
  sim.load(s);
  doing = was;
  return !free;
}
if (!ONLY) {
  const WALKERS = QUICK ? 6 : 24, SECS = QUICK ? 15 : 40; // prettier-ignore
  for (let w = 0; w < WALKERS; w++) {
    const s = nodes[floor(hash(w, 3, 1) * nodes.length)];
    if (!s) break;
    put(s.x, s.y, s.z);
    become(sim, 0, PEOPLE[w % PEOPLE.length]);
    let yaw = hash(w, 1, 9) * 6.28, b = 0, X = p.x, Y = p.y, Z = p.z, still = 0; // prettier-ignore
    for (let t = 0, n = SECS / TICK; t < n; t++) {
      if (t % 40 === 0) {
        const g = (k) => hash(w, t, k);
        yaw += (g(5) - 0.5) * (g(6) < 0.25 ? 6 : 1.8);
        b = (g(7) < 0.6 ? BTN.SPRINT : 0) | (g(8) < 0.5 ? BTN.JUMP : 0) | (g(9) < 0.12 ? BTN.SLIDE : 0);
      }
      doing = `walker ${w} at ${(t * TICK).toFixed(1)} s`;
      tick(yaw, b & BTN.JUMP && t % 40 > 14 && t % 40 < 22 ? b & ~BTN.JUMP : b);
      if (t % 60 === 59) {
        still = hypot(p.x - X, p.z - Z) < 0.4 && abs(p.y - Y) < 0.5 ? still + 1 : 0;
        if (!still) (X = p.x), (Y = p.y), (Z = p.z);
        if (still === 5) {
          if (caught()) {
            note('TRAP', `in ${whose(p.x, p.y + 0.9, p.z)}`, p.x, p.y, p.z, 1, doing);
            const q = nodes[floor(hash(w, t, 2) * nodes.length)];
            put(q.x, q.y, q.z);
          }
          still = 0;
        }
      }
      if (p.y < (place.low ?? 0) - 2) note('PHASE', 'fell out of the place', X, Y, Z, 3, doing), put(s.x, s.y, s.z);
    }
  }
  lap('walkers');
  // small spots one gets into by falling or jumping: is there a way out?
  const seen = new Set();
  for (const n of nodes) {
    if (seen.has(n)) continue;
    const l = [n];
    seen.add(n);
    for (let i = 0; i < l.length; i++)
      for (const [a, b] of EIGHT)
        for (const q of colsOf.get(colKey(l[i].i + a, l[i].k + b)) || []) if (!seen.has(q) && abs(q.y - l[i].y) < STEP) seen.add(q), l.push(q);
    if (l.length > 14) continue;
    put(n.x, n.y, n.z);
    doing = 'a small spot';
    if (caught()) note('TRAP', `in ${whose(n.x, n.y + 0.9, n.z)}`, n.x, n.y, n.z, l.length, 'got there by ' + n.how);
  }
  // corners
  let k = 0;
  const shut = nodes.filter((n) => EIGHT.slice(0, 4).filter(([a, b]) => near(n.x + a * 0.3, n.y + 0.9, n.z + b * 0.3) < 0.2).length > 1);
  for (const n of shut) {
    if (k++ % max(1, ceil(shut.length / (QUICK ? 40 : 250)))) continue;
    let ax = 0, az = 0; // prettier-ignore
    for (const [a, b] of EIGHT.slice(0, 4)) if (near(n.x + a * 0.3, n.y + 0.9, n.z + b * 0.3) < 0.2) (ax += a), (az += b);
    for (const o of [0, 0.5, -0.5]) {
      put(n.x, n.y, n.z);
      const yaw = atan2(ax, az) + o;
      doing = `pushing into a corner, ${round((yaw * 180) / PI)}°`;
      let way = 0, X = 0, Y = 0, Z = 0, turn = 0, face = 0; // prettier-ignore
      for (let t = 0; t < 80; t++) {
        const y = p.y;
        if (t === 40) (X = p.x), (Y = p.y), (Z = p.z), (face = p.yaw);
        const d = tick(yaw, 0);
        if (t >= 40) (way += d + abs(p.y - y)), (turn += abs(p.yaw - face)), (face = p.yaw);
      }
      const net = hypot(p.x - X, p.y - Y, p.z - Z);
      if (way > 0.12 && net < way * 0.3) note('JITTER', `at ${whose(p.x + sin(yaw) * 0.3, p.y + 0.9, p.z + cos(yaw) * 0.3)}`, p.x, p.y, p.z, way, `${doing}, ${(way * 150).toFixed(0)} cm a second`);
      else if (turn > 1.5 && net < 0.1) note('JITTER', 'turns to and fro', p.x, p.y, p.z, turn / 9, doing);
    }
  }
  lap('corners');

  // ---------- 5 drawn against solid
  const few = nodes.filter((_, i) => i % max(1, round(nodes.length / (QUICK ? 1500 : 9000))) === 0),
    each = nodes.length / few.length;
  for (const { x, y, z, i, k } of few) {
    // the bowl in the middle has a lid for feet, in every place, on purpose
    if (bowl && hypot(x - bowl.x, z - bowl.z) < 1.5 && abs(y - (bowl.y || 0)) < 0.7) continue;
    // a body here: does anything drawn as solid go through it?
    let in_ = '', where = null; // prettier-ignore
    for (const h of [0.5, 0.9, 1.25, 1.55])
      for (let a = 0; a < 8 && !in_; a++) {
        const w = (a * PI) / 4 + 0.2;
        hard(x, y + h, z, sin(w), 1e-9, cos(w), 0.15);
        if (hit.t >= 0) (in_ = of[hit.t]), (where = [x + sin(w) * hit.d, y + h, z + cos(w) * hit.d]);
      }
    if (in_) note('GHOST', in_, ...where, 1, `${['knee', 'hip', 'chest', 'head'][[0.5, 0.9, 1.25, 1.55].findIndex((h) => abs(where[1] - y - h) < 0.01)]} high, over ${y.toFixed(1)}`);
    // what stops it: is it drawn?
    for (let a = 0; a < 12; a++) {
      const w = (a * PI) / 6, dx = sin(w), dz = cos(w); // prettier-ignore
      let un = 0, q = 0, H = 0; // prettier-ignore
      for (const h of [0.6, 0.95, 1.3, 1.6]) {
        const d = phys.ray(x, y + h, z, dx, 0, dz, 0.75, 0, 0, 'feet');
        if (d >= 0.75) continue;
        // a railing is one thing, also between its bars: anything drawn at that distance, lower or higher or a little beside it, will do
        let seen = false;
        for (let v = 0.2; v < 2 && !seen; v += 0.15)
          for (let i = 0; i < 19; i++) {
            const u = (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 0.04;
            const X = x + dz * u, Z = z - dx * u; // prettier-ignore
            look(X + dx * max(0, d - 0.3), y + v, Z + dz * max(0, d - 0.3), dx + 1e-9, 1e-9, dz, 0.6, true);
            if (hit.t >= 0) { seen = true; break; } // prettier-ignore
          }
        if (!seen) un++, (q = d), (H = h);
      }
      if (un > 1) note('UNSEEN', whose(x + dx * q, y + H, z + dz * q), x + dx * q, y + H, z + dz * q, 1, `stops one who stands at ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`);
    }
    // the floor: what is drawn nearest to it. Leaves and water count only where they lie right there, or where there is nothing else
    let d = 99, t = -1, green = false; // prettier-ignore
    for (const [a, b] of [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) // prettier-ignore
      for (let q = 0, n = 0; n < 8; n++) {
        look(x + a, y + 0.6 - q, z + b, 1e-9, -1, 1e-6, 30 - q, true);
        if (hit.t < 0) break;
        q += hit.d;
        if (soft(hit.t) && abs(q - 0.6) > 0.15) green ||= abs(q - 0.6) < 0.7;
        else if (abs(q - 0.6) < abs(d)) (d = q - 0.6), (t = hit.t);
        if (q > 0.75 && !soft(hit.t)) break;
        q += 0.002;
      }
    if (green && abs(d) > 0.7) d = 0;
    if (abs(d) > 0.15) note('FLOAT', d > 20 ? 'nothing drawn under them' : d > 0 ? `${d > 0.4 ? 'high ' : ''}over ${of[t]}` : `sunk into ${of[t]}`, x, y, z, abs(d) > 20 ? 1 : abs(d), `${(d * 100).toFixed(0)} cm`, 2);
    // the end of the place
    if (place.edge)
      for (const [a, b] of EIGHT.slice(0, 4)) {
        const X = (i + a) * GRID, Z = (k + b) * GRID; // prettier-ignore
        if (within(X, y, Z) || inside(place.edge, { x: X, z: Z })) continue;
        const free = [1, 2, 3].every((s) => { const f = under((i + a * s) * GRID, (k + b * s) * GRID, y + STEP); return f < IN && f > y - 3 && room((i + a * s) * GRID, max(f, y - 0.7), (k + b * s) * GRID); }); // prettier-ignore
        if (!free) continue;
        const high = (() => { for (let u = -6; u < 7; u += 3) for (let v = -6; v < 7; v += 3) for (const q of colsOf.get(colKey(i + u, k + v)) || []) if (q.y < y - 1.5) return true; return false; })(); // prettier-ignore
        note('BORDER', high ? 'up on something' : 'on the ground', X, y, Z, high ? 2 : 1, `towards ${a} ${b}`, 3);
      }
  }
  for (const f of found.values()) if (/GHOST|UNSEEN|FLOAT|BORDER/.test(f.kind)) f.n = round(f.n * each);
  lap('drawn');
}

// ---------- the list
const f2 = (v) => v.toFixed(2),
  pos = (e) => `${f2(e.x)} ${f2(e.y)} ${f2(e.z)}`,
  pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) : '-') + '%';
const all = [...found.values()],
  // one or two spots are a corner of something, not something to run into
  LEAST = { GHOST: 3, UNSEEN: 3, FLOAT: 3 },
  lists = Object.fromEntries(['PHASE', 'WARP', 'TRAP', 'JITTER', 'GHOST', 'UNSEEN', 'FLOAT', 'BORDER'].map((k) => [k, all.filter((f) => f.kind === k && f.n >= (LEAST[k] || 1)).sort((a, b) => (/PHASE|WARP|JITTER|BORDER/.test(k) ? b.bad - a.bad : b.n - a.n))])); // prettier-ignore
const byWhat = new Map();
for (const F of placeBad) for (const [w, { n, e }] of F.blocked) (byWhat.get(w.replace(/[\d.]+ m /, '')) || byWhat.set(w.replace(/[\d.]+ m /, ''), []).get(w.replace(/[\d.]+ m /, ''))).push({ F, w, n, e }); // prettier-ignore
const T = tally.reduce((s, t) => ({ n: s.n + t.n, ok: s.ok + t.ok, edges: s.edges + t.edges, whole: s.whole + t.whole }), { n: 0, ok: 0, edges: 0, whole: 0 });
const kinds = Object.entries(lists).map(([k, l]) => `${k} ${l.length}`).join('  '); // prettier-ignore
say(`${id}: ${nodes.length} spots (highest ${f2(nodes.reduce((m, n) => max(m, n.y), -99))}), ${groups.length - slim} edges, ${T.n} tries, worked ${pct(T.ok, T.n)}, edges without a fault ${T.whole} of ${T.edges} | MOVER ${res.length}  HERE ${here.length}  PLACE ${placeBad.length}  ${kinds}${also ? '' : '  (animals, boats and so on not looked at: see DRAWN)'}`); // prettier-ignore
ROWS.forEach((r, i) => say(`  ${r.name.padEnd(13)} ${pct(tally[i].ok, tally[i].n).padStart(6)} of ${String(tally[i].n).padStart(5)} tries, ${tally[i].whole} of ${tally[i].edges} edges without a fault`)); // prettier-ignore
{
  const why = new Map(), by = new Map(); // prettier-ignore
  for (const F of [...res, ...here]) for (const f of F.fails) why.set(f.why, (why.get(f.why) || 0) + 1), by.set(f.kind, (by.get(f.kind) || 0) + 1);
  const top = (m) => [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · '); // prettier-ignore
  if (why.size) say('  why: ' + top(why)), say('  in:  ' + top(by));
}
const LONG = arg.out || MORE ? 1e9 : 12;
const cutOff = (l, k) => l.length > LONG && say(`  ${k}  and ${l.length - LONG} more`);
for (const [title, all] of [['MOVER', res], ['HERE', here]]) {
  all.sort((a, b) => b.score - a.score);
  say(`\n${title.padEnd(8)}position, way out of the wall | height, width of its top, length | item | tries that failed, and how many of those work in an empty yard`);
  for (const F of all.slice(0, LONG)) {
    // the worst spot of it, and what happens there
    const m = new Map();
    for (const f of F.fails) (m.get(f.s) || m.set(f.s, []).get(f.s)).push(f);
    const [s, l] = [...m].sort((a, b) => b[1].length - a[1].length)[0], w = new Map(); // prettier-ignore
    for (const f of l) (w.get(f.why) || w.set(f.why, []).get(f.why)).push(`${f.kind} ${f.deg}°`);
    const { e } = s;
    say(`  ${pos(e)}  ${f2(e.nx)} ${f2(e.nz)} | ${f2(e.h)} high, ${e.wide > 1.2 ? 'deep' : f2(e.wide) + (e.wall ? ' to a wall' : ' thin')}, ${F.long.toFixed(1)} long | ${e.k.of} (${e.k.t}) | ${F.fails.length} of ${F.tries}, ${F.fails.filter((f) => f.open).length} work`); // prettier-ignore
    for (const [k, t] of w) {
      const f = F.here && l.find((f) => f.open && f.why === k);
      say(`        ${k}: ${t.slice(0, 8).join(', ')}${t.length > 8 ? ` and ${t.length - 8} more` : ''}${f ? `\n            ${culprit(f)}` : ''}`);
    }
  }
  cutOff(all, title);
}
say('\nPLACE   position, way out | height, length | item');
for (const [w, l] of [...byWhat].sort((a, b) => b[1].length - a[1].length)) {
  say(`  ${w}: ${l.length}`);
  for (const { F, e, w: own } of l.sort((a, b) => b.F.long - a.F.long).slice(0, LONG)) say(`    ${pos(e)}  ${f2(e.nx)} ${f2(e.nz)} | ${f2(e.h)} high, ${F.long.toFixed(1)} long | ${e.k.of} (${e.k.t})${own === w ? '' : ' | ' + own}`); // prettier-ignore
  cutOff(l, '  ');
}
for (const [k, l] of Object.entries(lists)) {
  if (!l.length) continue;
  say(`\n${k}`);
  for (const f of l.slice(0, LONG)) say(`  ${f.at.map(f2).join(' ')}  ${String(f.n).padStart(4)}x  ${f.what}${/PHASE|WARP/.test(k) ? `  ${(f.bad * 100).toFixed(0)} cm` : ''}  | ${f.how}`); // prettier-ignore
  cutOff(l, k);
}
say(`\nmover.js ${createHash('sha1').update(fs.readFileSync('game/js/sim/mover.js')).digest('hex').slice(0, 7)}, ${((Date.now() - T0) / 1000).toFixed(0)} s (${((process.cpuUsage().user + process.cpuUsage().system) / 1e6).toFixed(0)} s of work), ${ticks} ticks, ${N} triangles. Done after: ${Object.entries(clock).map(([k, v]) => `${k} ${v}`).join(', ')}`); // prettier-ignore
if (arg.out) fs.writeFileSync(arg.out, out.join('\n') + '\n'), console.log(out.slice(0, 6).join('\n'));
else console.log(out.join('\n'));
