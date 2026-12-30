// The anatomy meter: everybody does everything they can, in node, and whatever a joint cannot do is written down, the worst first. It looks at the
// body as it is drawn: after the hands were pulled to what they hold and the feet to the floor.
//
//   node tests/anim-anatomy.mjs 1/4                a quarter of everything (about a minute each), the forty worst of it
//   node tests/anim-anatomy.mjs 1/4 all            every clip of it                    node tests/anim-anatomy.mjs wave big     only clips with
//   that in their name, with every fault and when it happens                           node tests/anim-anatomy.mjs raise        what goes up
//   node tests/anim-anatomy.mjs everybody 1/3      how each single person stands: all their resting poses, and what people do on their feet
//
// Each fault is a measure against a limit: 1.0 is just allowed. What is meant to look like that stands in MEANT, with the reason. A measurement
// and not a test: it never fails. What jerks, slides or floats is for anim-jank.mjs.
import { step, anOf, INDEX as I, M } from './anim-puppet.mjs';
import { clips, more, every } from './anim-clips.mjs';
const { v3, set, sub, cross, qrot, qinv, qmul, q4, len, dot } = M,
  { max, min, abs, acos, asin, atan2, cos, sin, hypot, PI } = Math,
  DEG = 180 / PI,
  DT = 1 / 60;
const LIMIT = {
  corner: [0.15, 's', 'square corner: upper arm level, elbow square, forearm upright or level'],
  turn: [12, '°', 'upper arm turned about itself further than a shoulder goes'],
  back: [60, '°', 'upper arm too far back'],
  rear: [47, '°', 'standing with the upper arm behind the body'],
  across: [50, '°', 'upper arm too far across the chest'],
  girdle: [9, '°', 'arm up, but the shoulder stays down'],
  swing: [16, '°', 'elbow swings round in one tick'],
  elbow: [147, '°', 'elbow folds too far'],
  wrong: [2, '°', 'elbow bends backwards'],
  palm: [95, '°', 'forearm wrung'],
  wrist: [75, '°', 'wrist bent too far'],
  side: [32, '°', 'wrist bent too far sideways'],
  neck: [80, '°', 'neck wrung'],
  spine: [70, '°', 'back bent too far'],
  wring: [50, '°', 'back wrung'],
  hipup: [125, '°', 'thigh too far up'],
  hipback: [32, '°', 'thigh too far back'],
  hipout: [58, '°', 'thigh too far out'],
  hipin: [28, '°', 'thigh too far across'],
  knee: [150, '°', 'knee folds too far'],
  kneein: [22, '°', 'knee falls inwards of the foot'],
  kneeback: [2, '°', 'knee bends backwards'],
  ankle: [48, '°', 'foot too far up at the ankle'],
  point: [62, '°', 'foot too far down at the ankle'],
  roll: [32, '°', 'foot tipped sideways at the ankle'],
};
/** square corners that are meant: [clip, what about it] */
const MEANT = [
  [/^joy (p04|p18|n1)$/, 'shows the muscles of an arm: a flexed arm is square, that is what it is about'],
  [/^watching p10/, 'shows the muscles of an arm, kneeling'],
  [/^watching p08/, 'one forearm across: that is the way the top ought to go'],
  [/^watching (p09|p14)/, 'an arm in front of the face, looking out under it'],
  [/^sit n1/, 'a hand at the glasses'],
  [/^(row|hook) p07/, 'the hands are on handles, which are where they are'],
  [/^feel waveL? p14|^joy p14/, 'a baby waves beside its cheek: its arm goes no higher than that'],
];
/** where an arm goes far behind the body because it swings, throws or pulls */
const SWINGS = /^(throw|move|riding|battle|row|paddle|sledge|surf|feel|toss|boules|skip|basket) /;
const a = v3(),
  b = v3(),
  d = v3(),
  h = v3(),
  c = v3(),
  q = q4(),
  lerp = (x, y, t) => x + (y - x) * max(0, min(1, t)),
  sin_ = (x) => asin(max(-1, min(1, x))) * DEG,
  turned = (l) => 2 * acos(min(1, abs(l[3]))) * DEG;
/**
 * How far the upper arm may be turned about itself where it points, in degrees from the way it would be if it had only been swung there from hanging:
 * [outwards, inwards]. x: out to the side, y: up, z: ahead, seen from the chest. Hanging: 90 out, 80 in. Level it is about the same. Going
 * up it has to turn outwards on the way: straight up the inside of the elbow looks at the head or behind it, never ahead
 */
export function range(x, y, z) {
  const up = acos(max(-1, min(1, -y))) * DEG,
    flat = hypot(x, z),
    t = atan2(x, z) * DEG, // 0 ahead, 90 to the side
    way = lerp(45, t > 100 ? lerp(100, 45, (t - 100) / 80) : t < -45 ? lerp(-45, 45, (-45 - t) / 135) : t, flat / 0.15),
    lo = up < 90 ? lerp(-90, -60 - 0.39 * way, up / 90) : lerp(-60 - 0.39 * way, -30 - 2 * way, (up - 90) / 90),
    hi = up < 90 ? lerp(80, 90 - 0.22 * way, up / 90) : lerp(90 - 0.22 * way, 110 - 2 * way, (up - 90) / 90);
  return [lo, hi];
}
class Meter {
  constructor(p, o, name) {
    this.p = p;
    this.o = o;
    this.an = anOf(p);
    this.worst = {};
    this.t = 0;
    this.top = 0;
    this.arm = [{ held: 0 }, { held: 0 }];
    this.calm = !o.goes && !SWINGS.test(name);
    this.meant = MEANT.find(([r]) => r.test(name))?.[1];
  }
  note(k, v, what = '') {
    const w = this.worst[k];
    if (!w || v > w.v) this.worst[k] = { v, what, t: this.t };
  }
  tick() {
    const dt = this.an.t - (this.was ?? this.an.t - DT);
    this.was = this.an.t;
    if (dt < 1e-6) return;
    this.t += dt;
    const r = this.an.rig,
      W = r.wp,
      Q = r.wq;
    if (this.t < 0.1) return;
    for (const [i, g] of r.arms.entries()) {
      const m = this.arm[i],
        n = g.n;
      // the upper arm, seen from the chest. x: outwards on both sides
      const seen = (o, v) => (qrot(o, qinv(q, Q[I.chest]), v), (o[0] *= g.s), o);
      seen(d, sub(a, W[g.b], W[g.a]));
      const l = len(d);
      for (let j = 0; j < 3; j++) d[j] /= l;
      const lift = 90 + sin_(d[1]),
        flat = hypot(d[0], d[2]);
      this.top = max(this.top, lift);
      // where the elbow bends to: the forearm without what goes along the upper arm. x is turned round for the left one, so is the hand of it
      seen(b, sub(a, W[g.c], W[g.b]));
      const m_ = len(b);
      for (let j = 0; j < 3; j++) b[j] /= m_;
      const bent = acos(max(-1, min(1, dot(b, d)))) * DEG;
      qrot(a, Q[g.a], g.hr);
      seen(h, a);
      cross(c, h, d); // (mirrored: the other way round)
      for (let j = 0; j < 3; j++) c[j] *= g.s;
      if (bent > 6) this.note('wrong', dot(b, c) < 0 ? bent : 0, n);
      this.note('elbow', bent, n);
      // ---- turned about itself: against the least swing that brings a hanging arm there, whose elbow bent ahead (z)
      const w = 1 - d[1], // least turn from (0,-1,0) to d: axis (0,-1,0) x d = (-d2, 0, d0)
        ref = set(v3(), 0, 0, 1);
      if (w > 0.02) {
        set(q, -d[2], 0, d[0]);
        q[3] = w;
        const k = hypot(q[0], q[2], w);
        for (let j = 0; j < 4; j++) q[j] /= k;
        qrot(ref, q, ref);
      } else set(ref, 0, 0, -1);
      cross(a, ref, c);
      let tw = atan2(dot(a, d), dot(ref, c)) * DEG; // about the arm. Inwards for a hanging one: ahead towards the middle, -x
      const [lo, hi] = range(...d),
        mid = (lo + hi) / 2;
      tw = mid + ((((tw - mid) % 360) + 540) % 360) - 180;
      const over = max(lo - tw, tw - hi);
      // of a straight arm nobody sees it
      if (bent > 22) this.note('turn', over * min(1, (bent - 22) / 25), `${n} ${over === lo - tw ? 'outwards' : 'inwards'}`);
      // ---- how far back, how far across
      if (flat > 0.2) {
        const back = d[2] < 0 ? sin_(-d[2]) : 0;
        this.note('back', lift < 70 ? back : back * lerp(1, 60 / 28, (lift - 70) / 30), n);
        if (this.calm && this.an.now === 'stand') this.note('rear', back, n);
        if (d[0] < 0) this.note('across', sin_(-d[0]), n);
      }
      // ---- the collar bone: from its own end to the shoulder, against how it lies at rest
      sub(a, W[g.a], W[g.clav]);
      seen(a, a);
      const lies = r.body.off[g.a];
      this.note('girdle', max(0, lift - 95) / 3 - (atan2(a[1], a[0]) - atan2(lies[1], lies[0] * g.s)) * DEG, n);
      // ---- swings round
      if (m.c && bent > 25) {
        const by = acos(max(-1, min(1, dot(m.c, c)))) * DEG;
        const moved = acos(max(-1, min(1, dot(m.d, d)))) * DEG;
        this.note('swing', max(0, by - moved) * (DT / dt), n);
      }
      m.c = bent > 25 ? v3(...c) : null;
      m.d = v3(...d);
      // ---- the square corner, against upright: that is what one sees. (A hand on the hip of somebody who leans over is none: to the chest that arm hangs)
      const y1 = sub(a, W[g.b], W[g.a])[1] / len(a),
        y2 = sub(a, W[g.c], W[g.b])[1] / len(a),
        square = abs(sin_(y1)) < 20 && abs(lift - 90) < 32 && bent > 70 && bent < 110 && (abs(sin_(y2)) > 62 || abs(sin_(y2)) < 14);
      m.held = max(0, m.held + (square ? dt : -dt / 2));
      if (!this.meant) this.note('corner', m.held, n);
      // ---- forearm and wrist
      const L = r.lq[g.c],
        tw2 = 2 * atan2(dot(L, g.f), L[3]) * DEG,
        norm = norm180;
      // the forearm's own turn: its hinge against the upper arm's
      qrot(a, Q[g.b], g.hr2 || (g.hr2 = square_(v3(), g.hr, g.d2)));
      qrot(h, Q[g.a], g.hr);
      const f = sub(b, W[g.c], W[g.b]),
        fl = len(f);
      for (let j = 0; j < 3; j++) f[j] /= fl;
      const s = -dot(h, f);
      for (let j = 0; j < 3; j++) h[j] += f[j] * s;
      const tw1 = atan2(dot(f, cross(c, h, a)), dot(h, a)) * DEG;
      this.note('palm', abs(norm(tw1 + norm(tw2))), n);
      // the hand's bend, without the turn
      const un = atan2(dot(L, g.f), L[3]);
      q[3] = cos(un);
      for (let j = 0; j < 3; j++) q[j] = -g.f[j] * sin(un);
      qrot(a, q, qrot(a, L, g.f));
      this.note('wrist', acos(max(-1, min(1, dot(a, g.f)))) * DEG * (abs(dot(a, g.palm)) > abs(dot(a, g.thumbAx)) ? 1 : 0), n);
      this.note('side', abs(sin_(dot(a, cross(c, g.f, g.palm)))), n);
    }
    // ---- trunk
    this.note('neck', turned(qmul(q, r.lq[I.neck], r.lq[I.head])));
    qmul(q, r.lq[I.spine], r.lq[I.chest]);
    const wr = abs(2 * atan2(q[1], q[3])) * DEG;
    this.note('wring', min(wr, 360 - wr));
    qrot(a, q, set(b, 0, 1, 0));
    this.note('spine', acos(max(-1, min(1, a[1]))) * DEG);
    // ---- legs
    for (const g of r.legs) {
      const n = g.n;
      qrot(d, qinv(q, Q[I.hips]), sub(a, W[g.b], W[g.a]));
      const l = len(d);
      const x = (d[0] * g.s) / l,
        y = d[1] / l,
        z = d[2] / l;
      const up = atan2(z, -y) * DEG;
      this.note('hipup', up, n);
      if (up < 90) this.note('hipback', -up, n);
      this.note('hipout', sin_(x) * lerp(1, 0.75, up / 60), n);
      this.note('hipin', -sin_(x), n);
      sub(a, W[g.b], W[g.a]);
      sub(b, W[g.c], W[g.b]);
      const bent = acos(max(-1, min(1, dot(a, b) / (len(a) * len(b))))) * DEG;
      this.note('knee', bent, n);
      // the way the knee points
      qrot(h, Q[g.a], g.hr);
      cross(c, h, a);
      if (bent > 6) this.note('kneeback', dot(b, c) < 0 ? bent : 0, n);
      // against the foot, from above: only a knee that is bent, over a foot that carries
      if (bent > 25 && this.an.feet.both[g.s > 0 ? 0 : 1].st === 0) {
        const T = sub(v3(), W[g.toe], W[g.c]);
        const k = lerp(0, 1, (bent - 25) / 30),
          way = (v) => atan2(v[0], v[2]) * DEG,
          pt = sub(v3(), W[g.b], v3((W[g.a][0] + W[g.c][0]) / 2, (W[g.a][1] + W[g.c][1]) / 2, (W[g.a][2] + W[g.c][2]) / 2));
        if (hypot(pt[0], pt[2]) > max(0.03, abs(pt[1])) && hypot(T[0], T[2]) > 0.05) this.note('kneein', k * -g.s * norm180(way(pt) - way(T)), n);
      }
      // the foot at the ankle
      const s = v3();
      sub(s, W[g.b], W[g.c]);
      qrot(s, qinv(q, Q[g.c]), s);
      const tip = atan2(s[2], s[1]) * DEG;
      this.note('ankle', tip, n);
      this.note('point', -tip, n);
      this.note('roll', abs(sin_(s[0] / len(s))), n);
    }
  }
  end() {
    const l = Object.entries(this.worst)
      .map(([k, w]) => ({ k, ...w, by: w.v / LIMIT[k][0] }))
      .filter((w) => w.by > 1)
      .sort((x, y) => y.by - x.by);
    return { by: l.length ? l[0].by + 0.15 * l.slice(1).reduce((s, w) => s + w.by - 1, 0) : 0, l, top: this.top };
  }
}
const norm180 = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
/** v without what goes along n, and one long */
function square_(o, v, n) {
  const k = dot(v, n);
  for (let j = 0; j < 3; j++) o[j] = v[j] - n[j] * k;
  const l = len(o);
  for (let j = 0; j < 3; j++) o[j] /= l;
  return o;
}
// ---- and off they go
const args = process.argv.slice(2),
  all = args.includes('all'),
  raise = args.includes('raise'),
  part = args.find((x) => /^\d\/\d+$/.test(x)),
  [k, of] = part ? part.split('/').map(Number) : [1, 1],
  each = args.includes('everybody'),
  want = args.filter((x) => !['all', 'raise', 'everybody', part].includes(x)),
  T0 = performance.now(),
  out = [];
// each part gets a bit of everything
for (const [i, x] of (each ? every : [...clips, ...more]).filter((x) => !want.length || want.some((w) => x.name.includes(w))).entries()) {
  if (i % of !== k - 1) continue;
  try {
    const p = x.make(),
      m = new Meter(p, x.o, x.name),
      n = Math.round(x.secs / DT);
    for (let j = 0; j < n; j++) {
      x.each?.(p, j * DT, DT);
      if (!x.o.own && !p.rides?.what) step(p, DT);
      m.tick();
    }
    out.push({ ...x, ...m.end() });
  } catch (e) {
    out.push({ ...x, by: 99, l: [], bad: e });
  }
}
out.sort((x, y) => y.by - x.by);
const say = (w) => `${LIMIT[w.k][2].split(':')[0]} ${w.v.toFixed(w.v < 20 ? 1 : 0)} ${LIMIT[w.k][1]}${w.what ? ` (${w.what})` : ''}`;
if (raise) console.log(out.filter((x) => x.top > 80).sort((x, y) => y.top - x.top).map((x) => `${x.top.toFixed(0).padStart(4)}° ${x.name}`).join('\n')); // prettier-ignore
else
  for (const x of want.length || all ? out : out.slice(0, 40))
    console.log(`${x.by.toFixed(1).padStart(5)}  ${x.name.padEnd(28)} ${x.bad ? x.bad.stack.split('\n').slice(0, 2).join(' ').slice(0, 200) : x.l.slice(0, want.length ? 20 : 4).map((w) => (want.length ? `\n         ${w.by.toFixed(1)}  ${say(w)} at ${w.t.toFixed(2)} s` : say(w))).join(want.length ? '' : ' · ')}`); // prettier-ignore
const by = {};
for (const x of out) for (const w of x.l) (by[w.k] ||= { n: 0, s: 0 }), by[w.k].n++, (by[w.k].s += w.by - 1);
console.log(`\n${out.length} clips, ${out.filter((x) => x.by > 1).length} with something wrong, together ${out.reduce((s, x) => s + max(0, x.by - 1), 0).toFixed(0)}. ${((performance.now() - T0) / 1000).toFixed(1)} s`); // prettier-ignore
console.log(Object.entries(by).sort((x, y) => y[1].s - x[1].s).map(([k, v]) => `${LIMIT[k][2].split(':')[0]}: ${v.n} (${v.s.toFixed(1)})`).join(' · ')); // prettier-ignore
