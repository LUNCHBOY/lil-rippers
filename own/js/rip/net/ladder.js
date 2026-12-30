// Ranked play, as this page knows it: looking for somebody, the battle with them, and what it has done to both ratings. Nothing is drawn here:
// ranked.js shows it. The other half is ladder.mjs, on the server. It decides who meets whom and who has won. This page never says so to anybody.
//
//   await standings()        what the server answers to `ranked`, or null when there is no such server just now. lastSeen(): the same from last time
//   await profile()          our own battles, the seasons that are over and what they have brought, or null. lastProfile(): the same from last time
//   await profileOf(id)      somebody else's, by the id the standings have: the same without looks. null: we do not get it
//   claim(save, profile)     puts every look into the save that is not in it yet. Any number of times: it gives nothing twice
//   news(save, profile)      the seasons that have ended and that nobody has been told about: { all, looks }. tell(save, all): now they have
//   known()                  has somebody ever been to the ranked page in this browser?
//   seek(league, seat)       look for a battle: 'even' or 'full'. seat: { person, name, ripper, cord }           stop()   not any more
//   answer(yes)              somebody was found: do we want to?                   quit()   leave the battle. It is lost then
//   now()                    { state, ... }, the same object until something changes. onLadder(f): it has. States:
//     idle                   nothing. why: what became of the last search (no late busy other server version)
//     seek                   league, since (performance.now()), others, older: somebody else looks too, with another version of the game
//     found                  foe, you { name, person, ripper, r, w, l }, until (performance.now()), yes, theirs
//     play                   duel: the Duel below
//     over                   duel, result { how: won left lied none, why, win, was, now, from, to, d }, foe, league
//   done()                   the result has been seen: idle again
//
// Only one page of a browser at a time looks for a battle or is in one: the server sends the others away.
import { Battle } from '../sim/battle.js';
import { checkSeat, specOf } from '../parts/catalogue.js';
import { TO_WIN, ARENAS } from '../words.js';
import { hasRooms, post } from '../../net/transport.js';
import { BattleSession } from './session.js';
import { between } from './connect.js';
import { packRun, readRun, toText, fromText } from './wire.js';
import { print } from './print.js';
export const LEAGUES = ['even', 'full'];
const KEY = 'lil-rippers-ranked', // the secret that proves who we are. Not in the save: that one can be erased, and copied
  SEEN = 'lil-rippers-ranked-seen',
  MINE = 'lil-rippers-ranked-me',
  EVERY = 900, // ms between two parcels for the server
  CUT = 200, // ticks in one piece, at most
  PIECES = 8, // in one parcel
  SIZE = 11000, // letters in a parcel. The server takes 12000 (note in rooms.mjs)
  HASTE = 120, // the same, as long as the straight way brings nothing
  SLOW = 180, // ticks the server knows less of the other one than we do, before we help
  SIGN = 64, // bytes of signature behind a packet
  EC = { name: 'ECDSA', namedCurve: 'P-256' },
  SHA = { name: 'ECDSA', hash: 'SHA-256' },
  LOST = 75000; // the server has not answered for so long after a battle
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
let secret = '';
/** who we are, for the server: thrown once, kept in this browser. Whoever empties their browser is somebody new */
export function key() {
  if (secret) return secret;
  const was = store.get(KEY);
  if (/^[\w-]{32,64}$/.test(was || '')) return (secret = was);
  secret = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
  store.set(KEY, secret);
  return secret;
}
/** only the server of the Steam program checks battles that were won alone. In a browser nobody would ever fetch them, and the save would only grow */
export const keepsReceipts = () => !!globalThis.window?.desktop?.isDesktop;
/** a client sync helper: authenticates (attaching Steam ticket when on desktop) and flushes unsynced progression receipts */
export async function syncAccount(save) {
  if (!keepsReceipts()) return null;
  const s = await hasRooms().catch(() => false);
  if (!s?.rooms) return null;
  let steamTicket = null;
  let appId = 0;
  try {
    const desktop = globalThis.window?.desktop;
    if (desktop?.getAuthTicket) {
      const ticketObj = await desktop.getAuthTicket();
      if (ticketObj?.ticket) steamTicket = ticketObj.ticket;
      if (desktop.appId) appId = desktop.appId;
    }
  } catch {}
  const auth = await post('auth', { key: key(), ...(steamTicket && { steamTicket, appId }) }, AbortSignal.timeout(8000)).catch(() => null);
  let lastProgress = null;
  for (let round = 0; round < 4; round++) {
    const receipts = save?.data?.settings?.receipts;
    if (!Array.isArray(receipts) || !receipts.length) break;
    const batch = receipts.slice(0, 10);
    const res = await post('progress', { key: key(), receipts: batch }, AbortSignal.timeout(15000)).catch(() => null);
    lastProgress = res;
    if (!Array.isArray(res?.results)) break;
    const done = new Set();
    res.results.forEach((x, idx) => {
      if (x?.ok || x?.duplicate) done.add(idx);
    });
    if (!done.size) break;
    save.data.settings.receipts = receipts.filter((_, idx) => idx >= batch.length || !done.has(idx));
    save.touch?.();
  }
  return { auth, progress: lastProgress };
}
// ---------- the standings ----------
/** what we saw last, for when the server is off: { at, ...}. Old, and shown as old */
export function lastSeen() {
  try {
    const o = JSON.parse(store.get(SEEN));
    return o?.v === 2 && o.leagues?.even && o.leagues.full && o.season ? o : null;
  } catch {
    return null;
  }
}
export async function standings() {
  const s = await hasRooms().catch(() => false);
  if (!s?.ranked) return null;
  const o = await post('ranked', { key: key() }, AbortSignal.timeout(8000)).catch(() => null);
  if (o?.v !== 2 || !o.leagues) return null; // an old server has a list of ratings
  o.ends = performance.now() + o.season.left;
  store.set(SEEN, JSON.stringify({ ...o, at: Date.now() }));
  return o;
}
// ---------- our own ----------
export const known = () => !!store.get(KEY);
const both = (o) => o?.v === 2 && LEAGUES.every((l) => Array.isArray(o?.leagues?.[l]?.past) && Array.isArray(o.leagues[l].battles)),
  whole = (o) => both(o) && Array.isArray(o.looks);
export function lastProfile() {
  try {
    const o = JSON.parse(store.get(MINE));
    return whole(o) ? o : null;
  } catch {
    return null;
  }
}
export async function profile() {
  const s = await hasRooms().catch(() => false);
  if (!s?.ranked) return null;
  // a server from before there were profiles does not know the question
  const o = await post('profile', { key: key() }, AbortSignal.timeout(8000)).catch(() => null);
  if (!whole(o)) return null;
  const some = Object.fromEntries(LEAGUES.map((l) => [l, { ...o.leagues[l], battles: o.leagues[l].battles.slice(0, 12) }]));
  store.set(MINE, JSON.stringify({ ...o, leagues: some }));
  return o;
}
export async function profileOf(id) {
  const s = await hasRooms().catch(() => false);
  if (!s?.ranked) return null;
  const o = await post('profile', { key: key(), id }, AbortSignal.timeout(8000)).catch(() => null);
  // a server that only knows our own answers with that
  return o?.id === id && both(o) ? o : null;
}
/** what the server says we have won. The save decides what of it is a look at all, and whether we have it: gift() */
export const claim = (S, p) => p.looks.filter((q) => typeof q === 'string' && S.gift(...q.split('.')).ok);
export function news(S, p) {
  const is = (q) => !S.data.told['ranked.s' + q.n],
    every = LEAGUES.flatMap((l) => p.leagues[l].past.map((q) => ({ ...q, league: l }))),
    all = every.filter(is).sort((a, b) => b.n - a.n),
    // looks from a season one has been told about are nothing new
    had = new Set(every.filter((q) => !is(q)).flatMap((q) => q.prizes));
  return { all, looks: [...new Set(all.flatMap((q) => q.prizes))].filter((q) => !had.has(q)) };
}
export function tell(S, all) {
  for (const q of all) S.data.told['ranked.s' + q.n] = 1;
  S.touch?.();
}
// ---------- what is going on ----------
let is = { state: 'idle', why: '' };
const ears = new Set();
export const now = () => is;
export const onLadder = (f) => (ears.add(f), () => ears.delete(f));
const be = (o) => {
  is = o;
  for (const f of [...ears])
    try {
      f(is);
    } catch (e) {
      console.error(e);
    }
};
let search = null; // { n, league, stop, yes }
const idle = (why = '') => {
  search = null;
  be({ state: 'idle', why });
};
export async function seek(league, seat) {
  if (is.state === 'play') return;
  search?.stop.abort();
  const q = (search = { n: 1 + Math.floor(Math.random() * 2e9), league, stop: new AbortController() }),
    since = performance.now(),
    mine = () => search === q;
  be({ state: 'seek', league, since, others: 0 });
  const s = await hasRooms().catch(() => false);
  if (!mine()) return;
  // without a safe address (https) a browser signs nothing
  if (!s?.ranked || !globalThis.crypto?.subtle) return idle('server');
  q.pair = await crypto.subtle.generateKey(EC, false, ['sign', 'verify']); // for this one battle
  const pub = toText(new Uint8Array(await crypto.subtle.exportKey('raw', q.pair.publicKey)));
  if (!mine()) return;
  let v = 0,
    miss = 0;
  while (mine()) {
    let a;
    try {
      a = await ask({ league, n: q.n, v, ...(v ? {} : { seat, pub, print: print() }) }, q.stop.signal);
      miss = 0;
    } catch (e) {
      if (!mine()) return;
      if (e.status && e.status < 500 && e.status !== 429) return console.warn('ranked:', e.message), idle('server');
      if (++miss > 5) return idle('server');
      await new Promise((r) => setTimeout(r, 700 * miss));
      continue;
    }
    if (!mine()) return;
    if (hear(q, a, since)) return;
    v = a.v;
  }
}
const ask = (b, stop) => post('seek', { key: key(), ...b }, stop);
/** true: this search is over */
function hear(q, a, since) {
  const { league } = q;
  if (a.state === 'other') return idle('other'), true;
  if (a.state === 'out') return idle(a.why), true;
  if (a.state === 'play') {
    search = null;
    try {
      const duel = new Duel(a, is.foe || a.foe, { pair: q.pair });
      be({ state: 'play', league, duel, foe: a.foe, you: a.you });
    } catch (e) {
      console.warn('ranked:', e);
      idle('version');
    }
    return true;
  }
  if (a.state === 'found') be({ state: 'found', league, foe: a.foe, you: a.you, until: performance.now() + a.left, yes: a.yes || !!q.yes, theirs: a.theirs });
  else {
    q.yes = false;
    const o = { state: 'seek', league, since, others: a.others, older: a.older };
    // the same again is no news
    if (is.state !== 'seek' || is.others !== o.others || is.older !== o.older) be(o);
  }
  return false;
}
export function answer(yes) {
  const q = search;
  if (!q || is.state !== 'found') return;
  if (yes) (q.yes = true), be({ ...is, yes: true });
  ask({ league: q.league, n: q.n, yes }, q.stop.signal).catch(() => {});
  if (!yes) q.stop.abort(), idle();
}
export function stop() {
  const q = search;
  if (!q) return;
  q.stop.abort();
  post('unseek', { key: key(), n: q.n }).catch(() => {});
  idle();
}
export const done = () => is.state === 'over' && idle();
export const quit = () => is.state === 'play' && is.duel.quit();
// ---------- the battle ----------
/** a clock that also runs while nobody looks at this tab or when Steam overlay throttles rAF */
let beat = null,
  playing = null,
  lastRafAt = performance.now(),
  rafHandle = 0;
function trackRaf() {
  if (rafHandle || typeof requestAnimationFrame !== 'function') return;
  const step = () => {
    if (!beat) {
      rafHandle = 0;
      return;
    }
    lastRafAt = performance.now();
    rafHandle = requestAnimationFrame(step);
  };
  rafHandle = requestAnimationFrame(step);
}
function stopClock() {
  if (beat) {
    beat.terminate();
    beat = null;
  }
  if (rafHandle && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafHandle);
    rafHandle = 0;
  }
}
function clock() {
  if (beat || typeof Worker !== 'function') return;
  const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' }));
  beat = new Worker(url);
  URL.revokeObjectURL(url);
  lastRafAt = performance.now();
  trackRaf();
  beat.onmessage = () => playing?.tick();
}
/** an input as one number, and back */
const pressed = (i) => i.b | ((i.x + 128) << 8) | ((i.z + 128) << 16),
  input = (v) => ({ b: v & 63, x: ((v >> 8) & 255) - 128, z: (v >> 16) - 128 });
/**
 * One ranked battle. session: for the battle screen. The server plays it again at the end, and only that counts. So that all three have the same:
 *   - every packet for the other one is signed (press.mjs reads it), and we play with nothing that is not signed. Whoever tells us one thing and
 *     the server another has given us the proof of it
 *   - we look at everything the server has of the other one (got), and object with that proof where it is something else (caught)
 *   - what the server does not have of them it gets from us. What we do not have it gives to us: should the way between us two be gone, it is slow,
 *     and it goes on
 *   - nothing the other one says about the state of the battle or its end is listened to (own)
 */
export class Duel {
  constructor(a, foe, o) {
    this.seats = a.seats.map(checkSeat);
    if (this.seats.some((s) => !s)) throw new Error('no Lil Ripper');
    Object.assign(this, { id: a.m, me: a.i, league: a.league, foe, over: null, quiet: 0, silent: 20000, at: -1e9, end: 0, left: false, heard: performance.now(),
      mine: [], had: 0, // what we have pressed, and how much of it the server has
      theirs: [], has: 0, got: 0, // the same of the other one, and how much of the server's we have looked at
      proofs: [], caught: null, nod: null, fresh: performance.now(), busyWith: 0, bad: 0 }); // prettier-ignore
    this.post = o.post || ((b) => post('moves', { key: key(), m: this.id, ...b }, AbortSignal.timeout(9000)));
    this.arena = ARENAS[a.seed % ARENAS.length];
    const line = (this.line = (o.between || between)(a.wire, () => this.calm())),
      s = (this.session = new BattleSession({
        id: a.n,
        // the same as in replay.mjs
        make: () => new Battle({ seed: a.seed, arena: this.arena, specs: this.seats.map((q) => specOf(q.ripper, { person: q.person, cord: q.cord, fair: a.league === 'even' })), rules: { toWin: TO_WIN } }), // prettier-ignore
        kinds: this.me ? ['far', 'me'] : ['me', 'far'],
        own: true,
        vet: (from, got, n) => this.vet(from, got, n),
        send: (b) => this.sign(b, o.pair.privateKey),
      }));
    const theirKey = crypto.subtle.importKey('raw', fromText(a.keys[1 - this.me], 65), EC, false, ['verify']);
    theirKey.catch((e) => console.warn('ranked:', e)); // the server has looked at it
    line.onpacket = (b) => this.check(b, theirKey);
    s.on((e) => {
      if (e.type !== 'end' || !e.agreed) return;
      this.end = s.sealed.tick;
      this.at = -1e9;
    });
    this.was = performance.now();
    if (!o.post) (playing = this), clock();
  }
  async sign(b, k) {
    const a = new Uint8Array(b.length + SIGN);
    a.set(b);
    a.set(new Uint8Array(await crypto.subtle.sign(SHA, k, b)), b.length);
    this.line.send(a);
  }
  /** a packet from the other one: is it signed by them? */
  async check(a, theirKey) {
    if (this.over || a.length <= SIGN || a.length > 600 || this.busyWith > 60) return;
    this.busyWith++;
    const b = a.slice(0, -SIGN),
      good = await theirKey.then((k) => crypto.subtle.verify(SHA, k, a.slice(-SIGN), b)).catch(() => false);
    this.busyWith--;
    if (!good) return void this.bad++;
    this.paper = this.nod = a;
    this.session.packet(b);
    this.paper = null;
  }
  /** the session is about to take these. False: they have said something else before */
  vet(from, got, n) {
    const l = this.theirs;
    for (let k = 0; k < n && from + k < l.length; k++) if (l[from + k] !== pressed(got[k])) return this.lie(from + k, this.paper), false;
    this.fresh = performance.now();
    if (from + n <= l.length) return true;
    for (let t = l.length; t < from + n; t++) l.push(pressed(got[t - from]));
    // the newest one often has everything in it that those before had
    while (this.proofs.length && this.proofs.at(-1).from >= from) this.proofs.pop();
    this.proofs.push({ from, to: from + n - 1, a: this.paper });
    return true;
  }
  /** two different things for one tick. Both signed, or one of them from the server */
  lie(t, paper) {
    const p = this.proofs.find((q) => q.from <= t && q.to >= t);
    this.caught ||= [p?.a, paper].filter(Boolean);
    this.at = -1e9;
  }
  calm() {
    const b = this.session?.battle;
    return !b || !(b.bag?.allT > 540);
  }
  /** twenty times a second, whether anybody looks or not */
  tick() {
    if (this.over) return;
    const t = performance.now(),
      s = this.session,
      dt = Math.min(0.25, (t - this.was) / 1000);
    this.was = t;
    this.line.tick();
    // hidden or overlay-throttled: keep battle advancing without stalling opponent
    const throttled = globalThis.document?.hidden || (rafHandle && t - lastRafAt > 65);
    if (throttled && !this.away) s.advance(dt, []);
    else if (t - s.idle > 100) s.pulse();
    const l = s.logs[this.me];
    // before the session forgets it. Nothing after the end interests anybody
    while (this.mine.length <= l.to && !(this.end && this.mine.length >= this.end)) this.mine.push(pressed(l.at(this.mine.length)));
    this.feed();
    if (!this.busy && t - this.at > (this.left || this.end || this.caught ? 400 : this.slow ? HASTE : EVERY)) this.report();
  }
  /** nothing gets through between us two, one way or the other: then the server is the only way there is */
  get slow() {
    return performance.now() - this.fresh > 400 || this.mine.length - this.session.net.ack > 40;
  }
  /** what we know of the other one from the server */
  feed() {
    if (!this.session.over) this.session.told((t) => t < this.theirs.length && input(this.theirs[t]));
  }
  /** our copy of what they have pressed, and the server's */
  compare(runs) {
    for (const r of Array.isArray(runs) ? runs : [])
      readRun(r, (t, i) => {
        if (t !== this.got || this.caught) return;
        const v = pressed(i);
        if (t < this.theirs.length && this.theirs[t] !== v) return this.lie(t);
        this.theirs[t] = v;
        this.got++;
      }, CUT + 1); // prettier-ignore
    while (this.proofs.length && this.proofs[0].to < this.got) this.proofs.shift();
  }
  parcel() {
    const runs = [],
      n = this.mine.length;
    for (let f = this.had; f < n && runs.length < PIECES; f += CUT) runs.push(packRun((t) => input(this.mine[t]), f, Math.min(n, f + CUT) - 1));
    let left = SIZE - 400 - runs.join().length;
    const proof = [],
      add = (a) => {
        const p = toText(a);
        if ((left -= p.length + 3) > 0) proof.push(p);
      };
    if (this.caught) this.caught.forEach(add);
    else if (this.has < this.theirs.length && (this.end || this.left || this.theirs.length - this.has > SLOW))
      for (const p of this.proofs) if (p.to >= this.has && proof.length < 90 && left > 0) add(p.a);
    return { runs, got: this.got, ...(proof.length && { proof }), ...(this.end ? { end: this.end, ...(this.nod && { nod: toText(this.nod) }) } : this.left && { quit: true }) };
  }
  async report() {
    this.busy = true;
    this.at = performance.now();
    try {
      const a = await this.post(this.parcel()),
        more = a.have > this.had || a.theirs > this.has;
      this.heard = performance.now();
      this.had = a.have;
      this.has = a.theirs;
      this.quiet = a.quiet;
      this.silent = a.silent;
      if (a.over) this.finish(a.over);
      else {
        const was = this.got;
        this.compare(a.runs);
        this.feed();
        // there is more, one way or the other
        if ((this.end && (more || this.got > was)) || (this.got < a.theirs && this.got > was)) this.at = -1e9;
      }
    } catch (e) {
      // the server has forgotten the battle, or is gone for good: then nobody can say who has won
      if (e.status === 404 || performance.now() - this.heard > LOST) this.finish({ how: 'none', why: 'server' });
    }
    this.busy = false;
  }
  quit() {
    if (this.over || this.left) return;
    // the end is known already: it only has to be heard of
    if (!this.end) this.left = true;
    this.away = true;
    this.at = -1e9;
    this.tick();
  }
  finish(o) {
    if (this.over) return;
    const i = this.me,
      two = (l) => (Array.isArray(l) ? l[i] : 0);
    this.over = { how: o.how, why: o.why || '', win: o.winner === i, was: two(o.was), now: two(o.now), from: two(o.from), to: two(o.to), d: two(o.now) - two(o.was) }; // prettier-ignore
    if (playing === this) {
      playing = null;
      stopClock();
    }
    this.line.end();
    this.onover?.(this.over);
    if (is.duel === this) be({ state: 'over', league: this.league, duel: this, result: this.over, foe: is.foe, you: is.you });
  }
}
