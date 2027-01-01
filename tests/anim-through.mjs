// The meter for bodies that go through themselves: how deep, and for how long, an arm, a hand, a leg or a foot is inside another part of the
// same body. Everybody does everything they can, in node, and is as thick as their real body in its real clothes (tools/anim/clear.mjs).
//
//   node tests/anim-through.mjs 1/4                 a quarter of everything (a minute each), the forty worst of it
//   node tests/anim-through.mjs everybody 1/4       each single person: all their resting poses, the launch, and what people do standing
//   node tests/anim-through.mjs 1/4 all             every clip of it that has something       .. save x.json   also into a file, to compare
//   node tests/anim-through.mjs wave big            only clips with that in their name, with everything that goes through and when
//   AT=2.5,3 node tests/anim-through.mjs "sit p03"    and what is in what at those seconds, to hold against a picture (tools/anim/show.mjs)
//
// The number is the depth, in centimetres of the real person, that is kept up for a twentieth of a second: whatever brushes past for a
// picture or two does not count. Under 1 cm is touching: skin gives way, and so does half of what cloth hangs loose. What is meant to touch,
// hands in the lap, on the hips, clapping, folded arms, lies on the skin and comes out near nothing. A measurement and not a test: it never fails.
import fs from 'node:fs';
import { step, anOf, who, INDEX as I, M } from './anim-puppet.mjs';
import { clips, more, every } from './anim-clips.mjs';
import { girths } from '../tools/anim/clear.mjs';
import { LOOKS, fill } from '../game/js/body/wardrobe.js';
const { v3, set, sub, qrot, qinv, q4 } = M,
  { max, min, abs, hypot, floor } = Math,
  DT = 1 / 60,
  HELD = 0.05;
// ---- how thick everybody is ----------------------------------------------------------------------------------------------------
/** skin, and half of what hangs loose over it: cloth gives way */
const half = (skin, cloth, most = 9) => min(skin + max(0, (cloth || 0) - skin) / 2, max(skin, most)),
  known = new Map();
function sizes(id) {
  if (known.has(id)) return known.get(id);
  const p = who(id),
    look = fill(p.look || LOOKS[id] || p),
    // (a bag at the hip hangs on one side, and the trunk here is the same on both: it is left out)
    g = girths({ ...look, extra: (look.extra || []).filter((e) => (e.id || e) !== 'hipbag') }),
    limb = (n, most) => {
      const l = g[n].skin.map((s, i) => {
          const c = g[n].cloth[i][0] ? g[n].cloth[i] : s;
          return [half(s[0], c[0], most), (s[1] + c[1]) / 2, (s[3] + c[3]) / 2, (s[2] + c[2]) / 2];
        }),
        end = (i, j) => [1, 2, 3].map((k) => (l[i][k] + l[j][k]) / 2);
      return { r: l.map((q) => q[0]), from: end(0, 1), to: end(3, 4) }; // where its middle is beside the bone at either end
    },
    o = {
      uparm: limb('uparm', 0.05),
      forearm: limb('forearm', 0.055),
      thigh: limb('thigh', 0.085),
      shin: limb('shin', 0.07),
      low: g.low,
      step: (g.at.neck - g.low) / g.trunk.length,
      neck: g.at.neck,
      trunk: g.trunk.map((c, i) => c.map((v, k) => (v + (g.under[i][k] || v)) / 2)),
      head: g.head,
      H: g.H,
      foot: g.foot,
    };
  known.set(id, o);
  return o;
}
// ---- what is where, in the body's own space, one picture ------------------------------------------------------------------------
const a = v3(),
  qi = q4(),
  at = (l, u) => {
    const x = max(0, min(l.length - 1, u * l.length - 0.5)),
      i = min(l.length - 2, floor(x));
    return l[i] + (l[i + 1] - l[i]) * (x - i);
  };
/** a length of a limb: from p to e, ru: its thickness by how far along; from: where it begins to count */
const rod = (name, p, e, r, from = 0) => ({ name, p, e, r: typeof r === 'number' ? () => r : (u) => at(r, u), from });
/** the nearest two places of two rods: [distance less both thicknesses, u, v] */
function apart(A, B) {
  const P = [0, 1, 2].map((k) => A.p[k] + (A.e[k] - A.p[k]) * A.from),
    Q = [0, 1, 2].map((k) => B.p[k] + (B.e[k] - B.p[k]) * B.from),
    d = [0, 1, 2].map((k) => A.e[k] - P[k]),
    e = [0, 1, 2].map((k) => B.e[k] - Q[k]),
    w = [0, 1, 2].map((k) => P[k] - Q[k]),
    dd = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2],
    aa = dd(d, d) || 1e-9,
    bb = dd(d, e),
    cc = dd(e, e) || 1e-9,
    D = dd(d, w),
    E = dd(e, w),
    n = aa * cc - bb * bb,
    cl = (x) => max(0, min(1, x));
  let u = n > 1e-9 ? cl((bb * E - cc * D) / n) : 0,
    v = cl((bb * u + E) / cc);
  u = cl((bb * v - D) / aa);
  const l = hypot(...[0, 1, 2].map((k) => w[k] + d[k] * u - e[k] * v));
  u = A.from + (1 - A.from) * u;
  v = B.from + (1 - B.from) * v;
  return l - A.r(u) - B.r(v);
}
/** how deep (x, z) is in an oval from -side to side and from z0 to z1, all of it t larger. It is widest at z = 0 */
function inOval(x, z, [side, z0, z1], t) {
  if (!side) return 0;
  const A = side + t,
    m = max(z0 + 0.03, min(z1 - 0.03, 0)),
    Cc = (z > m ? z1 - m : m - z0) + t;
  z -= m;
  const d = hypot(x / A, z / Cc);
  if (d >= 1) return 0;
  if (d < 0.05) return min(A, Cc);
  const nx = x / A / A,
    nz = z / Cc / Cc,
    l = hypot(nx, nz);
  return ((1 / d - 1) * abs(x * nx + z * nz)) / l;
}
class Meter {
  constructor(p, id) {
    this.an = anOf(p);
    this.T = sizes(id);
    this.t = 0;
    this.runs = {}; // what: the last few depths
    this.worst = {};
  }
  note(what, deep) {
    (this.now[what] = max(this.now[what] || 0, deep));
  }
  tick() {
    const an = this.an,
      dt = an.t - (this.was ?? an.t - DT);
    this.was = an.t;
    if (dt < 1e-6) return;
    this.t += dt;
    if (this.t < 0.35) return;
    this.now = {};
    this.look(an.rig);
    const S = an.fit.size * 100,
      n = max(2, Math.ceil(HELD / dt - 0.01) + 1); // so many pictures in a row are a twentieth of a second
    for (const k in this.runs) if (!(k in this.now)) this.runs[k].length = 0;
    for (const k in this.now) {
      const l = (this.runs[k] ||= []);
      l.push(this.now[k] * S);
      if (l.length > n) l.shift();
      if (l.length < n) continue;
      const v = min(...l);
      if (v < 0.5) continue;
      const w = (this.worst[k] ||= { k, v: 0, t: 0, s: 0 });
      if (v > 1) w.s += dt;
      if (v > w.v) (w.v = v), (w.t = this.t);
    }
  }
  /** everything against everything */
  look(r) {
    const T = this.T,
      W = r.wp,
      Q = r.wq,
      hand = r.body.hand,
      put = (i, x, y, z) => {
        const o = qrot(v3(), Q[i], set(a, x, y, z));
        for (let k = 0; k < 3; k++) o[k] += W[i][k];
        return o;
      },
      /** a limb of theirs: not along its bone, but along the middle of what is round it */
      along = (name, g, i, j, { r: l, from: f, to: t }, u) => {
        const o = put(i, g.s * f[0], f[1], f[2]),
          e = put(i, g.s * t[0], t[1], t[2]);
        for (let k = 0; k < 3; k++) e[k] += W[j][k] - W[i][k];
        return rod(name, o, e, l, u);
      },
      arms = r.arms.map((g) => {
        const n = g.n,
          [i1, i2, f1, f2, t1, t2] = g.fingers,
          f = (x) => [g.f[0] * x, g.f[1] * x, g.f[2] * x],
          wrist = (z) => put(g.c, 0, 0, z);
        return {
          n,
          s: g.s,
          up: along('upper arm', g, g.a, g.b, T.uparm),
          fore: along('forearm', g, g.b, g.c, T.forearm),
          hand: [
            rod('hand', wrist(0.012), W[i1], 0.014 * hand),
            rod('hand', wrist(-0.014), put(f1, 0, 0, -0.012 * hand), 0.014 * hand),
            rod('hand', W[i1], W[i2], 0.0085 * hand),
            rod('hand', put(f1, 0, 0, -0.01 * hand), put(f2, 0, 0, -0.01 * hand), 0.0085 * hand),
            rod('hand', W[i2], put(i2, ...f(0.032 * hand)), 0.008 * hand),
            rod('hand', put(f2, 0, 0, -0.008 * hand), put(f2, ...f(0.032 * hand)), 0.008 * hand),
            rod('hand', W[t1], put(t2, ...f(0.018 * hand)), 0.009 * hand),
          ],
        };
      }),
      legs = r.legs.map((g) => {
        const F = T.foot,
          mid = (g.s * (F.x[0] + F.x[1])) / 2,
          wide = min(0.052, (F.x[1] - F.x[0]) * 0.42),
          low = -F.toe[1] * 0 + 0.045 - r.body.ankle[1],
          ball = put(g.toe, 0, 0.01, 0.02);
        return {
          n: g.n,
          thigh: along('thigh', g, g.a, g.b, T.thigh, 0.4),
          shin: along('shin', g, g.b, g.c, T.shin),
          foot: [
            rod('foot', put(g.c, mid * 0.6, low, F.z[0] + wide), ball, wide * 0.92),
            rod('foot', ball, put(g.toe, 0, 0.01, F.z[1] - F.toe[2] - wide), wide),
          ],
        };
      }),
      hit = (what, A, B) => {
        const d = -apart(A, B);
        if (d > 0) this.note(what, d);
      };
    // ---- an arm in head, trunk and legs
    for (const g of arms) {
      const l = [g.fore, ...g.hand];
      for (const q of l) {
        this.inHead(`${q.name} in the head`, q, 0, r);
        this.inTrunk(`${q.name} in the body`, q, q === g.fore ? 0.12 : 0, r);
        for (const k of legs) {
          hit(`${q.name} in the thigh`, q, k.thigh);
          hit(`${q.name} in the shin`, q, k.shin);
          for (const f of k.foot) hit(`${q.name} in the foot`, q, f);
        }
      }
      this.inHead('upper arm in the head', g.up, 0.45, r);
      this.inTrunk('elbow in the body', { ...g.up, r: (u) => 0.6 * g.up.r(u) }, 0.8, r); // above that it lies on the ribs, and both give way
    }
    // ---- arm and arm
    const [L, R] = arms;
    hit('forearm in the forearm', L.fore, R.fore);
    for (const [A, B] of [[L, R], [R, L]]) {
      hit('forearm in the upper arm', A.fore, B.up);
      for (const h of A.hand) hit('hand in the upper arm', h, B.up), hit('hand in the forearm', h, B.fore);
    }
    for (const h of L.hand) for (const k of R.hand) hit('hand in the hand', h, k);
    // ---- leg and leg
    const [l, m] = legs;
    hit('thigh in the thigh', l.thigh, m.thigh);
    hit('shin in the shin', l.shin, m.shin);
    for (const [A, B] of [[l, m], [m, l]]) {
      hit('shin in the thigh', A.shin, B.thigh);
      for (const f of A.foot) hit('foot in the shin', f, B.shin), hit('foot in the thigh', f, B.thigh);
      for (const f of A.foot) this.inTrunk('foot in the body', f, 0, r);
      this.inTrunk('shin in the body', A.shin, 0, r);
      this.inTrunk('knee in the body', { ...A.thigh, r: () => 0.045 }, 0.75, r);
    }
    for (const f of l.foot) for (const k of m.foot) hit('foot in the foot', f, k);
  }
  /** the trunk in slices, each where its bone has it */
  inTrunk(what, q, from, r) {
    const T = this.T,
      rest = r.body.rest;
    for (let n = 0; n <= 6; n++) {
      const u = from + ((1 - from) * n) / 6,
        t = q.r(u);
      for (const [i, lo, hi] of [[I.hips, T.low, rest[I.spine][1]], [I.spine, rest[I.spine][1], rest[I.chest][1]], [I.chest, rest[I.chest][1], T.neck - 0.03]]) {
        for (let k = 0; k < 3; k++) a[k] = q.p[k] + (q.e[k] - q.p[k]) * u - r.wp[i][k];
        qrot(a, qinv(qi, r.wq[i]), a);
        const y = a[1] + rest[i][1];
        if (y < lo || y >= hi) continue;
        const x = (y - T.low) / T.step - 0.5,
          s = max(0, min(T.trunk.length - 2, floor(x))),
          f = max(0, min(1, x - s)),
          o = T.trunk[s].map((v, k) => v + (T.trunk[s + 1][k] - v) * f),
          d = inOval(a[0], a[2] + rest[i][2], o, t);
        if (d > 0) this.note(what, d);
      }
    }
  }
  /** the head with its hair and hat, also in slices. What hangs on the shoulders goes with the chest */
  inHead(what, q, from, r) {
    const T = this.T,
      K = r.body.rest[I.chest];
    for (let n = 0; n <= 6; n++) {
      const u = from + ((1 - from) * n) / 6,
        t = q.r(u) * 0.8; // hair gives way, too
      for (const [i, lo, hi] of [[I.head, -0.02, 0.4], [I.chest, -0.24, -0.02]]) {
        for (let k = 0; k < 3; k++) a[k] = q.p[k] + (q.e[k] - q.p[k]) * u - r.wp[i][k];
        qrot(a, qinv(qi, r.wq[i]), a);
        if (i === I.chest) for (let k = 0; k < 3; k++) a[k] += K[k] - T.H[k];
        if (a[1] < lo || a[1] >= hi) continue;
        const x = (a[1] + 0.28) / 0.04 - 0.5,
          s = max(0, min(14, floor(x))),
          f = max(0, min(1, x - s)),
          A = T.head[s],
          B = T.head[s + 1],
          o = A[0] && B[0] ? A.map((v, k) => v + (B[k] - v) * f) : B[0] && f > 0.5 ? B : A[0] && f <= 0.5 ? A : null,
          // (on the shoulders it hangs down on both sides, not before the throat)
          u_ = max(0, min(1, (abs(a[0]) / (o?.[0] || 1) - 0.25) / 0.35)),
          d = o ? inOval(a[0], a[2], i === I.chest && a[2] > 0 ? [o[0], o[1], o[2] * u_ * u_ * (3 - 2 * u_)] : o, t) : 0;
        if (d > 0) this.note(i === I.chest ? what.replace('head', 'long hair') : what, d);
      }
    }
  }
  end() {
    const l = Object.values(this.worst).sort((x, y) => y.v - x.v);
    return { l, by: l[0]?.v || 0 };
  }
}
// ---- and off they go -------------------------------------------------------------------------------------------------------------
const args = process.argv.slice(2),
  all = args.includes('all'),
  each = args.includes('everybody'),
  save = args.includes('save') ? args[args.indexOf('save') + 1] : '',
  part = args.find((x) => /^\d+\/\d+$/.test(x)),
  [k, of] = part ? part.split('/').map(Number) : [1, 1],
  want = args.filter((x) => !['all', 'everybody', 'save', save, part].includes(x)),
  T0 = performance.now(),
  out = [];
for (const [i, x] of (each ? every : [...clips, ...more]).filter((x) => !want.length || want.some((w) => x.name.includes(w))).entries()) {
  if (i % of !== k - 1) continue;
  const id = x.name.match(/\b(p\d\d|n\d+|[a-z]+)$/)?.[1].match(/^(squatting|kneeling)$/) ? x.name.split(' ')[1] : x.name.split(' ').at(-1);
  try {
    const p = x.make(),
      m = new Meter(p, id),
      n = Math.round(x.secs / DT);
    for (let j = 0; j < n; j++) {
      x.each?.(p, j * DT, DT);
      if (!x.o.own && !p.rides?.what) step(p, DT);
      m.tick();
      if (process.env.AT?.split(',').some((t) => abs(j * DT - t) < DT / 2)) console.log(x.name, (j * DT).toFixed(2), Object.entries(m.now || {}).map(([k, v]) => `${k} ${(v * 100 * m.an.fit.size).toFixed(1)}`).join(', ')); // prettier-ignore
    }
    out.push({ name: x.name, ...m.end() });
  } catch (e) {
    out.push({ name: x.name, by: 99, l: [], bad: e });
  }
}
out.sort((x, y) => y.by - x.by);
const say = (w) => `${w.k} ${w.v.toFixed(1)} cm` + (w.s ? `, ${w.s.toFixed(2)} s` : '');
for (const x of want.length || all ? out : out.slice(0, 40))
  if (x.by > 1 || want.length)
    console.log(`${x.by.toFixed(1).padStart(5)}  ${x.name.padEnd(28)} ${x.bad ? x.bad.stack.split('\n').slice(0, 3).join(' ').slice(0, 300) : x.l.filter((w) => w.v > 1).slice(0, want.length ? 30 : 4).map((w) => (want.length ? `\n         ${say(w)}, worst at ${w.t.toFixed(2)} s` : say(w))).join(want.length ? '' : ' · ')}`); // prettier-ignore
const by = {};
for (const x of out) for (const w of x.l) if (w.v > 1) (by[w.k] ||= { n: 0, s: 0, v: 0 }), by[w.k].n++, (by[w.k].s += w.s), (by[w.k].v = max(by[w.k].v, w.v));
console.log(`\n${out.length} clips, ${out.filter((x) => x.by > 1).length} with something deeper than 1 cm. ${((performance.now() - T0) / 1000).toFixed(1)} s`); // prettier-ignore
console.log(Object.entries(by).sort((x, y) => y[1].s - x[1].s).map(([k, v]) => `${k}: ${v.n} clips, ${v.s.toFixed(1)} s, ${v.v.toFixed(1)} cm`).join('\n')); // prettier-ignore
if (save) fs.writeFileSync(save, JSON.stringify(out.map(({ name, by, l }) => ({ name, by, l }))));
