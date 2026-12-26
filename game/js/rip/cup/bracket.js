// A cup: eight seats, three rounds. Plain JSON and pure functions: the same cup and the same action give the same new cup on every
// computer. Nothing here changes what it is given. Runs in node.
//
//   makeCup({ id, seed, humans: [{ id, person, ripper, cord, name }] })      humans get seats first and meet late. Computer players fill up
//   act(cup, action) -> cup      { type: 'report', match, winner, points } · { type: 'leave', human } · { type: 'back', human }
//                                { type: 'change', human, ripper, cord }: other parts between two matches
//                                { type: 'join', human: { id, name } } (too late for a seat: they watch) · { type: 'settle' }
//   report(cup, matchId, winner, points)     winner: 0 or 1, the seat in the BATTLE: 0 is match.a, 1 is match.b. Reported twice: the first counts
//   leave(cup, humanId)   back(cup, humanId)   join(cup, human)
//   next(cup)             matches that can be played now, in order: [{ ...match, human: is somebody real in it }]
//   nextFor(cup, humanId) their next match, or null: out, won, or the other one is not known yet
//   settle(cup)           plays every open match between two computer players with the simulation. The slow way: all at once
//   settler(cup)          the same in small slices: { step(ms) -> done, cup, now }    settlers may run anywhere, the answer is the same
//   setup(cup, matchId)   everything a battle needs: { seed, arena, seats, specs, bots: [Bot or null ×2], rules }. Watching uses this too, so what
//                         you watch is what happened
//   arenaOf(cup, round)   the arena all matches of a round are played in, an id of ARENAS. Follows from the seed, known from the start
//   shown(cup, humanId)   the cup as they may see it. The computers' matches are known early (settler), but rounds go in step: those of a round
//                         show after your own battle in it. Out, or watching: in step with the people who are still in
//   seatOf(cup, humanId)  -1 if they only watch.    place(cup, seat)  0 out in round one, 1 semi-final, 2 final, 3 won, or null: still in
//
//   cup = { v, id, seed, seats: [{ i, cpu, human, person, name, ripper, cord, skill, style }, ×8], matches: [×7], watchers: [], champion }
//   match = { id, round 0..2, n, a, b (seats or null), seed, winner (seat or null), points: [a, b] }
import { hash } from '../../sim/dmath.js';
import { RIVALS, rival, rivalOf, dressed } from './rivals.js';
import { cupOf } from './cups.js';
import { Bot } from './bot.js';
import { Battle } from '../sim/battle.js';
import { specOf } from '../parts/catalogue.js';
export const SEATS = 8,
  /** the order in which real people get seats: two meet in the final, four in the semi-finals */
  SPREAD = [0, 4, 2, 6, 1, 5, 3, 7],
  /** nobody battles for longer than this, in ticks. Then points decide */
  LONGEST = 60 * 60 * 8;
const same = (o) => JSON.parse(JSON.stringify(o)),
  sorted = (l, key) => l.map((v, i) => [key(v, i), i, v]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]); // prettier-ignore
/** in which round two seats meet */
export const meet = (a, b) => (a >> 1 === b >> 1 ? 0 : a >> 2 === b >> 2 ? 1 : 2);
/** kind 0..3: how often this person has lost the First Cup without winning it yet. The others then play a little kinder. It is never said */
export function makeCup({ id = 'alley', seed = 1, humans = [], kind = 0 }) {
  seed = seed | 0;
  const seats = Array(SEATS).fill(null),
    H = sorted(humans.slice(0, SEATS), (h, i) => hash(seed, i, 11)),
    taken = new Set(humans.map((h) => h.person)),
    free = sorted(RIVALS.filter((r) => !taken.has(r.id)), (r, i) => hash(seed, i, 23)); // prettier-ignore
  H.forEach((h, i) => {
    seats[SPREAD[i]] = { cpu: false, human: h.id, person: h.person, name: h.name || '', ripper: h.ripper, cord: h.cord || 'string', skill: 0, style: '' }; // prettier-ignore
  });
  // the weakest sit where they meet somebody real first, the strongest wait in the final
  const mine = H.map((h, i) => SPREAD[i]),
    empty = sorted(SPREAD.filter((i) => !seats[i]), (i) => Math.min(9, ...mine.map((m) => meet(i, m)))), // prettier-ignore
    who = sorted(free.slice(0, empty.length).map((r) => rival(r.id, id)), (r) => r.skill); // prettier-ignore
  empty.forEach((s, i) => (seats[s] = { cpu: true, human: null, name: '', ...who[i] }));
  const matches = [];
  for (let round = 0, n = SEATS / 2; round < 3; round++, n /= 2)
    for (let k = 0; k < n; k++)
      matches.push({ id: `r${round}m${k}`, round, n: k, a: round ? null : k * 2, b: round ? null : k * 2 + 1, seed: 1 + Math.floor(hash(seed, round, k + 101) * 2e9), winner: null, points: [0, 0] }); // prettier-ignore
  return same({ v: 1, id, seed, ...(id === 'alley' && kind > 0 && { kind: Math.min(3, kind | 0) }), seats: seats.map((s, i) => ({ i, ...s })), matches, watchers: humans.slice(SEATS).map((h) => ({ id: h.id, name: h.name || '' })), champion: null }); // prettier-ignore
}
export const matchOf = (cup, id) => cup.matches.find((m) => m.id === id) || null;
const open = (m) => m.winner === null && m.a !== null && m.b !== null,
  real = (cup, m) => !cup.seats[m.a].cpu || !cup.seats[m.b].cpu;
export const next = (cup) => cup.matches.filter(open).map((m) => ({ ...m, human: real(cup, m) }));
export const seatOf = (cup, human) => cup.seats.findIndex((s) => s.human === human);
export const nextFor = (cup, human) => {
  const s = seatOf(cup, human);
  return s < 0 ? null : cup.matches.find((m) => open(m) && (m.a === s || m.b === s)) || null;
};
export const place = (cup, seat) => {
  if (cup.champion === seat) return 3;
  const m = cup.matches.find((q) => q.winner !== null && q.winner !== seat && (q.a === seat || q.b === seat));
  return m ? m.round : null;
};
export function shown(cup, human) {
  // a person who is still in, plays in this round: as many as they have won
  const at = (s) => cup.matches.filter((m) => m.winner === s).length,
    inn = cup.seats.filter((s) => !s.cpu && place(cup, s.i) === null).map((s) => s.i),
    me = seatOf(cup, human),
    round = inn.includes(me) ? at(me) : Math.min(3, ...inn.map(at)),
    c = same(cup),
    real = (i) => i !== null && !cup.seats[i].cpu;
  c.champion = null;
  for (const m of c.matches) if (m.round) m.a = m.b = null;
  for (const m of c.matches) {
    if (m.round < round || (m.round === round && (real(m.a) || real(m.b)))) {
      if (m.winner === null) continue;
      if (m.round === 2) c.champion = m.winner;
      else matchOf(c, `r${m.round + 1}m${m.n >> 1}`)[m.n & 1 ? 'b' : 'a'] = m.winner;
    } else Object.assign(m, { winner: null, points: [0, 0] });
  }
  return c;
}
export const done = (cup) => cup.champion !== null;
export function act(cup, o) {
  const c = same(cup);
  if (o.type === 'report') {
    const m = matchOf(c, o.match);
    if (!m || !open(m) || (o.winner !== 0 && o.winner !== 1)) return cup;
    m.winner = o.winner ? m.b : m.a;
    m.points = [0, 1].map((i) => Math.max(0, Math.min(9, o.points?.[i] | 0)));
    const up = m.round < 2 && matchOf(c, `r${m.round + 1}m${m.n >> 1}`);
    if (up) up[m.n & 1 ? 'b' : 'a'] = m.winner;
    else c.champion = m.winner;
  } else if (o.type === 'leave') {
    c.watchers = c.watchers.filter((w) => w.id !== o.human);
    const s = c.seats[seatOf(c, o.human)];
    if (!s) return c;
    // the computer goes on with their Lil Ripper, about as well as the others here
    const l = c.seats.filter((q) => q.cpu && !q.human),
      r = rivalOf(s.person) || RIVALS[Math.floor(hash(c.seed, s.i, 31) * RIVALS.length)];
    s.cpu = true;
    s.skill = l.length ? l.reduce((a, q) => a + q.skill, 0) / l.length : rival(r.id, c.id).skill;
    s.style = r.style;
  } else if (o.type === 'back') {
    const s = c.seats[seatOf(c, o.human)];
    if (s) Object.assign(s, { cpu: false, skill: 0, style: '' });
  } else if (o.type === 'change') {
    const s = c.seats[seatOf(c, o.human)];
    if (s && o.ripper) s.ripper = same(o.ripper);
    if (s && o.cord) s.cord = o.cord;
  } else if (o.type === 'join') {
    if (seatOf(c, o.human.id) >= 0) return act(c, { type: 'back', human: o.human.id });
    if (!c.watchers.some((w) => w.id === o.human.id)) c.watchers.push({ id: o.human.id, name: o.human.name || '' });
  } else if (o.type === 'settle') return settle(c);
  return c;
}
export const report = (cup, match, winner, points) => act(cup, { type: 'report', match, winner, points }),
  leave = (cup, human) => act(cup, { type: 'leave', human }),
  back = (cup, human) => act(cup, { type: 'back', human }),
  join = (cup, human) => act(cup, { type: 'join', human });

/** three different arenas, one after another. The First Cup always in its own order, so that the plain one comes first */
export function arenaOf(cup, round) {
  const all = cupOf(cup.id).arenas;
  return (all.length === 3 ? all : sorted(all, (a, i) => hash(cup.seed, i, 47)))[round];
}
// in the First Cup: how gentle they are in each round, and how much more for every time it was lost
const GENTLE = [0.6, 0.35, 0.2],
  KINDER = [0.1, 0.2, 0.2];
const SOFTER = [0, 3, 1]; // and how many steps softer a Lil Ripper they bring, whoever it is. The bump is the hardest for somebody new
/** and their Lil Rippers hit and last a little less */
const softer = (spec, kind = 0) =>
  kind ? { ...spec, power: Math.max(5, spec.power - 4 * kind), weight: Math.max(5, spec.weight - 4 * kind) } : spec;
export function setup(cup, id) {
  const m = matchOf(cup, id),
    arena = arenaOf(cup, m.round),
    // the First Cup's final, for whoever plays it for the first time: they come with what they like best
    own = cup.id === 'alley' && m.round === 2 && !cup.kind,
    // the cast change parts too when the ground does not suit them. In the First Cup they have not found out yet, and pick the wrong tip
    seats = [m.a, m.b].map((i) =>
      cup.seats[i].human || own ? cup.seats[i] : dressed(cup.seats[i], arena, cup.id === 'alley' && i + 1),
    );
  return {
    match: m,
    seed: m.seed,
    arena,
    seats,
    specs: seats.map((s) =>
      softer(
        specOf(s.ripper, { person: s.person, cord: s.cord, fair: true }),
        s.cpu && cup.id === 'alley' ? (cup.kind || 0) + SOFTER[m.round] : 0,
      ),
    ),
    bots: seats.map((s, i) => (s.cpu ? new Bot({ seat: i, seed: Math.floor(hash(m.seed, i, 5) * 2e9), skill: s.skill * (1 - (cup.kind || 0) / 4), style: s.style, gentle: cup.id === 'alley' && !seats[1 - i].cpu ? Math.min(1, GENTLE[m.round] + KINDER[m.round] * (cup.kind || 0)) : 0 }) : null)), // prettier-ignore
    rules: {},
  };
}
/** one match between two computer players, a few ticks at a time */
export function runner(cup, id) {
  const s = setup(cup, id),
    done = (winner, points) => ({ winner, points: [...points] });
  const b = new Battle({ seed: s.seed, specs: s.specs, rules: s.rules, arena: s.arena });
  return {
    battle: b,
    /** the result, or null: not over yet */
    step(ticks) {
      for (let i = 0; i < ticks; i++) {
        b.step([s.bots[0].think(b), s.bots[1].think(b)]);
        if (b.winner === 0 || b.winner === 1) return done(b.winner, b.points);
      }
      if (b.tick < LONGEST) return null;
      const [x, y] = b.points;
      return done(x === y ? (hash(s.seed, 3) < 0.5 ? 0 : 1) : x > y ? 0 : 1, b.points);
    },
  };
}
const clock = globalThis.performance || Date;
export function settler(cup) {
  let run = null;
  const o = {
    cup,
    now: null, // the id of the match being played
    /** play for about this many milliseconds. True: nothing left between computer players */
    step(ms = 4) {
      const t = clock.now();
      do {
        const m = next(o.cup).find((q) => !q.human);
        if (!m) return (o.now = null), true;
        if (o.now !== m.id) (o.now = m.id), (run = runner(o.cup, m.id));
        const r = run.step(30);
        if (r) (o.cup = report(o.cup, m.id, r.winner, r.points)), (o.now = null);
      } while (clock.now() - t < ms);
      return false;
    },
    /** something else happened in the cup meanwhile: go on from there */
    use(c) {
      o.cup = c;
      o.now = null;
    },
  };
  return o;
}
export function settle(cup) {
  const s = settler(cup);
  while (!s.step(1e3));
  return s.cup;
}
