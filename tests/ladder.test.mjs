// Ranked play on the server's side: who meets whom, that a battle is played again and decides, what a liar gets, seasons, and that nothing is lost
// when the server starts again. The battles are real ones, between computer players. No browser and no network: tools/scenes/ranked.mjs has both.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ladder, prizesFor, LEAGUES, PRIZES, FIGHTS, TIERS, STEP, TOP, begins, step, swing, tierOf, reach } from '../ladder.mjs';
import { replayer } from '../replay.mjs';
import * as press from '../press.mjs';
import { Battle } from '../game/js/rip/sim/battle.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { checkSeat, specOf } from '../game/js/rip/parts/catalogue.js';
import { packRun, readRun, hashOf, toText } from '../game/js/rip/net/wire.js';
import { BattleSession } from '../game/js/rip/net/session.js';
import { print } from '../game/js/rip/net/print.js';
import * as W_ from '../game/js/rip/words.js';
import { SAMPLES, ARENAS, TO_WIN } from '../game/js/rip/words.js';
import { ok, over } from './net-kit.mjs';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-ladder-')),
  said = [],
  R = replayer({ from: 'game', dir: path.join(dir, 'versions'), log: (...a) => said.push(a.join(' ')) }),
  P = print();
let T = +new Date('2026-12-29T12:00:00'),
  checked = 0;
const dbs = [];
const make = (o = {}) => {
  const L = ladder({ dir, now: () => T, log: (...a) => said.push(a.join(' ')), pair: () => [{ code: 'BBBBB', id: 'host', key: 'a' }, { code: 'BBBBB', id: 'g1', key: 'b' }], verify: async (j) => (checked++, R.verify(j)), knows: R.knows, ...o }); // prettier-ignore
  L.stop(); // the test looks after the time itself
  dbs.push(L);
  return L;
};
let L = make();
const pairs = await Promise.all(Array.from({ length: 9 }, () => crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']))),
  pubs = await Promise.all(pairs.map(async (p) => toText(new Uint8Array(await crypto.subtle.exportKey('raw', p.publicKey)))));
const who = (n, ripper = SAMPLES[0]) => ({ pub: pubs[n], key: String(n).repeat(32).slice(0, 32), seat: { person: 'p0' + n, name: 'Player ' + n, cord: 'string', ripper } }),
  // the second one is much stronger, if anybody asks
  A = who(1),
  B = who(2, { ...SAMPLES[1], bond: 9000, steps: { crown: 5, weight: 5, tip: 5 } }),
  gone = () => {};
let n = 1;
const look = async (p, league, more = {}) => ((p.n = ++n), (p.league = league), (p.v = (await L.does.seek({ key: p.key, league, n: p.n, seat: p.seat, pub: p.pub, print: P, ...more }, null, gone)).v)), // prettier-ignore
  see = async (p, more = {}) => {
    const a = await L.does.seek({ key: p.key, league: p.league, n: p.n, v: -1, ...more }, null, gone);
    return a;
  },
  meet = async (a, b, league) => {
    await look(a, league);
    T += 46000; // whoever has waited that long meets anybody, however far apart their ratings are by now
    await look(b, league);
    await see(a, { yes: true });
    await see(b, { yes: true });
    return [await see(a), await see(b)];
  };
/** the whole battle, as two pages would work it out. fair: what they bring each other to */
function fight(m, fair) {
  const b = new Battle({ seed: m.seed, arena: ARENAS[m.seed % ARENAS.length], specs: m.seats.map(checkSeat).map((s) => specOf(s.ripper, { person: s.person, cord: s.cord, fair })), rules: { toWin: TO_WIN } }), // prettier-ignore
    bots = [0, 1].map((seat) => new Bot({ seat, seed: m.seed + seat, skill: 0.8, style: 'rusher' })),
    logs = [[], []];
  for (let t = 0; t < 60 * 60 * 10; t++) {
    const now = bots.map((q) => ({ b: 0, x: 0, z: 0, ...q.think(b) })).map((i) => ({ b: i.b & 63, x: Math.round(i.x) || 0, z: Math.round(i.z) || 0 }));
    now.forEach((i, k) => logs[k].push(i));
    b.step(now);
    const e = b.events.find((q) => q.type === 'end');
    if (e) return { logs, winner: e.winner, tick: t + 1, hash: hashOf(b.save()), specs: b.specs };
  }
  throw new Error('no end');
}
const send = async (p, m, log, end) => {
    let a;
    for (let from = 0; from < log.length; ) {
      const runs = [];
      for (; runs.length < 8 && from < log.length; from += 200) runs.push(packRun((t) => log[t], from, Math.min(log.length, from + 200) - 1));
      a = await L.does.moves({ key: p.key, m: m.m, runs, got: 0, ...(from >= log.length && end && { end: end.tick }) });
    }
    return a;
  },
  result = async (p, m) => {
    for (let i = 0; i < 200; i++) {
      const { over: o } = await L.does.moves({ key: p.key, m: m.m, got: 0 });
      if (o) return o;
      for (const q of [A, B]) await L.does.moves({ key: q.key, m: m.m, got: 0 }); // both are still there
      await new Promise((r) => setTimeout(r, 50));
    }
  },
  rate = (p, league) => L.does.ranked({ key: p.key }).leagues[league].you;
try {
  // ---------- the sums
  assert.deepEqual([W_.PRIZES, W_.FIGHTS, W_.STEP, W_.TIERS.length], [PRIZES, FIGHTS, STEP, TIERS], 'the page says what the server does');
  ok(swing(1000, 1000) === 16 && swing(1400, 1000) === 3 && swing(1000, 1400) === 29, 'the stronger one gains less');
  // ---------- points
  const up = step(150, true, 1000, 1000),
    down = step(150, false, 1000, 1000);
  ok(up > 150 && down < 150 && step(150, true, 1000, 1400) > up && step(150, true, 1000, 600) < up && step(150, false, 1000, 600) < down, 'a win brings points and a loss takes some, more of them if nobody expected it');
  ok(step(150, true, 1300, 1300) > up && step(150, false, 1300, 1300) > down, 'whoever is better than their league goes up faster');
  ok(step(203, false, 1000, 1000) === 200 && step(200, false, 1000, 1000) === 175 && step(0, false, 1000, 1000) === 0, 'one falls to the bottom of a league first, then into the one below, and never out of Clay');
  ok(tierOf(99) === 0 && tierOf(100) === 1 && tierOf(TOP) === TIERS - 1 && tierOf(TOP + 900) === TIERS - 1 && step(TOP + 5, false, 1500, 1500) === TOP && step(TOP, false, 1500, 1500) < TOP, 'Riplord is the last one, and can be lost');
  ok(begins(TOP + 400) === TOP - STEP && begins(250) === 150 && begins(40) === 0, 'a new season begins one league lower');
  for (let i = 0; i < 3000; i++) {
    const p = Math.floor(Math.random() * 700), [r, f] = [600 + Math.random() * 900, 600 + Math.random() * 900], [w, l] = [step(p, true, r, f), step(p, false, r, f)]; // prettier-ignore
    if (!(Number.isInteger(w) && Number.isInteger(l) && w > p && (l < p || p === 0) && l >= 0 && tierOf(w) - tierOf(p) <= 1 && tierOf(p) - tierOf(l) <= 1)) ok(false, `${p} ${r} ${f}: ${w} ${l}`);
  }
  ok(reach(0) === 100 && reach(20000) === 300 && reach(60000) === Infinity, 'whoever waits meets more people');
  // ---------- even
  let [a, b] = await meet(A, B, 'even');
  ok(a.state === 'play' && b.state === 'play' && a.m === b.m && a.i === 0 && b.i === 1, 'both are in the same battle');
  ok(a.wire.id === 'host' && b.wire.id === 'g1' && a.seed === b.seed, 'and have a table');
  let f = fight(a, true),
    end = { winner: f.winner, tick: f.tick, hash: f.hash };
  const even = f.specs.map((s) => [s.power, s.stamina, s.speed, s.weight].reduce((x, y) => x + y));
  await send(A, a, f.logs[0], end);
  await send(B, b, f.logs[1], end);
  let o = await result(A, a);
  const W = [A, B][f.winner],
    X = [A, B][1 - f.winner];
  ok(checked === 1 && o.how === 'won' && o.winner === f.winner, 'played again here, and the same one has won: ' + JSON.stringify(o));
  ok(rate(W, 'even').p === step(0, true, 1000, 1000) && rate(X, 'even').p === 0 && !('r' in rate(W, 'even')), 'who has won has points, and how good somebody is taken to be is not told');
  ok(rate(W, 'even').place === 0 && rate(W, 'even').w === 1 && rate(X, 'even').l === 1, 'nobody has a number who is no Riplord');
  ok([A, B].every((q) => rate(q, 'full').w + rate(q, 'full').l === 0), 'the other league knows nothing of it');
  // ---------- full
  [a, b] = await meet(A, B, 'full');
  f = fight(a, false);
  const full = f.specs.map((s) => [s.power, s.stamina, s.speed, s.weight].reduce((x, y) => x + y));
  ok(Math.abs(even[0] - even[1]) < 8 && full[1] - full[0] > 25, `even makes them equal (${even.map(Math.round)}), full does not (${full.map(Math.round)})`);
  end = { winner: f.winner, tick: f.tick, hash: f.hash };
  await send(B, b, f.logs[1], end);
  await send(A, a, f.logs[0], end);
  o = await result(B, b);
  ok(o.how === 'won' && rate([A, B][f.winner], 'full').p === step(0, true, 1000, 1000), 'full counts by itself: ' + JSON.stringify(o));
  ok(rate(W, 'even').p === step(0, true, 1000, 1000), 'and even is as it was');
  // somebody who fights in even with their real strength: here it is another battle, and only this one counts
  [a, b] = await meet(A, B, 'even');
  f = fight(a, false);
  await send(A, a, f.logs[0], f);
  await send(B, b, f.logs[1], f);
  const real = await R.verify({ print: P, league: 'even', seats: a.seats, seed: a.seed, runs: f.logs.map((l) => Array.from({ length: Math.ceil(l.length / 200) }, (_, i) => packRun((t) => l[t], i * 200, Math.min(l.length, i * 200 + 200) - 1))) }); // prettier-ignore
  await new Promise((ok) => setTimeout(ok, 1500));
  o = (await L.does.moves({ key: A.key, m: a.m, got: 0 })).over || (await L.does.moves({ key: A.key, m: a.m, quit: true }), await result(A, a));
  ok(real.broken === 'no end' ? o.how === 'left' : o.winner === real.winner, 'real strength does not count in even: ' + JSON.stringify([real, o]));
  // everything else that somebody may lie about: ladder-cheat.test.mjs. Here what the pages and the server write, bit by bit
  const mixed = Array.from({ length: 256 }, (_, t) => ({ b: (t >> 4) & 63, x: t % 9 ? 5 : (t % 255) - 127, z: t < 200 ? 0 : 127 })),
    text = packRun((t) => mixed[t - 900], 900, 1155),
    mine_ = press.readRun(text);
  ok(mine_.from === 900 && mine_.at.length === 256 && press.packRun(Array(900).fill(0).concat(mine_.at), 900, 1155) === text, 'press.mjs writes as wire.js does');
  readRun(text, (t, i) => ok(mine_.at[t - 900] === (i.b | ((i.x + 128) << 8) | ((i.z + 128) << 16)), 'and reads'), 256);
  ok([undefined, '', 'AAAA', '!!', text.slice(0, -8), text + 'AAAA', 7].every((q) => press.readRun(q) === null), 'and nothing else');
  let sent = null;
  const page = new BattleSession({ id: 4711, own: true, kinds: ['me', 'far'], make: () => new Battle({ seed: 1, arena: ARENAS[0], specs: a.seats.map(checkSeat).map((q) => specOf(q.ripper, { person: q.person, cord: q.cord })), rules: { toWin: TO_WIN } }), send: (q) => (sent = q) }); // prettier-ignore
  page.begun = true;
  page.told((t) => t < 60 && { b: 0, x: 0, z: 0 });
  for (let i = 0; i < 50; i++) page.advance(1 / 60, [{ b: i % 7 ? 0 : 1, x: i, z: -i }, null]);
  const sign = async (q, k) => toText(new Uint8Array([...q, ...new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, q))])),
    good = await sign(sent, pairs[1]),
    key1 = press.keyOf(pubs[1]),
    read = press.signed(good, key1, 4711);
  ok(read?.from === 0 && read.at.length === page.cur && read.at.every((v, t) => v === (page.logs[0].at(t).b | ((page.logs[0].at(t).x + 128) << 8) | ((page.logs[0].at(t).z + 128) << 16))), 'a signed packet says what was pressed');
  ok(read.tick === 30 && read.hash === page.checks.at(-1).hash, 'and what they made of it');
  ok(!press.signed(good, press.keyOf(pubs[2]), 4711) && !press.signed(good, key1, 4712) && !press.signed(good.replace(/^.{40}/, (q) => [...q].reverse().join('')), key1, 4711), 'of somebody else, from another battle, or changed: worth nothing'); // prettier-ignore
  const before = rate(A, 'even');
  [a, b] = await meet(A, B, 'even');
  await L.does.moves({ key: A.key, m: a.m, quit: true });
  o = await result(B, b);
  ok(o.how === 'left' && o.winner === 1 && rate(A, 'even').l === before.l + 1 && rate(A, 'even').p <= before.p, 'who leaves has lost');
  [a, b] = await meet(A, B, 'even');
  T += 12000;
  await L.does.moves({ key: B.key, m: b.m });
  L.beat();
  ok(!(await L.does.moves({ key: B.key, m: b.m })).over, 'gone for twelve seconds is not lost yet');
  T += 12000;
  await L.does.moves({ key: B.key, m: b.m });
  L.beat();
  o = await result(B, b);
  ok(o?.how === 'left' && o.winner === 1, 'gone for longer is');
  const both = [rate(A, 'even'), rate(B, 'even')].map((q) => [q.p, q.w, q.l]).join();
  [a, b] = await meet(A, B, 'even');
  T += 30000;
  L.beat();
  o = await result(B, b);
  ok(o?.how === 'none' && [rate(A, 'even'), rate(B, 'even')].map((q) => [q.p, q.w, q.l]).join() === both, 'both gone: nothing changes');
  let e404 = 0;
  try {
    L.does.moves({ key: who(7).key, m: a.m });
  } catch (e) {
    e404 = e.status;
  }
  ok(e404 === 404, 'nobody else can say anything about a battle');
  // ---------- looking
  await look(A, 'even');
  ok((await see(A)).state === 'seek' && (await see(A)).others === 0, 'alone: goes on looking, and is told so');
  await look(B, 'full');
  ok((await see(A)).state === 'seek' && (await see(B)).state === 'seek', 'the leagues do not mix');
  await look(B, 'even', { print: P + '.older' });
  ok((await see(A)).state === 'seek' && (await see(A)).older, 'nor do versions, and that is said');
  T += 46000; // by now anybody will do
  await see(A);
  await look(B, 'even');
  ok((await see(A)).state === 'found' && (await see(B)).foe.name === 'Player 1', 'found');
  await see(A, { yes: true });
  T += 8000;
  await see(A), await see(B);
  T += 8000;
  L.beat();
  ok((await see(A)).state === 'seek' && (await see(B)).why === 'late', 'who does not answer is out, the other one looks on');
  await look(B, 'even');
  const no = await see(B, { yes: false });
  ok(no.state === 'out' && (await see(A)).state === 'seek', 'the same for a no');
  await L.does.unseek({ key: A.key, n: A.n });
  ok(!L.seekers.size, 'and nobody is left');
  // ---------- the server starts again
  const was = JSON.stringify(L.does.ranked({ key: A.key }).leagues);
  L = make();
  ok(JSON.stringify(L.does.ranked({ key: A.key }).leagues) === was, 'everything is there again after a new start');
  fs.writeFileSync(path.join(dir, 'state.json'), '{"v":1,"sea');
  L = make();
  ok(rate(A, 'even').w + rate(A, 'even').l > 0 && fs.readdirSync(dir).some((q) => q.includes('.broken-')), 'also when the file was damaged');
  // ---------- seasons
  // a third one, who plays three battles in even and is away from then on. A has more, B too
  const C = who(3),
    quits = async (p, q, league) => {
      const [m] = await meet(p, q, league);
      await L.does.moves({ key: p.key, m: m.m, quit: true });
      await result(p, m);
    };
  for (let i = 0; i < 3; i++) await quits(C, A, 'even');
  const mine = L.does.profile({ key: A.key });
  let r = L.does.ranked({ key: A.key });
  ok(mine.leagues.even.now.place === r.leagues.even.you.place && !mine.looks.length && !mine.leagues.even.past.length, 'before the end there is no prize');
  ok(mine.leagues.even.battles.length === mine.leagues.even.w + mine.leagues.even.l + mine.leagues.even.battles.filter((q) => q.how === 'none').length, 'every battle is in the profile, also those that do not count');
  ok(mine.leagues.even.battles[0].foe.name === 'Player 3' && checkSeat(mine.leagues.even.battles[0].foe) && mine.leagues.even.battles[0].win && mine.leagues.even.battles[0].now === r.leagues.even.you.p, 'the last one first, with who it was');
  ok(mine.leagues.full.battles.length === 1, 'each league by itself');
  // ---------- somebody else's
  const theirs = L.does.profile({ id: mine.id }),
    cut = (l) => l.battles.map((q) => [q.at, q.win, q.was, q.now, q.foe.id].join());
  ok(LEAGUES.every((l) => cut(theirs.leagues[l]).join() === cut(mine.leagues[l]).join() && theirs.leagues[l].now?.place === mine.leagues[l].now?.place), 'everybody can see what somebody has done, by the id in the standings');
  ok(!JSON.stringify(theirs).includes(A.key) && !theirs.looks && LEAGUES.every((l) => theirs.leagues[l].battles.every((q) => q.how !== 'lied' && !('why' in q))), 'without their key, and without who cheated');
  for (const id of ['', 'nobody000000', '__proto__', 7, null, A.key]) assert.throws(() => L.does.profile({ key: C.key, id }), /Nobody/), ok(true, 'nobody is called ' + id);
  ok(r.season.n === 1 && r.season.days === 7 && new Date(r.season.end).getDay() === 1 && new Date(r.season.end).getHours() === 0, 'a season ends on Monday at midnight');
  // C has climbed: that many real battles would take too long
  const lift = (id, p) => {
    const f = path.join(dir, 'state.json'), o = JSON.parse(fs.readFileSync(f)); // prettier-ignore
    const entry = Object.assign(o.leagues.even[id], { p, best: Math.max(o.leagues.even[id].best, p) });
    fs.writeFileSync(f, JSON.stringify(o));
    L.db.saveRating(o.season.n, 'even', id, entry);
    L = make();
  };
  const idC = L.does.ranked({ key: C.key }).id;
  ok(!r.leagues.even.rows.length && r.leagues.even.count === 0, 'no Riplords yet, so there is no list');
  lift(idC, TOP + 30);
  lift(mine.id, 3 * STEP + 20);
  lift(mine.id, 2 * STEP);
  r = L.does.ranked({ key: A.key });
  ok(r.leagues.even.rows.length === 1 && r.leagues.even.rows[0].id === idC && r.leagues.even.rows[0].place === 1 && !('r' in r.leagues.even.rows[0]) && r.leagues.even.you.place === 0, 'only Riplords are in it');
  const last = r.leagues.even.rows.map((q) => [q.id, q.p]);
  T = r.season.end - 1000;
  ok(L.does.ranked({}).season.n === 1, 'not a second too early');
  T += 1000;
  r = L.does.ranked({ key: A.key });
  ok(r.season.n === 2 && LEAGUES.every((l) => !r.leagues[l].count) && r.leagues.even.you.p === STEP && !r.leagues.even.you.w && L.does.ranked({ key: C.key }).leagues.even.you.p === TOP - STEP, 'a new season: everybody begins one league lower');
  ok(JSON.stringify(r.last.leagues.even.rows.map((q) => [q.id, q.p])) === JSON.stringify(last) && r.last.leagues.even.you.p === 2 * STEP, 'the last one can still be seen'); // prettier-ignore
  ok(JSON.parse(fs.readFileSync(path.join(dir, 'seasons/1.json'))).leagues.even.length === 3, 'and is kept');
  // ---------- what it brings
  const prof = (p) => L.does.profile({ key: p.key }),
    ends = LEAGUES.map((l) => [l, [A, B, C].map((p) => prof(p).leagues[l].past[0])]);
  for (const [l, all] of ends)
    for (const [i, q] of all.entries()) {
      const want = !q || q.w + q.l < FIGHTS ? 0 : l === 'even' && i === 2 ? 3 : l === 'even' && i === 0 ? 2 : 1; // C was a Riplord, A had made it to Steel and fell back
      ok((q?.prizes.length || 0) === want && (q?.prizes || []).every((x) => PRIZES[l].some(([, s, id]) => s + '.' + id === x)), `${l}, player ${i + 1}: ${q?.p} points, ${q?.prizes}`);
    }
  ok(ends[1][1].filter((q) => q?.prizes.length).length === 0 && ends[0][1].every((q) => q.prizes.length), 'one battle in full is too few, and what is won in even is not won in full');
  ok(prizesFor('full', { best: 299, w: 0, l: 3 }).join() === 'sticker.dumbbell' && prizesFor('full', { best: 300, w: 3, l: 0 }).length === 2 && !prizesFor('full', { best: 600, w: 2, l: 0 }).length, 'the sums of it');
  const once = JSON.stringify([A, B, C].map(prof));
  ok(JSON.stringify([A, B, C].map(prof)) === once, 'asking again changes nothing');
  L = make();
  ok(JSON.stringify([A, B, C].map(prof)) === once, 'nor does a new start');
  [a, b] = await meet(A, B, 'even');
  T = r.season.end + 1000;
  await L.does.moves({ key: A.key, m: a.m, quit: true });
  await result(A, a);
  r = L.does.ranked({ key: B.key });
  ok(r.season.n === 3 && r.leagues.even.you.w === 1 && r.leagues.even.you.p > 0 && r.last.n === 1, 'a battle over midnight counts for the new season');
  T += 3 * 7 * 864e5;
  const before3 = fs.readFileSync(path.join(dir, 'state.json'));
  L = make();
  ok(prof(C).looks.length >= 2 && prof(C).leagues.even.past.length === 1 && prof(A).leagues.even.past.map((q) => q.n).join() === '3,1', 'who was away for weeks still has it');
  // the computer goes off after the file of the season, before the new one has begun: once more, and still only once
  fs.writeFileSync(path.join(dir, 'state.json'), before3);
  L = make();
  ok(prof(A).leagues.even.past.map((q) => q.n).join() === '3,1', 'a season ends once, also when the computer goes off in the middle');
  // seasons that ended before there were prizes
  const one = JSON.parse(fs.readFileSync(path.join(dir, 'seasons/1.json')));
  for (const l of LEAGUES) for (const p of one.leagues[l]) delete p.prizes;
  fs.writeFileSync(path.join(dir, 'seasons/1.json'), JSON.stringify(one));
  fs.appendFileSync(path.join(dir, 'matches.log'), '{"at":"20');
  L = make();
  ok(prof(C).looks.length >= 2, 'nor is one lost that ended before there were prizes, or by half a line in the log');
  ok(prof(who(8)).looks.length === 0 && prof(who(8)).leagues.even.top === 0, 'a stranger has nothing');
  r = L.does.ranked({});
  ok(r.season.n === 6 && r.season.start <= T && r.season.end > T && r.last.n === 3, 'the server was off for three weeks: the right season, and nothing lost');
  const short = path.join(dir, 'short');
  L = make({ dir: short, days: 1 / 1440 });
  r = L.does.ranked({});
  ok(r.season.end - r.season.start === 60000, 'the length is one number');
} finally {
  if (said.length) console.log([...new Set(said)].slice(0, 12).join('\n'));
  for (const x of dbs) x.close?.();
  await R.close?.();
  fs.rmSync(dir, { recursive: true, force: true });
}
over();
