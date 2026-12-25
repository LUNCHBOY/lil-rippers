// The jank meter: everybody does everything they can, in node, and whatever a body could not do is written down, the worst first.
//
//   node tests/anim-jank.mjs                 the forty worst                  node tests/anim-jank.mjs all        every clip
//   node tests/anim-jank.mjs sit doze        only clips with that in their name, with every fault and when it happens
//   node tests/anim-jank.mjs file folk       only what is made in files with that in their name
//
// Each fault is a measure against a limit: 1.0 is just allowed, 3.0 three times too much. A clip counts as bad as its worst fault, and a
// little for the others. It is a measurement and not a test: it never fails.
import { person, walker, big, watcher, step, anOf, C, INDEX as I, M, HOLDS, EMOTES, PEOPLE, DOINGS, SEATS, Doing } from './anim-puppet.mjs'; // prettier-ignore
const { v3, set, sub, add, qrot, qinv, qmul, q4, dist, len, dot } = M,
  { max, min, abs, hypot, acos, sin, cos, PI, atan2 } = Math,
  DEG = 180 / PI,
  DT = 1 / 60;
// ---- what is a fault, and how much of it is just allowed -------------------------------------------------------------------
const LIMIT = {
  slide: [1.2, 'cm', 'planted foot slides'],
  pop: [260, '°/s in a tick', 'pops'],
  jump: [1.6, 'cm in a tick', 'body jerks'],
  knee: [150, '°', 'knee folds too far'],
  wrist: [80, '°', 'wrist bent too far'],
  neck: [78, '°', 'neck wrung'],
  back: [72, '°', 'back bent too far'],
  twist: [52, '°', 'back wrung'],
  arm: [48, '°', 'arm too far back or across'],
  fall: [2.5, 'cm', 'weight outside the feet'],
  bent: [16, '°', 'stands on bent knees'],
  float: [1.5, 'cm', 'foot off the floor'],
  sink: [1.5, 'cm', 'foot in the floor'],
  seat: [3, 'cm', 'not on the seat'],
  droop: [13, '°', 'thighs slope off the seat'],
  into: [2, 'cm', 'hand in the body'],
  grab: [3.5, 'cm', 'hand not on the thing'],
  low: [10, 'cm', 'deep dip of the hips'],
};
const NAMES = Object.keys(I),
  LOOSE = /^(cuff|sleeve|hem|hair|tail|bag|index|fing|thumb|toe|root)/,
  JOINTS = NAMES.filter((n) => !LOOSE.test(n)).map((n) => [n, I[n]]),
  MASS = [['hips', 0.112], ['spine', 0.09], ['chest', 0.153], ['neck', 0.08], ['head', 0.069]]; // prettier-ignore
const a = v3(),
  b = v3(),
  c = v3(),
  q = q4(),
  between = (u, v) => acos(max(-1, min(1, dot(u, v) / (len(u) * len(v) || 1)))) * DEG,
  turned = (l) => 2 * acos(min(1, abs(l[3]))) * DEG;
/** how deep a point is in a rod from p to e, r thick */
const inRod = (x, p, e, r) => {
  sub(a, e, p);
  sub(b, x, p);
  const t = max(0, min(1, dot(a, b) / (dot(a, a) || 1)));
  return r - hypot(b[0] - a[0] * t, b[1] - a[1] * t, b[2] - a[2] * t);
};
class Meter {
  constructor(p, o) {
    this.p = p;
    this.o = o;
    this.an = anOf(p);
    this.worst = {};
    this.t = 0;
    this.sum = 0;
    this.n = 0;
  }
  note(k, v, what = '') {
    const w = this.worst[k];
    if (!w || v > w.v) this.worst[k] = { v, what, t: this.t };
  }
  tick() {
    const { an, o } = this,
      dt = an.t - (this.an_ ?? an.t - DT);
    this.an_ = an.t;
    if (dt < 1e-6) return; // those who watch move every second picture
    const r = an.rig,
      W = r.wp,
      S = an.fit.size,
      cm = 100 * S,
      F = an.feet,
      s = sin(an.face),
      k = cos(an.face),
      // on a ride everything counts from what they ride on
      ride = !!this.p.rides?.what,
      up = ride ? 0 : an.y,
      world = (v) => (ride ? [v[0], v[1], v[2]] : [an.x + v[0] * k + v[2] * s, an.y + v[1], an.z - v[0] * s + v[2] * k]);
    if (ride !== this.rode) (this.w = {}), (this.at = this.v = null), F.both.forEach((f) => (f.wasOn = false));
    this.rode = ride;
    this.t += dt;
    const settled = this.t > 0.35,
      stands = an.now === 'stand',
      seat = o.seat && (o.sits ? o.sits(this.t) : true) ? o.seat : 0;
    // ---- feet
    for (const f of F.both) {
      const g = r.legs[f.s > 0 ? 0 : 1],
        toe = world(W[g.toe]),
        on = f.st === 0;
      if (on && f.wasOn) {
        const d = hypot(toe[0] - f.toe_[0], toe[2] - f.toe_[2]) * cm;
        f.gone = (f.gone || 0) * 0.94 + d;
        if (settled) this.note('slide', f.gone, f.s > 0 ? 'left' : 'right');
      }
      if (!on || !settled) f.gone = 0;
      f.wasOn = on;
      f.toe_ = toe;
      if (settled && !an.m.free) {
        const heel = world(add(a, W[g.c], qrot(a, r.wq[g.c], set(a, 0, -r.body.ankle[1], -0.066 * r.body.foot)))),
          under = an.m.ground(f.p[0], an.y + 0.3, f.p[2]) - an.y + up,
          low = min(heel[1], toe[1] - 0.026) - under - (seat && f.st !== 0 ? -9 : 0);
        if (low < 5) {
          if (on) this.note('float', low * cm, f.s > 0 ? 'left' : 'right');
          this.note('sink', -low * cm, f.s > 0 ? 'left' : 'right');
        }
      }
    }
    // ---- joints
    this.w ||= {};
    for (const [n, i] of JOINTS) {
      const l = r.lq[i],
        old = this.w[n];
      if (!old) {
        this.w[n] = { q: [...l], v: [0, 0, 0], n: 0 };
        continue;
      }
      qmul(q, l, qinv(q4(), old.q));
      const sg = q[3] < 0 ? -1 : 1,
        an_ = 2 * acos(min(1, abs(q[3]))),
        h = hypot(q[0], q[1], q[2]) || 1,
        v = [0, 1, 2].map((j) => ((q[j] * sg) / h) * (an_ / dt) * DEG);
      if (++old.n > 2 && settled) this.note('pop', hypot(v[0] - old.v[0], v[1] - old.v[1], v[2] - old.v[2]), n);
      old.q = [...l];
      old.v = v;
    }
    const at = world(W[I.chest]);
    if (this.at) {
      const v = [0, 1, 2].map((j) => (at[j] - this.at[j]) * cm);
      if (this.v && settled) this.note('jump', hypot(...v.map((x, j) => x - this.v[j])));
      this.v = v;
    }
    this.at = at;
    if (!settled) return;
    // ---- angles
    const bends = [];
    for (const g of r.legs) {
      const e = between(sub(a, W[g.b], W[g.a]), sub(b, W[g.c], W[g.b]));
      bends.push(e);
      this.note('knee', e, g.n);
    }
    sub(c, W[I.neck], W[I.hips]);
    for (const g of r.arms) {
      this.note('wrist', turned(r.lq[g.c]), g.n);
      // where the upper arm points, seen from the chest: back behind the body, or across it
      qrot(b, qinv(q, r.wq[I.chest]), sub(a, W[g.b], W[g.a]));
      const l = len(b),
        back = max(0, -b[2] / l) * (b[1] < 0 ? 1 : 1.35),
        over = max(0, (-g.s * b[0]) / l);
      this.note('arm', max((back * 48) / 0.78, (over * 48) / 0.62), g.n + (back > over ? ' back' : ' across'));
      // the hand in the body
      const h = add(v3(), W[g.c], qrot(v3(), r.wq[g.c], set(v3(), g.f[0] * 0.075, g.f[1] * 0.075, 0))),
        lap = r.legs;
      let deep = max(
        inRod(h, W[I.hips], W[I.spine], 0.115),
        inRod(h, W[I.spine], W[I.chest], 0.105),
        inRod(h, W[I.chest], W[I.neck], 0.1),
      );
      for (const m of lap) deep = max(deep, inRod(h, W[m.a], W[m.b], 0.07));
      this.note('into', deep * cm, g.n);
    }
    this.note('neck', turned(qmul(q, r.lq[I.neck], r.lq[I.head])));
    const p = an.pose;
    this.note('back', abs(p[C.chest.bend]) + abs(p[C.hips.tilt]) * 0.5);
    this.note('twist', abs(p[C.chest.turn]));
    // ---- weight
    if (stands && !seat && !o.leans && an.speed < 0.25) {
      const m = set(v3(), 0, 0, 0);
      let all = 0;
      const put = (v, w) => (add(m, m, v, w), (all += w));
      for (const [n, w] of MASS) put(W[I[n]], n === 'head' ? w * an.headK ** 3 : w);
      for (const g of r.arms) put(W[g.a], 0.015), put(W[g.b], 0.021), put(W[g.c], 0.013);
      for (const g of r.legs) put(W[g.a], 0.112), put(W[g.b], 0.06), put(W[g.c], 0.027);
      for (let j = 0; j < 3; j++) m[j] /= all;
      // the ground they stand on: from heel to ball, both feet, and what is between
      const P = [];
      for (const [j, f] of F.both.entries())
        if (f.st === 0) {
          const g = r.legs[j],
            t = W[g.toe],
            h = W[g.c],
            d = hypot(t[0] - h[0], t[2] - h[2]) || 1,
            ux = (t[0] - h[0]) / d,
            uz = (t[2] - h[2]) / d,
            back = f.pitch > 12 ? 0 : 1;
          for (const [l, w] of [[-0.045 * back + (1 - back) * (d - 0.03), 0.03], [d + 0.03, 0.04]])
            for (const e of [-1, 1]) P.push([h[0] + ux * l + uz * w * e, h[2] + uz * l - ux * w * e]); // prettier-ignore
        }
      const kneels = r.legs.some((g) => W[g.b][1] < 0.14);
      if (P.length > 4 && !kneels) {
        this.out = (this.out || 0) * 0.9 + outside(P, m[0], m[2]) * cm * 0.1; // a moment does not count
        this.note('fall', this.out);
      }
      if (p[C.hips.up] > -5 * r.body.step && P.length > 4 && F.both.every((f) => f.pitch < 8)) {
        this.sum += min(...bends);
        this.n++;
        if (this.n > 20) this.worst.bent = { v: this.sum / this.n, what: '', t: this.t };
      }
    }
    // ---- seat
    if (seat && this.t > 1.6) {
      const [l, m] = r.legs,
        y = ((W[l.a][1] + W[m.a][1]) / 2) * S;
      this.note('seat', abs(y - seat - 0.1 * S) * 100, y > seat + 0.1 * S ? 'above' : 'below');
      for (const g of r.legs) this.note('droop', Math.asin((W[g.a][1] - W[g.b][1]) / g.l1) * DEG, g.n);
    }
    // ---- dips
    if (o.goes) {
      const y = W[I.hips][1] * 100;
      this.note('low', (r.body.rest[I.hips][1] * 100 - y) / r.body.step - (o.dip || 0));
    }
    // ---- hands on things
    this.things(r, S);
  }
  things(r, S) {
    const { an } = this,
      ask = an.ask;
    let asked = 0;
    if (ask)
      for (let i = 0; i < 2; i++) {
        const h = ask.hands[i],
          s = an.reach_.both[i];
        if (h.w > 0.5 && s.w > 0.9) {
          this.note('grab', dist(r.handAt(a, r.arms[i], h.how), s.raw) * 100 * S, r.arms[i].n);
          asked++;
        }
      }
    const what = HOLDS[this.p.what];
    if (asked || !TWO[what]) return;
    // not asked for: the thing is put where the hands are, and this is how far they are from holding it (rip/folk/props.js)
    const [L, R] = r.arms.map((g) => add(v3(), W_(r, g.c), qrot(v3(), r.wq[g.c], set(v3(), g.f[0] * 0.08, g.f[1] * 0.08, 0)))); // prettier-ignore
    this.note('grab', TWO[what](L, R) * 100 * S, what);
  }
  /** [worst ratio, faults worst first] */
  end() {
    const l = Object.entries(this.worst)
      .map(([k, w]) => ({ k, ...w, by: w.v / LIMIT[k][0] }))
      .filter((w) => w.by > 1)
      .sort((x, y) => y.by - x.by);
    return { by: l.length ? l[0].by + 0.15 * l.slice(1).reduce((s, w) => s + w.by - 1, 0) : 0, l };
  }
}
const W_ = (r, i) => r.wp[i],
  TWO = {
    cane: (L, R) => dist(L, R) / 2 - 0.02,
    // the pole goes from the upper hand through the lower one to the ground, but no further than a step ahead
    broom: (L, R) => {
      const e = sub(v3(), R, L);
      if (e[1] > -0.05) e[1] = -0.05;
      const n = hypot(...e),
        k = min(((R[1] - 0.02) / -e[1]) * n, 1.5) / n;
      for (let i = 0; i < 3; i++) e[i] = R[i] + e[i] * k;
      const far = hypot(e[0], e[2]) / 0.85;
      if (far > 1) (e[0] /= far), (e[2] /= far);
      e[1] = 0.02;
      return -inRod(R, L, e, 0);
    },
    wheel: (L, R) => {
      const x = (L[0] + R[0]) / 2,
        z = (L[2] + R[2]) / 2 + 0.12;
      return max(...[L, R].map((h) => hypot(hypot(h[0] - x, h[1] - 0.312) - 0.29, h[2] - z)));
    },
  };
/** how far (x, z) is outside the hull of points P, 0 inside */
function outside(P, x, z) {
  P.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const turn = (o, u, v) => (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]),
    half = (l) => {
      const h = [];
      for (const p of l) {
        while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
        h.push(p);
      }
      return h.slice(0, -1);
    },
    H = [...half(P), ...half([...P].reverse())];
  let far = 0;
  for (let i = 0; i < H.length; i++) {
    const u = H[i],
      v = H[(i + 1) % H.length];
    if (turn(u, v, [x, z]) >= 0) continue;
    const ex = v[0] - u[0],
      ez = v[1] - u[1],
      t = max(0, min(1, ((x - u[0]) * ex + (z - u[1]) * ez) / (ex * ex + ez * ez || 1)));
    far = max(far, hypot(x - u[0] - ex * t, z - u[1] - ez * t));
  }
  return far;
}
// ---- everything there is ---------------------------------------------------------------------------------------------------
const clips = [],
  clip = (name, file, secs, make, each, o = {}) => clips.push({ name, file, secs, make, each, o });
const FOLK = 'rip/folk/acts.js';
for (const [act, id, secs, seat, leans] of [
  ['idle', 'p10', 8], ['lean', 'p03', 8, 0, 1], ['nodlean', 'p12', 5, 0, 1], ['peer', 'p04', 9], ['read', 'p13', 7], ['watch', 'p09', 8], ['cheer', 'n7', 8], ['hide', 'p11', 6.5], ['practise', 'p02', 5.2], ['stretch', 'p05', 12], ['groove', 'p02', 4.7], ['coach', 'p06', 6], ['trick', 'p13', 5], ['chat', 'p01', 9.2], ['eat', 'p04', 3.4], ['warm', 'p03', 7], ['wave', 'p08', 1.9], ['joy', 'p11', 3], ['bravo', 'p09', 3], // prettier-ignore
  ['sit', 'p06', 8, 0.42], ['sit', 'p03', 8, 0.42], ['doze', 'p08', 11, 0.42], ['nod', 'p12', 5, 0.42], ['draw', 'p01', 7, 0.42], ['eatsit', 'p04', 3.4, 0.42], ['slurp', 'p12', 3.6, 0.6], ['mind', 'p10', 9, 0.42], ['mind', 'p02', 9, 0.42], ['play', 'p03', 11, 0.5], ['cane', 'n2', 8, 0.4], ['sit', 'p07', 5, 0.42], ['sit', 'n1', 5, 0.42], // prettier-ignore
  ['sweep', 'n4', 14], ['water', 'n5', 7], ['fry', 'n3', 10], ['cook', 'n5', 4], ['tidy', 'n1', 7], ['mend', 'n6', 8, 0.3], ['keep', 'n1', 8], // prettier-ignore
  ['cat', 'p07', 5], ['stroke', 'p05', 2.9], ['babble', 'p14', 3], ['reach', 'p14', 5], ['floor', 'p07', 5, 0.03, 1], ['plop', 'p14', 6, 0.02, 1], // prettier-ignore
])
  clip(`${act} ${id}`, FOLK, secs, () => {
    const p = person(id);
    p.act(act, { t: 0, seat: seat || 0, left: 9, first: true });
    return p;
  }, null, { seat: seat > 0.1 ? seat : 0, leans }); // prettier-ignore
// rides, games, the work of the new places (rip/folk/doings.js): a grown body, a broad one, a child, and one that is left-handed
const LEFT = PEOPLE.find((p) => p.hand === 'left')?.id || 'p04';
for (const act of Object.keys(DOINGS))
  for (const id of new Set(['p01', 'p06', 'p07', LEFT])) {
    // work at a table is for the grown up
    if (id === 'p07' && ['lantern', 'potter', 'plane', 'scale'].includes(act)) continue;
    const [seat, back] = SEATS[act] || [0, 0.42],
      leans = act === 'surf' || act === 'slide' || act === 'sledge';
    clip(`${act} ${id}`, 'rip/folk/doings.js', 9, () => {
      const p = person(id);
      p.act(act, { t: 0, seat, back, left: 99 });
      return p;
    }, null, { seat: seat > 0.1 ? seat : 0, leans }); // prettier-ignore
  }
// the player's own body on something that moves, turns and tips: on, along, and off again
for (const [act, id] of [['row', 'p01'], ['surf', 'p07'], ['paddle', 'p06'], ['sledge', LEFT], ['basket', 'p01']])
  clip(`riding ${act} ${id}`, 'rip/folk/doing.js', 7, () => walker(id), (p, t) => {
    const s = p.s,
      d = (p.rides ||= new Doing({}, { actor: p.actor, root: p.root }));
    if (t < 0.5 || t > 6) return void (d.stop(), (s.y = 0));
    if (!d.what) d.start(act, { with: {} });
    const u = t - 0.5;
    s.yaw = 0.6 * u;
    s.x = 4 * (1 - cos(0.6 * u));
    s.z = 4 * sin(0.6 * u);
    s.y = 0.1 * sin(u * 2) * max(0, min(1, 5.2 - u)) * (act === 'surf' ? 1 : 0.4);
    d.update(DT, act === 'surf' ? { ...s, roll: 0.2 * sin(u) * max(0, min(1, 5.2 - u)), pitch: 0.12 * sin(u * 1.7) * max(0, min(1, 5.2 - u)) } : s);
  }, { leans: 1, rides: 1 }); // prettier-ignore
// from one thing to the next, and back
for (const [id, x, y, sx, sy] of [['p06', null, 'sit', 0, 0.42], ['p06', 'sit', null, 0.42, 0], ['p03', 'idle', 'lean'], ['n4', 'keep', 'sweep'], ['n4', 'sweep', 'chat'], ['p07', 'idle', 'cat'], ['p08', 'doze', 'sit', 0.42, 0.42], ['p02', 'watch', 'joy'], ['p04', 'joy', 'idle'], ['p10', 'peer', 'wave'], ['p02', 'practise', 'groove'], ['n5', 'water', 'chat']]) // prettier-ignore
  clip(`${x || 'stand'} > ${y || 'stand'} ${id}`, 'rip/folk/person.js', 4, () => person(id), (p, t) => {
    const s = t < 2;
    p.act(s ? x : y, { t: s ? t : t - 2, seat: (s ? sx : sy) || 0, left: s ? 2 - t : 9, first: true });
  }, { seat: sx || sy || 0, sits: (t) => (sx && sy ? 1 : sx ? t < 1.9 : t > 3.6), leans: y === 'lean' || !!(sx || sy) }); // prettier-ignore
for (const p of PEOPLE) clip(`standing ${p.id}`, 'anim/ + rip/roam/rest.js', 9, () => walker(p.id));
// on their way
const go = (name, id, secs, f, o = {}) => clip(`${name} ${id}`, 'anim/going, feet, gait', secs, () => walker(id), f, { goes: 1, ...o }); // prettier-ignore
/** speed v towards way, the body turning after it as roam does */
const move = (p, dt, v, way, quick = 14) => {
  const s = p.s,
    k = 1 - Math.exp(-quick * dt);
  s.vx += (sin(way) * v - s.vx) * k;
  s.vz += (cos(way) * v - s.vz) * k;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  const d = atan2(sin(way - s.yaw), cos(way - s.yaw));
  s.yaw += d * (1 - Math.exp(-11 * dt));
};
for (const id of ['p04', 'p07', 'p09', 'p14']) {
  for (const v of [1.2, 2.6, 5, 7]) if (id === 'p04' || v === 1.2 || v === 5) go(`straight ${v} m/s`, id, 3, (p, t, dt) => move(p, dt, v, 0)); // prettier-ignore
  go('start and stop', id, 5, (p, t, dt) => move(p, dt, t % 2.5 > 0.5 && t % 2.5 < 1.6 ? 5 : 0, 0));
  go('run and turn round', id, 4, (p, t, dt) => move(p, dt, 5, floor(t / 1.3) % 2 ? PI : 0));
  go('run a corner', id, 4, (p, t, dt) => move(p, dt, 5, (floor(t / 1) * PI) / 2));
  go('walk and turn round', id, 4, (p, t, dt) => move(p, dt, 1.3, floor(t / 1.3) % 2 ? PI : 0));
  go('turn on the spot', id, 5, (p, t, dt) => {
    const w = floor(t / 1.2) * 1.7,
      d = atan2(sin(w - p.s.yaw), cos(w - p.s.yaw));
    p.s.yaw += Math.sign(d) * min(abs(d), 5 * dt);
  });
}
// feelings
for (const n of ['pump', 'big', 'bail', 'clap', 'wave', 'comeon', 'shrug', 'point', 'bow', 'groove'])
  for (const id of ['p04', 'p07'])
    clip(`emote ${n} ${id}`, 'anim/poses.js', 3.2, () => walker(id), (p, t) => {
      if (t > 0.5 && !p.did) p.actor.an.emote(n, EMOTES[n].clip.end), (p.did = 1);
    }); // prettier-ignore
// at the bowl
const ME = { x: 0, y: 0, z: 0 },
  THEM = { x: 0, y: 0, z: 0 },
  spin = (t) => {
    ME.x = 0.5 * sin(t * 2.3);
    ME.z = 0.5 * cos(t * 1.7);
    THEM.x = -0.4 * sin(t * 1.9 + 1);
    THEM.z = 0.45 * cos(t * 2.1 + 2);
  };
for (const id of ['p01', 'p02', 'p05', 'p07', 'p11', 'n3'])
  clip(`battle ${id}`, 'rip/stage/people.js', 9, () => big(id), (p, t, dt) => {
    spin(t);
    p.pull(t > 1 && t < 2.2 ? (t - 1) / 1.1 : t < 1 ? 0 : 1);
    if (t > 2.3 && !p.did) p.rip(), (p.did = 1);
    if (t > 4 && p.did < 2) p.hit(0.8), (p.did = 2);
    if (t > 5 && p.did < 3) p.hurt(0.9), (p.did = 3);
    if (t > 6 && p.did < 4) p.near(), (p.did = 4);
    if (t > 7 && p.did < 5) p.lock(true), (p.did = 5);
    p.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
for (const p of PEOPLE.slice(0, 13)) {
  for (const w of ['joy', 'sorry']) clip(`${w} ${p.id}`, 'rip/stage/cheers.js', 6, () => big(p.id), (q, t, dt) => {
    if (t > 0.6 && !q.did) q[w](), (q.did = 1);
    q.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
}
for (const [id, low] of [['p03', 0], ['p08', 0], ['p12', 1], ['p10', 2], ['n8', 0]])
  clip(`watching ${id}${['', ' squatting', ' kneeling'][low]}`, 'rip/stage/people.js', 8, () => watcher(id, low), (p, t, dt) => {
    spin(t);
    if (t > 2 && !p.did) p.gasp(1), (p.did = 1);
    if (t > 3.2 && p.did < 2) p.flinch(1), (p.did = 2);
    if (t > 4.4 && p.did < 3) p.happy(1), (p.did = 3);
    if (t > 5.8 && p.did < 4) p.leap(), (p.did = 4);
    p.update(dt, ME, THEM);
  }, { own: 1 }); // prettier-ignore
function floor(x) {
  return Math.floor(x);
}
// ---- and off they go -------------------------------------------------------------------------------------------------------
const args = process.argv.slice(2),
  all = args.includes('all'),
  file = args.indexOf('file') >= 0 ? args[args.indexOf('file') + 1] : '',
  want = args.filter((x, i) => x !== 'all' && x !== 'file' && args[i - 1] !== 'file'),
  T0 = performance.now(),
  out = [];
for (const q of clips) {
  if (want.length && !want.some((w) => q.name.includes(w))) continue;
  if (file && !q.file.includes(file)) continue;
  try {
    const p = q.make(),
      m = new Meter(p, q.o),
      n = Math.round(q.secs / DT);
    for (let i = 0; i < n; i++) {
      q.each?.(p, i * DT, DT);
      if (!q.o.own && !p.rides?.what) step(p, DT);
      m.tick();
    }
    out.push({ ...q, ...m.end(), low: m.low });
  } catch (e) {
    out.push({ ...q, by: 99, l: [], bad: e });
  }
}
out.sort((x, y) => y.by - x.by);
const say = (w) => `${LIMIT[w.k][2]} ${w.v.toFixed(w.v < 20 ? 1 : 0)} ${LIMIT[w.k][1]}${w.what ? ` (${w.what})` : ''}`;
for (const x of want.length || all ? out : out.slice(0, 40)) {
  console.log(`${x.by.toFixed(1).padStart(5)}  ${x.name.padEnd(28)} ${x.file.padEnd(26)} ${x.bad ? x.bad.stack.split('\n').slice(0, 2).join(' ').slice(0, 160) : x.l.slice(0, want.length ? 20 : 3).map((w) => (want.length ? `\n         ${w.by.toFixed(1)}  ${say(w)} at ${w.t.toFixed(2)} s` : say(w))).join(want.length ? '' : ' · ')}`); // prettier-ignore
}
const by = {};
for (const x of out) for (const w of x.l) (by[w.k] ||= { n: 0, s: 0 }), by[w.k].n++, (by[w.k].s += w.by);
console.log(`\n${out.length} clips, ${out.filter((x) => x.by > 1).length} with something wrong, together ${out.reduce((s, x) => s + max(0, x.by - 1), 0).toFixed(0)}. ${((performance.now() - T0) / 1000).toFixed(1)} s`); // prettier-ignore
console.log(Object.entries(by).sort((x, y) => y[1].s - x[1].s).map(([k, v]) => `${LIMIT[k][2]}: ${v.n}`).join(' · ')); // prettier-ignore
