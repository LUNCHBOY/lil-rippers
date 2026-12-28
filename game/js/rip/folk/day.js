// Who is where, when. A day in the alley is fifteen minutes long and is worked out once, from a seed: every computer with the same seed and
// the same clock sees the same people in the same places. No drawing, no chance in here. Runs in node.
//
//   const day = new Day({ seed, people: [id], seats, stands, paths, bowl: { x, z }, clear(a, b) })
//   day.where(id, t, out) -> { x, y, z, yaw, act, t, left, walk, speed, place }      t: how long they have been at it. left: until it ends
//   day.duel(t) -> { n, a, b, t, seed } | null         the battle at the public bowl: who, and for how many seconds
//   day.mate(id, t) -> id | null                       whom they are chatting with
//
// Everybody has a round of things they like (habits.js). First come the things that need two: battles at the bowl, chats, noodles. What is
// left of the day is filled with the round. A place is given to one person at a time.
import * as ALLEY from './habits.js';
const { sin, cos, hypot, atan2, min, max, floor, PI } = Math;
export const LONG = 900,
  DUEL = 75, // a battle at the bowl, with everything before and after it
  IN = 4, // they stand there this long after it began
  OUT = 69; // and leave now
const NOODLES = [250, 640],
  EAT = 95,
  RING = 2.6, // so far from the middle of the bowl nobody walks past
  LANE = 0.32; // how far left of the middle of the way people walk
/** what they do in a place where they only wait */
const WAIT = {
  idle: 'idle',
  look: 'peer',
  lean: 'lean',
  watch: 'watch',
  queue: 'idle',
  bench: 'sit',
  tree: 'sit',
  roof: 'sit',
};
/** stands that are not for them: a city's hero, its Riplord beside the bowl, the dogs */
const APART = /^(hero|riplord|dog.*)$/;
const BABY_SPOTS = [
    [0.62, -0.42],
    [0.95, 0.02],
    [0.62, 0.5],
  ],
  BABY_ACTS = ['plop', 'babble', 'reach'];
function alongAt(pts, d, k) {
  let i = 1;
  while (i < pts.length - 1 && pts[i][3] < d) i++;
  const a = pts[i - 1],
    b = pts[i],
    u = b[3] > a[3] ? (d - a[3]) / (b[3] - a[3]) : 0;
  return a[k] + (b[k] - a[k]) * max(0, min(1, u));
}
/** a number 0..1 for a question. The same on every computer */
export function dice(seed, a, b = 0) {
  let h = (seed ^ 0x9e3779b9) | 0;
  h = Math.imul(h ^ (a | 0), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h ^ (b | 0), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const { BABY } = ALLEY,
  HERE = {
    rounds: ALLEY.ROUNDS,
    chats: ALLEY.CHATS,
    duelists: ALLEY.DUELISTS,
    kids: ALLEY.KIDS,
    minders: ALLEY.MINDERS,
    pace: ALLEY.PACE,
    cats: ALLEY.CATS,
    climbs: ALLEY.CLIMBS,
  };
const mod = (t) => ((t % LONG) + LONG) % LONG,
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
/** on the ground, also when the place forgets to say so (spot() in cities/kit/plan.js drops a height of 0) */
const LOW = /^(rug|carpet|cushion|floor)$/;
/** two points on the same floor */
const level = (a, b) => Math.abs(a[1] - b[1]) < 0.6;
export class Day {
  constructor({ seed = 1, people, seats = [], stands = [], paths, bowl, clear, habits }) {
    // whose habits: the alley's, or those a place brings along (town.js)
    this.h = habits || HERE;
    this.seed = seed;
    this.bowl = bowl;
    this.free0 = clear || (() => true);
    /** where the Riplord waits when they are ready (gather.js) */
    this.post = stands.find((s) => s.tag === 'riplord') || null;
    this.places = {};
    for (const s of seats)
      if (!this.h.skip?.includes(s.id))
        this.places[s.id] = { ...s, seat: true, h: s.h ?? (LOW.test(s.tag) ? 0 : 0.42) };
    for (const s of stands)
      if (!APART.test(s.tag) && !this.h.skip?.includes(s.id)) this.places[s.id] = { ...s, seat: false };
    this.paths = this.climbs(paths?.points?.length ? paths : { points: [[0, 0, 0]], links: [] });
    // up there without a way up: nobody can get to it
    for (const id in this.places)
      if (!this.paths.points.some((q) => level(q, [0, this.places[id].y || 0]))) delete this.places[id];
    this.graph();
    this.lists = {};
    this.taken = {}; // place: [[from, to], ..]
    this.tracks = {};
    this.duels = [];
    this.people = people;
    this.arrange();
  }
  // ---- ways
  /** the paths of the place, and the ways up */
  climbs({ points, links }) {
    const l = (this.h.climbs || []).filter((c) => c.from < points.length);
    if (!l.length) return { points, links };
    points = [...points];
    links = [...links];
    for (const { from, by } of l) by.reduce((last, p) => (links.push([last, points.length]), points.push(p) - 1), from);
    return { points, links };
  }
  graph() {
    const P = this.paths.points,
      n = P.length,
      D = (this.D = Array.from({ length: n }, (_, i) =>
        Float64Array.from({ length: n }, (_, j) => (i === j ? 0 : 1e9)),
      )),
      N = (this.N = Array.from({ length: n }, (_, i) => Int16Array.from({ length: n }, (_, j) => j)));
    for (const [i, j] of this.paths.links) D[i][j] = D[j][i] = hypot(P[i][0] - P[j][0], P[i][2] - P[j][2]);
    for (let k = 0; k < n; k++)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j]) (D[i][j] = D[i][k] + D[k][j]), (N[i][j] = N[i][k]);
    this.routes = new Map();
  }
  /** does any way on foot lead from one spot to the other? A place may have a far shore that only a boat goes to */
  joined(a, b) {
    const P = this.paths.points,
      by = (p) => {
        let best = 1e9,
          at = 0;
        P.forEach((q, i) => {
          const d = hypot(q[0] - p.x, q[2] - p.z) + Math.abs(q[1] - (p.y || 0)) * 5;
          if (d < best) (best = d), (at = i);
        });
        return at;
      };
    return this.D[by(a)][by(b)] < 1e8;
  }
  /** nothing in the way, and not through the bowl */
  clear(a, b, wide) {
    const w = this.bowl;
    if (w) {
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        l = dx * dx + dz * dz || 1,
        u = max(0, min(1, ((w.x - a[0]) * dx + (w.z - a[2]) * dz) / l));
      // behind the backs of those who play. Whoever stands closer than that may leave
      const near = min(RING, hypot(a[0] - w.x, a[2] - w.z) - 0.06, hypot(b[0] - w.x, b[2] - w.z) - 0.06);
      if (hypot(a[0] + dx * u - w.x, a[2] + dz * u - w.z) < near) return false;
    }
    return this.free0(a, b, wide);
  }
  /** where somebody stands who has just got up */
  front(p) {
    if (p._front && this.places[p.id] === p) return p._front;
    // a chair at a table is left to the side. side, ahead: metres
    const f = p.seat ? this.h.front?.[p.id] || this.h.front?.[p.tag] : null,
      side = f ? f[0] : 0,
      k = p.seat ? (f ? f[1] : 0.45) : 0,
      out = [p.x + sin(p.yaw) * k + cos(p.yaw) * side, p.y || 0, p.z + cos(p.yaw) * k - sin(p.yaw) * side];
    if (this.places[p.id] === p) p._front = out;
    return out;
  }
  /** does something stand before this seat, so that they come to it from the side? */
  aside(p) {
    const f = this.h.front?.[p.id] || this.h.front?.[p.tag];
    return !!f && !(f[0] === 0 && f[1] > 0.2);
  }
  doors(p) {
    if (p.near) return p.near;
    const a = this.front(p),
      l = this.paths.points
        .map((q, i) => [i, hypot(q[0] - a[0], q[2] - a[2]) + Math.abs(q[1] - a[1]) * 5])
        .filter(([i]) => level(this.paths.points[i], a))
        .sort((x, y) => x[1] - y[1])
        .slice(0, 7),
      open = (wide) => l.filter(([i]) => this.clear(a, this.paths.points[i], wide));
    let ok = open();
    // between furniture: sideways then
    if (!ok.length) ok = open(0.05);
    return (p.near = (ok.length ? ok : l).slice(0, 3));
  }
  /** from place to place: { pts: [[x, y, z, distance so far]], len }. The corners are cut round */
  route(from, to) {
    const key = from + '>' + to;
    let r = this.routes.get(key);
    if (r) return r;
    const A = this.places[from],
      B = this.places[to],
      a = this.front(A),
      b = this.front(B);
    let pts = [a, b];
    if (hypot(a[0] - b[0], a[2] - b[2]) > 2.4 || !level(a, b) || !this.clear(a, b)) {
      let best = 1e9,
        way = [0, 0];
      for (const [i, d] of this.doors(A))
        for (const [j, e] of this.doors(B)) {
          const l = d * 1.1 + this.D[i][j] + e * 1.1;
          if (l < best) (best = l), (way = [i, j]);
        }
      const P = this.paths.points,
        mid = [P[way[0]]];
      for (let i = way[0], k = 0; i !== way[1] && k < 99; k++) mid.push(P[(i = this.N[i][way[1]])]);
      pts = [a, ...mid, b];
      // no going back and forth for a point that lies behind
      if (pts.length > 3 && level(a, pts[2]) && this.clear(a, pts[2]) && hypot(a[0] - pts[2][0], a[2] - pts[2][2]) < this.gap(a, pts[1], pts[2]) - 0.25) pts.splice(1, 1); // prettier-ignore
      const n = pts.length;
      if (n > 3 && level(pts[n - 3], b) && this.clear(pts[n - 3], b) && hypot(b[0] - pts[n - 3][0], b[2] - pts[n - 3][2]) < this.gap(pts[n - 3], pts[n - 2], b) - 0.25) pts.splice(n - 2, 1); // prettier-ignore
    }
    for (let k = 0; k < 2; k++) {
      const q = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [s, e] = [pts[i], pts[i + 1]],
          // corners are cut by a quarter of the way. Indoors by a step at most, or they walk into the door frame
          // and on stairs not at all: they begin and end where they do
          cut = !level(s, e) ? 0.01 : this.h.tight ? min(0.25, 0.3 / (hypot(e[0] - s[0], e[2] - s[2]) || 1)) : 0.25,
          at = (u) => [s[0] + (e[0] - s[0]) * u, s[1] + (e[1] - s[1]) * u, s[2] + (e[2] - s[2]) * u];
        if (i) q.push(at(cut));
        if (i < pts.length - 2) q.push(at(1 - cut));
      }
      q.push(pts[pts.length - 1]);
      pts = q;
    }
    const lane = this.h.tight ? 0.06 : LANE;
    // a little to the left, so that two who meet pass each other
    const shift = pts.map((p, i) => {
      if (!i || i === pts.length - 1) return p;
      const u = pts[i - 1],
        v = pts[i + 1],
        l = hypot(v[0] - u[0], v[2] - u[2]) || 1;
      // on stairs in the middle
      const k = !level(u, p) || !level(p, v) || p[1] > 2 ? 0.05 : lane;
      return this.round([p[0] + ((v[2] - u[2]) / l) * k, p[1], p[2] - ((v[0] - u[0]) / l) * k], a, b);
    });
    let len = 0;
    const out = shift.map((p, i) => {
      if (i) len += hypot(p[0] - shift[i - 1][0], p[1] - shift[i - 1][1], p[2] - shift[i - 1][2]);
      return [p[0], p[1], p[2], len];
    });
    this.routes.set(key, (r = { pts: out, len }));
    return r;
  }
  /** a point of a way is not inside the ring round the bowl, except where the way begins or ends there */
  round(p, a, b) {
    const w = this.bowl;
    if (!w || p[1] > 1.5) return p;
    const d = hypot(p[0] - w.x, p[2] - w.z),
      own = (q) => (hypot(q[0] - w.x, q[2] - w.z) < RING ? hypot(p[0] - q[0], p[2] - q[2]) : 9),
      r = min(RING, 1.95 + min(own(a), own(b)) * 0.8);
    return d >= r || d < 0.01 ? p : [w.x + ((p[0] - w.x) / d) * r, p[1], w.z + ((p[2] - w.z) / d) * r];
  }
  gap(a, b, c) {
    return hypot(a[0] - b[0], a[2] - b[2]) + hypot(b[0] - c[0], b[2] - c[2]);
  }
  walk(id, from, to, run) {
    const [walk, quick] = this.h.pace[id] || this.h.pace.any;
    return from === to ? 0 : this.route(from, to).len / (run ? quick : walk) + 0.5;
  }
  // ---- the day
  isFree(place, a, b) {
    for (const [c, d] of this.taken[place] || [])
      for (const o of [-LONG, 0, LONG]) if (a < d + o + 1 && b > c + o - 1) return false;
    return true;
  }
  /** until when it is free, from then on. The moment itself if it is not */
  until(place, a) {
    let end = 1e9;
    for (const [c, d] of this.taken[place] || [])
      for (const o of [-LONG, 0, LONG]) {
        if (a < d + o + 1 && a > c + o - 1) return a;
        if (c + o - 1 >= a) end = min(end, c + o - 1.1);
      }
    return end;
  }
  take(place, a, b) {
    (this.taken[place] ||= []).push([a, b]);
  }
  /** places by id or by tag, in an order of their own for everybody */
  named(what, salt) {
    if (this.places[what]) return [what];
    const key = what + salt;
    return (this.lists[key] ||= Object.values(this.places)
      .filter((p) => p.tag === what)
      .map((p, i) => [dice(this.seed, salt, i), p.id])
      .sort((a, b) => a[0] - b[0])
      .map((q) => q[1]));
  }
  arrange() {
    const has = (id) => this.people.includes(id),
      dates = Object.fromEntries(this.people.map((id) => [id, []])),
      busy = (id, a, b) => dates[id].some((d) => a < d.t1 + 22 && b > d.t0 - 22),
      date = (id, t0, t1, place, act, o) => (dates[id].push({ t0, t1, place, act, ...o }), this.take(place, t0, t1));
    // somebody always has an eye on the baby, and does not leave
    this.minder = has(BABY) ? this.h.minders.find(has) : null;
    const bound = [BABY, this.minder];
    // battles at the bowl
    const ring = this.named(this.h.ring || 'bowl', 1).sort(),
      every = this.h.every || 1;
    if (ring.length > 1) {
      const pool = this.h.duelists.filter((id) => has(id) && !bound.includes(id)),
        // the first round everybody once, then again in another order
        order = [0, 1, 2, 3].flatMap((k) => pool.map((id, i) => [dice(this.seed, 50 + k, i), id]).sort((a, b) => a[0] - b[0]).map((q) => q[1])); // prettier-ignore
      for (let n = 0; n < floor(LONG / DUEL) - 1; n += every) {
        // the first one is always the two school kids: they stand right there
        const t = n * DUEL,
          two = n ? [] : this.h.kids.filter(has).slice(0, 2);
        for (let i = 0; i < order.length && two.length < 2; i++)
          if (n && !two.includes(order[i]) && !busy(order[i], t + IN, t + OUT)) two.push(...order.splice(i--, 1));
        if (two.length < 2) continue;
        this.duels[n] = { n, a: two[0], b: two[1], seed: floor(dice(this.seed, 90, n) * 1e9) };
        two.forEach((id, i) => date(id, t + IN, t + OUT, ring[i], 'duel', { mate: two[1 - i], seat: i }));
        // in a house everybody comes over. Not all at once, and they stay a moment afterwards
        const round = (this.h.gather || []).flatMap((w, i) => this.named(w, 70 + n + i));
        this.people
          .filter((id) => this.h.gather && !two.includes(id) && !bound.includes(id))
          .forEach((id, i) => {
            const a = t + IN + 3 + i * 1.7,
              b = t + OUT - 3 - i * 1.3,
              at = round.find((p) => this.isFree(p, a, b));
            if (at && !busy(id, a, b)) date(id, a, b, at, this.places[at].seat ? 'floor' : 'cheer');
          });
      }
    }
    // noodles: whoever cooks has company
    const stove = this.places['noodles-cook'] && has('n5'),
      stools = this.named('noodles', 2);
    if (stove)
      for (const [k, t] of NOODLES.entries()) {
        if (busy('n5', t, t + EAT)) continue;
        date('n5', t - 8, t + EAT, 'noodles-cook', 'cook');
        let i = 0;
        for (const id of ['n1', 'n4', 'n6', 'n7', 'n8'].sort((a, b) => dice(this.seed, 60 + k, a.charCodeAt(1)) - dice(this.seed, 60 + k, b.charCodeAt(1)))) // prettier-ignore
          if (i < stools.length && has(id) && !bound.includes(id) && !busy(id, t, t + EAT)) date(id, t + i * 5, t + EAT - 6 + i * 4, stools[i++], 'slurp'); // prettier-ignore
      }
    // two who talk. They stand in front of a place that is free, half turned to each other
    this.h.chats.forEach(([a, b, where, secs], k) => {
      if (!has(a) || !has(b) || [a, b].some((q) => bound.includes(q))) return;
      for (let i = 0; i < 24; i++) {
        const t0 = 60 + dice(this.seed, 200 + k, i) * (LONG - secs - 130),
          t1 = t0 + secs;
        if (busy(a, t0, t1) || busy(b, t0, t1)) continue;
        const at = [...this.named(where, k), ...this.named('idle', k)].find((p) => this.isFree(p, t0, t1));
        if (!at) continue;
        this.take(at, t0, t1);
        [a, b].forEach((id, s) => date(id, t0, t1, this.beside(at, s ? 1 : -1), 'chat', { mate: s ? a : b, first: !s, n: k })); // prettier-ignore
        break;
      }
    });
    // whoever has a post chooses first
    const lord = this.h.riplord?.id,
      first = (id) => (id === this.minder ? 0 : id === lord ? 0.5 : id[0] !== 'p' ? 1 : 2);
    for (const [id, i] of this.people.map((id, i) => [id, i]).sort((a, b) => first(a[0]) - first(b[0]) || a[1] - b[1]))
      this.fill(
        id,
        i,
        dates[id].sort((a, b) => a.t0 - b.t0),
      );
  }
  /** a place for one of two, next to a stand */
  beside(at, side) {
    const p = this.places[at],
      id = at + (side > 0 ? '+' : '-'),
      k = 0.44 * side;
    this.places[id] ||= { ...p, id, tag: 'pair', x: p.x + cos(p.yaw) * k, z: p.z - sin(p.yaw) * k, yaw: wrap(p.yaw - side * 0.95) }; // prettier-ignore
    return id;
  }
  fill(id, salt, dates) {
    if (id === BABY && this.minder) return;
    const lord = id === this.h.riplord?.id,
      round = id === this.minder ? [[this.h.mindAt || 'tree-2', 'mind', 240]] : this.h.rounds[id] || this.h.rounds.any, // prettier-ignore
      stops = (this.tracks[id] = []),
      all = Object.keys(this.places).filter((p) => /^(idle|look|lean|watch|queue)$/.test(this.places[p].tag)),
      spare = Object.keys(this.places).filter((p) => WAIT[this.places[p].tag]).map((p, i) => [dice(this.seed, 500 + salt, i), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), // prettier-ignore
      free = (l, a, b) => l.find((p) => this.isFree(p, a, b)),
      home = free([...round.flatMap(([w]) => this.named(w, salt)), ...all], -20, 24) || Object.keys(this.places)[salt % Object.keys(this.places).length], // prettier-ignore
      of = (p) => round.find(([w]) => w === p || w === this.places[p].tag) || [p, 'idle', 30];
    // it ends where it began
    const early = dates[0] ? max(1, min(24, dates[0].t0 - this.walk(id, home, dates[0].place) - 1)) : 24;
    this.take(home, -20, early);
    const last = { t0: LONG - 20, t1: LONG + early, place: home, act: of(home)[1], end: true },
      list = [...dates.filter((d) => d.t0 < LONG - 24), last];
    let at = home,
      act = of(home)[1],
      since = 0,
      t = early,
      k = floor(dice(this.seed, 300, salt) * round.length);
    for (const next of list) {
      for (let guard = 0; guard < 99; guard++) {
        const go = this.walk(id, at, next.place, next.run);
        // time for something of their own?
        let done = false;
        for (let q = 0; q < round.length && !done; q++) {
          const [what, a, secs, o = {}] = round[(k + q) % round.length],
            long = secs * (0.8 + 0.4 * dice(this.seed, 400 + salt, k + q + guard * 7));
          for (const p of this.named(what, salt + k + q)) {
            if (p === at && round.length > 1 && what !== round[0][0]) continue;
            const w = this.walk(id, at, p, o.run),
              t0 = t + w,
              t1 = t0 + long;
            if (t1 + this.walk(id, p, next.place) + 1 > next.t0 || !this.isFree(p, p === at ? t0 + 1.2 : t0, t1)) continue; // prettier-ignore
            stops.push({ place: at, act, t0: since, t1: t });
            this.take(p, t0, t1);
            at = p;
            act = a;
            since = t0;
            t = t1;
            stops.run = o.run;
            stops[stops.length - 1].run = o.run;
            k += q + 1;
            done = true;
            break;
          }
        }
        if (done) continue;
        // no. Stay until it is time to go, if nobody else wants the place
        let leave = next.t0 - go;
        if (leave > t && !this.isFree(at, t + 1.2, leave - (at === next.place ? 1.2 : 0))) {
          // somewhere else then: where they can stay longest
          let best = null,
            most = 0;
          for (const p of spare) {
            const t0 = t + this.walk(id, at, p),
              end = next.t0 - this.walk(id, p, next.place),
              t1 = min(end, this.until(p, t0));
            if (p !== at && t1 - t0 > most) (most = t1 - t0), (best = { p, t0, t1 });
            if (p !== at && t1 === end && t1 - t0 > 3) break;
          }
          if (best && most > 1) {
            stops.push({ place: at, act, t0: since, t1: t, ...(since === stops.date ? stops.more : {}) });
            this.take(best.p, best.t0, best.t1);
            at = best.p;
            act = WAIT[this.places[at].tag] || 'idle';
            since = best.t0;
            t = best.t1;
            continue;
          }
          // nowhere for so short a time: they set off now and take it slowly
          leave = t;
        } else if (leave > t) this.take(at, t, leave);
        stops.push({ place: at, act, t0: since, t1: max(t, leave), run: next.run, ...(since === stops.date ? stops.more : {}) }); // prettier-ignore
        break;
      }
      at = next.place;
      act = next.act;
      since = next.t0;
      t = next.t1;
      stops.date = since;
      stops.more = { mate: next.mate, seat: next.seat, first: next.first, n: next.n };
      if (next.end) break;
    }
    // their places are theirs, also while they are at another one
    if (lord) for (const [w] of round) for (const p of this.named(w, salt)) this.take(p, 0, LONG);
    // the evening is the morning of the next day
    const first = stops[0];
    first.before = LONG - 20;
    stops.push({ place: home, act: first.act, t0: LONG - 20, t1: LONG + first.t1, mate: undefined });
  }
  at(id, t) {
    const l = this.tracks[id];
    let i = l.i || 0;
    if (!(l[i] && l[i].t0 <= t && (!l[i + 1] || t < l[i + 1].t0))) for (i = l.length - 1; i > 0 && l[i].t0 > t; i--);
    l.i = i;
    return i;
  }
  where(id, time, o = {}) {
    if (id === BABY && this.minder) return this.baby(time, o);
    const t = mod(time),
      l = this.tracks[id],
      i = this.at(id, t),
      s = l[i],
      p = this.places[s.place];
    o.place = p;
    o.act = s.act;
    o.stop = s;
    o.walk = false;
    o.speed = 0;
    o.t = t - s.t0 + (i === 0 && s.before ? LONG - s.before : 0);
    o.left = s.t1 - t;
    o.goes = !!l[i + 1] && l[i + 1].place !== s.place; // away from here, when this is over
    if (t < s.t1 || !l[i + 1]) {
      // the first step away from a seat, and the last one to it
      o.x = p.x;
      o.y = p.y || 0;
      o.z = p.z;
      o.yaw = p.yaw + this.turned(s);
      return o;
    }
    const n = l[i + 1],
      r = this.route(s.place, n.place),
      span = n.t0 - s.t1,
      u = (t - s.t1) / span,
      // they set off and arrive softly
      soft = min(0.45, 0.6 / span),
      e = u < soft ? (u * u) / (2 * soft) : u > 1 - soft ? 1 - soft - ((1 - u) * (1 - u)) / (2 * soft) : u - soft / 2,
      d = (e / (1 - soft)) * r.len;
    o.walk = true;
    o.act = 'walk';
    o.run = !!s.run;
    o.t = t - s.t1;
    o.left = n.t0 - t;
    o.to = this.places[n.place];
    o.next = n;
    this.along(r, d, o);
    o.speed = (r.len / span) * (u < soft ? u / soft : u > 1 - soft ? (1 - u) / soft : 1);
    // turned the right way before they stand still
    const turn = max(0, 1 - o.left / 0.55);
    if (turn > 0) o.yaw = wrap(o.yaw + wrap(o.to.yaw + this.turned(n) - o.yaw) * turn * turn * (3 - 2 * turn));
    return o;
  }
  /** whoever is after the cat faces it, not the way others look from there */
  turned(s) {
    return (s.act === 'cat' && this.h.cats?.[s.place]) || 0;
  }
  /** a point so far along a way, and which way it goes there */
  along({ pts, len }, d, o) {
    d = max(0, min(len, d));
    let i = 1;
    while (i < pts.length - 1 && pts[i][3] < d) i++;
    const p0 = pts[i - 1],
      p1 = pts[i],
      u = max(0, min(1, p1[3] > p0[3] ? (d - p0[3]) / (p1[3] - p0[3]) : 0));
    o.x = p0[0] + (p1[0] - p0[0]) * u;
    o.y = p0[1] + (p1[1] - p0[1]) * u;
    o.z = p0[2] + (p1[2] - p0[2]) * u;
    const a = max(0, min(d - 0.12, len - 0.5)),
      b = min(len, a + 0.5);
    if (b - a > 0.02) o.yaw = atan2(alongAt(pts, b, 0) - alongAt(pts, a, 0), alongAt(pts, b, 2) - alongAt(pts, a, 2));
    return o;
  }
  /** she is never further than two steps from whoever looks after her: toddles between three spots in front of their knees */
  baby(time, o) {
    const p = this.places[this.tracks[this.minder][0].place],
      STAY = 11,
      GO = 2.6,
      n = floor(time / (STAY + GO)),
      u = time - n * (STAY + GO),
      sn = sin(p.yaw),
      cs = cos(p.yaw),
      n0 = ((n % 64) + 64) % 64,
      n1 = (((n + 1) % 64) + 64) % 64,
      s0 = BABY_SPOTS[(floor(dice(this.seed, 700, n0) * 3) + n) % 3],
      s1 = BABY_SPOTS[(floor(dice(this.seed, 700, n1) * 3) + n + 1) % 3],
      ax = p.x + sn * s0[0] + cs * s0[1],
      az = p.z + cs * s0[0] - sn * s0[1],
      bx = p.x + sn * s1[0] + cs * s1[1],
      bz = p.z + cs * s1[0] - sn * s1[1],
      far = hypot(bx - ax, bz - az),
      k = far < 0.05 ? 0 : max(0, (u - STAY) / GO),
      e = k * k * (3 - 2 * k);
    o.place = p;
    o.y = p.y || 0;
    o.x = ax + (bx - ax) * e;
    o.z = az + (bz - az) * e;
    o.walk = k > 0;
    o.run = false;
    o.speed = o.walk ? (far / GO) * 6 * k * (1 - k) : 0;
    o.t = o.walk ? u - STAY : u;
    o.left = o.walk ? STAY + GO - u : STAY - u;
    // sits and plays every other time, and otherwise stands and looks at the battle or at her person
    const kind = floor(dice(this.seed, 710, n0) * 3);
    o.act = o.walk ? 'walk' : BABY_ACTS[kind];
    const wx = this.bowl ? this.bowl.x : p.x + sn,
      wz = this.bowl ? this.bowl.z : p.z + cs,
      y0 = kind === 2 ? atan2(p.x - ax, p.z - az) : atan2(wx - ax, wz - az),
      kind1 = floor(dice(this.seed, 710, n1) * 3),
      y1 = kind1 === 2 ? atan2(p.x - bx, p.z - bz) : atan2(wx - bx, wz - bz),
      go = atan2(bx - ax, bz - az);
    o.yaw = !o.walk ? y0 : k < 0.3 ? y0 + wrap(go - y0) * (k / 0.3) : k > 0.75 ? go + wrap(y1 - go) * ((k - 0.75) / 0.25) : go; // prettier-ignore
    return o;
  }
  /** the battle that is on, or null between two of them */
  duel(time) {
    const t = mod(time),
      n = floor(t / DUEL),
      d = this.duels[n];
    return d ? { ...d, t: t - n * DUEL } : null;
  }
  mate(id, time) {
    const l = this.tracks[id];
    if (!l) return id === BABY ? this.minder : null;
    const t = mod(time),
      s = l[this.at(id, t)];
    return t < s.t1 ? s.mate || null : null;
  }
}
