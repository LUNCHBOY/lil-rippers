// Does the strength of a player keep up with the regions? Somebody made up goes from the house to the last city: real people, real battles
// (a computer player of a fixed skill holds the cord), the real save. They finish the journal and beat each Riplord to earn their next ticket. Prints tables, checks nothing. Slow: about ten seconds for one of them.
//   node tests/progress-regions.mjs [how many of each, 2] [skill=.45,.6,.75] [spend=well,badly,mixed,quick] [until=seattle] [hand=100]
//        hand=100: everybody as good as they are. Left out: as in the game, where whoever loses a lot meets somebody a little kinder (forFun)
//   node tests/progress-regions.mjs rounds [battles 60] [skill=.6]      how long rounds are and how they end, both as strong as the region
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { atHome, casual, forFun } from '../game/js/rip/cup/rivals.js';
import { PARTS, specOf, strengthAt, strengthOf } from '../game/js/rip/parts/catalogue.js';
import { REGIONS } from '../game/js/rip/parts/strength.js';
import { open } from '../game/js/rip/progress/save.js';
import { at as secretsOf } from '../game/js/rip/secrets/index.js';
import { Tally } from '../game/js/rip/stage/tally.js';
import { NEIGHBOURS, RIPLORD } from '../game/js/rip/folk/neighbours.js';
import { seatOf } from '../game/js/rip/folk/town.js';
import { PLACE, region } from '../game/js/rip/tour/cities.js';
import { rules } from '../game/js/rip/tour/rules.js';

const ORDER = ['home', ...REGIONS.map((r) => r.id)],
  CASTS = ['p04', 'p10', 'p08', 'p06', 'p02', 'p16', 'p11', 'p12', 'p01', 'p13', 'p15', 'p05', 'p09', 'p07', 'p03', 'p17', 'p18', 'luke', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'lucien', 'shen', 'yiming', 'alex', 'jason'], // prettier-ignore
  known = { alley: { locals: NEIGHBOURS, hero: null, riplord: RIPLORD } },
  shoutOf = (p) => p?.rival?.shout || p?.id || p;
async function load(id) {
  if (id === 'home' || known[id]) return;
  const m = await import(`../game/js/rip/cities/${id}/people.js`);
  known[id] = { locals: m.LOCALS, hero: m.HERO, riplord: m.RIPLORD };
}
/** one battle, as stage/battle.js makes it. -> the result, with the seconds of its rounds */
function fight({ mine, seat, skill, seed, arena, hand, style = 'rusher' }) {
  const b = new Battle({ seed, arena, specs: [specOf(mine, { person: 'p02', cord: 'string' }), specOf(seat.ripper, { ...seat, person: shoutOf(seat.person) })], rules: { toWin: 3 } }), // prettier-ignore
    q = seat.soft ? seat : forFun({ skill: seat.skill }, hand, strengthOf(seat.ripper, seat) - strengthOf(mine)),
    bots = [new Bot({ seat: 0, seed, skill, style }), new Bot({ seat: 1, seed: seed + 1, skill: q.skill, gentle: seat.gentle ?? (q.gentle || 0), style: seat.style })], // prettier-ignore
    t = new Tally(0),
    long = [];
  let from = 0;
  while (b.winner < 0 && b.tick < 60 * 400) {
    t.see(b);
    b.step(bots.map((o) => o.think(b)));
    for (const e of b.events) {
      t.on(e, b);
      if (e.type === 'fight') from = b.tick;
      if (e.type === 'finish') long.push((b.tick - from) / 60);
    }
  }
  return { ...t.result(b, [{ person: 'p02', ripper: mine }, seat]), long };
}
/** everything there is money for, the most strength for a coin first. badly: only things to look at */
function spend(save, how, log) {
  if (how === 'badly') return;
  for (;;) {
    const r = save.active(),
      was = strengthOf(r),
      l = [];
    for (const slot of ['crown', 'weight', 'tip']) {
      const s = save.step(slot, r[slot]);
      if (!s.why)
        l.push([(strengthOf(save.better(r, slot)) - was) / s.price, () => (save.improve(slot, r[slot]), log.improved++, (log.on.improve += s.price))]);
      for (const p of PARTS[slot]) {
        if (save.owned(slot, p.id) || save.why(slot, p.id)) continue;
        const gain = strengthOf(save.wear(r, slot, p.id)) - was;
        if (gain > 0) l.push([gain / p.price, () => (save.buy(slot, p.id), save.fit(r.id, slot, p.id), log.bought++, (log.on.parts += p.price))]); // prettier-ignore
      }
    }
    if (!l.length) return;
    l.sort((a, b) => b[0] - a[0])[0][1]();
  }
}
async function career({ skill, how, seed, until, hand }) {
  const save = open(null, { random: () => 0.4, now: () => 1 }),
    T = rules(save, (id) => known[id] || null, { stands: new Set(ORDER), now: () => 1 }),
    shopping = [],
    out = [];
  save.first('p02', { core: 'schnauzer' });
  let k = seed * 1000;
  for (const id of ORDER) {
    await load(id);
    const earned = save.data.stats.earned;
    if (id !== 'home' && id !== 'alley' && !T.go(id).ok) throw new Error('No ticket for ' + id);
    const row = { id, at: strengthOf(save.active()), coins: 0, battles: 0, won: 0, late: strengthAt(id).at, purse: save.data.coins, improved: 0, bought: 0, on: { improve: 0, parts: 0 }, ends: { spent: 0, out: 0, broke: 0 }, long: [], lord: -1 }, // prettier-ignore
      seats =
        id === 'home'
          ? CASTS.slice(0, 5).map((p) => () => atHome(p, save.active()))
          : id === 'alley'
            ? [...CASTS.slice(0, 10).filter((p) => p !== 'p02').map((p) => () => seatOf({ id: p, name: p })), ...NEIGHBOURS.filter((n) => n.rival).map((n) => () => seatOf(n))] // prettier-ignore
            : [...known[id].locals, known[id].hero].filter((p) => p.rival).map((p) => () => T.seat(id, p.id)),
      go = (seat) => {
        const r = fight({ mine: save.active(), seat, skill, seed: ++k * 7, arena: region(id)?.arena || 'round', hand: hand ?? save.data.stats.hand }); // prettier-ignore
        save.battle(r);
        if (id !== 'home') T.after(r, id);
        save.care(save.active().id);
        row.battles++;
        row.won += (r.won ?? r.winner === 0) ? 1 : 0;
        row.long.push(...r.long);
        for (const f of r.finishes) row.ends[f.how]++;
        while (shopping.length) {
          const purchase = save.buy(...shopping[0]);
          if (purchase.why === 'coins' || purchase.why === 'locked') break;
          if (!purchase.ok) throw new Error(`${id}: ${shopping[0]} unavailable (${purchase.why})`);
          shopping.shift();
          row.on.extras = (row.on.extras || 0) + purchase.part.price;
        }
        if (!shopping.length) spend(save, how, row);
        return r.won ?? r.winner === 0;
      };
    // Both shopping routes buy real items alongside gear. Quick skips optional opponents.
    const quick = how === 'quick';
    if (quick || how === 'mixed') {
      const basket = {
        alley: ['pattern', 'stars'], mexico: ['cord', 'zip'], orem: ['core', 'crab'],
        malibu: ['finish', 'metal'], timp: ['topper', 'party'], leshan: ['trail', 'sparks'],
      };
      if (basket[id]) shopping.push(basket[id]);
      if (how === 'mixed' && PLACE[id]) shopping.push(['core', PLACE[id].hero]);
    }
    const beat = (seat) => {
      for (let attempt = 1; attempt <= 50; attempt++) if (go(seat())) return attempt;
      throw new Error(`Stalled in ${id} after 50 attempts`);
    };
    if (id === 'home') {
      for (const seat of seats.slice(0, quick ? 1 : seats.length)) go(seat());
    } else {
      if (!quick && id === 'alley') for (const seat of seats.slice(0, 9)) go(seat());
      for (const who of known[id].locals) {
        if (!who.rival) T.meet(id, who.id);
        else beat(() => id === 'alley' ? seatOf(who) : T.seat(id, who.id));
      }
      if (known[id].hero) beat(() => T.seat(id, known[id].hero.id));
      if (PLACE[id]) T.find(id);
    }
    for (const s of secretsOf(id)) save.find(s.id);
    row.left = strengthOf(save.active());
    if (known[id]?.riplord) {
      if (T.page(id).riplord !== 'ready') throw new Error('Incomplete journal in ' + id);
      row.lord = +(beat(() => T.seat(id, known[id].riplord.id)) === 1);
    }
    row.coins = save.data.stats.earned - earned;
    row.after = strengthOf(save.active());
    row.kept = save.data.coins;
    out.push(row);
    if (id === until) break;
  }
  return out;
}
const pc = (a, b) => Math.round((100 * a) / (b || 1)),
  mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] || 0,
  mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
if (!isMainThread) {
  for (const j of workerData) parentPort.postMessage([j, await career(j)]);
} else {
  const O = {},
    plain = [];
  for (const a of process.argv.slice(2)) {
    const [k, v] = a.split('=');
    if (v === undefined) plain.push(k);
    else O[k] = v.split(',');
  }
  const skills = (O.skill || ['.45', '.6', '.75']).map(Number);
  if (plain[0] === 'rounds') {
    const N = +plain[1] || 60;
    console.log(
      'both as strong as the region, the same skill: seconds of a round, half of them under; how they end, spent out broke, %',
    );
    for (const id of ORDER) {
      const long = [], ends = { spent: 0, out: 0, broke: 0 }; // prettier-ignore
      for (let i = 0; i < N; i++) {
        const [a, b] = [i, i + 7].map((k) => casual(CASTS[k % 13]).ripper),
          s = strengthAt(id).at,
          own = {
            seat: {
              ripper: b,
              cord: 'string',
              person: 'p03',
              skill: skills[0],
              gentle: 0,
              soft: 1,
              style: 'mirror',
              strength: s,
            },
          };
        own.mine = a;
        // mine is brought to the same strength by way of a seat, too
        const B = new Battle({ seed: 5 + i * 13, arena: 'round', specs: [specOf({ ...a, bond: 75 }, { person: 'p02', cord: 'string', strength: s }), specOf({ ...b, bond: 75 }, { person: 'p03', cord: 'string', strength: s })] }), // prettier-ignore
          bots = [0, 1].map((k) => new Bot({ seat: k, seed: i * 5 + k, skill: skills[0], style: ['rusher', 'mirror'][(k + i) % 2] })); // prettier-ignore
        let from = 0;
        while (B.winner < 0 && B.tick < 24000) {
          B.step(bots.map((o) => o.think(B)));
          for (const e of B.events) {
            if (e.type === 'fight') from = B.tick;
            if (e.type === 'finish') long.push((B.tick - from) / 60), ends[e.how]++;
          }
        }
      }
      const n = long.length;
      console.log(id.padEnd(10), String(strengthAt(id).at).padStart(4), mid(long).toFixed(1).padStart(6), Object.values(ends).map((v) => String(pc(v, n)).padStart(4)).join(''), `  over 15 s ${pc(long.filter((v) => v > 15).length, n)}%`); // prettier-ignore
    }
  } else {
    const N = +plain[0] || 2,
      jobs = (O.spend || ['well']).flatMap((how) => skills.flatMap((skill) => Array.from({ length: N }, (_, i) => ({ skill, how, seed: i + 1, until: O.until?.[0], hand: O.hand && +O.hand[0] })))), // prettier-ignore
      got = [];
    await Promise.all([0, 1].map((k) => new Promise((ok, no) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: jobs.filter((_, i) => i % 2 === k), argv: process.argv.slice(2) });
      w.on('message', (m) => got.push(m)).on('error', no).on('exit', ok);
    }))); // prettier-ignore
    for (const how of O.spend || ['well'])
      for (const skill of skills) {
        const all = got.filter(([j]) => j.how === how && j.skill === skill).map((g) => g[1]);
        console.log(`\nskill ${skill}, spends ${how}. region: strength there | on arrival, when leaving, after the Riplord | coins earned, kept | battles, won % | Riplord on first try | round half under, spent out broke % | parts, improved (gear, bench, extras)`); // prettier-ignore
        for (let i = 0; i < all[0].length; i++) {
          const l = all.map((c) => c[i]),
            of = (f) => Math.round(mean(l.map(f))),
            long = l.flatMap((r) => r.long);
          console.log(l[0].id.padEnd(10), String(l[0].late).padStart(4), '|', String(of((r) => r.at)).padStart(4), String(of((r) => r.left)).padStart(4), String(of((r) => r.after)).padStart(4), '|', String(of((r) => r.coins)).padStart(5), String(of((r) => r.kept)).padStart(5), '|', String(of((r) => r.battles)).padStart(3), String(pc(l.reduce((a, r) => a + r.won, 0), l.reduce((a, r) => a + r.battles, 0))).padStart(4), '|', `${l.filter((r) => r.lord > 0).length}/${l.length}`, '|', mid(long).toFixed(1).padStart(5), ['spent', 'out', 'broke'].map((k) => String(pc(l.reduce((a, r) => a + r.ends[k], 0), long.length)).padStart(3)).join(' '), '|', of((r) => r.bought), of((r) => r.improved), `(${of((r) => r.on.parts)} ${of((r) => r.on.improve)} ${of((r) => r.on.extras || 0)})`); // prettier-ignore
        }
      }
  }
}
