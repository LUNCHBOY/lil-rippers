// Ranked play: who is looking for a battle, who battles whom, who has won, and where everybody stands. Two ways to play that know nothing of each other
// (`league` in this file and in what is sent):
//   even   both Lil Rippers are brought to the same strength, as in a cup          full   both are as strong as they really are
//
//   const L = ladder({ dir, pair, verify, knows })
//     dir            where the standings are kept: state.json, seasons/<n>.json (every season that is over), matches.log (a line for each battle)
//     pair() -> [seat, seat]    a table for two in rooms.mjs
//     verify(job) -> Promise    plays the battle again (replay.mjs). null: it cannot, the players' game is not known here
//     knows(print, seat) -> Promise    may somebody with this game and this Lil Ripper battle at all: 'ok', 'version', 'seat', 'server'
//     days, from     how long a season is, and when the first one began. See SEASON
//   L.does           what rooms.mjs answers under /net/: ranked, profile, seek, unseek, moves
//
// Where somebody stands is their points, `p`: a hundred for each step of TIERS (Clay, Wood, ..), and from TOP on they are a Riplord. Only Riplords have a
// numbered place. How good somebody is, `r`, decides whom they meet and how many points a battle is worth (step, below). It stays from season to season,
// no page is ever told it, and a new season begins one step lower.
//
// Who somebody is: their browser has thrown dice for a long secret once and says it each time. Only a fingerprint of it is kept, and that is their
// name here. Who has the secret has the points, and nobody else can use it.
//
// Who has won, nobody is asked. The battle is played again here from what both have pressed, and that alone decides. What a page says about the end is
// only a reason to look. So that nobody can tell the other player one thing and this server another:
//   - a page signs every packet for the other one, with a key made for this battle, and plays with nothing that is not signed (press.mjs)
//   - what somebody has pressed is taken from either of the two, from the other one with that signature. Keeping something to oneself helps nobody
//   - once something is known here, it stays. Whoever has pressed two different things in the same tick has lost ('lied')
//   - before anybody is told that they have lost, they have had the time to look at what is here, and to object with a signature
// Whoever leaves, is not heard of for SILENT, or keeps the other one waiting for too long, has lost. If the battle was already decided by then, that
// counts instead. What cannot be played again does not count. When the server stops in the middle, nobody's points change.
import { createHash, randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { keyOf, packRun, readRun, signed } from './press.mjs';
import { openDb } from './server/db.mjs';
import { isOffensiveName } from './game/js/cast/names.js';
/** THE ONE SETTING: days in a season. from: when the first one began, in the time of this computer. All later ones follow without a gap */
export const SEASON = { days: 7, from: '2026-12-28T00:00:00' };
export const LEAGUES = ['even', 'full'],
  START = 1000, // how good somebody is taken to be who is new
  TIERS = 6, // the page has their names (TIERS in game/js/rip/words.js)
  STEP = 100, // points for each
  TOP = (TIERS - 1) * STEP; // from here on: Riplord
const SWING = 32, // at most so much changes hands in one battle
  ASK = 15000, // to say yes to somebody who was found
  SILENT = 20000, // so long somebody may be gone in a battle
  PACE = 24 / 1000, // ticks a millisecond, of 60 / 1000. Whoever could go on and is slower than that keeps the other one waiting
  BEHIND = 720, // so many ticks of that, half a minute of standing still, and they have left
  AHEAD = 8, // so far a page goes on without knowing what the other one presses (BattleSession in game/js/rip/net/session.js: three more)
  NEVER = 60000, // the two have not found a way to each other
  ANSWER = 2000, // after so long somebody has had the chance to ask for what the other one has pressed
  OBJECT = 12000, // whoever has lost and is not there any more
  TRIES = 5, // to play a battle again
  SAY = 4, // so often the one who has lost has asked us since we know, and has not objected
  POLL = 5000,
  GONE = 9000, // somebody who looks for a battle and does not ask any more
  KEPT = 600000, // a battle that is over can still be asked about
  ROWS = 50, // Riplords everybody can see
  PIECE = 200, // ticks we put into one piece
  SHOWN = 40, // battles of somebody that their profile shows, in each league. matches.log has all of them
  WEEKS = 104, // seasons in it
  TICKS = 60 * 60 * 20;
/** What the end of a season brings, for the eye alone: [which step somebody has to have reached in it, kind of look, its id]. Falling back later takes
 *  nothing away.
 *  The page has the same list (PRIZES in game/js/rip/words.js), the test compares them */
export const PRIZES = {
  even: [[5, 'topper', 'goldcup'], [3, 'trail', 'confetti'], [0, 'sticker', 'balance']],
  full: [[5, 'topper', 'stormcloud'], [3, 'trail', 'lightning'], [0, 'sticker', 'dumbbell']],
}; // prettier-ignore
/** so many battles in that league and season, or there is nothing */
export const FIGHTS = 3;
export const tierOf = (p) => Math.min(TIERS - 1, Math.floor(p / STEP));
export const prizesFor = (league, p) =>
  p.w + p.l < FIGHTS ? [] : PRIZES[league].filter(([least]) => tierOf(p.best) >= least).map(([, slot, id]) => slot + '.' + id);
const err = (status, error) => Object.assign(new Error(error), { status }),
  int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
  obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** the chance of a against b */
export const chance = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
export const swing = (winner, loser) => Math.max(1, Math.round(SWING * (1 - chance(winner, loser))));
/** What a battle does to somebody's points. r: how good they are, foe: the other one. Whoever is better than where they stand goes up fast and falls
 *  slowly, and the other way round, so that everybody comes to where they belong. At worst one falls to the bottom of a step first. From there a loss
 *  leads into the one below, not far from its end */
export function step(p, won, r, foe) {
  const e = chance(r, foe),
    due = Math.max(-10, Math.min(10, (r - (700 + 1.6 * Math.min(p, TOP + 200))) / 40)),
    floor = Math.min(TOP, Math.floor(p / STEP) * STEP);
  if (won) return p + Math.max(4, Math.min(30, Math.round(30 * (1 - e) + due)));
  if (p === floor) return Math.max(0, floor - STEP / 4);
  return Math.max(floor, p - Math.max(2, Math.min(26, Math.round(22 * e - due))));
}
/** where somebody begins a new season who had p at the end of their last one: a step lower */
export const begins = (p) => Math.max(0, Math.min(p, TOP) - STEP);
/** so far apart two may be in how good they are for somebody who has looked for `ms`. After 45 seconds anybody will do */
export const reach = (ms) => (ms >= 45000 ? Infinity : 100 + ms / 100);
/** whole days go by the calendar, so that a season begins at the same time of day in summer and winter */
const later = (t, days) => {
  if (!Number.isInteger(days)) return t + days * 864e5;
  const d = new Date(t);
  d.setDate(d.getDate() + days);
  return +d;
};
const words = (s, most) => String(s ?? '').replace(/[^\p{L}\p{N} .,'’!?&+-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, most); // prettier-ignore
/** how somebody is shown. What it means is checked by every page that shows it, as with everything that comes from outside */
const seatOf = (o) => {
  if (!obj(o) || !obj(o.ripper) || JSON.stringify(o).length > 3000) throw err(400, 'That is no Lil Ripper.');
  return { person: String(o.person || 'p01').slice(0, 600), name: words(o.name, 16) || 'Somebody', ripper: o.ripper, cord: String(o.cord || 'string').slice(0, 24) }; // prettier-ignore
};
export function ladder(o) {
  const L = { days: SEASON.days, from: SEASON.from, now: Date.now, log: console.log, ask: ASK, silent: SILENT, verify: async () => null, knows: async () => 'ok', validateSeat: null, onMatchVerified: null, db: null, ...o },
    now = () => L.now(),
    file = path.join(L.dir, 'state.json'),
    blank = () => Object.fromEntries(LEAGUES.map((l) => [l, {}]));
  if (!(L.days > 0)) throw new Error('A season needs a length in days');
  // ---------- what is kept (SQLite WAL primary + legacy JSON mirror/migration) ----------
  fs.mkdirSync(path.join(L.dir, 'seasons'), { recursive: true });
  const ownsDb = !L.db;
  const db = L.db || openDb(L.dbPath || path.join(L.dir, 'rip.db'));
  const read = (f) => {
    try {
      const s = JSON.parse(fs.readFileSync(f, 'utf8'));
      return s.v === 1 && int(s.season?.n, 1, 1e6) && s.season.end > s.season.start && LEAGUES.every((l) => obj(s.leagues?.[l])) ? s : null;
    } catch {
      return null;
    }
  };
  let legacyState = read(file);
  if (!legacyState && fs.existsSync(file)) {
    // never begin anew over something that was there
    const aside = file + '.broken-' + now();
    fs.renameSync(file, aside);
    legacyState = read(file + '.before');
    L.log('ranked: the standings could not be read. They are now in', aside, legacyState ? '- going on with the ones before' : '');
    if (!legacyState && db.isEmpty()) throw new Error('The standings are damaged, and so is the copy. Look into ' + L.dir);
  }
  if (db.isEmpty()) {
    db.migrateLegacy(L.dir, { readState: () => legacyState, prizesFor, log: L.log });
  }
  const loadFromDb = () => {
    const season = db.getMeta('season');
    if (!season || !int(season.n, 1, 1e6) || !(season.end > season.start)) return null;
    const leagues = Object.fromEntries(LEAGUES.map((l) => [l, db.loadLeagueMap(season.n, l)]));
    const last = db.getMeta('last', null);
    const rest = db.getMeta('ladder_rest', null);
    return { v: 1, season, leagues, last, rest: rest || blank() };
  };
  let S = loadFromDb() || legacyState || { v: 1, season: { n: 1, start: +new Date(L.from), end: later(+new Date(L.from), L.days) }, leagues: blank(), last: null };
  S.rest ||= blank(); // who has played in an earlier season: id -> { r, p } from the last one they were in
  /** written whole, next to the old one, then put in its place: a computer that goes off in the middle leaves one of the two */
  const write = (to, o, before) => {
    const tmp = to + '.new',
      f = fs.openSync(tmp, 'w');
    try {
      fs.writeSync(f, JSON.stringify(o));
      fs.fsyncSync(f);
    } finally {
      fs.closeSync(f);
    }
    if (before && fs.existsSync(to)) fs.copyFileSync(to, to + '.before');
    fs.renameSync(tmp, to);
  };
  const syncDb = () => {
    db.tx(() => {
      db.setMeta('season', S.season);
      db.setMeta('last', S.last || null);
      db.setMeta('ladder_rest', S.rest || blank());
      db.saveSeason(S.season, null);
      for (const l of LEAGUES) {
        for (const [id, entry] of Object.entries(S.leagues[l])) {
          db.saveRating(S.season.n, l, id, entry);
        }
      }
    });
  };
  const keep = () => {
    syncDb();
    write(file, S, true);
  };
  const order = (a, b) => (b[1].p || 0) - (a[1].p || 0) || b[1].w - a[1].w || a[1].l - b[1].l || a[1].at - b[1].at,
    table = (league, of = S.leagues) => Object.entries(of[league]).sort(order);
  // ---------- what somebody has done so far: from seasons/ and matches.log, read once at the start and carried on from there ----------
  /** points, and for a Riplord the place */
  const stands = (p, i) => ({ p: p.p || 0, place: p.p >= TOP ? i + 1 : 0 }),
    lives = new Map(), // id -> { even: { top, past: [season ..], list: [battle ..] }, full }
    blankLife = () => Object.fromEntries(LEAGUES.map((l) => [l, { top: 0, past: [], list: [] }])),
    life = (id) => {
      if (!lives.has(id)) lives.set(id, blankLife());
      return lives.get(id);
    };
  /** a season that is over, as its file has it. What it brought was written down at its end, so a new list of prizes takes nothing away */
  function ended({ n, start, end, leagues }) {
    for (const l of LEAGUES)
      (leagues[l] || []).forEach((p, i) => {
        const q = life(p.id)[l];
        q.past.push({ n, start, end, ...stands(p, i), best: p.best || 0, w: p.w, l: p.l, prizes: p.prizes || prizesFor(l, { best: 0, ...p }) });
        q.top = Math.max(q.top, p.best || 0);
      });
  }
  /** a line of matches.log */
  function fought(e) {
    if (!LEAGUES.includes(e.league) || !Array.isArray(e.players)) return;
    for (const [i, id] of e.players.entries()) {
      const q = life(id)[e.league],
        far = 1 - i;
      q.list.push({ at: +new Date(e.at), season: e.season, how: e.how, why: e.why || '', win: e.winner === id, was: e.was?.[i] ?? 0, now: e.now?.[i] ?? 0,
        foe: { id: e.players[far], name: e.names?.[far] || 'Somebody', ...e.who?.[far] }, mine: e.who?.[i]?.ripper?.name || '' }); // prettier-ignore
      if (q.list.length > SHOWN) q.list.shift();
      if (e.now) q.top = Math.max(q.top, e.now[i]);
    }
  }
  function remember() {
    const sr = db.loadAllSeasonResults();
    const bySeason = new Map();
    for (const r of sr) {
      let s = bySeason.get(r.n);
      if (!s) bySeason.set(r.n, (s = { n: r.n, start: r.start, end: r.end, leagues: Object.fromEntries(LEAGUES.map((l) => [l, []])) }));
      (s.leagues[r.league] ||= []).push({ id: r.id, r: r.r, p: r.p || 0, best: r.best || 0, w: r.w, l: r.l, prizes: r.prizes });
    }
    for (const s of [...bySeason.values()].sort((a, b) => a.n - b.n)) ended(s);
    for (const m of db.loadAllMatches()) fought(m);
  }
  /** is the season over? Then everybody's place in it is put away, and a new one begins with everybody a step lower. Also when nobody was here that day */
  function roll() {
    const t = now();
    if (t < S.season.end) return;
    const was = structuredClone(S),
      old = S.season;
    let done = null;
    if (LEAGUES.some((l) => Object.keys(S.leagues[l]).length)) {
      // before the new season is written: if the computer goes off in between, the same is done once more, with the same result
      const all = Object.fromEntries(LEAGUES.map((l) => [l, table(l).map(([id, p]) => ({ id, ...p, prizes: prizesFor(l, p) }))]));
      done = { ...old, leagues: all };
      db.tx(() => {
        db.saveSeason(old, t);
        for (const l of LEAGUES) {
          all[l].forEach((row, i) => {
            db.saveSeasonResult(old.n, l, { ...row, place: i + 1, count: all[l].length, start: old.start, end: old.end });
          });
        }
      });
      write(path.join(L.dir, 'seasons', old.n + '.json'), done);
      S.last = { ...old, leagues: Object.fromEntries(LEAGUES.map((l) => [l, S.leagues[l]])) };
      for (const l of LEAGUES) for (const [id, { r, p }] of Object.entries(S.leagues[l])) S.rest[l][id] = { r, p };
    }
    S.leagues = blank();
    while (t >= S.season.end) S.season = { n: S.season.n + 1, start: S.season.end, end: later(S.season.end, L.days) };
    try {
      keep();
    } catch (e) {
      S = was;
      throw e;
    }
    if (done && ready) ended(done);
    L.log(`ranked: season ${old.n} is over, season ${S.season.n} has begun`);
  }
  // ---------- who ----------
  const self = (b) => {
      if (typeof b.key !== 'string' || !/^[\w-]{20,64}$/.test(b.key)) throw err(400, 'Who are you?');
      return createHash('sha256').update('lil-rippers ' + b.key).digest('base64url').slice(0, 12); // prettier-ignore
    },
    inLeague = (b) => {
      if (!LEAGUES.includes(b.league)) throw err(400, 'No such league.');
      return b.league;
    },
    /** r: how good. p: points. best: the most points this season. Whoever has not battled in it yet is where they will begin */
    of = (league, id) => {
      const is = S.leagues[league][id];
      if (is) return { r: is.r, p: is.p || 0, best: is.best || 0, w: is.w, l: is.l };
      const was = S.rest[league][id],
        p = was ? begins(was.p || 0) : 0;
      return { r: was?.r ?? START, p, best: p, w: 0, l: 0 };
    },
    /** 0: not a Riplord */
    placeOf = (league, id, all) => {
      const p = (all || S.leagues)[league][id];
      return p?.p >= TOP ? table(league, all).findIndex(([q]) => q === id) + 1 : 0;
    },
    steamOf = (id) => {
      const sid = db.getAccount?.(id)?.steam_id;
      return typeof sid === 'string' && sid ? sid : '';
    },
    row = ([id, p], i) => {
      const steamId = steamOf(id);
      return { id, ...stands(p, i), w: p.w, l: p.l, name: p.name, person: p.person, ripper: p.ripper, ...(steamId && { steamId }) };
    },
    open = (league, id) => {
      const { r, ...p } = of(league, id);
      return { ...p, place: placeOf(league, id) };
    },
    short = (id, league, seat) => ({ id, name: seat.name, person: seat.person, ripper: seat.ripper, ...open(league, id) });
  /** the Riplords, and where we are ourselves, Riplord or not. In a season that is over: only if we were in it */
  const board = (all, league, id) => {
    const l = table(league, all),
      top = l.findIndex(([, p]) => !(p.p >= TOP)),
      count = top < 0 ? l.length : top,
      at = id ? l.findIndex(([q]) => q === id) : -1;
    return { rows: l.slice(0, Math.min(ROWS, count)).map(row), count, you: at >= 0 ? { ...row(l[at], at), best: l[at][1].best || 0 } : id && all === S.leagues ? { id, ...open(league, id) } : null };
  };
  // ---------- looking for somebody ----------
  const seekers = new Map(), // who -> { id, league, n, seat, print, t0, seen, polls, wake, m, i, v, out }
    battles = new Map();
  let count = 0;
  const wake = (t) => {
      t.v++;
      t.wake?.();
    },
    drop = (t) => {
      if (seekers.get(t.id) === t) seekers.delete(t.id);
      t.wake?.();
    },
    free = (league) => [...seekers.values()].filter((t) => t.league === league && !t.m && !t.out);
  function match() {
    const t = now();
    for (const league of LEAGUES) {
      const l = free(league).sort((a, b) => a.t0 - b.t0);
      while (l.length > 1) {
        // whoever has waited longest first, with whoever is nearest
        const a = l.shift(),
          can = l.filter((b) => b.print === a.print)
            .map((b) => ({ b, d: Math.abs(of(league, a.id).r - of(league, b.id).r) }))
            .filter(({ b, d }) => d <= Math.max(reach(t - a.t0), reach(t - b.t0)))
            .sort((p, q) => p.d - q.d); // prettier-ignore
        if (!can.length) continue;
        const { b } = can[0];
        l.splice(l.indexOf(b), 1);
        const m = { id: 'b' + ++count + randomInt(1e9).toString(36), league, print: a.print, t: [a, b], ids: [a.id, b.id], yes: [false, false], until: t + L.ask, state: 'ask' }; // prettier-ignore
        for (const [i, q] of m.t.entries()) (q.m = m), (q.i = i), wake(q);
      }
    }
  }
  /** nobody, or only one of them, has said yes */
  function parted(m, why) {
    m.state = 'off';
    for (const [i, t] of m.t.entries()) {
      t.m = null;
      if (m.yes[i]) wake(t); // goes on looking, and has waited as long as before
      else (t.out = why === 'no' && t === m.no ? 'no' : why === 'late' ? 'late' : ''), wake(t);
    }
  }
  function begin(m) {
    let seats;
    try {
      seats = L.pair();
    } catch (e) {
      L.log('ranked: no table for two:', e.message);
      for (const t of m.t) (t.m = null), (t.out = 'busy'), wake(t);
      return;
    }
    const t = now();
    Object.assign(m, { state: 'on', n: 1 + (count % 65000), seed: randomInt(1, 2 ** 31 - 1), born: t, wire: seats,
      seats: m.t.map((q) => q.seat), keys: m.t.map((q) => q.key), seen: null, last: t,
      // log: what they have pressed, a number for each tick. got: so much of the other one's log they have looked at. lag: ticks they are behind.
      // given: so much of the other one's log they can have. known: [when, how much of it there was]
      side: m.t.map(() => ({ heard: t, log: [], got: 0, end: 0, no: 0, lag: 0, asked: 0, given: 0, known: [], wrong: 0 })) }); // prettier-ignore
    battles.set(m.id, m);
    for (const q of m.t) wake(q);
  }
  /** what somebody who looks for a battle gets to know */
  function view(t) {
    const { m, i, league } = t,
      base = { v: t.v, league, others: Math.max(0, free(league).length - (m || t.out ? 0 : 1)), waited: now() - t.t0 };
    if (t.out) return { ...base, state: 'out', why: t.out };
    if (!m) {
      // two who cannot find each other because one of them has an old page
      const older = free(league).some((q) => q !== t && q.print !== t.print);
      return { ...base, state: 'seek', older };
    }
    const foe = m.t[1 - i],
      both = { ...base, foe: short(foe.id, league, foe.seat), you: short(t.id, league, t.seat) };
    if (m.state === 'ask') return { ...both, state: 'found', left: Math.max(0, m.until - now()), yes: m.yes[i], theirs: m.yes[1 - i] };
    return { ...both, state: 'play', m: m.id, i, n: m.n, seed: m.seed, seats: m.seats, keys: m.t.map((q) => q.pub), wire: m.wire[i] };
  }
  // ---------- the battle ----------
  const over = (m, how, why = '') => {
    m.state = 'over';
    m.done = now();
    m.over = { how, why, winner: -1 };
    // what was pressed is of no use any more
    for (const s of m.side) s.log = [];
    for (const t of m.t) if (seekers.get(t.id) === t) seekers.delete(t.id);
    return m.over;
  };
  const note = (m, more) => {
    const e = { at: new Date(now()).toISOString(), m: m.id, season: S.season.n, league: m.league, players: m.ids, names: m.seats.map((s) => s.name), who: m.seats.map(({ person, ripper }) => ({ person, ripper })), ...more }; // prettier-ignore
    fought(e);
    try {
      db.recordMatch({ ...e, mode: 'ranked' });
    } catch (err) {
      L.log('ranked: db.recordMatch:', err.message);
    }
    try {
      fs.appendFileSync(path.join(L.dir, 'matches.log'), JSON.stringify(e) + '\n');
    } catch (err) {
      L.log('ranked: matches.log:', err.message);
    }
  };
  function none(m, why) {
    over(m, 'none', why);
    note(m, { how: 'none', why });
  }
  /** somebody has won, and both move, on the disk first. If that does not work, nothing has changed */
  function settle(m, w, how) {
    try {
      roll();
    } catch (e) {
      L.log('ranked: the new season could not be written:', e.message);
      return none(m, 'disk');
    }
    const [a, b] = [m.ids[w], m.ids[1 - w]],
      P = S.leagues[m.league],
      old = [P[a], P[b]],
      had = m.ids.map((id) => of(m.league, id)),
      rate = had.map((q) => q.r),
      was = had.map((q) => q.p),
      from = m.ids.map((id) => placeOf(m.league, id)),
      d = swing(rate[w], rate[1 - w]),
      t = now();
    for (const [i, id] of m.ids.entries()) {
      const { name, person, ripper } = m.seats[i],
        p = had[i],
        won = i === w,
        to = step(p.p, won, p.r, rate[1 - i]);
      P[id] = { r: Math.max(0, p.r + (won ? d : -d)), p: to, best: Math.max(p.best, to), w: p.w + (won ? 1 : 0), l: p.l + (won ? 0 : 1), at: t, name, person, ripper };
    }
    try {
      keep();
    } catch (e) {
      for (const [k, id] of [a, b].entries()) old[k] ? (P[id] = old[k]) : delete P[id];
      L.log('ranked: a result could not be written:', e.message);
      return none(m, 'disk');
    }
    Object.assign(over(m, how), { winner: w, was, now: m.ids.map((id) => P[id].p), from, to: m.ids.map((id) => placeOf(m.league, id)), season: S.season.n }); // prettier-ignore
    note(m, { how, winner: a, was, now: m.over.now, rate: m.ids.map((id) => P[id].r), checked: how === 'won' });
    if (L.onMatchVerified && how === 'won') {
      for (const [i, id] of m.ids.entries()) {
        try {
          L.onMatchVerified(id, { league: m.league, core: m.seats[i]?.ripper?.core || '', bondGain: i === w ? 6 : 2, now: t });
        } catch {}
      }
    }
  }
  /** what seat i has pressed, from whoever it comes. false: it is something else than what is here already */
  function take(m, i, { from, at }) {
    const s = m.side[i],
      was = s.log.length;
    if (from > was) return true; // something before it is missing: it comes again
    for (const [k, v] of at.entries()) {
      const t = from + k;
      if (t < s.log.length) {
        if (s.log[t] !== v) return false;
      } else if (t < TICKS) s.log.push(v);
    }
    s.lag = Math.max(0, s.lag - (s.log.length - was));
    return true;
  }
  /** play it again. If it has come to its end, that decides, whatever the reason was to look. Else: what then */
  async function decide(m, then) {
    if (m.side.some((s) => !s.log.length)) return then();
    m.state = 'check';
    const job = { print: m.print, league: m.league, seats: m.seats, seed: m.seed, runs: m.side.map(({ log }) => {
      const l = [];
      for (let t = 0; t < log.length; t += PIECE) l.push(packRun(log, t, Math.min(log.length, t + PIECE) - 1));
      return l;
    }) }; // prettier-ignore
    let seen = null;
    // a computer that is busy for a while must not take a victory from anybody
    for (let n = 0; n < TRIES && !seen; n++)
      try {
        if (n) await new Promise((ok) => setTimeout(ok, 1000 * n));
        seen = await L.verify(job);
        break;
      } catch (e) {
        L.log('ranked: could not play it again:', e.message);
      }
    if (m.state !== 'check') return;
    m.state = 'on';
    m.last = now();
    if (!seen || (seen.broken && seen.broken !== 'no end')) return none(m, 'unchecked');
    if (seen.broken) return then();
    m.seen = seen;
    m.known = now();
    judge(m);
  }
  function judge(m) {
    if (m.state !== 'on') return;
    const t = now(),
      dt = Math.min(2000, t - m.last), // this computer may have slept
      [a, b] = m.side,
      gone = m.side.map((s) => t - s.heard > L.silent);
    m.last = t;
    if (m.seen) {
      // the one who has lost may still say: that is not what I was sent
      const w = m.seen.winner,
        s = m.side[1 - w];
      if (s.got >= m.seen.tick || s.asked >= SAY || s.nod || t - Math.max(m.known, s.heard) > OBJECT) settle(m, w, 'won');
      return;
    }
    const least = Math.min(a.log.length, b.log.length),
      told = m.side.filter((s) => s.end && least >= s.end);
    if (told.length)
      return void decide(m, () => {
        // it goes on, then. Their page is wrong, or it lies
        for (const s of told) (s.no = s.end), (s.end = 0);
        L.log('ranked:', m.id, 'has not come to an end where a page says so');
      });
    if (gone[0] && gone[1]) return void decide(m, () => none(m, 'gone'));
    if (gone[0] || gone[1]) return void decide(m, () => settle(m, gone[0] ? 1 : 0, 'left'));
    if (!least) return t - m.born > NEVER ? none(m, 'far') : undefined;
    // each of them gets what the other one has pressed from here too, so whoever could go on and does not is the one who holds it up
    for (const [i, s] of m.side.entries()) {
      const n = m.side[1 - i].log.length;
      if (n > (s.known.at(-1)?.[1] ?? 0)) s.known.push([t, n]);
      while (s.known.length && t - s.known[0][0] > ANSWER) s.given = Math.max(s.given, s.known.shift()[1]);
      if (s.log.length < s.given + AHEAD) s.lag += dt * PACE;
    }
    if (Math.max(a.lag, b.lag) > BEHIND) return void decide(m, () => (Math.abs(a.lag - b.lag) < 60 ? none(m, 'stuck') : settle(m, a.lag > b.lag ? 1 : 0, 'left')));
  }
  const does = {
    /** the standings, for everybody. key: who asks, to find them in it */
    ranked(b) {
      roll();
      const id = b.key ? self(b) : '',
        one = (all) => Object.fromEntries(LEAGUES.map((l) => [l, board(all, l, id)])),
        { n, start, end } = S.season;
      const now_ = one(S.leagues);
      for (const l of LEAGUES) now_[l].seeking = free(l).filter((t) => t.id !== id).length;
      return {
        v: 2, // 1: a list of ratings
        season: { n, start, end, left: end - now(), days: L.days },
        id,
        leagues: now_,
        last: S.last && { n: S.last.n, start: S.last.start, end: S.last.end, leagues: one(S.last.leagues) },
      };
    },
    /** what somebody has done: their battles, the seasons that are over, and every look those have brought. It is worked out anew each time from what is
     *  kept, so nobody can miss a prize, however long they were away, and asking twice gives nothing twice: a look is had or not.
     *  key: our own. id: somebody else's, by what the standings call them. That is no secret, and nothing can be done with it but this. Of somebody
     *  else there is only what the page shows, and not that they cheated or why a battle did not count */
    profile(b) {
      roll();
      const theirs = b.id !== undefined;
      if (theirs && (typeof b.id !== 'string' || !lives.has(b.id))) throw err(404, 'Nobody by that name has played here.');
      const id = theirs ? b.id : self(b),
        q = lives.get(id) || blankLife(),
        looks = new Set(),
        leagues = {};
      for (const l of LEAGUES) {
        const { past, list, top } = q[l],
          p = S.leagues[l][id],
          all = [...past, ...(p ? [p] : [])],
          is = open(l, id);
        for (const s of past) for (const x of s.prizes) looks.add(x);
        leagues[l] = {
          now: is, // w + l 0: not one battle yet in this season
          top: Math.max(top, is.best),
          w: all.reduce((n, s) => n + s.w, 0),
          l: all.reduce((n, s) => n + s.l, 0),
          past: past.slice(-WEEKS).reverse(),
          battles: (theirs ? list.map(({ why, how, mine, ...e }) => ({ ...e, how: how === 'lied' ? 'won' : how })) : [...list]).reverse(),
        };
      }
      const steamId = steamOf(id);
      return { v: 2, id, ...(steamId && { steamId }), season: { ...S.season }, leagues, ...(!theirs && { looks: [...looks] }) };
    },
    /** look for a battle, and hear what has become of it. n: a number for this search. v: what they know already */
    async seek(b, who, gone) {
      const id = self(b),
        league = inLeague(b);
      if (!int(b.n, 1, 2 ** 31)) throw err(400, 'Which search?');
      let t = seekers.get(id);
      if (t?.m?.state === 'on' && t.n !== b.n) {
        // they are in a battle, on another page
        return { state: 'other' };
      }
      if (t && t.n !== b.n && b.v) return { state: 'other' };
      if (!t || t.n !== b.n) {
        if (b.v) return { state: 'out', why: 'late' }; // we have forgotten them: they were gone for too long, or the server is a new one
        if (typeof b.print !== 'string' || !/^[\w.-]{5,64}$/.test(b.print)) throw err(400, 'Which game?');
        const rawSeatName = typeof b.seat?.name === 'string' ? b.seat.name : '';
        const rawRipperName = typeof b.seat?.ripper?.name === 'string' ? b.seat.ripper.name : '';
        if (isOffensiveName(rawSeatName) || isOffensiveName(rawRipperName)) {
          try {
            db.audit('offensive_name', {
              accountId: id,
              ip: who?.name || null,
              severity: 'warn',
              details: { route: 'seek', field: isOffensiveName(rawSeatName) ? 'seat.name' : 'ripper.name' },
              now: now(),
            });
          } catch {}
          throw err(400, 'Pick another name.');
        }
        let seat = seatOf(b.seat);
        if (isOffensiveName(seat.name) || isOffensiveName(seat.ripper?.name)) {
          try {
            db.audit('offensive_name', {
              accountId: id,
              ip: who?.name || null,
              severity: 'warn',
              details: { route: 'seek', field: isOffensiveName(seat.name) ? 'seat.name' : 'ripper.name' },
              now: now(),
            });
          } catch {}
          throw err(400, 'Pick another name.');
        }
        const key = keyOf(b.pub);
        if (!key) return { state: 'out', why: 'version' }; // a page from before anything was signed
        // whoever comes with something no page can battle with would make the other one's page give up, and win
        const may = await L.knows(b.print, seat);
        if (may !== 'ok') return { state: 'out', why: may === 'server' ? 'server' : 'version' };
        // Full Power ranked anti-cheat: clamp loadout against verified SQLite progression ledger
        if (league === 'full' && L.validateSeat) {
          const checked = L.validateSeat(id, seat, { ip: who?.name || null, now: now() });
          if (!checked?.seat) return { state: 'out', why: 'version' };
          seat = checked.seat;
        }
        t = seekers.get(id);
        if (t?.n === b.n || t?.m?.state === 'on') return { state: 'other' };
        if (t?.m?.state === 'ask') (t.m.no = t), (t.m.yes[t.i] = false), parted(t.m, 'no');
        if (t) drop(t);
        if (seekers.size > 500) throw err(503, 'Too many people.');
        seekers.set(id, (t = { id, league, n: b.n, seat, key, pub: b.pub, print: b.print, t0: now(), seen: now(), polls: 0, wake: null, m: null, i: 0, v: 1, out: '' }));
        match();
      }
      if (b.yes !== undefined && t.m?.state === 'ask') {
        const { m } = t;
        if (b.yes === true) {
          m.yes[t.i] = true;
          if (m.yes[1 - t.i]) begin(m);
          else wake(m.t[1 - t.i]);
        } else (m.no = t), (m.yes[t.i] = false), (m.yes[1 - t.i] = true), parted(m, 'no');
      }
      t.wake?.();
      if (b.v === t.v) {
        t.polls++;
        await new Promise((ok) => {
          const end = setTimeout(ok, POLL);
          t.wake = () => (clearTimeout(end), ok());
          gone(t.wake);
        });
        t.polls--;
      }
      t.seen = now();
      if (seekers.get(id) !== t && !t.m && !t.out) return { state: 'other' };
      const out = view(t);
      if (t.out) drop(t);
      return out;
    },
    unseek(b) {
      const t = seekers.get(self(b));
      if (!t || t.n !== b.n) return {};
      if (t.m?.state === 'ask') (t.m.no = t), (t.m.yes[t.i] = false), (t.m.yes[1 - t.i] = true), parted(t.m, 'no');
      if (t.m?.state !== 'on') drop(t);
      return {};
    },
    /** during the battle, about once a second. runs: what they have pressed. proof: packets of the other one, signed, where we do not have all of it
     *  or something else. nod: the last packet of the other one. If it has the same end in it as we have, they have nothing to object. got: so much of our copy they have looked at. end: the tick in which it ended for them */
    moves(b) {
      const id = self(b),
        m = battles.get(b.m),
        i = m ? m.ids.indexOf(id) : -1;
      if (i < 0) throw err(404, 'There is no such battle.');
      const s = m.side[i],
        q = m.side[1 - i],
        t = now();
      s.heard = t;
      if (m.state === 'on') {
        const runs = (Array.isArray(b.runs) ? b.runs.slice(0, 12) : []).map(readRun);
        if (runs.some((r) => !r)) throw err(400, 'What was that?');
        const had = q.log.length,
          // a page only sends what it has checked itself. Whoever sends anything else some more times is not listened to any longer
          all = s.wrong < 40 && Array.isArray(b.proof) ? b.proof.slice(0, 90).map((p) => signed(p, m.keys[1 - i], m.n)) : [],
          proof = all.filter(Boolean);
        s.wrong += all.length - proof.length;
        // first what the other one has signed: who has lied is not who comes first
        if (!proof.every((r) => take(m, 1 - i, r))) settle(m, i, 'lied');
        else if (!runs.every((r) => take(m, i, r))) settle(m, 1 - i, 'lied');
        if (m.state === 'on') {
          if (q.log.length > had) q.heard = t; // they are there, only not for us
          if (m.seen) s.asked++;
          if (int(b.got, s.got + 1, q.log.length)) (s.got = b.got), (s.asked = 0);
          const nod = m.seen && !q.nod && b.nod && signed(b.nod, m.keys[1 - i], m.n);
          if (nod && nod.tick === m.seen.tick && nod.hash === m.seen.hash) q.nod = true;
          if (int(b.end, 1, TICKS) && b.end !== s.no && !m.seen) s.end = b.end;
          if (b.quit === true && !m.seen) decide(m, () => settle(m, 1 - i, 'left'));
          else judge(m);
        }
      }
      s.given = Math.max(s.given, int(b.got, 0, TICKS) ? Math.min(q.log.length, b.got + 8 * PIECE) : 0);
      const need = [];
      for (let f = int(b.got, 0, TICKS) ? b.got : 0; f < q.log.length && need.length < 8; f += PIECE) need.push(packRun(q.log, f, Math.min(q.log.length, f + PIECE) - 1));
      return { have: s.log.length, theirs: q.log.length, runs: need, quiet: t - q.heard, silent: L.silent, over: m.over || null };
    },
  };
  // ---------- now and then ----------
  const beat = () => {
    const t = now();
    try {
      roll();
    } catch (e) {
      L.log('ranked: the new season could not be written:', e.message);
    }
    for (const q of [...seekers.values()]) {
      if (q.m?.state === 'on' || q.m?.state === 'check' || q.polls || t - q.seen < GONE) continue;
      if (q.m?.state === 'ask') (q.m.yes[q.i] = false), (q.m.yes[1 - q.i] = true), parted(q.m, 'gone');
      drop(q);
    }
    for (const q of seekers.values()) if (q.m?.state === 'ask' && t > q.m.until) parted(q.m, 'late');
    match();
    for (const m of battles.values()) {
      if (m.state === 'over' && t - m.done > KEPT) battles.delete(m.id);
      else judge(m);
    }
  };
  let ready = false; // what has been so far is read after that
  roll();
  keep();
  remember();
  ready = true;
  const timer = setInterval(beat, 1000);
  timer.unref?.();
  return { does, beat, battles, seekers, db, stop: () => clearInterval(timer), close: () => (clearInterval(timer), ownsDb && db.close()), get season() { return S.season; } }; // prettier-ignore
}
