// A battle between two computers, with the face of Local (rip/sim/local.js): battle, me, advance(dt, inputs), view(seat), on(f), online.
//
// Both computers run the whole battle, and only inputs travel. Nobody waits for the other one: a missing input is guessed (they keep doing
// what they were doing), and when the truth turns out different we go back to that tick, put it right and play forward again within one
// frame. A tick is SURE once the real inputs of both are known. It can never change again, and both computers have the same.
//
// The three kinds of seat: 'me' (this computer), 'far' (another one), 'bot' (thinks here; it costs no traffic). Somebody who watches has two
// seats of kind 'feed': inputs that are sure already, a little late, so what they see is never taken back.
//
//   on(f): f(event, sure). Everything that can be undone comes twice with the same `key`: e.first (draw it, play its sound), then sure.
//     If it never happened: { type: 'undo', key, of }. What is loud or counts (HOLD) is only told once it is sure, so it is never undone.
//     Besides the battle's own: { type: 'away' | 'back' | 'bot', seat }: somebody dropped out, came back, or a computer player goes on for them
//   waiting: { seat, for: seconds } while the battle stands still for somebody, else null
//   points: only sure ones
import { define, T } from '../../tuning.js';
import { PHASE } from '../words.js';
import {
  Writer,
  Reader,
  Bad,
  KIND,
  RUN,
  putRun,
  getRun,
  packRun,
  readRun,
  packState,
  readState,
  hashOf,
} from './wire.js';
define(
  'ripnet',
  'Online battle',
  {
    guess: [12, 2, 16, 'Guess this far at full speed', 'ticks'],
    fade: [0.05, 0.01, 0.3, 'A correction fades within', 's'],
    snap: [0.9, 0.05, 3, 'A bigger correction jumps', 'm'],
    late: [18, 6, 90, 'Watchers see it this much later', 'ticks'],
  },
  { note: 'Only for this computer.' },
);
const M = 256, // inputs remembered: 4 seconds
  S = 64, // states remembered
  STOP = 3, // ticks past `guess` in which the clock slows down until it stands
  CHECK = 30, // ticks between two comparisons
  KEPT = 6, // compared states we still have
  FUZZ = 6, // an event that moved by this many ticks is still the same one
  FEED = 6; // ticks in one parcel for watchers
/** told only once they are sure. The freeze that comes with the loud ones hides the few ticks this takes */
export const HOLD = new Set(['special', 'sig', 'shout', 'finish', 'point', 'round', 'end']);
const NONE = Object.freeze({ b: 0, x: 0, z: 0 }),
  EMPTY = Object.freeze([]),
  GLIDE = ['x', 'y', 'z', 'spin', 'tilt', 'tiltX', 'tiltZ', 'angle'],
  TAU = Math.PI * 2,
  mod = (t) => t & (M - 1),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  wrap = (a) => a - TAU * Math.round(a / TAU),
  set = (a, b) => ((a.b = b.b | 0), (a.x = b.x | 0), (a.z = b.z | 0), a),
  /** as the wire can carry it: six buttons, the stick -127..127 */
  tidy = (a, b) => (
    (a.b = b.b & 63), (a.x = clamp(Math.round(b.x) || 0, -127, 127)), (a.z = clamp(Math.round(b.z) || 0, -127, 127)), a
  ),
  same = (a, b) => a.b === b.b && a.x === b.x && a.z === b.z;
class Log {
  constructor() {
    this.a = Array.from({ length: M }, () => ({ b: 0, x: 0, z: 0 }));
    this.to = -1; // the last tick we know
  }
  at = (t) => this.a[mod(t)];
}
export class BattleSession {
  /**
   * make() -> Battle, always the same one. kinds: [kind, kind]. id: number of the match. boss: our state counts if two ever differ
   * send(bytes), tell(object): to the other player. feed(who, object): to somebody who watches. bot(seat, tick) -> { think(battle) }
   * ask(why): we need a whole state: somebody who watches or came back
   * own: only what we work out ourselves counts, whatever the other one says about it: a ranked battle, where a server has the last word
   * vet(from, inputs, n): do we take these from the other player? Before anything is done with them
   */
  constructor(o) {
    const nothing = () => {};
    Object.assign(
      this,
      { id: 0, boss: false, own: false, vet: null, send: nothing, tell: nothing, feed: nothing, ask: nothing, bot: null },
      o,
    );
    this.online = true;
    this.clock = o.clock || (() => performance.now());
    this.battle = o.make();
    this.kinds = [...o.kinds];
    this.me = [0, 1].filter((s) => this.kinds[s] === 'me');
    this.bots = [null, null];
    this.isBot = o.isBot ? [...o.isBot] : this.kinds.map((k) => k === 'bot');
    this.toldTo = 0; // events before this tick have been told, also when a state is put right afterwards
    this.theirs = new Map(); // tick -> their hash
    this.logs = [new Log(), new Log()];
    this.used = [new Log(), new Log()];
    const first = this.battle.save();
    this.size = first.length;
    this.ring = Array.from({ length: S }, () => new Float64Array(this.size));
    this.ring[0].set(first);
    this.evs = Array.from({ length: S }, () => EMPTY);
    this.cur = this.sure = this.old = 0; // ticks played, ticks that are sure, the first state we have
    this.dirty = Infinity;
    this.acc = this.alpha = 0;
    this.ready = !o.wait; // false: we need a state first
    this.begun = !this.kinds.includes('far');
    this.points = [0, 0];
    this.winner = -1;
    this.over = false;
    this.ears = new Set();
    this.recs = []; // events people were told about, or will be
    this.held = { b: 0, x: 0, z: 0 };
    this.err = [0, 1].map(() => Object.fromEntries(GLIDE.map((k) => [k, 0])));
    this.shown = [null, null];
    this.out = [{}, {}];
    this.checks = [];
    this.watch = new Map(); // who watches -> the next tick they need
    this.w = new Writer(400);
    this.net = { seq: 0, got: -1, ack: -1, stamp: 0, stampAt: 0, rtt: 0, lead: 0, heard: this.clock() };
    this.gone = [false, false];
    this.idle = this.clock(); // when somebody last called advance()
    this.delayBuf = []; // adaptive local input delay ring (0..3 ticks)
    this.inputDelay = 0;
    this.stats = { rolls: 0, ticks: 0, depth: new Uint32Array(20), worst: 0, stalled: 0, out: 0, in: 0, bytes: 0, bad: 0, desync: 0,
      undone: 0, loudUndone: 0, heldFor: [], jumps: [], starts: [] }; // prettier-ignore
  }
  on(f) {
    this.ears.add(f);
    return () => this.ears.delete(f);
  }
  close() {
    this.closed = true;
    this.ears.clear();
    this.watch.clear();
  }
  get farSeat() {
    return this.kinds.indexOf('far');
  }
  get feeds() {
    return this.kinds.includes('feed');
  }
  get ping() {
    return this.net.rtt;
  }
  // ---------- time ----------
  /** dt: seconds. inputs: Map or array of seat -> { b, x, z } */
  advance(dt, inputs) {
    if (this.closed) return 0;
    // Only refresh idle watchdog when advancing at real-time pace
    if (dt >= 0.008 && !this.over) this.idle = this.clock();
    if (this.me.length && inputs) {
      const i = inputs instanceof Map ? inputs.get(this.me[0]) : inputs[this.me[0]];
      // a press between two ticks, or while the clock stands still, must not get lost
      if (i) (this.held.b |= i.b), (this.held.x = i.x), (this.held.z = i.z), (this.last = i.b);
    }
    this.fix();
    let n = 0;
    if (this.ready && this.begun) {
      this.acc += Math.min(dt, 0.25) * 60 * this.rate(dt);
      const most = this.feeds ? 20 : 8;
      while (this.acc >= 1 && n < most) {
        if (!this.tick()) {
          this.acc = Math.min(this.acc, 0.999);
          this.stats.stalled++;
          break;
        }
        this.acc--;
        n++;
      }
      if (n >= most) this.acc = Math.min(this.acc, 0.999);
      this.confirm();
    }
    const k = Math.exp(-dt / T.ripnet.fade);
    for (const e of this.err) for (const f of GLIDE) e[f] *= k;
    this.alpha = clamp(this.acc, 0, 1);
    this.draw();
    if (n || !this.begun || this.clock() - (this.sentAt ?? -1e9) > 30) this.post();
    this.finish();
    return n;
  }
  /** nobody draws us just now (the result is on screen, or something loads): the other one may still need what we know */
  pulse() {
    if (this.closed) return;
    this.fix();
    this.confirm();
    this.post();
    this.finish();
  }
  /** how many ticks we are playing without knowing */
  get depth() {
    const s = this.farSeat;
    return s < 0 ? 0 : Math.max(0, this.cur - this.logs[s].to - 1);
  }
  rate(dt) {
    const N = this.net;
    if (this.over) return 1;
    if (this.feeds) {
      // as much ahead of us as we want in hand, a bit slower or faster to stay there
      const have = Math.min(this.logs[0].to, this.logs[1].to) + 1 - this.cur - this.acc,
        want = T.ripnet.late;
      if (this.sealed || this.endAt) return 1; // nothing more will come: play it to the end
      if (!this.rolling && have < want) return 0;
      this.rolling = have > 1;
      return clamp(1 + (have - want) * (have > want ? 0.012 : 0.03), 0.35, have > want * 5 ? 4 : 1.25);
    }
    if (this.farSeat < 0) return 1;
    // whoever is ahead of the other one's clock slows down a little, whoever is behind hurries
    if (N.at) {
      const theirs = N.cur + ((this.clock() - N.at + N.rtt / 2) * 60) / 1000,
        lead = clamp(this.cur + this.acc - theirs, -30, 30);
      N.lead += (lead - N.lead) * Math.min(1, dt * 4);
    }
    const drift = Math.abs(N.lead) < 0.4 ? 0 : clamp(-N.lead * 0.03, -0.08, 0.08),
      over = this.depth - T.ripnet.guess,
      brake = over <= 0 ? 1 : Math.max(0, 1 - over / STOP);
    this.brake = brake < (this.brake ?? 1) ? brake : Math.min(1, (this.brake ?? 1) + dt * 4);
    return (1 + drift) * Math.max(0.05, this.brake);
  }
  /** one tick forward. False: not now */
  tick() {
    const t = this.cur,
      far = this.farSeat;
    if (this.over) {
      // nothing counts any more, and whoever leaves now stops nobody
      this.battle.step([NONE, NONE]);
      return true;
    }
    if (this.feeds && t > Math.min(this.logs[0].to, this.logs[1].to) && !this.sealed) return false;
    if (far >= 0 && t - this.logs[far].to > T.ripnet.guess + STOP) return false;
    // never play further than the oldest state we could still have to go back to
    if (t - this.sure >= S - 2) return false;
    for (const s of this.me) this.record(this.logs[s], t);
    this.play(t);
    return true;
  }
  /** adaptive input delay (0..3 ticks) computed from smoothed RTT when online */
  targetDelay() {
    if (!this.online || this.farSeat < 0 || this.feeds || !this.net.rtt) return 0;
    return clamp(Math.floor(this.net.rtt / 65), 0, 3);
  }
  /** our own input counts at once when offline/low-ping, or with 0..3 ticks adaptive delay on high RTT */
  record(l, t) {
    const delay = this.targetDelay();
    this.inputDelay = delay;
    while (l.to < t) {
      const cur = tidy({ b: 0, x: 0, z: 0 }, this.held);
      this.delayBuf.push(cur);
      const out = this.delayBuf.length > delay ? this.delayBuf.shift() : { b: 0, x: 0, z: 0 };
      set(l.at(l.to + 1), out);
      l.to++;
      this.held.b = this.last || 0;
    }
  }
  play(t) {
    const a = (this.now ||= [{ ...NONE }, { ...NONE }]);
    for (let s = 0; s < 2; s++) {
      const l = this.logs[s];
      if (this.kinds[s] === 'bot' && l.to < t) {
        this.bots[s] ||= this.bot(s, t);
        tidy(l.at(t), this.bots[s].think(this.battle) || NONE);
        l.to = t;
      }
      // not known yet: they go on doing what they did. A held button is no new press, so nothing is ever pressed for them
      set(a[s], t <= l.to ? l.at(t) : l.to >= 0 ? l.at(l.to) : NONE);
      set(this.used[s].at(t), a[s]);
    }
    this.battle.step(a);
    this.cur = t + 1;
    this.battle.save(this.ring[this.cur % S]);
    const ev = this.battle.events;
    this.evs[t % S] = ev.length ? ev.map((e) => ({ ...e, tick: t })) : EMPTY;
    this.old = Math.max(this.old, this.cur - S + 1);
    if (this.redoing === undefined) this.match(t);
  }
  // ---------- going back ----------
  /** a real input that differs from the guess was heard: play again from there */
  fix() {
    const from = this.dirty;
    this.dirty = Infinity;
    if (from >= this.cur || this.over) return;
    const to = this.cur,
      t0 = this.clock();
    if (from < this.old) return this.lost('too old');
    this.redoing = from;
    this.battle.load(this.ring[from % S]);
    for (let t = from; t < to; t++) this.play(t);
    this.redoing = undefined;
    this.match(from);
    const q = this.stats;
    q.rolls++;
    q.ticks += to - from;
    q.depth[Math.min(19, to - from)]++;
    q.worst = Math.max(q.worst, this.clock() - t0);
    this.glide();
  }
  /** draw on from where they were, and let the difference fade */
  glide() {
    const v = this.battle.views(this.alpha);
    for (let s = 0; s < 2; s++) {
      const a = this.shown[s],
        b = v[s],
        e = this.err[s];
      if (!a) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      for (const k of GLIDE)
        e[k] =
          b.cut || d > T.ripnet.snap || typeof b[k] !== 'number' ? 0 : k === 'angle' ? wrap(a[k] - b[k]) : a[k] - b[k];
      // two lists: in the fight, and on the way out of the hand, where a late release moves it most and the stage hides it
      const l = this.battle.phase === PHASE.FIGHT ? this.stats.jumps : this.stats.starts;
      if (d > 0.0005 && !b.cut && l.length < 5000) l.push(d);
    }
  }
  draw() {
    const v = this.battle.views(this.alpha);
    for (let s = 0; s < 2; s++) {
      const o = Object.assign(this.out[s], v[s]);
      for (const k of GLIDE) if (typeof o[k] === 'number') o[k] += this.err[s][k];
      this.shown[s] = o;
    }
  }
  /** where to draw this one, corrections smoothed */
  view(seat) {
    if (!this.shown[seat]) this.draw();
    return this.shown[seat];
  }
  // ---------- events ----------
  fire(e, sure) {
    for (const f of [...this.ears])
      try {
        f(e, sure);
      } catch (x) {
        console.error(x);
      }
  }
  /** match what happens now with what people were already told. from: the first tick that was played again */
  match(from) {
    for (const r of this.recs) r.hit = r.tick < from && !r.lost;
    const alike = (r, e) =>
        !r.hit && r.e.type === e.type && r.e.seat === e.seat && r.e.id === e.id && r.e.n === e.n && r.e.on === e.on,
      fresh = [];
    const link = (r, e) => {
      Object.assign(r, { hit: true, lost: false, e, tick: e.tick });
      e.key = r.key;
      e.first = !r.told;
    };
    for (let t = from; t < this.cur; t++)
      for (const e of this.evs[t % S]) {
        if (t < this.toldTo) continue; // put right long after it was told
        const r = this.recs.find((q) => q.tick === t && alike(q, e));
        if (r) link(r, e);
        else fresh.push(e);
      }
    for (const e of fresh) {
      let r = null;
      for (const q of this.recs)
        if (
          alike(q, e) &&
          Math.abs(q.tick - e.tick) <= FUZZ &&
          (!r || Math.abs(q.tick - e.tick) < Math.abs(r.tick - e.tick))
        )
          r = q;
      if (!r) {
        let key = `${e.seat}:${e.type}:${e.tick}`,
          n = 1;
        while (this.recs.some((q) => q.key === key)) key = `${e.seat}:${e.type}:${e.tick}#${++n}`;
        this.recs.push((r = { key, told: false }));
      }
      link(r, e);
    }
    // gone may only mean: moved to a tick we have not played yet. Wait a little before taking it back
    let k = 0;
    for (const r of this.recs) {
      if (!r.hit) {
        r.lost = true;
        if (this.cur - r.tick > FUZZ || r.tick < this.sure) {
          this.undo(r);
          continue;
        }
      } else if (!r.told && !HOLD.has(r.e.type) && r.tick >= this.sure && this.farSeat >= 0) {
        r.told = true;
        this.fire(r.e, false);
        r.e.first = false;
      }
      this.recs[k++] = r;
    }
    this.recs.length = k;
  }
  undo(r) {
    if (!r.told) {
      if (HOLD.has(r.e.type)) this.stats.loudUndone++; // guessed, never shown
      return;
    }
    this.stats.undone++;
    this.fire({ type: 'undo', seat: r.e.seat, tick: r.tick, key: r.key, of: r.e }, false);
  }
  confirm() {
    if (this.over) return this.parcel();
    const known = Math.min(this.logs[0].to, this.logs[1].to);
    while (this.sure < this.cur && this.sure <= known && this.sure < this.dirty) {
      const t = this.sure++;
      for (const e of this.evs[t % S]) {
        const i = this.recs.findIndex((r) => r.e === e);
        if (i >= 0) this.recs.splice(i, 1);
        if (e.first && HOLD.has(e.type) && this.stats.heldFor.length < 5000) this.stats.heldFor.push(this.cur - t - 1);
        if (e.type === 'point') this.points = Array.isArray(e.points) ? [...e.points] : this.points.map((p, s) => (s === e.seat ? (e.total ?? p + e.points) : p)); // prettier-ignore
        if (e.type === 'end') {
          // everybody must agree on this one: see finish()
          this.sealed = { e, tick: this.sure, at: this.clock() };
          this.check();
          continue;
        }
        if (t >= this.toldTo) this.fire(e, true);
      }
      this.toldTo = Math.max(this.toldTo, this.sure);
      if (this.sure % CHECK === 0 && !this.sealed) this.check();
    }
    this.parcel();
  }
  /** the end is told when both have worked out the same */
  finish() {
    const q = this.sealed;
    if (!q || this.over || this.dirty < q.tick) return;
    const c = this.checks.find((k) => k.tick === q.tick);
    if (this.farSeat >= 0 && !c?.same && !this.own) {
      // they left right after the last hit. Their inputs are all here, and they lead to nothing else
      const quiet = this.clock() - Math.max(q.at, this.net.heard);
      if (quiet < 3000 && !this.gone[this.farSeat]) return;
    }
    this.over = true;
    this.winner = q.e.winner;
    this.fire(Object.assign(q.e, { first: true, agreed: true }), true);
  }
  // ---------- the other player ----------
  post() {
    const far = this.farSeat;
    if (far < 0 || !this.ready || !this.me.length) return;
    const N = this.net,
      w = this.w,
      now = this.clock(),
      l = this.logs[this.me[0]],
      from = Math.max(N.ack + 1, l.to - RUN + 1, 0),
      c = this.checks[this.checks.length - 1];
    this.sentAt = now;
    w.n = 0;
    w.u8(KIND.INPUT);
    w.u16(this.id);
    w.u16((N.seq = (N.seq + 1) & 65535));
    w.num(this.cur);
    w.u8(clamp(this.acc, 0, 1) * 200);
    w.u16(Math.round(now) & 65535);
    w.u16(N.stamp);
    w.u16(N.stampAt ? Math.min(65535, Math.round(now - N.stampAt)) : 65535);
    w.num(this.logs[far].to + 1);
    w.num(c ? c.tick : 0);
    if (c) w.u32(c.hash);
    putRun(w, l.at, from, Math.max(from - 1, l.to));
    const a = w.done();
    this.stats.out++;
    this.stats.bytes += a.length;
    this.send(a);
  }
  /** bytes from the other player. Anything odd is counted and thrown away */
  packet(a) {
    if (this.closed || this.farSeat < 0) return;
    try {
      this.read(new Reader(a));
    } catch (e) {
      this.stats.bad++;
      this.lastBad = e.message;
    }
  }
  read(r) {
    const N = this.net,
      now = this.clock(),
      l = this.logs[this.farSeat];
    if (!this.ready) return;
    r.u8();
    if (r.u16() !== this.id) return;
    const seq = r.u16(),
      cur = r.num(),
      frac = r.u8() / 200,
      stamp = r.u16(),
      echo = r.u16(),
      hold = r.u16(),
      ack = r.num() - 1,
      at = r.num(),
      hash = at ? r.u32() : 0,
      mine = this.me.length ? this.logs[this.me[0]].to : -1;
    if (cur > 2 ** 30 || ack > mine) throw new Bad('head');
    // read everything first: a packet counts whole or not at all
    const got = (this.got ||= []);
    let n = 0,
      from = -1;
    getRun(r, (t, i) => {
      if (!n) from = t;
      set((got[n++] ||= { b: 0, x: 0, z: 0 }), i);
    });
    r.end();
    this.stats.in++;
    N.heard = now;
    const step = (seq - N.got) & 65535;
    if (N.got < 0 || (step > 0 && step < 32768)) {
      N.got = seq;
      N.stamp = stamp;
      N.stampAt = now;
      N.cur = cur + frac;
      N.at = now;
    }
    if (hold < 65535) {
      const rtt = (((Math.round(now) & 65535) - echo - hold) << 16) >> 16;
      if (rtt >= 0 && rtt < 5000) {
        N.rtt = N.rtt ? N.rtt + (rtt - N.rtt) * 0.08 : Math.max(1, rtt);
      }
    }
    N.ack = Math.max(N.ack, ack);
    if (!this.begun) this.begun = true;
    if (at) this.hear(at, hash);
    if (n && from <= l.to + 1 && from + n - 1 - l.to < M / 2 && (!this.vet || this.vet(from, got, n)))
      for (let k = l.to + 1 - from; k < n; k++) {
        const t = from + k;
        set(l.at(t), got[k]);
        l.to = t;
        if (t < this.cur && !same(got[k], this.used[this.farSeat].at(t))) this.dirty = Math.min(this.dirty, t);
      }
    this.compare();
  }
  /** what the other player has pressed, on another way than from them: in a ranked battle the server has it too. know(t) -> input, or nothing */
  told(know) {
    if (this.closed || !this.ready || this.farSeat < 0) return;
    const l = this.logs[this.farSeat];
    for (let t = l.to + 1, i; t - this.cur < M / 2 && (i = know(t)); t++) {
      set(l.at(t), i);
      l.to = t;
      this.begun = true;
      this.net.heard = this.clock();
      if (t < this.cur && !same(i, this.used[this.farSeat].at(t))) this.dirty = Math.min(this.dirty, t);
    }
  }
  // ---------- do we still agree? ----------
  check() {
    const c = this.checks.length >= KEPT ? this.checks.shift() : { state: new Float64Array(this.size) };
    c.tick = this.sure;
    c.state.set(this.ring[this.sure % S]);
    c.hash = hashOf(c.state);
    c.same = false;
    this.checks.push(c);
    this.compare();
  }
  hear(tick, hash) {
    this.theirs.set(tick, hash);
    if (this.theirs.size > KEPT) this.theirs.delete(this.theirs.keys().next().value);
  }
  compare() {
    let bad = null;
    for (const c of this.checks) {
      if (c.same || !this.theirs.has(c.tick)) continue;
      if (c.hash === this.theirs.get(c.tick)) c.same = true;
      else bad ||= c;
    }
    if (!bad || this.boss || this.own) return; // they will ask
    if (this.feeds) return this.lost('differs');
    if (this.clock() - (this.asked ?? -1e9) < 700) return;
    this.asked = this.clock();
    this.stats.desync++;
    this.tell({ t: 'differ', tick: bad.tick });
  }
  /** a whole moment, and all inputs we have since. tick: a compared one, or the newest that is sure */
  moment(why, tick = -1) {
    const c = this.checks.find((k) => k.tick === tick),
      t = c ? tick : this.sure;
    return {
      t: 'state',
      why,
      tick: t,
      s: packState(c ? c.state : this.ring[t % S]),
      points: this.points,
      logs: this.logs.map((l) => packRun(l.at, t, Math.max(t - 1, l.to))),
      bots: this.kinds.map((k) => k === 'bot'),
      end: this.sealed ? this.sealed.tick : 0,
    };
  }
  /** a sure message of the other player, or of whoever we watch. Returns true if it was ours */
  message(m, who) {
    if (this.closed || this.own) return false;
    try {
      if (m.t === 'differ' && this.boss && this.farSeat >= 0) this.tell(this.moment('differ', m.tick | 0));
      else if (m.t === 'state' && (this.feeds || !this.ready || (m.why === 'differ' && !this.boss))) this.load(m);
      else if (m.t === 'feed' && this.feeds) this.eat(m);
      else if (m.t === 'look') this.serve(who, m.seat);
      else return false;
    } catch (e) {
      this.stats.bad++;
      this.lastBad = e.message;
    }
    return true;
  }
  /** somebody wants to watch (seat -1), or a player came back with nothing but their name */
  serve(who, seat = -1) {
    if (!this.ready || this.feeds) return;
    if (seat >= 0 && seat === this.farSeat) {
      this.fix();
      this.confirm();
      this.theirs.clear();
      Object.assign(this.net, { ack: this.sure - 1, got: -1, heard: this.clock() });
      this.tell(this.moment('back'));
      return;
    }
    if (this.watch.size >= 20) return;
    this.watch.set(who, this.sure);
    const m = this.moment('watch');
    m.logs = this.logs.map((l) => packRun(l.at, this.sure, this.sure - 1));
    this.feed(who, m);
  }
  load(m) {
    const t = m.tick,
      differ = m.why === 'differ';
    if (!Number.isInteger(t) || t < 0 || t > 2 ** 30 || !Array.isArray(m.logs) || m.logs.length !== 2)
      throw new Bad('state');
    const f = readState(m.s, this.size),
      mine = this.checks.find((c) => c.tick === t);
    // the battle's own clock is the first number of its state, and is ours too
    if (Math.abs(f[0] - t) > 1) throw new Bad('tick');
    // nor may anybody move us to another arena in the middle
    const g = this.names?.indexOf('arena') ?? -1;
    if (g >= 0 && f[g] !== this.battle.land.n) throw new Bad('arena');
    if (differ) {
      if (!mine || t < this.cur - M + 4) return;
      const k = f.findIndex((v, i) => !Object.is(v, mine.state[i]));
      if (k < 0) return;
      this.report = { tick: t, index: k, name: this.names?.[k] ?? k, mine: mine.state[k], theirs: f[k] };
      console.warn('net: two computers differ at tick', t, 'first number:', this.report);
    }
    const to = differ ? this.cur : t,
      points = Array.isArray(m.points) && m.points.length === 2 ? m.points.map((v) => clamp(v | 0, 0, 99)) : [0, 0];
    this.battle.load(f);
    this.ring[t % S].set(f);
    this.cur = this.sure = this.old = t;
    this.evs.fill(EMPTY);
    if (!differ) {
      m.logs.forEach((s, i) => {
        const l = this.logs[i];
        l.to = t - 1;
        set(l.at(t - 1), NONE);
        const got = (k, q) => {
          if (k !== l.to + 1) throw new Bad('run');
          set(l.at(k), q);
          l.to = k;
        };
        readRun(s, got, M / 2);
      });
      this.theirs.clear();
      this.toldTo = t;
      this.endAt = Number.isInteger(m.end) ? m.end : 0;
      for (const r of this.recs) if (r.told) this.undo(r);
      this.recs.length = this.checks.length = 0;
      this.shown = [null, null];
      this.acc = 0;
      this.rolling = false;
      if (Array.isArray(m.bots)) this.bots_(m.bots);
    }
    this.dirty = Infinity;
    this.points = points;
    this.sealed = null;
    // they sent us what they have of our own inputs: go on after those
    if (this.me.length && !differ) this.net.ack = this.logs[this.me[0]].to;
    this.ready = true;
    if (differ) {
      this.checks = this.checks.filter((q) => q.tick <= t);
      mine.state.set(f);
      mine.hash = hashOf(f);
      mine.same = true;
      // further back than we keep states: what is sure becomes sure again on the way
      while (this.cur < to) this.play(this.cur), this.confirm();
      this.glide();
    }
    this.onready?.();
  }
  bots_(l) {
    l.forEach((b, s) => {
      if (b === true && !this.isBot[s])
        (this.isBot[s] = true), this.fire({ type: 'bot', seat: s, tick: this.cur, first: true }, true);
    });
  }
  // ---------- people who watch ----------
  /** what became sure since the last parcel */
  parcel() {
    if (!this.watch.size) return;
    for (const [who, from] of this.watch) {
      if (this.sure - from < FEED && !this.sealed) continue;
      if (this.sure <= from) continue;
      this.watch.set(who, this.sure);
      const c = this.checks[this.checks.length - 1];
      this.feed(who, {
        t: 'feed',
        a: this.logs.map((l) => packRun(l.at, from, this.sure - 1)),
        c: c ? [c.tick, c.hash] : null,
        bots: this.kinds.map((k) => k === 'bot'),
        end: this.sealed ? this.sealed.tick : 0,
      });
    }
  }
  eat(m) {
    if (!this.ready || !Array.isArray(m.a) || m.a.length !== 2) return;
    this.net.heard = this.clock();
    let hole = false;
    m.a.forEach((s, i) => {
      const l = this.logs[i];
      readRun(
        s,
        (t, q) => {
          if (t !== l.to + 1) return void (hole ||= t > l.to + 1);
          if (t - this.cur >= M - S) return void (hole = true);
          set(l.at(t), q);
          l.to = t;
        },
        M,
      );
    });
    if (hole) this.lost('hole');
    if (Number.isInteger(m.end) && m.end > 0) this.endAt = m.end;
    if (Array.isArray(m.bots)) this.bots_(m.bots);
    if (Array.isArray(m.c)) this.hear(m.c[0] | 0, m.c[1] >>> 0), this.compare();
  }
  /** we cannot go on from what we have: ask for everything */
  lost(why) {
    this.why = why;
    if (this.clock() - (this.asked ?? -1e9) < 1000) return;
    this.asked = this.clock();
    this.ask(why);
  }
  // ---------- somebody drops out ----------
  /** seconds we have not heard from the one we are waiting for */
  get waiting() {
    const s = this.farSeat;
    if (this.over || this.sealed) return null;
    if (this.feeds) return this.ready && this.logs[0].to + 1 <= this.cur && this.clock() - this.net.heard > 1200 ? { seat: -1, for: (this.clock() - this.net.heard) / 1000 } : null; // prettier-ignore
    if (s < 0) return null;
    const q = (this.clock() - this.net.heard) / 1000;
    return this.gone[s] || q > 0.6 ? { seat: s, for: q } : null;
  }
  /** the room says somebody's connection is gone, or there again */
  away(seat, on) {
    if (this.gone[seat] === on) return;
    this.gone[seat] = on;
    this.fire({ type: on ? 'away' : 'back', seat, tick: this.cur, first: true }, true);
  }
  /** a computer player goes on for this seat, from the first tick we do not know of them */
  takeOver(seat) {
    if (this.kinds[seat] !== 'far') return;
    const from = this.logs[seat].to + 1;
    this.fix();
    this.kinds[seat] = 'bot';
    this.gone[seat] = false;
    this.begun = true;
    this.boss = true;
    if (from < this.cur) this.dirty = from;
    this.fix();
    this.bots_(this.kinds.map((k) => k === 'bot'));
    this.confirm();
    this.finish();
  }
}
