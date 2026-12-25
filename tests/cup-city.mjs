// How do simple hands fare against the rivals of the four cities, each in the bowl of their city? Prints, checks nothing.
//   node tests/cup-city.mjs [battles each 40] [city=mexico,orem] [hands=lesson,mix] [hand=0] [arena=round]      hand: what the save has learnt, 0..100
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { build } from './sim-field.mjs';
import { Hand } from './sim-hands.mjs';
import { Bot } from '../game/js/rip/cup/bot.js';
import { forFun } from '../game/js/rip/cup/rivals.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { CITIES, PLACE } from '../game/js/rip/tour/cities.js';
import { stronger } from '../game/js/rip/tour/rules.js';
const spec = build({ core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string', level: 0 }),
  peopleOf = async (city) => {
    const m = await import(`../game/js/rip/cities/${city}/people.js`);
    return [...m.LOCALS, m.HERO, ...m.OTHERS.filter((p) => p.rival)];
  };
/** as stage/battle.js seats them */
function fun(who, arena, way, n, hand) {
  const seat = stronger(who),
    q = forFun({ skill: seat.skill }, hand),
    r = [0, 0, 0, 0]; // battles won, rounds won, rounds, ring outs among those lost
  for (let i = 0; i < n; i++) {
    const b = new Battle({ seed: 77 + i * 13, arena, specs: [spec, specOf(seat.ripper, { person: who.rival.shout, cord: seat.cord })] }), // prettier-ignore
      bot = new Bot({ seat: 1, seed: i * 57 + 3, skill: q.skill, style: seat.style, gentle: q.gentle }),
      me = new Hand(way, 0, i * 31 + 5, 24);
    while (b.winner < 0 && b.tick < 60 * 400) {
      b.step([me.think(b), bot.think(b)]);
      for (const e of b.events) if (e.type === 'finish') r[2]++, (r[3] += e.how === 'out' && e.seat === 0);
    }
    r[0] += b.winner === 0;
    r[1] += b.points[0];
  }
  return r;
}
if (!isMainThread) {
  for (const [i, city, id, ...j] of workerData)
    parentPort.postMessage([
      i,
      fun(
        (await peopleOf(city)).find((p) => p.id === id),
        ...j,
      ),
    ]);
} else {
  const O = {};
  let n = 40;
  for (const a of process.argv.slice(2)) {
    const [k, v] = a.split('=');
    if (v === undefined) n = +k;
    else O[k] = v.split(',');
  }
  const hands = O.hands || ['nothing', 'lean', 'dash', 'block', 'lesson', 'mix'],
    rows = [],
    got = [];
  for (const c of O.city || CITIES) for (const p of await peopleOf(c)) rows.push([c, p]);
  const jobs = rows.flatMap(([c, p]) => hands.map((h) => [c, p.id, O.arena?.[0] || PLACE[c].arena, h, n, +(O.hand?.[0] || 0)])).map((j, i) => [i, ...j]); // prettier-ignore
  await Promise.all(
    [0, 1, 2].map(
      (k) =>
        new Promise((ok, no) => {
          const w = new Worker(fileURLToPath(import.meta.url), { workerData: jobs.filter((_, i) => i % 3 === k) });
          w.on('message', ([i, r]) => (got[i] = r));
          w.on('error', no);
          w.on('exit', ok);
        }),
    ),
  );
  const pc = (a, b) => Math.round((100 * a) / (b || 1));
  console.log('rounds / battles won, %. Out: ring outs among the rounds "lesson" lost');
  console.log(''.padEnd(15), hands.map((h) => h.padStart(12)).join(''));
  rows.forEach(([, p], y) => {
    const line = hands.map((_, x) => got[y * hands.length + x]),
      l = line[hands.indexOf('lesson')];
    console.log(p.id.padEnd(15), line.map((r) => `${pc(r[1], r[2])} / ${pc(r[0], n)}`.padStart(12)).join(''), l ? String(pc(l[3], l[2] - l[1])).padStart(6) : ''); // prettier-ignore
  });
}
