// Ranked play: who is looking for a battle, who battles whom, who has won, and where everybody stands. Two leagues that know nothing of each other:
//   even   both Lil Rippers are brought to the same strength, as in a cup          full   both are as strong as they really are
//
//   const L = ladder({ dir, pair, verify })
//     dir            where the standings are kept: state.json, seasons/<n>.json (every season that is over), matches.log (a line for each battle)
//     pair() -> [seat, seat]    a table for two in rooms.mjs
//     verify(job) -> Promise    plays the battle again (replay.mjs). null: it cannot, the players' game is not known here
//     days, from     how long a season is, and when the first one began. See SEASON
//   L.does           what rooms.mjs answers under /net/: ranked, profile, seek, unseek, moves
//
// Who somebody is: their browser has thrown dice for a long secret once and says it each time. Only a fingerprint of it is kept, and that is their
// name here. Who has the secret has the rating, and nobody else can use it.
//
// Who has won, nobody is asked. Both send what they have pressed while they battle, each of them only their own. At the end the battle is played
// again here from both, and that decides. What the two say themselves has to be the same, or it does not count for anybody. Whoever leaves, or is not
// heard of for SILENT, has lost. When the server stops in the middle, or anything else stays unclear, no rating changes.
import { createHash, randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
/** THE ONE SETTING: days in a season. from: when the first one began, in the time of this computer. All later ones follow without a gap */
export const SEASON = { days: 7, from: '2026-12-28T00:00:00' };
export const LEAGUES = ['even', 'full'],
  START = 1000; // everybody's rating in a new season
const SWING = 32, // at most so much changes hands in one battle
  ASK = 15000, // to say yes to somebody who was found
  SILENT = 20000, // so long somebody may be gone in a battle
  STUCK = 30000, // both are there, and still nothing moves
  NEVER = 60000, // the two have not found a way to each other
  WORD = 8000, // the other one's word about the end is waited for so long
  POLL = 5000,
  GONE = 9000, // somebody who looks for a battle and does not ask any more
  KEPT = 600000, // a battle that is over can still be asked about
  ROWS = 20, // places everybody can see
  SHOWN = 40, // battles of somebody that their profile shows, in each league. matches.log has all of them
  WEEKS = 104, // seasons in it
  TICKS = 60 * 60 * 20;
/** What the end of a season brings, for the eye alone: [up to which place (0: any), kind of look, its id]. Who comes first gets the others too.
 *  The page has the same list (PRIZES in game/js/rip/words.js), the test compares them */
export const PRIZES = {
  even: [[1, 'topper', 'goldcup'], [3, 'trail', 'confetti'], [0, 'sticker', 'balance']],
  full: [[1, 'topper', 'stormcloud'], [3, 'trail', 'lightning'], [0, 'sticker', 'dumbbell']],
}; // prettier-ignore
/** so many battles in that league and season, or there is nothing */
export const FIGHTS = 3;
export const prizesFor = (league, place, p) =>
  p.w + p.l < FIGHTS ? [] : PRIZES[league].filter(([most]) => !most || place <= most).map(([, slot, id]) => slot + '.' + id);
const err = (status, error) => Object.assign(new Error(error), { status }),
  int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
  obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** the chance of a against b */
export const chance = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
export const swing = (winner, loser) => Math.max(1, Math.round(SWING * (1 - chance(winner, loser))));
/** so far apart two ratings may be for somebody who has looked for `ms`. After 45 seconds anybody will do */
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
  const L = { days: SEASON.days, from: SEASON.from, now: Date.now, log: console.log, ask: ASK, silent: SILENT, verify: async () => null, ...o },
    now = () => L.now(),
    file = path.join(L.dir, 'state.json'),
    blank = () => Object.fromEntries(LEAGUES.map((l) => [l, {}]));
  if (!(L.days > 0)) throw new Error('A season needs a length in days');
  // ---------- what is kept ----------
  fs.mkdirSync(path.join(L.dir, 'seasons'), { recursive: true });
  const read = (f) => {
    try {
      const s = JSON.parse(fs.readFileSync(f, 'utf8'));
      return s.v === 1 && int(s.season?.n, 1, 1e6) && s.season.end > s.season.start && LEAGUES.every((l) => obj(s.leagues?.[l])) ? s : null;
    } catch {
      return null;
    }
  };
  let S = read(file);
  if (!S && fs.existsSync(file)) {
    // never begin anew over something that was there
    const aside = file + '.broken-' + now();
    fs.renameSync(file, aside);
    S = read(file + '.before');
    L.log('ranked: the standings could not be read. They are now in', aside, S ? '- going on with the ones before' : '');
    if (!S) throw new Error('The standings are damaged, and so is the copy. Look into ' + L.dir);
  }
  S ||= { v: 1, season: { n: 1, start: +new Date(L.from), end: later(+new Date(L.from), L.days) }, leagues: blank(), last: null };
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
  const keep = () => write(file, S, true);
  const order = (a, b) => b[1].r - a[1].r || b[1].w - a[1].w || a[1].l - b[1].l || a[1].at - b[1].at,
    table = (league, of = S.leagues) => Object.entries(of[league]).sort(order);
  // ---------- what somebody has done so far: from seasons/ and matches.log, read once at the start and carried on from there ----------
  const lives = new Map(), // id -> { even: { top, past: [season ..], list: [battle ..] }, full }
    life = (id) => {
      if (!lives.has(id)) lives.set(id, Object.fromEntries(LEAGUES.map((l) => [l, { top: 0, past: [], list: [] }])));
      return lives.get(id);
    };
  /** a season that is over, as its file has it. What it brought was written down at its end, so a new list of prizes takes nothing away */
  function ended({ n, start, end, leagues }) {
    for (const l of LEAGUES)
      (leagues[l] || []).forEach((p, i, all) => {
        const q = life(p.id)[l];
        q.past.push({ n, start, end, place: i + 1, count: all.length, r: p.r, w: p.w, l: p.l, prizes: p.prizes || prizesFor(l, i + 1, p) });
        q.top = Math.max(q.top, p.r);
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
    const dir = path.join(L.dir, 'seasons'),
      bad = (what, e) => L.log('ranked: could not read', what + ':', e.message);
    for (const f of fs.readdirSync(dir).filter((q) => /^\d+\.json$/.test(q)).sort((a, b) => parseInt(a) - parseInt(b)))
      try {
        ended(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
      } catch (e) {
        bad(f, e);
      }
    const log = path.join(L.dir, 'matches.log');
    if (!fs.existsSync(log)) return;
    let lost = 0;
    for (const line of fs.readFileSync(log, 'utf8').split('\n'))
      try {
        if (line) fought(JSON.parse(line));
      } catch {
        lost++; // the computer went off while it was written
      }
    if (lost) L.log('ranked: lines of matches.log that cannot be read:', lost);
  }
  /** is the season over? Then everybody's place in it is put away, and a new one begins with everybody at START. Also when nobody was here that day */
  function roll() {
    const t = now();
    if (t < S.season.end) return;
    const was = structuredClone(S),
      old = S.season;
    let done = null;
    if (LEAGUES.some((l) => Object.keys(S.leagues[l]).length)) {
      // before the new season is written: if the computer goes off in between, the same is done once more, with the same result
      const all = Object.fromEntries(LEAGUES.map((l) => [l, table(l).map(([id, p], i) => ({ id, ...p, prizes: prizesFor(l, i + 1, p) }))]));
      write(path.join(L.dir, 'seasons', old.n + '.json'), (done = { ...old, leagues: all }));
      S.last = { ...old, leagues: Object.fromEntries(LEAGUES.map((l) => [l, S.leagues[l]])) };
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
    of = (league, id) => S.leagues[league][id] || { r: START, w: 0, l: 0 },
    placeOf = (league, id) => table(league).findIndex(([q]) => q === id) + 1,
    row = ([id, p], i) => ({ id, place: i + 1, r: p.r, w: p.w, l: p.l, name: p.name, person: p.person, ripper: p.ripper }),
    short = (id, league, seat) => ({ id, name: seat.name, person: seat.person, ripper: seat.ripper, ...of(league, id) });
  const board = (all, league, id) => {
    const l = table(league, all),
      at = l.findIndex(([q]) => q === id);
    return { rows: l.slice(0, ROWS).map(row), count: l.length, you: at < 0 ? null : row(l[at], at) };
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
    Object.assign(m, { state: 'on', n: 1 + (count % 65000), seed: randomInt(1, 2 ** 31 - 1), born: t, moved: t, wire: seats,
      seats: m.t.map((q) => q.seat), side: m.t.map(() => ({ heard: t, have: 0, runs: [], end: null, size: 0 })) }); // prettier-ignore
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
    return { ...both, state: 'play', m: m.id, i, n: m.n, seed: m.seed, seats: m.seats, wire: m.wire[i] };
  }
  // ---------- the battle ----------
  const over = (m, how, why = '') => {
    m.state = 'over';
    m.done = now();
    m.over = { how, why, winner: -1 };
    // what was pressed is of no use any more
    for (const s of m.side) s.runs = [];
    for (const t of m.t) if (seekers.get(t.id) === t) seekers.delete(t.id);
    return m.over;
  };
  const note = (m, more) => {
    const e = { at: new Date(now()).toISOString(), m: m.id, season: S.season.n, league: m.league, players: m.ids, names: m.seats.map((s) => s.name), who: m.seats.map(({ person, ripper }) => ({ person, ripper })), ...more }; // prettier-ignore
    fought(e);
    try {
      fs.appendFileSync(path.join(L.dir, 'matches.log'), JSON.stringify(e) + '\n');
    } catch (e) {
      L.log('ranked: matches.log:', e.message);
    }
  };
  function none(m, why) {
    const said = m.side.map((s) => s.end);
    over(m, 'none', why);
    note(m, { how: 'none', why, said });
  }
  /** somebody has won, and both ratings change, on the disk first. If that does not work, nothing has changed */
  function settle(m, w, how, seen) {
    try {
      roll();
    } catch (e) {
      L.log('ranked: the new season could not be written:', e.message);
      return none(m, 'disk');
    }
    const [a, b] = [m.ids[w], m.ids[1 - w]],
      P = S.leagues[m.league],
      old = [P[a], P[b]],
      was = m.ids.map((id) => of(m.league, id).r),
      from = m.ids.map((id) => placeOf(m.league, id)),
      d = swing(was[w], was[1 - w]),
      t = now();
    for (const [i, id] of m.ids.entries()) {
      const { name, person, ripper } = m.seats[i],
        p = of(m.league, id),
        won = i === w;
      P[id] = { r: Math.max(0, p.r + (won ? d : -d)), w: p.w + (won ? 1 : 0), l: p.l + (won ? 0 : 1), at: t, name, person, ripper };
    }
    try {
      keep();
    } catch (e) {
      for (const [k, id] of [a, b].entries()) old[k] ? (P[id] = old[k]) : delete P[id];
      L.log('ranked: a result could not be written:', e.message);
      return none(m, 'disk');
    }
    Object.assign(over(m, how), { winner: w, was, now: m.ids.map((id) => P[id].r), from, to: m.ids.map((id) => placeOf(m.league, id)), season: S.season.n }); // prettier-ignore
    note(m, { how, winner: a, was, now: m.over.now, checked: !!seen });
  }
  /** one of them, or both, have come to the end */
  async function check(m) {
    const said = m.side.map((s) => s.end),
      first = said[0] || said[1],
      whole = m.side.every((s) => s.have >= first.tick);
    m.state = 'check';
    let seen = null;
    if (whole)
      seen = await L.verify({ print: m.print, league: m.league, seats: m.seats, seed: m.seed, runs: m.side.map((s) => s.runs.map((r) => r.run)) }).catch((e) => (L.log('ranked: could not play it again:', e.message), null)); // prettier-ignore
    if (m.state !== 'check') return;
    const like = (q) => !q || !seen || (q.winner === seen.winner && q.hash === seen.hash && q.tick === seen.tick);
    if (seen?.broken) return none(m, 'differs');
    if (said[0] && said[1] && (said[0].winner !== said[1].winner || said[0].hash !== said[1].hash)) return none(m, 'differs');
    if (!said.every(like)) return none(m, 'differs');
    if (seen) return settle(m, seen.winner, 'won', true);
    if (said[0] && said[1]) return settle(m, first.winner, 'won', false);
    // only one has said anything, and it cannot be played again. Who says that they have lost is believed. Else the other one is given their time
    const who = said[0] ? 0 : 1;
    if (first.winner !== who) return settle(m, first.winner, 'won', false);
    m.state = 'on';
    m.alone = true;
  }
  function judge(m) {
    if (m.state !== 'on') return;
    const t = now(),
      quiet = m.side.map((s) => t - s.heard),
      gone = quiet.map((q) => q > L.silent),
      ends = m.side.filter((s) => s.end);
    if (ends.length === 2) return void check(m);
    if (ends.length === 1 && !m.alone) {
      const [s] = ends,
        late = t - s.endAt > WORD;
      if (late || gone.some(Boolean)) return void check(m);
      return;
    }
    if (gone[0] && gone[1]) return none(m, 'gone');
    if (gone[0] || gone[1]) return settle(m, gone[0] ? 1 : 0, 'left');
    if (m.alone) return t - ends[0].endAt > NEVER ? none(m, 'differs') : undefined;
    const [a, b] = m.side.map((s) => s.have);
    if (!Math.min(a, b)) return t - m.born > NEVER ? none(m, 'far') : undefined;
    if (Math.min(a, b) !== m.least) return void ((m.least = Math.min(a, b)), (m.moved = t));
    // each of them gets what the other one has pressed from here too (moves). So whoever is behind now is the one who does not go on
    if (t - m.moved > STUCK) return Math.abs(a - b) > 3 ? settle(m, a < b ? 1 : 0, 'left') : none(m, 'stuck');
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
        season: { n, start, end, left: end - now(), days: L.days },
        start: START,
        id,
        leagues: now_,
        last: S.last && { n: S.last.n, start: S.last.start, end: S.last.end, leagues: one(S.last.leagues) },
      };
    },
    /** what somebody has done, for themself: their battles, the seasons that are over, and every look those have brought. It is worked out anew each
     *  time from what is kept, so nobody can miss a prize, however long they were away, and asking twice gives nothing twice: a look is had or not */
    profile(b) {
      roll();
      const id = self(b),
        q = lives.get(id) || life(id),
        looks = new Set(),
        leagues = {};
      if (!q.even.list.length && !q.full.list.length && !q.even.past.length && !q.full.past.length) lives.delete(id); // only asked
      for (const l of LEAGUES) {
        const { past, list, top } = q[l],
          p = S.leagues[l][id],
          all = [...past, ...(p ? [p] : [])];
        for (const s of past) for (const x of s.prizes) looks.add(x);
        leagues[l] = {
          now: p ? { place: placeOf(l, id), count: Object.keys(S.leagues[l]).length, r: p.r, w: p.w, l: p.l } : null,
          top: Math.max(top, p?.r || 0),
          w: all.reduce((n, s) => n + s.w, 0),
          l: all.reduce((n, s) => n + s.l, 0),
          past: past.slice(-WEEKS).reverse(),
          battles: [...list].reverse(),
        };
      }
      return { id, season: { ...S.season }, leagues, looks: [...looks] };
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
        const seat = seatOf(b.seat);
        if (t?.m?.state === 'ask') (t.m.no = t), (t.m.yes[t.i] = false), parted(t.m, 'no');
        if (t) drop(t);
        if (seekers.size > 500) throw err(503, 'Too many people.');
        seekers.set(id, (t = { id, league, n: b.n, seat, print: b.print, t0: now(), seen: now(), polls: 0, wake: null, m: null, i: 0, v: 1, out: '' }));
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
    /** during the battle, about once a second: what they have pressed since, and what they still need of the other one */
    moves(b) {
      const id = self(b),
        m = battles.get(b.m),
        i = m ? m.ids.indexOf(id) : -1;
      if (i < 0) throw err(404, 'There is no such battle.');
      const s = m.side[i],
        q = m.side[1 - i];
      if (m.state === 'on') {
        s.heard = now();
        for (const r of Array.isArray(b.runs) ? b.runs.slice(0, 12) : []) {
          if (!obj(r) || r.from !== s.have) continue; // had it already, or something before it is missing: they send it again
          if (!int(r.to, r.from, r.from + 255) || r.to > TICKS || typeof r.run !== 'string' || !/^[A-Za-z0-9+/]{4,1200}=*$/.test(r.run)) throw err(400, 'What was that?'); // prettier-ignore
          s.runs.push({ from: r.from, to: r.to, run: r.run });
          s.have = r.to + 1;
        }
        const e = b.end;
        if (!s.end && obj(e) && int(e.winner, 0, 1) && int(e.tick, 1, TICKS) && int(e.hash, 0, 2 ** 32 - 1) && s.have >= e.tick)
          (s.end = { winner: e.winner, tick: e.tick, hash: e.hash }), (s.endAt = now());
        if (b.quit === true && !s.end) settle(m, 1 - i, 'left');
        else judge(m);
      }
      const need = int(b.got, 0, TICKS) ? q.runs.filter((r) => r.to >= b.got).slice(0, 8) : [];
      return { have: s.have, runs: need, quiet: now() - q.heard, silent: L.silent, over: m.over || null };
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
  return { does, beat, battles, seekers, stop: () => clearInterval(timer), get season() { return S.season; } }; // prettier-ignore
}
