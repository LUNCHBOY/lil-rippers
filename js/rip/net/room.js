// A room of up to twenty (MOST): who is here, what they play, who battles whom, who watches, and what happens when a connection or the host goes.
// No drawing and no browser in here: screen.js shows it, tests run it.
//
//   const room = new Room({ host: true, me: { name, person, ripper, cord } })
//   room.link(link, id)            a connection. Host: somebody new. Guest: the way to the host
//   room.on((what, data) => {})    change · battle { session, seats, me, match } · quiet (our battle is gone) · note { what, name } · end { why }
//   room.set({ ready, name, person, ripper, cord })   leave()          host only: choose({ mode, cup, duel, pick, arena })   start()   kick(id)
//   room.whereabouts(w)            where we are and what we do (where.js). Only what is new travels. room.where(id): the others. Event: where
//   room.stroll(bytes, id?)        where we walk, to those who are out in the same place, or to one. It may get lost. room.onstroll(id, bytes): theirs
//   room.show(bytes)               the two in our bowl, to the same people (bout.js). room.onbout(id, bytes): theirs
//   room.find(id) -> Promise       where they stand right now, or null. room.o.spot(): the same of us
//   room.dare(id)                  we want to battle them, or yes, we do. room.undare(id): not any more, or no
//     room.ours.get(id)            { seen, at }: we have asked them. seen: it has been put to them, and from then on they have DARE to answer
//     room.theirs.get(id)          { yes, at }: they have asked us, or said yes while we were busy. Event: dare { id, how, mine }
//   room.tick()                    about twenty times a second, also when nobody looks at the page
//
// The host keeps the one true list (`doc`) and sends it to everybody whenever it changes. It is plain data, and everything else follows from
// it: each computer sees by itself that it is its turn, or whom it could watch. So the next one can go on from the same list when the host is
// gone. Everybody has a wire to everybody: two people battle directly, and only when that fails does it go through the host.
//
//   room.arena   what is battled on now, or next: everybody knows it before the start. In a cup the bracket says it. In a duel the host picks
//                it (choose({ arena: 'twin' })), or leaves it to chance ({ arena: '' }): then it follows from the seed that is in the list
//
// Between two rounds of a cup there is time to change parts, SWAP long, over at once when everybody is ready:
//   room.swap      null, or { round, go, left: seconds, parts }. go: it runs. It waits a little for whoever still looks at the end of their battle
//   room.wear(id)  { crown, weight, tip, cord } of somebody in the cup, with what they have changed so far
//   room.fit(slot, part)   asks the host. Yes: it is in the list, for everybody. No: note { what: 'nofit', why: late out part owned busy }
import { check, checkSeat, isId as isPart, specOf, WORN } from '../parts/catalogue.js';
import { Battle } from '../sim/battle.js';
import { BK, RK, HK, MAXH } from '../sim/state.js';
import { Bot } from '../cup/bot.js';
import * as bracket from '../cup/bracket.js';
import { RIVALS, rival, dressed, STYLES } from '../cup/rivals.js';
import { CUPS } from '../cup/cups.js';
import { TO_WIN, ARENAS } from '../words.js';
import { BattleSession } from './session.js';
import { KIND } from './wire.js';
import { cleanWhere, free, OUT } from './where.js';
import { print } from './print.js';
export const MOST = 20,
  BATTLES = MOST / 2, // at once, when everybody has found somebody
  MODES = ['duel', 'cup', 'world'],
  DUELS = ['stay', 'pick'],
  GEARS = ['crown', 'weight', 'tip', 'cord'],
  SWAP = 20000, // to change parts between two rounds
  DARE = 20000; // so long somebody waits for a yes, once their question has been seen
const BACK = 15000, // somebody who dropped out in a battle has this long. Then a computer player goes on for them
  SEAT = 90000, // and their place in the room is kept this long
  SILENT = 4000,
  CROWD = 200, // ms between two lists while people come in one after the other
  LINGER = 12000, // the time to change parts waits this long for people who are not back from their battle
  PATIENT = 600000, // and so long for somebody who battles, or is in a shop
  LOAD = 45000; // a slow computer may need this long until its battle is on screen
const names = [
  ...BK,
  ...[0, 1].flatMap((i) => RK.map((k) => `ripper ${i} ${k}`)),
  ...Array.from({ length: MAXH }, (_, i) => HK.map((k) => `patch ${i} ${k}`)).flat(),
];
// ---------- everything that comes in ----------
const int = (v, a, b, d = a) => (Number.isInteger(v) && v >= a && v <= b ? v : d),
  isId = (v) => Number.isInteger(v) && v >= 1 && v < 1e6,
  obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : null),
  list = (l, most) => (Array.isArray(l) ? l.slice(0, most) : []),
  word = (s, re) => (typeof s === 'string' && re.test(s) ? s : ''),
  line = (s, most) => (typeof s === 'string' ? s.replace(/[^\x20-\x7e]/g, ' ').slice(0, most) : '');
const geared = (g) => !!obj(g) && GEARS.every((s) => isPart(s, g[s])),
  gear = (g) => Object.fromEntries(GEARS.map((s) => [s, g[s]])),
  /** which parts somebody owns. It is what their own computer says. In the list for everybody it is a short text, see thin() */
  bag = (o) => {
    const has = typeof o === 'string' && /^[0-9a-f]{1,16}(\.[0-9a-f]{1,16}){3}$/.test(o) ? o.split('.').map((h) => BigInt('0x' + h)) : null, // prettier-ignore
      of = (s, k) => (has ? WORN[s].filter((_, i) => (has[k] >> BigInt(i)) & 1n).map((p) => p.id) : list(o?.[s], 64).filter((p) => isPart(s, p))); // prettier-ignore
    return Object.fromEntries(GEARS.map((s, k) => [s, [...new Set(of(s, k))]]));
  },
  packed = (b) => GEARS.map((s) => WORN[s].slice(0, 64).reduce((n, p, i) => (b[s].includes(p.id) ? n | (1n << BigInt(i)) : n), 0n).toString(16)).join('.'); // prettier-ignore
/** the list as it travels: what everybody owns is most of it, and with twenty people it would no longer fit into one message */
export const thin = (d) => {
  const f = (p) => ({ ...p, bag: packed(p.bag) });
  return { ...d, people: d.people.map(f), cup: d.cup && { ...d.cup, humans: d.cup.humans.map(f) } };
};
const person = (o) => {
  const s = checkSeat(o);
  return s && { ...s, ready: o.ready === true, bag: bag(o.bag) };
};
const isMatch = /^m\d{1,6}$/,
  isCup = /^r[0-2]m[0-3]$/,
  isPlace = /^[a-z]{1,16}$/;
const seat = (o) => {
  const s = checkSeat(o);
  return (
    s && {
      ...s,
      who: isId(o.who) ? o.who : 0,
      skill: typeof o.skill === 'number' && o.skill >= 0 && o.skill <= 1 ? o.skill : 0.5,
      style: Object.hasOwn(STYLES, String(o.style)) ? o.style : 'rusher',
      gentle: typeof o.gentle === 'number' && o.gentle >= 0 && o.gentle <= 1 ? o.gentle : 0,
      bot: o.bot === true || !isId(o.who),
    }
  );
};
const near = (v) => typeof v === 'number' && Math.abs(v) < 2000;
/** where somebody says they stand */
const spot = (o) => (obj(o) && word(o.at, isPlace) && ['x', 'y', 'z', 'yaw'].every((k) => near(o[k])) ? { at: o.at, x: o.x, y: o.y, z: o.z, yaw: o.yaw } : null); // prettier-ignore
const points = (l) => [0, 1].map((i) => int(l?.[i], 0, 99));
const match = (o) => {
  const seats = list(o?.seats, 2).map(seat);
  if (seats.length !== 2 || !seats[0] || !seats[1] || !word(o.id, isMatch) || !ARENAS.includes(o.arena)) return null;
  return {
    id: o.id,
    n: int(o.n, 1, 65535),
    seed: int(o.seed, 1, 2 ** 31),
    arena: o.arena,
    cup: word(o.cup, isCup),
    at: word(o.at, isPlace), // two who asked each other battle there. '': nobody has asked anybody, the room began it
    seats,
    on: o.on === true,
    winner: int(o.winner, -1, 1),
    points: points(o.points),
  };
};
const act = (o) => {
  if (o?.type === 'report' && word(o.match, isCup)) return { type: 'report', match: o.match, winner: int(o.winner, 0, 1), points: points(o.points) }; // prettier-ignore
  if ((o?.type === 'leave' || o?.type === 'back') && isId(o.human)) return { type: o.type, human: o.human };
  if (o?.type === 'change' && isId(o.human) && check(o.ripper) && isPart('cord', o.cord))
    return { type: 'change', human: o.human, ripper: check(o.ripper), cord: o.cord };
  return o?.type === 'settle' ? { type: 'settle' } : null;
};
const cupOf = (o) => {
  const humans = list(o?.humans, MOST)
    .map((h) => ({ ...checkSeat(h), id: h?.id, bag: bag(h?.bag) }))
    .filter((h) => h.ripper && isId(h.id));
  return humans.length
    ? { id: CUPS.some((c) => c.id === o.id) ? o.id : CUPS[0].id, seed: int(o.seed, 1, 2 ** 31), humans, acts: list(o.acts, 256).map(act).filter(Boolean) } // prettier-ignore
    : null;
};
const swapOf = (o) =>
  obj(o) && {
    round: int(o.round, 1, 2),
    go: o.go === true,
    left: int(o.left, 0, SWAP),
    parts: Object.fromEntries(
      Object.entries(obj(o.parts) || {})
        .slice(0, MOST)
        .filter(([id, g]) => isId(+id) && geared(g))
        .map(([id, g]) => [+id, gear(g)]),
    ),
  };
/** a list that names an arena or a part we do not have. We must not battle with another one instead: whoever gets this goes, and says why */
export const strange = (o) =>
  (!!o?.arena && !ARENAS.includes(o.arena)) ||
  list(o?.matches, BATTLES).some((m) => obj(m) && !ARENAS.includes(m.arena)) ||
  list(o?.cup?.acts, 256).some((a) => a?.type === 'change' && !geared({ ...a.ripper, cord: a.cord })) ||
  Object.values(obj(o?.swap?.parts) || {}).some((g) => !geared(g));
/** the whole list, checked */
export function cleanDoc(o) {
  if (!obj(o)) return null;
  const serverAuth = o.serverAuth === true;
  if (!serverAuth && !isId(o.host)) return null;
  const people = list(o.people, MOST)
    .map(
      (p) =>
        isId(p?.id) &&
        person(p) && {
          id: p.id,
          ...person(p),
          here: p.here === true,
          wins: int(p.wins, 0, 999),
          seat: int(p.seat, 0, 65535),
        },
    )
    .filter(Boolean);
  if ((!serverAuth && !people.some((p) => p.id === o.host)) || strange(o)) return null;
  return {
    term: int(o.term, 0, 1e6),
    rev: int(o.rev, 0, 1e9),
    host: serverAuth ? 0 : o.host,
    ...(serverAuth && { serverAuth: true, creator: int(o.creator, 0, 1e6) }),
    mode: MODES.includes(o.mode) ? o.mode : 'duel',
    cupId: CUPS.some((c) => c.id === o.cupId) ? o.cupId : CUPS[0].id,
    duel: DUELS.includes(o.duel) ? o.duel : 'stay',
    arena: o.arena || '', // what the host picked. '': by chance
    seed: int(o.seed, 1, 2 ** 31), // of the next battle, or the next cup: the arena follows from it
    pick: [0, 1].map((i) => int(o.pick?.[i], 0, 1e6)),
    line: list(o.line, MOST).filter(isId),
    people,
    matches: list(o.matches, BATTLES).map(match).filter(Boolean),
    cup: o.cup ? cupOf(o.cup) : null,
    swap: o.swap ? swapOf(o.swap) : null,
    count: int(o.count, 0, 60000),
  };
}
const copy = (o) => JSON.parse(JSON.stringify(o));
export class Room {
  /**
   * o: { host, me, code, clock, rand() -> secret text, print, token, id
   *      wire(id, signal(m), first) -> a link to another guest that also has hear(m). Without it everything goes through the host
   *      tick()   as often as ours: connect.js looks after its ways with it
   *      again() -> Promise<link>   back into the room by its code     open(mail)   we are the host now: answer at the door }
   */
  constructor(o) {
    this.o = o;
    this.clock = o.clock || (() => performance.now());
    this.print = o.print || print();
    this.ears = new Set();
    this.wires = new Map(); // id -> { l, at, n, count }
    this.tokens = {}; // host, and whoever is next: who may come back as whom
    this.pings = {};
    this.idles = new Map(); // host: how long somebody's battle has not moved on their screen
    this.reports = new Map(); // host: match -> { id: result }
    this.goneAt = new Map();
    this.asks = new Map(); // host: 'who>whom' -> { from, to, yes, at, seen }. seen: when it was put to them, 0: not yet
    this.ours = new Map();
    this.theirs = new Map();
    this.places = new Map(); // id -> where they are
    this.finds = new Map();
    this.busy = new Map(); // host: who still has a battle on their screen
    this.token = o.token || '';
    this.id = 0;
    this.game = null; // { match: id, seat, session, result }
    this.cup = null; // the bracket, worked out from doc.cup
    this.cupAt = -1;
    this.notes = [];
    this.me = person({ ...o.me, ready: false });
    if (!this.me) throw new Error('no Lil Ripper');
    this.doc = { term: 0, rev: 0, host: 0, mode: 'duel', cupId: CUPS[0].id, duel: 'stay', arena: '', seed: 1, pick: [0, 0], line: [], people: [], matches: [], cup: null, swap: null, count: 0 }; // prettier-ignore
    if (o.host) {
      this.id = this.doc.host = 1;
      this.next = 2;
      this.token = this.tokens[1] = this.secret();
      this.doc.seed = this.dice();
      this.doc.people.push({ id: 1, ...this.me, here: true, wins: 0 });
      this.doc.line.push(1);
    }
  }
  on(f) {
    this.ears.add(f);
    return () => this.ears.delete(f);
  }
  say(what, data) {
    for (const f of [...this.ears]) f(what, data);
  }
  note(what, id, more) {
    this.say('note', { what, id, name: this.who(id)?.name || '', ...more });
  }
  secret() {
    if (this.o.rand) return this.o.rand();
    return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  dice() {
    return 1 + (parseInt(this.secret().slice(0, 7), 16) || 1);
  }
  get hosting() {
    return !this.doc.serverAuth && this.id > 0 && this.doc.host === this.id;
  }
  get isCreator() {
    return this.hosting || (!!this.doc.serverAuth && this.id > 0 && this.doc.creator === this.id);
  }
  who(id) {
    return this.doc.people.find((p) => p.id === id);
  }
  /** who takes over when the host goes */
  get deputy() {
    return this.doc.people.find((p) => p.here && p.id !== this.doc.host)?.id || 0;
  }
  get playing() {
    return this.doc.matches.some((m) => m.on);
  }
  // ---------- wires ----------
  link(l, id = 0) {
    const w = { l, at: this.clock(), n: 0, count: 0, id, born: this.clock() };
    if (this.hosting) (this.door ||= new Set()).add(w);
    else {
      this.up = w;
      w.id = -1;
    }
    this.listen(w);
    if (!this.hosting) l.tell({ t: 'hello', print: this.print, token: this.token, me: this.me });
    return w;
  }
  listen(w) {
    w.l.onmessage = (m) => this.hear(w, m);
    w.l.onpacket = (a) => this.packet(w, a);
    w.l.onclose = () => this.closed(w);
  }
  closed(w) {
    w.dead = true;
    this.door?.delete(w);
    if (this.over) return;
    if (this.up === w && !this.hosting) return void this.hostGone('closed');
    if (this.wires.get(w.id) !== w) return;
    this.wires.delete(w.id);
    if (this.hosting) this.away(w.id);
  }
  /** a sure message to somebody, straight or through the host */
  tell(id, m) {
    const w = id === this.doc.host ? this.up || this.wires.get(id) : this.wires.get(id);
    if (w && w.l.open !== false && !w.dead) return w.l.tell(m);
    if (!this.hosting && id !== this.doc.host) this.up?.l.tell({ t: 'via', to: id, m });
  }
  /** a fast one */
  send(id, a) {
    const w = id === this.doc.host && !this.hosting ? this.up : this.wires.get(id);
    // the straight wire, if we have heard anything on it lately
    if (w && w.l.open !== false && !w.dead && (this.hosting || id === this.doc.host || this.clock() - w.at < 1500))
      return w.l.send(a);
    if (this.hosting || !this.up) return;
    const b = new Uint8Array(a.length + 4);
    b[0] = KIND.VIA;
    b[1] = id >> 16;
    b[2] = id >> 8;
    b[3] = id;
    b.set(a, 4);
    this.up.l.send(b);
  }
  packet(w, a) {
    w.at = this.clock();
    if (a.length < 4) return;
    if (a[0] === KIND.VIA) {
      const id = (a[1] << 16) | (a[2] << 8) | a[3];
      if (this.hosting) {
        // somebody has no straight wire to somebody else: pass it on, with the name we know them by
        const to = this.wires.get(id);
        if (!to || w.id < 1 || a.length > 600 || this.many(w, 'fast', 40 * MOST)) return;
        const b = a.slice();
        (b[1] = w.id >> 16), (b[2] = w.id >> 8), (b[3] = w.id);
        to.l.send(b);
      } else if (w === this.up) this.input(id, a.subarray(4));
      return;
    }
    this.input(w === this.up ? this.doc.host : w.id, a);
  }
  input(id, a) {
    if (a[0] === KIND.WALK) return void (this.who(id) && this.onstroll?.(id, a));
    if (a[0] === KIND.BOWL) return void (this.who(id) && this.onbout?.(id, a));
    const G = this.game;
    if (G && a[0] === KIND.INPUT && G.seat >= 0 && this.match(G.match)?.seats[1 - G.seat].who === id)
      G.session.packet(a);
  }
  // ---------- where everybody is ----------
  where(id) {
    return this.places.get(id) || null;
  }
  whereabouts(w) {
    const text = JSON.stringify((w = cleanWhere(w)));
    if (this.over || !this.id || !w || text === this.whereIs) return;
    this.whereIs = text;
    this.places.set(this.id, w);
    if (this.hosting) this.placed(this.id, w);
    else this.up?.l.tell({ t: 'where', w });
    this.say('where', this.id);
  }
  /** host: somebody is somewhere else now, or does something else. It may be what a question was waiting for */
  placed(id, w) {
    this.places.set(id, w);
    for (const q of this.wires.values()) if (q.id !== id) q.l.tell({ t: 'where', id, w });
    if (id !== this.id) this.say('where', id);
    this.askTick();
  }
  /** out in the same place as we are. Whoever has not said where they are might be */
  near(id) {
    const a = this.places.get(this.id),
      b = this.places.get(id);
    return !a || !b || (a.at === b.at && OUT.has(b.do));
  }
  stroll(a, id = 0) {
    if (this.over) return;
    if (id) return void (this.who(id)?.here && this.near(id) && this.send(id, a));
    for (const p of this.doc.people) if (p.here && p.id !== this.id && this.near(p.id)) this.send(p.id, a);
  }
  show(a) {
    if (!this.over) for (const p of this.doc.people) if (p.here && p.id !== this.id && this.places.has(p.id) && this.near(p.id)) this.send(p.id, a); // prettier-ignore
  }
  find(id) {
    return new Promise((ok) => {
      const done = (s) => (clearTimeout(t), this.finds.delete(id), ok(s)),
        t = setTimeout(done, 1500, null);
      this.finds.get(id)?.(null);
      this.finds.set(id, done);
      this.tell(id, { t: 'find' });
    });
  }
  // ---------- two who want to battle ----------
  dare(id) {
    if (this.over || id === this.id || !this.who(id)?.here) return;
    this.theirs.delete(id);
    if (!this.ours.has(id)) this.ours.set(id, { seen: false, at: this.clock() });
    this.say('dare', { id, how: 'asked' });
    if (this.hosting) this.dared(this.id, id);
    else this.up?.l.tell({ t: 'dare', to: id });
  }
  undare(id) {
    this.theirs.delete(id);
    this.ours.delete(id);
    if (this.hosting) this.undared(this.id, id);
    else this.up?.l.tell({ t: 'undare', to: id });
    this.say('dare', { id, how: 'back' });
  }
  /** what the host says about a question. how: ask (they want to battle us) · yes (they say yes, and now we are free) · seen (ours is before
   *  them) · wait (they are busy, they see it later) · late · no (off, for whatever reason) · cup (not while a cup is on) · go (it begins) */
  heard(id, how) {
    const mine = this.ours.has(id);
    if (how === 'ask' || how === 'yes') {
      this.theirs.set(id, { yes: how === 'yes', at: this.clock() });
      if (how === 'yes') this.ours.delete(id);
    } else if (how === 'seen') this.ours.set(id, { seen: true, at: this.clock() });
    else if (how === 'wait') this.ours.set(id, { seen: false, at: this.clock() }), this.theirs.delete(id);
    else this.ours.delete(id), this.theirs.delete(id);
    this.say('dare', { id, how, mine });
  }
  hint(to, id, how) {
    if (to === this.id) this.heard(id, how);
    else this.wires.get(to)?.l.tell({ t: 'dare', id, how });
  }
  /** host: nothing is on their screen that a battle would tear them out of */
  free(id) {
    return !!this.who(id)?.here && !this.fighting(id) && free(this.where(id));
  }
  fighting(id) {
    return this.doc.matches.some((m) => m.on && m.seats.some((s) => s.who === id && !s.bot));
  }
  get cupOn() {
    return this.doc.mode === 'cup' && !!this.doc.cup && this.cup?.champion == null;
  }
  /** host: one asks the other. The second one who asks says yes with it. When both have their hands free it begins. If not, the yes is kept
   *  until the first one is free, and then it is they who are asked: nobody is ever taken out of something else */
  dared(from, to) {
    if (from === to || !this.who(from)?.here || !this.who(to)?.here) return;
    if (this.cupOn) return void this.hint(from, to, 'cup');
    if (this.asks.has(from + '>' + to)) return;
    const yes = this.asks.delete(to + '>' + from);
    if (yes && this.free(from) && this.free(to)) return this.together(to, from);
    this.asks.set(from + '>' + to, { from, to, yes, at: this.clock(), seen: 0 });
    if (!this.free(to)) this.hint(from, to, 'wait');
    this.askTick();
  }
  undared(from, to) {
    if (this.asks.delete(from + '>' + to)) this.hint(to, from, 'no');
    if (this.asks.delete(to + '>' + from)) this.hint(to, from, 'no');
  }
  /** host: whoever is free now sees what they have been asked. Whoever got busy meanwhile sees it again later */
  askTick() {
    if (!this.asks.size) return;
    const now = this.clock();
    for (const [k, q] of [...this.asks]) {
      const { from, to } = q,
        stop = (how) => (this.asks.delete(k), this.hint(from, to, how), this.hint(to, from, 'no'));
      if (!this.who(from)?.here || !this.who(to)?.here || this.cupOn) stop(this.cupOn ? 'cup' : 'no');
      else if (!q.seen) {
        if (now - q.at > PATIENT) stop('late');
        else if (this.free(to)) (q.seen = now), this.hint(to, from, q.yes ? 'yes' : 'ask'), this.hint(from, to, 'seen');
      } else if (!this.free(to)) (q.seen = 0), this.hint(from, to, 'wait');
      else if (now - q.seen > DARE) stop('late');
    }
  }
  /** host: both want to. In the place of the one who said yes */
  together(a, b) {
    // what others have asked the two stands: they see it again afterwards
    this.asks.delete(a + '>' + b);
    this.asks.delete(b + '>' + a);
    this.hint(a, b, 'go');
    this.hint(b, a, 'go');
    // others may be in the middle of theirs. What is long over goes, but not the last ones: somebody may still look at the end
    const d = this.doc,
      { arena, seed } = d;
    while (d.matches.length > 3) {
      const i = d.matches.findIndex((m) => !m.on);
      if (i < 0) break;
      d.matches.splice(i, 1);
    }
    this.deal([a, b].map((id) => ({ ...this.who(id), who: id })), { seed, arena: arena || ARENAS[seed % ARENAS.length], at: this.where(b)?.at || this.where(a)?.at || 'home' }); // prettier-ignore
    d.seed = this.dice();
    for (const id of [a, b]) this.who(id).ready = false;
    this.changed();
  }
  /** host: it began on somebody's screen just when they had begun something else. Then it never was, and they are asked again afterwards */
  called(id, m) {
    const q = this.match(m),
      other = q?.on && q.at && q.seats.find((s) => s.who !== id && !s.bot)?.who;
    if (!other || !q.seats.some((s) => s.who === id && !s.bot)) return;
    this.doc.matches.splice(this.doc.matches.indexOf(q), 1);
    this.asks.set(other + '>' + id, { from: other, to: id, yes: true, at: this.clock(), seen: 0 });
    this.hint(other, id, 'wait');
    this.changed();
  }
  /** more than a person, or this game, could mean to send in a second */
  many(w, k, most) {
    const t = Math.floor(this.clock() / 1000),
      c = (w['c' + k] ||= { t, n: 0 });
    if (c.t !== t) (c.t = t), (c.n = 0);
    return ++c.n > most;
  }
  hear(w, m) {
    if (this.over || m instanceof Uint8Array) return;
    w.at = this.clock();
    // whoever comes into a full room arranges a wire with everybody in the same second, and the host passes all of it on
    const via = m.t === 'via';
    if (this.many(w, via ? 'notes' : 'sure', w === this.up ? 60 * MOST : via ? 40 * MOST : 90)) return void (w.l.close('too much'), this.closed(w));
    if (w === this.up) return this.fromHost(m, w);
    if (this.hosting) {
      if (w.id < 1) return m.t === 'hello' ? this.welcome(w, m) : undefined;
      if (this.wires.get(w.id) === w) this.fromGuest(w, m);
      return;
    }
    this.fromPeer(w.id, m);
  }
  // ---------- host ----------
  welcome(w, m) {
    const no = (why) => (w.l.tell({ t: 'no', why }), setTimeout(() => w.l.close('no'), 300)),
      me = person(m.me);
    if (m.print !== this.print) {
      this.note('version', 0);
      return no('version');
    }
    if (!me) return no('broken');
    let id = 0;
    if (typeof m.token === 'string' && m.token.length > 8)
      id = +Object.keys(this.tokens).find((k) => this.tokens[k] === m.token) || 0;
    const was = id && id !== this.id && this.who(id);
    if (!was) {
      if (this.doc.people.length >= MOST) return no('full');
      id = this.next++;
      this.tokens[id] = this.secret();
      this.doc.people.push({ id, ...me, here: true, wins: 0 });
      this.doc.line.push(id);
    } else {
      const { ready, ...looks } = me; // eslint-disable-line no-unused-vars
      Object.assign(was, looks, { here: true });
    }
    this.who(id).seat = w.l.seat || 0; // where the others find them at the server (connect.js)
    const old = this.wires.get(id);
    this.door?.delete(w);
    w.id = id;
    this.wires.set(id, w);
    if (old && old !== w) old.l.close('moved');
    this.goneAt.delete(id);
    this.idles.delete(id);
    w.l.tell({ t: 'welcome', id, token: this.tokens[id], host: this.id });
    for (const [q, at] of this.places) if (q !== id) w.l.tell({ t: 'where', id: q, w: at });
    const c = this.doc.cup;
    if (c && this.leftCup(id) && !this.playing) c.acts.push({ type: 'back', human: id });
    this.note(was ? 'back' : 'joined', id);
    if (this.clock() - (this.toldAt ?? -1e9) > CROWD) return this.changed();
    // many come at once: whoever is new sees everybody now, and the others hear of all the new ones together (hostTick)
    this.doc.rev++;
    this.timed();
    w.l.tell({ t: 'room', doc: thin(this.doc) });
    this.soon = true;
    this.follow();
  }
  leftCup(id) {
    const l = this.doc.cup?.acts.filter((a) => a.human === id && (a.type === 'leave' || a.type === 'back')) || [];
    return l.at(-1)?.type === 'leave';
  }
  fromGuest(w, m) {
    const id = w.id,
      p = this.who(id);
    if (!p) return;
    if (m.t === 'me') {
      const q = person(m.me);
      if (q) Object.assign(p, q);
      this.changed();
    } else if (m.t === 'q') {
      const r = this.clock() - m.a;
      if (r >= 0 && r < 5000) this.pings[id] = Math.round(this.pings[id] ? this.pings[id] * 0.7 + r * 0.3 : r);
      this.idles.set(id, int(m.idle, 0, 1e6));
      this.busy.set(id, m.busy === true);
      w.has = m.has;
    } else if (m.t === 'dare' && isId(m.to)) this.many(w, 'dare', 4) || this.dared(id, m.to);
    else if (m.t === 'undare' && isId(m.to)) this.many(w, 'dare', 4) || this.undared(id, m.to);
    else if (m.t === 'called') this.many(w, 'dare', 4) || this.called(id, m.m);
    else if (m.t === 'where') {
      const q = cleanWhere(m.w);
      if (q && !this.many(w, 'where', 8)) this.placed(id, q);
    } else if (m.t === 'fit') this.fitted(id, m, this.many(w, 'fit', 8));
    else if (m.t === 'result') this.report(id, m);
    else if (m.t === 'quit') this.replace(id);
    else if (m.t === 'bye') this.remove(id);
    else if (m.t === 'via' && isId(m.to) && m.to !== id && obj(m.m) && !this.many(w, 'via', 16 * MOST)) {
      if (m.to !== this.id) this.wires.get(m.to)?.l.tell({ t: 'via', from: id, m: m.m });
    } else this.fromPeer(id, m);
  }
  /** host: tell everybody how things stand */
  changed() {
    this.doc.rev++;
    this.toldAt = this.clock();
    this.soon = false;
    this.timed();
    const m = { t: 'room', doc: thin(this.doc) };
    for (const w of this.wires.values()) w.l.tell(m);
    // whoever is next must be able to open the door to people who come back
    const d = this.deputy;
    if (d)
      this.wires.get(d)?.l.tell({ t: 'keys', tokens: this.tokens, next: this.next, mail: this.o.mail?.() || null });
    this.follow();
  }
  away(id) {
    const p = this.who(id);
    if (!p || !p.here) return;
    p.here = p.ready = false;
    this.goneAt.set(id, this.clock());
    this.note('away', id);
    this.changed();
    this.askTick();
  }
  remove(id, what = 'left') {
    const i = this.doc.people.findIndex((p) => p.id === id);
    if (i < 0 || id === this.id) return;
    const w = this.wires.get(id);
    this.note(what, id);
    this.replace(id, false);
    if (this.inCup(id) && !this.leftCup(id)) this.doc.cup.acts.push({ type: 'leave', human: id });
    this.doc.people.splice(i, 1);
    this.doc.line = this.doc.line.filter((q) => q !== id);
    this.doc.pick = this.doc.pick.map((q) => (q === id ? 0 : q));
    delete this.tokens[id];
    this.goneAt.delete(id);
    this.wires.delete(id);
    this.places.delete(id);
    w?.l.close(what);
    this.changed();
    this.askTick();
  }
  inCup(id) {
    return !!this.doc.cup?.humans.some((h) => h.id === id);
  }
  kick(id) {
    if (this.doc.serverAuth && this.isCreator && id !== this.id) {
      return void this.up?.l.tell({ t: 'cmd', what: 'kick', id });
    }
    if (!this.hosting || id === this.id) return;
    this.wires.get(id)?.l.tell({ t: 'no', why: 'kicked' });
    this.remove(id, 'kicked');
  }
  /** a computer player goes on for them */
  replace(id, tell = true) {
    let any = false;
    for (const m of this.doc.matches)
      for (const s of m.seats) if (m.on && s.who === id && !s.bot) (s.bot = any = true), this.bothGone(m);
    if (any && tell) this.changed();
    return any;
  }
  /** nobody real is left in it: in a cup the bracket plays it out, in a duel it never was */
  bothGone(m) {
    if (!m.seats.every((s) => s.bot)) return;
    m.on = false;
    if (!m.cup) return;
    for (const s of m.seats) if (s.who && !this.leftCup(s.who)) this.doc.cup.acts.push({ type: 'leave', human: s.who });
    if (!this.playing) this.doc.cup.acts.push({ type: 'settle' });
  }
  // what is played
  choose(o) {
    if (this.doc.serverAuth) {
      if (!this.isCreator || this.playing) return false;
      if (o.mode || o.duel || o.pick || o.newCup) this.up?.l.tell({ t: 'cmd', what: 'mode', mode: o.mode, duel: o.duel, pick: o.pick, newCup: !!o.newCup });
      if (o.cup) this.up?.l.tell({ t: 'cmd', what: 'cupKind', cup: o.cup });
      if (typeof o.arena === 'string') this.up?.l.tell({ t: 'cmd', what: 'arena', arena: o.arena });
      return true;
    }
    if (!this.hosting || this.playing) return false;
    const d = this.doc;
    if (o.arena && !ARENAS.includes(o.arena)) return false; // nothing changes. Never another one in its place
    if (MODES.includes(o.mode)) d.mode = o.mode;
    if (DUELS.includes(o.duel)) d.duel = o.duel;
    if (CUPS.some((c) => c.id === o.cup)) d.cupId = o.cup;
    if (Array.isArray(o.pick)) d.pick = [0, 1].map((i) => (this.who(o.pick[i]) ? o.pick[i] : 0));
    if (typeof o.arena === 'string') {
      d.arena = o.arena;
      if (!o.arena) d.seed = this.dice(); // by chance: again, every time it is asked for
    }
    if (o.newCup) d.cup = d.swap = null;
    this.changed();
    return true;
  }
  /** what is battled on: now, or next. In a cup that is over, or not yet on: the first round of the next one */
  get arena() {
    const d = this.doc,
      m = d.matches.find((q) => q.on);
    if (m) return m.arena;
    if (d.mode !== 'cup') return d.arena || ARENAS[d.seed % ARENAS.length];
    const round = d.cup && this.cup && this.cup.champion == null ? bracket.next(this.cup)[0]?.round : -1;
    return round >= 0 ? bracket.arenaOf(this.cup, round) : bracket.arenaOf({ id: d.cupId, seed: d.seed }, 0);
  }
  /** who battles next: [id, id], 0 is a computer player. In a cup: everybody still in it */
  get upNext() {
    if (this.doc.mode === 'world') return [];
    const d = this.doc,
      here = d.people.filter((p) => p.here).map((p) => p.id);
    if (d.mode === 'cup') {
      if (!d.cup || this.cup?.champion != null) return here;
      if (!this.cup) return [];
      return bracket.next(this.cup).filter((m) => m.human).flatMap((m) => [m.a, m.b].map((s) => this.cup.seats[s])).filter((s) => !s.cpu).map((s) => s.human); // prettier-ignore
    }
    if (d.duel === 'pick' && (d.pick[0] || d.pick[1])) return d.pick;
    const l = [...new Set([...d.line, ...here])].filter((i) => here.includes(i));
    return [l[0] || 0, l[1] || 0];
  }
  /** why the host cannot start yet: '' or a word for screen.js */
  get wait() {
    if (this.doc.mode === 'world') return 'world'; // only challenges between friends start battles here
    if (this.playing) return 'playing';
    if (this.doc.cup && this.doc.mode === 'cup' && !this.settled) return 'settling';
    const l = this.upNext.filter(Boolean);
    if (!l.length) return this.cup?.champion == null && this.doc.cup ? '' : 'nobody';
    return l.some((id) => id !== this.id && this.who(id)?.here && !this.who(id).ready) ? 'ready' : '';
  }
  /** force: the time is up, whoever is not ready goes as they are */
  start(force = false) {
    if (this.doc.serverAuth) {
      if (!this.isCreator || this.playing) return false;
      this.up?.l.tell({ t: 'cmd', what: 'start', force: !!force });
      return true;
    }
    if (!this.hosting || (this.wait && !(force && this.wait === 'ready'))) return false;
    const d = this.doc,
      { seed } = d,
      arena = this.arena;
    d.matches = [];
    if (d.mode === 'cup') {
      if (!d.cup || this.cup?.champion != null) {
        const humans = d.people.filter((p) => p.here).map(({ id, person: q, ripper, cord, name, bag: b }) => ({ id, person: q, ripper, cord, name, bag: b })); // prettier-ignore
        d.cup = { id: d.cupId, seed, humans, acts: [] };
        d.seed = this.dice();
        this.cup = null;
        this.cupAt = -1;
        this.workCup(0);
      }
      this.dress();
      for (const h of d.cup.humans) {
        const here = !!this.who(h.id)?.here;
        if (here === this.leftCup(h.id)) d.cup.acts.push({ type: here ? 'back' : 'leave', human: h.id });
      }
      this.workCup(0);
      this.round();
    } else {
      const ids = this.upNext,
        taken = ids.map((i) => this.who(i)?.person),
        free = RIVALS.filter((r) => !taken.includes(r.id)),
        // the cast puts on another tip when the ground does not suit them
        cpu = (i) => ({
          who: 0,
          name: '',
          bot: true,
          ...dressed(rival(free[(seed + i) % free.length].id, d.cupId), arena),
        });
      this.deal(
        ids.map((i, k) => (this.who(i) ? { ...this.who(i), who: i } : cpu(k))),
        { seed, arena },
      );
      d.seed = this.dice();
    }
    for (const p of d.people) p.ready = false;
    this.me.ready = false;
    this.changed();
    return true;
  }
  // ---------- other parts between two rounds ----------
  get swap() {
    const s = this.doc.swap;
    return s && { ...s, left: s.go ? Math.max(0, ((this.swapEnd ?? 0) - this.clock()) / 1000) : SWAP / 1000 };
  }
  wear(id) {
    const s = this.cup?.seats[bracket.seatOf(this.cup, id)];
    return s ? { ...gear({ ...s.ripper, cord: s.cord }), ...this.doc.swap?.parts[id] } : null;
  }
  fit(slot, part) {
    const m = { t: 'fit', round: this.doc.swap?.round || 0, slot, part };
    if (this.hosting) this.fitted(this.id, m);
    else this.up?.l.tell(m);
  }
  /** host: somebody wants another part */
  fitted(id, m, busy = false) {
    const s = this.doc.swap,
      now = s && this.wear(id),
      h = this.doc.cup?.humans.find((q) => q.id === id),
      had = h && { ...h.ripper, cord: h.cord };
    let why = '';
    if (busy) why = 'busy';
    else if (!s || m.round !== s.round) why = 'late';
    else if (!h || !now || this.leftCup(id) || bracket.place(this.cup, bracket.seatOf(this.cup, id)) !== null)
      why = 'out';
    else if (!GEARS.includes(m.slot) || !isPart(m.slot, m.part)) why = 'part';
    else if (m.part !== had[m.slot] && !h.bag[m.slot].includes(m.part)) why = 'owned';
    if (why) {
      if (id === this.id) this.note('nofit', id, { why });
      else this.wires.get(id)?.l.tell({ t: 'nofit', why });
    } else if (now[m.slot] !== m.part) {
      s.parts[id] = { ...now, [m.slot]: m.part };
      this.changed();
    }
  }
  /** host: what they have changed goes into the cup, once, right before the round */
  dress() {
    const { swap, cup } = this.doc;
    for (const [id, g] of Object.entries(swap?.parts || {})) {
      const { cord, ...r } = g,
        s = this.cup.seats[bracket.seatOf(this.cup, +id)];
      if (GEARS.some((k) => (k === 'cord' ? s.cord : s.ripper[k]) !== g[k]))
        cup.acts.push({ type: 'change', human: +id, ripper: { ...s.ripper, ...r }, cord });
    }
    this.doc.swap = null;
  }
  /** host: how much of the time is left goes with every list. Clocks differ, so it is a span and not a time of day */
  timed() {
    const s = this.doc.swap;
    if (s) s.left = Math.round(this.swap.left * 1000);
  }
  swapTick(now) {
    const d = this.doc,
      on = d.mode === 'cup' && d.cup && this.cup && !this.playing && this.settled && this.cup.champion == null,
      round = on ? (bracket.next(this.cup).find((m) => m.human)?.round ?? 0) : 0;
    if (!round) return void (d.swap && ((d.swap = null), this.changed()));
    if (d.swap?.round !== round) {
      d.swap = { round, go: false, left: SWAP, parts: {} };
      this.swapAt = now;
      return this.changed();
    }
    const l = this.upNext.filter((id) => this.who(id)?.here),
      busy = (id) => (id === this.id ? !!this.game : this.busy.get(id));
    if (l.length && l.every((id) => this.who(id).ready)) return void this.start(true);
    if (!d.swap.go) {
      if (l.some(busy) && now - this.swapAt < LINGER) return;
      d.swap.go = true;
      this.swapEnd = now + SWAP;
      this.changed();
    } else if (now >= this.swapEnd) this.start(true);
  }
  /** every match of the cup that somebody real is in and that can be played now */
  round() {
    for (const m of bracket.next(this.cup).filter((q) => q.human)) {
      // the bracket says who, with which parts, on what, and how kind the computer is: the same as in a cup alone
      const { seats, bots, seed, arena } = bracket.setup(this.cup, m.id);
      this.deal(seats.map((s, i) => ({ ...s, who: s.cpu ? 0 : s.human, bot: s.cpu, gentle: bots[i]?.gentle })), { seed, arena, cup: m.id }); // prettier-ignore
    }
    if (this.doc.cup.acts.at(-1)?.type !== 'settle') this.doc.cup.acts.push({ type: 'settle' });
  }
  deal(seats, { seed, arena, cup = '', at = '' }) {
    const n = (this.doc.count = (this.doc.count % 60000) + 1);
    // the same shape everybody else will see after checking it
    this.doc.matches.push(
      match(copy({ id: 'm' + n, n, seed, arena, cup, at, seats, on: true, winner: -1, points: [0, 0] })),
    );
    this.idles.clear();
    this.dealtAt = this.clock();
  }
  match(id) {
    return this.doc.matches.find((m) => m.id === id);
  }
  /** a player says how it ended. It counts when everybody real in it says the same */
  report(id, r) {
    const m = this.match(r.m);
    if (!m?.on || !m.seats.some((s) => s.who === id && !s.bot)) return;
    const l = this.reports.get(m.id) || {};
    this.reports.set(m.id, l);
    l[id] ||= { at: this.clock(), winner: int(r.winner, 0, 1), points: points(r.points), hash: r.hash >>> 0 };
    this.judge(m);
  }
  judge(m) {
    const l = this.reports.get(m.id);
    if (!m.on || !l) return;
    const real = m.seats.filter((s) => !s.bot).map((s) => s.who),
      said = real.map((i) => l[i]).filter(Boolean),
      first = said[0];
    if (!first) return;
    if (said.length < real.length && this.clock() - first.at < 6000) return;
    this.reports.delete(m.id);
    if (
      said.some((q) => q.winner !== first.winner || q.hash !== first.hash || String(q.points) !== String(first.points))
    ) {
      // two computers that worked out something else, in spite of everything: it does not count. Again, from the start
      this.note('again', 0);
      const i = this.doc.matches.indexOf(m);
      this.deal(m.seats, { seed: this.dice(), arena: m.arena, cup: m.cup, at: m.at });
      this.doc.matches[i] = this.doc.matches.pop();
      return this.changed();
    }
    m.on = false;
    m.winner = first.winner;
    m.points = first.points;
    if (m.cup) this.doc.cup.acts.push({ type: 'report', match: m.cup, winner: m.winner, points: m.points });
    else {
      const [won, lost] = [m.seats[m.winner].who, m.seats[1 - m.winner].who];
      if (this.who(won)) this.who(won).wins++;
      // the winner stays, the other one goes to the end
      this.doc.line = [won, ...this.doc.line.filter((i) => i !== won && i !== lost), lost].filter((i) => this.who(i));
    }
    // the round is over: whoever is left between computer players is worked out
    if (this.doc.cup && !this.playing && this.doc.cup.acts.at(-1)?.type !== 'settle')
      this.doc.cup.acts.push({ type: 'settle' });
    this.changed();
  }
  // ---------- everybody ----------
  set(o) {
    const q = person({ ...this.me, ...o });
    if (!q) return;
    this.me = q;
    if (this.hosting) {
      Object.assign(this.who(this.id), q);
      this.changed();
    } else this.up?.l.tell({ t: 'me', me: q });
  }
  /** the battle on our screen was left before its end */
  quit() {
    const G = this.game;
    if (!G) return;
    const m = this.match(G.match);
    this.stop();
    this.left = G.match;
    if (!m?.on || G.seat < 0 || G.result) return;
    if (this.hosting) this.replace(this.id);
    else this.up?.l.tell({ t: 'quit' });
  }
  leave() {
    if (this.over) return;
    for (const w of [this.up, ...this.wires.values()]) w?.l.tell({ t: 'bye' });
    this.finish('');
  }
  finish(why) {
    if (this.over) return;
    this.over = true;
    this.stop();
    const all = [this.up, ...this.wires.values(), ...(this.door || [])];
    setTimeout(() => all.forEach((w) => w?.l.close()), 250);
    this.say('end', { why });
  }
  stop() {
    this.game?.session.close();
    this.game = null;
  }
  fromHost(m, w) {
    if (this.lost && !this.lost.up) this.lost = null; // there they are again
    if (m.t === 'welcome' && isId(m.id)) {
      this.id = m.id;
      this.token = line(m.token, 64);
      this.lost = null;
      this.fresh = true;
      if (m.serverAuth) {
        this.doc.serverAuth = true;
        this.doc.host = 0;
        this.doc.creator = int(m.creator, 0, 1e6);
        w.id = 0;
      } else {
        w.id = isId(m.host) ? m.host : 1;
      }
      this.again();
      this.say('welcome');
    } else if (m.t === 'room') this.gotDoc(m.doc);
    else if (m.t === 'keys') this.keys = { tokens: obj(m.tokens) || {}, next: int(m.next, 2, 1e6), mail: obj(m.mail) };
    else if (m.t === 'p') {
      if (obj(m.pings)) this.pings = Object.fromEntries(Object.entries(m.pings).slice(0, MOST).map(([k, v]) => [+k, int(v, 0, 9999)])); // prettier-ignore
      w.l.tell({ t: 'q', a: +m.a || 0, idle: this.idle, busy: !!this.game, has: this.stamp });
    } else if (m.t === 'dare' && isId(m.id)) this.heard(m.id, word(m.how, /^[a-z]{1,8}$/));
    else if (m.t === 'where' && isId(m.id) && m.id !== this.id) {
      const q = cleanWhere(m.w);
      if (q) this.places.set(m.id, q), this.say('where', m.id);
    } else if (m.t === 'nofit') this.note('nofit', this.id, { why: word(m.why, /^[a-z]{1,12}$/) });
    else if (m.t === 'no') this.finish(word(m.why, /^[a-z]{1,12}$/) || 'no');
    else if (m.t === 'bye') this.hostGone('bye');
    else if (m.t === 'via' && isId(m.from) && obj(m.m)) this.fromPeer(m.from, m.m);
    else this.fromPeer(this.doc.host, m);
  }
  gotDoc(o) {
    if (strange(o)) {
      this.up?.l.tell({ t: 'bye' });
      return this.finish('version');
    }
    const d = cleanDoc(o);
    if (!d || d.term < this.doc.term || (d.term === this.doc.term && d.rev < this.doc.rev)) return;
    if (this.id && !d.people.some((p) => p.id === this.id)) return;
    this.doc = d;
    for (const l of [this.places, this.ours, this.theirs]) for (const id of l.keys()) if (!this.who(id)) l.delete(id);
    if (d.swap) this.swapEnd = this.clock() + d.swap.left;
    const me = this.who(this.id);
    if (me) this.me.ready = me.ready;
    this.mesh();
    this.follow();
  }
  /** whoever is the host now does not know yet where we are, and whom we have asked */
  again() {
    this.whereIs = '';
    const w = this.places.get(this.id);
    if (w) this.whereabouts(w);
    if (!this.hosting) for (const id of this.ours.keys()) this.up?.l.tell({ t: 'dare', to: id });
  }
  /** which list we have */
  get stamp() {
    return this.doc.term + '.' + this.doc.rev;
  }
  /** straight wires to the other guests. Symmetrically open passive Way links so relay works in 1 RTT even without WebRTC SDP */
  mesh() {
    if (!this.o.wire || this.hosting || !this.id) return;
    const now = this.clock();
    for (const p of this.doc.people) {
      if (p.id === this.id || p.id === this.doc.host || !p.here || this.wires.has(p.id)) continue;
      const again = (this.tried ||= new Map()).get(p.id);
      if (again && now - again.at < 5000 * Math.min(6, again.n)) continue;
      this.tried.set(p.id, { at: now, n: (again?.n || 0) + 1 });
      const first = this.id < p.id;
      this.wire(p.id, first, first ? ((this.wireN = ((this.wireN || 0) + 1) & 65535) << 4) | (this.id & 15) : 0);
    }
    for (const [id, w] of this.wires) if (!this.who(id)) this.wires.delete(id), w.l.close();
  }
  wire(id, first, n) {
    const l = this.o.wire(id, (m) => this.up?.l.tell({ t: 'via', to: id, m: { t: 'sig', n, m } }), first),
      w = { l, id, n, at: -1e9 };
    this.wires.set(id, w);
    this.listen(w);
    return w;
  }
  /** from another player, straight or through the host. They are whoever `id` says: nobody can write that themselves */
  fromPeer(id, m) {
    if (!this.who(id) || !obj(m)) return;
    if (m.t === 'sig') {
      if (!this.o.wire || this.hosting || JSON.stringify(m.m ?? 0).length > 9000) return;
      let w = this.wires.get(id);
      if (w && w.n === 0 && id < this.id) {
        w.n = m.n | 0; // adopt the caller's session id without dropping an open relay Way
      } else if (!w || w.n !== m.n) {
        if (id > this.id) return; // an answer to a question we no longer ask
        this.wires.delete(id);
        w?.l.close();
        w = this.wire(id, false, m.n | 0);
      }
      Promise.resolve(w.l.hear?.(m.m)).catch((e) => console.warn('net:', e.message));
    } else if (m.t === 'find') {
      const s = this.o.spot?.() || null;
      if (!(this.asked_?.get(id) > this.clock() - 300)) (this.asked_ ||= new Map()).set(id, this.clock()), this.tell(id, { t: 'found', s }); // prettier-ignore
    } else if (m.t === 'found') this.finds.get(id)?.(spot(m.s));
    else if (m.t === 's' && obj(m.q)) {
      const G = this.game,
        q = this.match(m.m);
      if (!G || !q || G.match !== m.m) return;
      const far = G.seat >= 0 && q.seats[1 - G.seat].who === id && !q.seats[1 - G.seat].bot,
        t = m.q.t;
      if (t === 'look') {
        // whole states are big: a few in a second are enough for everybody
        if (this.many(G, 'look', 6)) return;
        G.session.message({ t: 'look', seat: far && m.q.seat === 1 - G.seat ? m.q.seat : -1 }, id);
      } else if (far || (G.seat < 0 && id === G.from)) G.session.message(m.q, id);
    } else if (m.t === 'ask') {
      // whoever is next cannot hear the host. Can we?
      const fine = this.hosting || (this.up && !this.up.dead && this.clock() - this.up.at < 1800);
      if (id === this.deputy || this.hosting) this.wires.get(id)?.l.tell({ t: fine ? 'still' : 'gone' });
      if (!fine) this.hostGone('told');
    } else if (m.t === 'still' && this.lost) this.lost.still = true;
    else if (m.t === 'gone' && this.lost) this.lost.gone = true;
    else if (
      m.t === 'room' &&
      !this.hosting &&
      (this.lost || !this.up || this.up.dead) &&
      m.doc?.host === id &&
      m.doc.term > this.doc.term
    ) {
      // the next one has taken over
      const w = this.wires.get(id);
      this.wires.delete(id);
      this.up = w;
      this.lost = null;
      this.gotDoc(m.doc);
      this.up.l.tell({ t: 'me', me: this.me });
      this.again();
      this.note('newhost', id);
    }
  }
  /** seconds.. in ms that our own battle has not moved. 0: nothing to worry about */
  get idle() {
    const G = this.game;
    if (this.mine() && !G) return this.left ? 1e6 : Math.round(this.clock() - (this.wantAt ?? this.clock()));
    if (!G || G.seat < 0 || G.result) return 0;
    return Math.round(Math.max(0, this.clock() - G.session.idle - (G.seen ? 0 : LOAD - BACK)));
  }
  /** the match we play in right now */
  mine() {
    return this.doc.matches.find((m) => m.on && m.seats.some((s) => s.who === this.id && !s.bot));
  }
  /** the list has changed: is it our turn, is there something to watch, is somebody gone? */
  follow() {
    this.workCup(0);
    const m = this.mine(),
      G = this.game;
    if (G) {
      const q = this.match(G.match);
      if (!q) this.quiet();
      else if (G.seat >= 0) {
        const far = 1 - G.seat,
          s = q.seats[far];
        if (q.seats[G.seat].bot && !G.result) this.quiet();
        else if (s.bot) G.session.takeOver(far);
        else G.session.away(far, !this.who(s.who)?.here);
      } else if (m) this.quiet();
      else if (q.on) this.look();
    }
    if (m && !this.game && this.left !== m.id && m.at && this.o.busy?.()) {
      // they said yes, and in that very moment we have begun something else. We are not torn out of it
      this.left = m.id;
      if (this.hosting) queueMicrotask(() => this.called(this.id, m.id));
      else this.up?.l.tell({ t: 'called', m: m.id });
    } else if (m && !this.game && this.left !== m.id)
      this.open(
        m,
        m.seats.findIndex((s) => s.who === this.id && !s.bot),
      );
    this.fresh = false;
    this.say('change');
  }
  quiet() {
    this.stop();
    this.say('quiet');
  }
  /** watch this match */
  watch(id) {
    const m = this.match(id);
    if (!m?.on || this.mine()) return false;
    if (this.game) this.stop();
    this.open(m, -1);
    return true;
  }
  get watchable() {
    return this.mine() ? [] : this.doc.matches.filter((m) => m.on && this.source(m));
  }
  /** who can show it to us: the first real one in it who is here */
  source(m) {
    return m.seats.find((s) => s.who && !s.bot && s.who !== this.id && this.who(s.who)?.here)?.who || 0;
  }
  look() {
    const G = this.game,
      m = this.match(G.match),
      from = this.source(m);
    if (!from || (from === G.from && G.session.ready && !G.need)) return;
    if (globalThis.document?.hidden && G.session.ready) return; // pause spectator look spam when hidden
    if (from === G.from && this.clock() - (G.askedAt ?? -1e9) < 1500) return;
    G.from = from;
    G.askedAt = this.clock();
    G.need = false;
    this.tell(from, { t: 's', m: G.match, q: { t: 'look' } });
  }
  open(m, at) {
    const far = at >= 0 && m.seats[1 - at],
      say = (id, q) => this.tell(id, { t: 's', m: m.id, q }),
      G = (this.game = { match: m.id, seat: at, session: null, result: null, from: 0, need: false }),
      // we were in it before, on a page that is gone: somebody else knows how it stands
      back = at >= 0 && this.fresh && !far.bot && this.who(far.who)?.here;
    G.session = new BattleSession({
      id: m.n,
      names,
      clock: this.clock,
      make: () => new Battle({ seed: m.seed, arena: m.arena, specs: m.seats.map((s) => specOf(s.ripper, { person: s.person, cord: s.cord, fair: true })), rules: { toWin: TO_WIN } }), // prettier-ignore
      kinds: at < 0 ? ['feed', 'feed'] : m.seats.map((s, i) => (i === at ? 'me' : s.bot ? 'bot' : 'far')),
      isBot: m.seats.map((s) => s.bot),
      boss: at === 0 || (at === 1 && m.seats[0].bot),
      wait: at < 0 || back,
      send: (a) => this.send(far.who, a),
      tell: (q) => say(far.who, q),
      feed: (id, q) => say(id, q),
      ask: () => (at < 0 ? (G.need = true) : say(far.who, { t: 'look', seat: at })),
      bot: (s, t) => new Bot({ seat: s, seed: (m.seed + s * 7919 + t) | 0, skill: m.seats[s].who ? 0.6 : m.seats[s].skill, style: m.seats[s].style, gentle: m.seats[s].gentle }), // prettier-ignore
    });
    const s = G.session;
    G.backAt = this.clock();
    if (back) s.ask();
    if (at >= 0) {
      if (far.who && !far.bot) s.away(1 - at, !this.who(far.who)?.here);
      s.on((e) => {
        if (e.type !== 'end' || !e.agreed) return;
        this.result = G.result = {
          t: 'result',
          m: m.id,
          winner: s.winner,
          points: [...s.points],
          hash: s.checks.at(-1).hash,
        };
        this.bring();
      });
    } else this.look();
    this.say('battle', { session: s, match: m, me: at, seats: m.seats.map((q) => ({ person: q.person, ripper: q.ripper, cord: q.cord, name: q.name, bot: q.bot })) }); // prettier-ignore
  }
  /** our result, to the host, until it is in the list. The battle may be gone from our screen by then */
  bring() {
    if (!this.result || !this.match(this.result.m)?.on) return void (this.result = null);
    this.broughtAt = this.clock();
    if (this.hosting) this.report(this.id, this.result);
    else this.up?.l.tell(this.result);
  }
  // ---------- the cup ----------
  get settled() {
    return !this.doc.cup || this.cupAt >= this.doc.cup.acts.length;
  }
  /** everybody works out the same bracket from the same few notes. ms: how long matches between computer players may take now */
  workCup(ms) {
    const c = this.doc.cup;
    if (!c) return void ((this.cup = null), (this.cupAt = -1), (this.cupIs = ''));
    const is = c.id + c.seed;
    if (this.cupIs !== is || this.cupAt < 0) {
      this.cupIs = is;
      this.cup = bracket.makeCup(c);
      this.cupAt = 0;
      this.settler = null;
    }
    while (this.cupAt < c.acts.length) {
      const a = c.acts[this.cupAt];
      if (a.type === 'settle') {
        if (!ms) return;
        this.settler ||= bracket.settler(this.cup);
        if (!this.settler.step(ms)) return;
        this.cup = this.settler.cup;
        this.settler = null;
      } else this.cup = bracket.act(this.cup, a);
      this.cupAt++;
    }
  }
  // ---------- the day the host leaves ----------
  hostGone(why) {
    if (this.doc.serverAuth) {
      if (!this.over && !this.lost) {
        this.lost = { why, at: this.clock() };
        this.note('hostgone', 0);
      }
      return;
    }
    if (this.over || this.hosting || !this.id) return void (!this.id && !this.over && this.finish('lost'));
    if (this.lost) return void (why === 'bye' && (this.lost.why = why));
    this.lost = { why, at: this.clock() };
    this.note('hostgone', this.doc.host);
    if (this.deputy === this.id) for (const [id, w] of this.wires) if (this.who(id)?.here) w.l.tell({ t: 'ask' });
  }
  takeOver() {
    const old = this.doc.host,
      now = this.clock();
    this.lost = null;
    const up = this.up;
    this.up = null;
    up?.l.close();
    this.doc = copy(this.doc);
    this.doc.host = this.id;
    this.doc.term++;
    this.tokens = { ...(this.keys?.tokens || {}), [this.id]: this.token };
    this.next = Math.max(this.keys?.next || 0, ...this.doc.people.map((p) => p.id + 1));
    this.pings = {};
    this.asks.clear();
    this.dealtAt = this.swapAt = now;
    for (const p of this.doc.people) {
      if (p.id === this.id || (this.wires.has(p.id) && p.id !== old)) continue;
      p.here = p.ready = false;
      this.goneAt.set(p.id, now);
    }
    for (const w of this.wires.values()) w.at = now;
    this.o.open?.(this.keys?.mail);
    this.note('youhost', this.id);
    this.changed();
    this.again();
    for (const id of [...this.ours.keys()]) this.dared(this.id, id);
    this.bring();
    this.say('host');
  }
  missing(now) {
    const G = this.lost,
      t = now - G.at;
    if (this.deputy === this.id && !G.still) {
      const others = [...this.wires.keys()].some((id) => this.who(id)?.here && id !== this.doc.host);
      if (G.why === 'bye' || (G.gone && t > 700)) return this.takeOver();
      // nobody answers: it may be our own connection. First try the door
      if (!others && !this.o.again) return this.takeOver();
    }
    if (G.why === 'bye' && this.deputy !== this.id && t < 2500) return;
    if (!G.tried && this.o.again && t > 1500) {
      G.tried = true;
      G.triedAt = now;
      this.o.again().then(
        (l) => {
          if (this.over || this.hosting || !this.lost) return l?.close();
          if (l) return void this.link(l);
          G.failed = true;
        },
        () => (G.failed = true),
      );
    }
    if (G.failed && this.deputy === this.id && !G.still) return this.takeOver();
    if (G.failed && now - G.triedAt > 5000) G.failed = G.tried = false; // and again
    if (t > 30000) this.finish('lost');
  }
  // ---------- now and then ----------
  tick() {
    if (this.over) return;
    this.o.tick?.();
    const now = this.clock(),
      froze = now - (this.ticked ?? now),
      G = this.game;
    this.ticked = now;
    // our own page stood still: what the others said meanwhile has not been read yet, and is not their silence
    if (froze > 1000) for (const w of [this.up, ...this.wires.values()]) if (w) w.at = Math.min(now, w.at + froze);
    this.workCup(4);
    if (this.settled !== this.wasSettled) (this.wasSettled = this.settled), this.say('change');
    this.wantAt = this.mine() && !G ? (this.wantAt ?? now) : undefined;
    if (G) {
      if (now - G.session.idle < 100 && G.session.cur > 0) G.seen = true;
      else if (now - G.session.idle > 100) G.session.pulse();
      if (G.seat < 0 && this.match(G.match)) this.look();
      if (G.seat >= 0 && !G.session.ready && now - G.backAt > 1500) (G.backAt = now), G.session.ask();
    }
    if (this.result && now - (this.broughtAt || 0) > 1000) this.bring();
    if (this.hosting) return this.hostTick(now);
    if (!this.lost && this.up && this.id && now - this.up.at > SILENT) this.hostGone('silent');
    if (this.lost) this.missing(now);
    else if (now - (this.meshAt || 0) > 1000) (this.meshAt = now), this.mesh();
    // a wire between two guests stays warm, so that we know whether it works
    if (now - (this.warmAt || 0) > 500) {
      this.warmAt = now;
      for (const w of this.wires.values()) if (w.l.open !== false && !w.dead) w.l.send(Uint8Array.of(0, 0, 0, 0));
    }
  }
  hostTick(now) {
    for (const w of this.door || []) if (now - w.born > 15000) this.door.delete(w), w.l.close('silent');
    if (now - (this.pingAt || 0) > 1000) {
      this.pingAt = now;
      for (const w of this.wires.values()) w.l.tell({ t: 'p', a: Math.round(now), pings: this.pings });
      this.say('pings');
      // the whole list again, for whoever has not got it: they may have missed that somebody else is the host now
      if ((this.pingN = (this.pingN || 0) + 1) % 4 === 0 && (this.timed(), true))
        for (const w of this.wires.values()) if (w.has !== this.stamp) w.l.tell({ t: 'room', doc: thin(this.doc) });
    }
    for (const [id, w] of [...this.wires])
      if (now - w.at > SILENT) this.wires.delete(id), w.l.close('silent'), this.away(id);
    if (this.soon && now - this.toldAt > CROWD) this.changed();
    this.idles.set(this.id, this.idle);
    // who has been away from their battle for too long
    for (const m of this.doc.matches) {
      if (!m.on) continue;
      this.judge(m);
      for (const s of m.seats)
        if (m.on && s.who && !s.bot) {
          const gone = this.goneAt.get(s.who);
          if ((gone !== undefined && now - Math.max(gone, this.dealtAt || 0) > BACK) || this.idles.get(s.who) > BACK) {
            this.note('bot', s.who);
            this.replace(s.who);
            break;
          }
        }
    }
    for (const [id, t] of this.goneAt) if (now - t > SEAT) this.remove(id);
    this.askTick();
    this.swapTick(now);
  }
}
