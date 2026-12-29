// Ranked play, as this page knows it: looking for somebody, the battle with them, and what it has done to both ratings. Nothing is drawn here:
// ranked.js shows it. The other half is ladder.mjs, on the server. It decides who meets whom and who has won. This page never says so to anybody.
//
//   await standings()        what the server answers to `ranked`, or null when there is no such server just now. lastSeen(): the same from last time
//   await profile()          our own battles, the seasons that are over and what they have brought, or null. lastProfile(): the same from last time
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
//     over                   duel, result { how: won left none, why, win, was, now, from, to, d }, foe, league
//   done()                   the result has been seen: idle again
//
// Only one page of a browser at a time looks for a battle or is in one: the server sends the others away.
import { Battle } from '../sim/battle.js';
import { checkSeat, specOf } from '../parts/catalogue.js';
import { TO_WIN, ARENAS } from '../words.js';
import { hasRooms, post } from '../../net/transport.js';
import { BattleSession } from './session.js';
import { between } from './connect.js';
import { packRun } from './wire.js';
import { print } from './print.js';
export const LEAGUES = ['even', 'full'];
const KEY = 'lil-rippers-ranked', // the secret that proves who we are. Not in the save: that one can be erased, and copied
  SEEN = 'lil-rippers-ranked-seen',
  MINE = 'lil-rippers-ranked-me',
  EVERY = 900, // ms between two parcels for the server
  CUT = 200, // ticks in one piece, at most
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
// ---------- the standings ----------
/** what we saw last, for when the server is off: { at, ...}. Old, and shown as old */
export function lastSeen() {
  try {
    const o = JSON.parse(store.get(SEEN));
    return o?.leagues?.even && o.leagues.full && o.season ? o : null;
  } catch {
    return null;
  }
}
export async function standings() {
  const s = await hasRooms().catch(() => false);
  if (!s?.ranked) return null;
  const o = await post('ranked', { key: key() }, AbortSignal.timeout(8000)).catch(() => null);
  if (!o?.leagues) return null;
  o.ends = performance.now() + o.season.left;
  store.set(SEEN, JSON.stringify({ ...o, at: Date.now() }));
  return o;
}
// ---------- our own ----------
export const known = () => !!store.get(KEY);
const whole = (o) => LEAGUES.every((l) => Array.isArray(o?.leagues?.[l]?.past) && Array.isArray(o.leagues[l].battles)) && Array.isArray(o.looks);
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
  if (!s?.ranked) return idle('server');
  let v = 0,
    miss = 0;
  while (mine()) {
    let a;
    try {
      a = await ask({ league, n: q.n, v, ...(v ? {} : { seat, print: print() }) }, q.stop.signal);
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
      const duel = new Duel(a, is.foe || a.foe);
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
/** a clock that also runs while nobody looks at this tab */
let beat = null,
  playing = null;
function clock() {
  if (beat || typeof Worker !== 'function') return;
  beat = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' }))); // prettier-ignore
  beat.onmessage = () => playing?.tick();
}
/**
 * One ranked battle. session: for the battle screen. What we press goes to the other one, and to the server as well, which plays it again at the end.
 * What the other one has pressed can come from there too, should the way between us two be gone: then it is slow, and it goes on.
 */
export class Duel {
  constructor(a, foe, o = {}) {
    this.seats = a.seats.map(checkSeat);
    if (this.seats.some((s) => !s)) throw new Error('no Lil Ripper');
    Object.assign(this, { id: a.m, me: a.i, league: a.league, foe, over: null, quiet: 0, silent: 20000, out: [], cut: 0, at: -1e9, end: null, left: false, heard: performance.now() });
    this.post = o.post || ((b) => post('moves', { key: key(), m: this.id, ...b }, AbortSignal.timeout(9000)));
    this.arena = ARENAS[a.seed % ARENAS.length];
    const line = (this.line = (o.between || between)(a.wire, () => this.calm())),
      far = 1 - this.me,
      s = (this.session = new BattleSession({
        id: a.n,
        // the same as in replay.mjs
        make: () => new Battle({ seed: a.seed, arena: this.arena, specs: this.seats.map((q) => specOf(q.ripper, { person: q.person, cord: q.cord, fair: a.league === 'even' })), rules: { toWin: TO_WIN } }), // prettier-ignore
        kinds: this.me ? ['far', 'me'] : ['me', 'far'],
        boss: this.me === 0,
        send: (b) => line.send(b),
        tell: (q) => line.tell({ t: 's', q }),
        ask: () => line.tell({ t: 's', q: { t: 'look', seat: this.me } }),
      }));
    line.onpacket = (b) => s.packet(b);
    line.onmessage = (m) => m.t === 's' && m.q && typeof m.q === 'object' && s.message(m.q.t === 'look' ? { t: 'look', seat: m.q.seat === far ? far : -1 } : m.q, far); // prettier-ignore
    s.on((e) => {
      if (e.type !== 'end' || !e.agreed) return;
      this.end = { winner: s.winner, tick: s.checks.at(-1).tick, hash: s.checks.at(-1).hash };
      this.at = -1e9;
    });
    this.was = performance.now();
    if (!o.post) (playing = this), clock();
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
    // the page is behind another one: it goes on, with nobody at the cord
    if (globalThis.document?.hidden && !this.away) s.advance(dt, []);
    else if (t - s.idle > 100) s.pulse();
    this.pack();
    if (!this.busy && t - this.at > (this.left || this.end ? 400 : EVERY)) this.report();
  }
  /** what we have pressed, in pieces, before the session forgets it */
  pack() {
    const l = this.session.logs[this.me];
    while (this.cut <= l.to) {
      const to = Math.min(l.to, this.cut + CUT - 1);
      // not every single tick by itself
      if (to - this.cut < 20 && !this.end && !this.left) return;
      this.out.push({ from: this.cut, to, run: packRun(l.at, this.cut, to) });
      this.cut = to + 1;
      // nothing after the end interests anybody
      if (this.end && this.cut > this.end.tick) return;
    }
  }
  async report() {
    this.busy = true;
    this.at = performance.now();
    const s = this.session,
      runs = this.out.slice(0, 8);
    try {
      const a = await this.post({ runs, got: s.logs[1 - this.me].to + 1, ...(this.end && { end: this.end }), ...(this.left && !this.end && { quit: true }) }); // prettier-ignore
      this.heard = performance.now();
      while (this.out.length && this.out[0].to < a.have) this.out.shift();
      this.quiet = a.quiet;
      this.silent = a.silent;
      if (!s.over) for (const r of a.runs || []) if (r && typeof r.run === 'string') s.told(r.run);
      if (a.over) this.finish(a.over);
      else if (this.end && this.out.length) this.at = -1e9; // there is more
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
    if (playing === this) playing = null;
    this.line.end();
    this.onover?.(this.over);
    if (is.duel === this) be({ state: 'over', league: this.league, duel: this, result: this.over, foe: is.foe, you: is.you });
  }
}
