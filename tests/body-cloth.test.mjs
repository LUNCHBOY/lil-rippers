// Clothes stay on while people move: no trousers through the hem of a shirt, no arm through a sleeve, no arm swung up behind the back.
//
//   node tests/body-cloth.test.mjs            everybody of the cast and the neighbours, half a minute
//   node tests/body-cloth.test.mjs p07 n8     only these, with every number
//
// The real bodies in the real clothes are walked about in node and looked at from behind, in small pictures without colours.
// It knows nothing of light: a ragged patch of another brightness (paint/glsl.js) passes here. Look at that in the game: tools/scenes/back.mjs
import fs from 'node:fs';
import { walker, anOf, who, PEOPLE, BONES, INDEX as I } from './anim-puppet.mjs';
import { open, unzip } from '../game/js/body/store.js';
import { assemble } from '../game/js/body/assemble.js';
import { fabricOf, panels } from '../game/js/body/fabrics.js';
import { LOOKS, fill, find } from '../game/js/body/wardrobe.js';
import { build, HELPERS, JOINTS, JOINT, level, share } from '../game/js/body/rig.js';
const S = open(await unzip(fs.readFileSync(new URL('../game/data/body/people.bin', import.meta.url)))),
  DT = 1 / 60,
  DEG = 180 / Math.PI,
  { max, min, abs, floor, ceil, sin, cos, PI } = Math;
// ---- what is allowed: a little over the worst of today (n8 at a sprint 9.1 points, p07 setting off 76 degrees) ----
const LIMIT = {
    strip: 10, // a picture has this many points of trousers with shirt above and below them, on average (a point is 5 mm)
    back: 77, // degrees an upper arm points back from straight down
    skin: 2, // mm an arm comes out of its sleeve
  },
  ARMS = new Set(
    ['L', 'R'].flatMap((s) => ['uparm', 'ua', 'el', 'forearm', 'sleeve', 'tw', 'wr'].map((n) => JOINT[n + s])),
  );
// ---- a dressed body, and its corners where the bones carry them ----
function dress(id) {
  const p = who(id),
    look = fill(p.look || LOOKS[id] || p),
    a = assemble(S, look),
    top = find('top', look.top.id),
    rest = build(look)?.rest || BONES.map((b) => b.at);
  a.inv = [...rest, ...HELPERS.map((h) => rest[I[h.child]])];
  a.was = HELPERS.map(() => ({}));
  a.M = new Float64Array(JOINTS * 12);
  // cloth is put together in this order: trousers, shoes, top, what belongs to the top
  let at = 0;
  // a shirt painted differently on its back has a seam: its corners there are twice in the list
  const sewn = fabricOf(look.top.fabric)?.back,
    range = (n) => {
      const k = (sewn && n === top.piece ? panels(S.pieces[n]) : S.pieces[n])?.n || 0;
      return [at, (at += k)];
    },
    legs = range(find('bottom', look.bottom.id).piece);
  range(find('shoes', look.shoes.id).piece);
  const shirts = [top.piece, ...(top.more || [])].map((n) => [...range(n), S.pieces[n]?.bind.skirt]),
    m = a.cloth,
    of = ([from, to]) => {
      const l = [];
      for (let f = 0; f < m.F.length; f += 3) if (m.F[f] >= from && m.F[f] < to) l.push(f);
      return l;
    },
    onArm = (f) => [0, 1, 2].some((k) => [0, 1, 2, 3].reduce((s, q) => s + (ARMS.has(m.J[m.F[f + k] * 4 + q]) ? m.K[m.F[f + k] * 4 + q] : 0), 0) > 0.25), // prettier-ignore
    out = (f) => [0, 1, 2].reduce((s, k) => ((k = m.F[f + k] * 3), s + m.P[k] * m.N[k] + (m.P[k + 2] + 0.005) * m.N[k + 2]), 0) >= 0; // prettier-ignore
  const shirt = shirts.filter((r) => !r[2]).flatMap(of);
  a.legs = of(legs);
  a.sleeves = of(shirts[0]).filter(onArm);
  a.shirt = shirt.filter((f) => !onArm(f) && out(f));
  a.lining = shirt.filter((f) => !onArm(f) && !out(f));
  a.tucked = !(S.pieces[top.piece].bind.hem >= 0.15);
  return a;
}
const L = new Float64Array(12),
  t4 = [0, 0, 0, 1, 1];
function turn(q, x, y, z) {
  const [a, b, c, d] = q;
  L.set([1 - 2 * (b * b + c * c), 2 * (a * b - c * d), 2 * (a * c + b * d), x, 2 * (a * b + c * d), 1 - 2 * (a * a + c * c), 2 * (b * c - a * d), y, 2 * (a * c - b * d), 2 * (b * c + a * d), 1 - 2 * (a * a + b * b), z]); // prettier-ignore
}
function onto(M, o, p) {
  for (let r = 0; r < 12; r += 4)
    for (let c = 0; c < 4; c++)
      M[o * 12 + r + c] = M[p * 12 + r] * L[c] + M[p * 12 + r + 1] * L[c + 4] + M[p * 12 + r + 2] * L[c + 8] + (c === 3 ? M[p * 12 + r + 3] : 0); // prettier-ignore
}
/** as Rig.update in body/body.js */
function pose(a, bones) {
  const { M } = a,
    q4 = ({ quaternion: q }) => [q.x, q.y, q.z, q.w];
  BONES.forEach((b, i) => {
    const p = bones[i].position;
    turn(q4(bones[i]), p.x, p.y, p.z);
    if (b.parent) onto(M, i, I[b.parent]);
    else M.set(L, i * 12);
  });
  a.hips = M[I.hips * 12 + 7];
  HELPERS.forEach((h, i) => {
    const c = bones[I[h.child]];
    t4[4] = 1;
    t4[5] = 0;
    share(t4, q4(c), h, a.was[i]);
    if (h.level) level(t4, q4(bones[I[h.parent]]), h.level);
    turn(t4, c.position.x, c.position.y + t4[5], c.position.z);
    for (const r of [0, 1, 2, 4, 5, 6, 8, 9, 10]) L[r] *= t4[4];
    onto(M, BONES.length + i, I[h.parent]);
  });
  for (let i = 0; i < JOINTS; i++)
    for (let r = 0, k = i * 12; r < 12; r += 4)
      M[k + r + 3] -= M[k + r] * a.inv[i][0] + M[k + r + 1] * a.inv[i][1] + M[k + r + 2] * a.inv[i][2];
}
function carry(m, M) {
  const n = m.P.length / 3,
    put = (to, from, one) => {
      for (let i = 0; i < n; i++) {
        let x = 0,
          y = 0,
          z = 0;
        const a = from[i * 3],
          b = from[i * 3 + 1],
          c = from[i * 3 + 2];
        for (let q = i * 4; q < i * 4 + 4; q++) {
          const w = m.K[q],
            k = m.J[q] * 12;
          if (!w) continue;
          x += w * (M[k] * a + M[k + 1] * b + M[k + 2] * c + M[k + 3] * one);
          y += w * (M[k + 4] * a + M[k + 5] * b + M[k + 6] * c + M[k + 7] * one);
          z += w * (M[k + 8] * a + M[k + 9] * b + M[k + 10] * c + M[k + 11] * one);
        }
        to[i * 3] = x;
        to[i * 3 + 1] = y;
        to[i * 3 + 2] = z;
      }
    };
  put((m.O ||= new Float32Array(n * 3)), m.P, 1);
  put((m.ON ||= new Float32Array(n * 3)), m.N, 0);
}
// ---- hems: a small picture from behind, and in it trousers with shirt over and under them ----
const W = 130,
  H = 150,
  DOT = 0.005,
  Z = new Float32Array(W * H),
  WHAT = new Uint8Array(W * H),
  v = new Float64Array(9);
function strips(a, yaw) {
  Z.fill(-9);
  WHAT.fill(0);
  const { F, O } = a.cloth,
    c = cos(yaw),
    s = sin(yaw);
  [a.shirt, a.legs, a.lining].forEach((l, kind) => {
    for (const f of l) {
      for (let k = 0; k < 3; k++) {
        const i = F[f + k] * 3;
        v[k * 3] = (O[i] * c - O[i + 2] * s) / DOT + W / 2;
        v[k * 3 + 1] = (O[i + 1] - a.hips + 0.35) / DOT;
        v[k * 3 + 2] = O[i] * s + O[i + 2] * c;
      }
      const all = (v[3] - v[0]) * (v[7] - v[1]) - (v[4] - v[1]) * (v[6] - v[0]);
      if (all <= 0) continue;
      const x1 = min(W - 1, max(v[0], v[3], v[6]) - 0.5),
        y1 = min(H - 1, max(v[1], v[4], v[7]) - 0.5);
      for (let y = max(0, ceil(min(v[1], v[4], v[7]) - 0.5)); y <= y1; y++)
        for (let x = max(0, ceil(min(v[0], v[3], v[6]) - 0.5)); x <= x1; x++) {
          const X = x + 0.5,
            Y = y + 0.5,
            p = ((v[3] - X) * (v[7] - Y) - (v[4] - Y) * (v[6] - X)) / all,
            q = ((v[6] - X) * (v[1] - Y) - (v[7] - Y) * (v[0] - X)) / all;
          if (p < 0 || q < 0 || p + q > 1) continue;
          const z = p * v[2] + q * v[5] + (1 - p - q) * v[8],
            o = y * W + x;
          if (z > Z[o]) ((Z[o] = z), (WHAT[o] = kind + 1));
        }
    }
  });
  let n = 0;
  for (let x = 0; x < W; x++)
    for (let y = 0, on = false, run = 0; y < H; y++) {
      const k = WHAT[y * W + x];
      if (k === 1) {
        if (on) n += run;
        on = true;
        run = 0;
      } else if (k === 2) run++;
      else on = false;
      if (!on) run = 0;
    }
  return n;
}
// ---- sleeves: from every corner of the arm that is under cloth at rest, outwards ----
function hits(P, F, f, o, d) {
  const a = F[f] * 3,
    b = F[f + 1] * 3,
    c = F[f + 2] * 3,
    ux = P[b] - P[a],
    uy = P[b + 1] - P[a + 1],
    uz = P[b + 2] - P[a + 2],
    wx = P[c] - P[a],
    wy = P[c + 1] - P[a + 1],
    wz = P[c + 2] - P[a + 2],
    nx = uy * wz - uz * wy,
    ny = uz * wx - ux * wz,
    nz = ux * wy - uy * wx,
    k = nx * d[0] + ny * d[1] + nz * d[2];
  if (k < 1e-12) return NaN; // a lining, or on edge
  const sx = P[a] - o[0],
    sy = P[a + 1] - o[1],
    sz = P[a + 2] - o[2],
    x = sy * d[2] - sz * d[1],
    y = sz * d[0] - sx * d[2],
    z = sx * d[1] - sy * d[0],
    p = (wx * x + wy * y + wz * z) / k,
    q = -(ux * x + uy * y + uz * z) / k;
  return p < -1e-3 || q < -1e-3 || p + q > 1.002 ? NaN : (sx * nx + sy * ny + sz * nz) / k;
}
const o3 = [0, 0, 0],
  d3 = [0, 0, 0],
  from = (P, N, i) => {
    for (let k = 0; k < 3; k++) ((o3[k] = P[i * 3 + k]), (d3[k] = N[i * 3 + k]));
  };
function covered(a) {
  const { P, N, F } = a.skin,
    C = a.cloth,
    list = [];
  for (const i of new Set(F)) {
    if (![0, 1, 2, 3].some((q) => a.skin.K[i * 4 + q] > 0.25 && ARMS.has(a.skin.J[i * 4 + q]))) continue;
    from(P, N, i);
    const near = a.sleeves.filter((f) => [0, 1, 2].every((k) => abs(C.P[C.F[f] * 3 + k] - o3[k]) < 0.12));
    if (near.some((f) => ((f = hits(C.P, C.F, f, o3, d3)), f > 0 && f < 0.08))) list.push([i, near]);
  }
  return list;
}
function bare(a, list) {
  let worst = 0;
  for (const [i, near] of list) {
    from(a.skin.O, a.skin.ON, i);
    let out = 9,
      into = 9;
    for (const f of near) {
      const t = hits(a.cloth.O, a.cloth.F, f, o3, d3);
      if (t >= 0) out = min(out, t);
      else if (t < 0) into = min(into, -t);
    }
    if (out > 0.1 && into < 0.03) worst = max(worst, into * 1000);
  }
  return worst;
}
// ---- how they go ----
function go(s, speed, way, dt) {
  const k = 1 - Math.exp(-14 * dt);
  s.vx += (sin(way) * speed - s.vx) * k;
  s.vz += (cos(way) * speed - s.vz) * k;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.yaw += Math.atan2(sin(way - s.yaw), cos(way - s.yaw)) * (1 - Math.exp(-11 * dt));
}
const WAYS = {
  stand: (s) => go(s, 0, 0, DT),
  walk: (s) => go(s, 1.35, 0, DT),
  run: (s) => go(s, 5, 0, DT),
  sprint: (s) => go(s, 7.5, 0, DT),
  turn: (s, t) => go(s, 5, (floor(t / 0.7) * PI) / 2, DT),
  stop: (s, t) => go(s, t % 1.4 < 0.7 ? 5 : 0, 0, DT),
  jump: (s, t) => {
    go(s, 4, 0, DT);
    const u = (t % 1.2) - 0.3;
    s.move = u > 0 && u < 0.62 ? 1 : 0;
    s.y = s.move ? max(0, 4.2 * u - 6.8 * u * u) : 0;
  },
};
const asked = process.argv.slice(2),
  // the baby wears one piece and does not run
  ids = asked.length ? asked : PEOPLE.map((p) => p.id).filter((id) => id !== 'p14'),
  bad = [];
let n = 0;
for (const id of ids) {
  const a = dress(id),
    list = covered(a),
    say = [];
  for (const [name, way] of Object.entries(WAYS)) {
    const p = walker(id),
      an = anOf(p),
      got = { strip: 0, back: 0, skin: 0 };
    let shots = 0;
    for (let i = 0; i < 126; i++) {
      way(p.s, i / 60);
      p.update(DT, p.s, null);
      pose(a, p.actor.bones);
      if (i < 30) continue;
      if (name !== 'jump')
        for (const s of 'LR') {
          const e = an.rig.wp[I['forearm' + s]],
            u = an.rig.wp[I['uparm' + s]];
          got.back = max(got.back, Math.atan2(u[2] - e[2], u[1] - e[1]) * DEG);
        }
      if (i % 6) continue;
      carry(a.cloth, a.M);
      carry(a.skin, a.M);
      if (!a.tucked) for (const y of [180, 215, 145]) ((got.strip += strips(a, y / DEG)), shots++);
      got.skin = max(got.skin, bare(a, list));
    }
    got.strip /= shots || 1;
    for (const k in LIMIT)
      if (got[k] > LIMIT[k]) bad.push(`${id} ${name}: ${k} ${got[k].toFixed(1)}, at most ${LIMIT[k]}`);
    say.push(`${name} ${Object.values(got).map((x) => x.toFixed(1)).join(' ')}`); // prettier-ignore
    n++;
  }
  if (asked.length || process.env.ALL) console.log(id, '(strip, back, skin)', say.join(' | '));
}
if (bad.length) {
  console.log(bad.join('\n'));
  console.log(`${bad.length} of ${n} ways of moving wrong`);
  process.exit(1);
}
console.log(`clothes stay on: ${ids.length} people, ${n} ways of moving`);
