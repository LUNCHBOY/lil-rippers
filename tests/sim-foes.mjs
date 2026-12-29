// How do simple hands fare against the people of the game? The table of docs/notes/cup.md, made by one script. Prints, checks nothing.
//   node tests/sim-foes.mjs [battles each 40] [who=p04,p10] [hands=block,lesson] [group.key=value ...]     for fun, plain bowl
//   node tests/sim-foes.mjs cup [cups 40] [hands=lesson,mix]          the First Cup: battles won in each round, first, second and third try
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { set } from '../game/js/tuning.js';
import { build } from './sim-field.mjs';
import { Hand } from './sim-hands.mjs';
import { Bot } from '../game/js/rip/cup/bot.js';
import { casual, dressed, forFun } from '../game/js/rip/cup/rivals.js';
import { makeCup, setup, next, report, settle } from '../game/js/rip/cup/bracket.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
const LATE = 24, // .4 s
  // from the easiest to the hardest
  ALL = ['p04', 'p10', 'p08', 'p06', 'p02', 'p16', 'p11', 'p12', 'p01', 'p13', 'p15', 'p05', 'p09', 'p07', 'p03', 'p14', 'p17', 'p18', 'luke', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'lucien', 'shen', 'yiming', 'alex', 'jason'], // prettier-ignore
  spec = build({ core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string', level: 0 });
/** hands in seat 0 against a computer player in seat 1, or the other way round */
function play(b, bot, way, seat, seed) {
  const hand = new Hand(way, seat, seed, LATE);
  while (b.winner < 0 && b.tick < 60 * 400) b.step([0, 1].map((s) => (s === seat ? hand.think(b) : bot.think(b))));
  return b;
}
function fun(id, way, n) {
  const seat = forFun(dressed(casual(id), 'round'), 0),
    r = [0, 0, 0, 0]; // battles won, rounds won, rounds, ring outs among those lost
  for (let i = 0; i < n; i++) {
    const b = new Battle({ seed: 77 + i * 13, arena: 'round', specs: [spec, specOf(seat.ripper, seat)] }),
      bot = new Bot({ seat: 1, seed: i * 57 + 3, skill: seat.skill, style: seat.style, gentle: seat.gentle || 0 }),
      step = b.step.bind(b);
    b.step = (x) => {
      step(x);
      for (const e of b.events) if (e.type === 'finish') r[2]++, (r[3] += e.how === 'out' && e.seat === 0);
    };
    play(b, bot, way, 0, i * 31 + 5);
    r[0] += b.winner === 0;
    r[1] += b.points[0];
  }
  return r;
}
/** the hand always goes on to the next round, whatever happened, so that every round is measured equally often */
function cups(way, kind, n) {
  const won = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    let c = makeCup({ id: 'alley', seed: 900 + i * 7, kind, humans: [{ id: 'me', person: 'p02', cord: 'string', ripper: { core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', level: 0 } }] }); // prettier-ignore
    for (let k = 0; k < 3; k++) {
      c = settle(c);
      const m = next(c).find((q) => q.human),
        s = setup(c, m.id),
        me = c.seats[s.match.a].human ? 0 : 1,
        specs = [...s.specs];
      specs[me] = spec;
      const b = play(
        new Battle({ seed: s.seed, arena: s.arena, rules: s.rules, specs }),
        s.bots[1 - me],
        way,
        me,
        i * 31 + k,
      );
      won[k] += b.winner === me;
      c = report(c, m.id, me, me ? [0, 3] : [3, 0]);
    }
  }
  return won;
}
if (!isMainThread) {
  for (const [k, v] of workerData.sets) set(k, v);
  for (const [i, j] of workerData.jobs) parentPort.postMessage([i, workerData.cup ? cups(...j) : fun(...j)]);
} else {
  const words = [], O = {}, sets = []; // prettier-ignore
  for (const a of process.argv.slice(2)) {
    const [k, v] = a.split('=');
    if (v === undefined) words.push(a);
    else if (k.includes('.')) sets.push([k, +v]);
    else O[k] = v.split(',');
  }
  const cup = words[0] === 'cup',
    n = +words[cup ? 1 : 0] || 40,
    hands = O.hands || (cup ? ['lesson', 'mix'] : ['nothing', 'lean', 'dash', 'block', 'lesson', 'mix']),
    rows = cup ? [0, 1, 2] : O.who || ALL,
    jobs = rows.flatMap((w) => hands.map((h) => (cup ? [h, w, n] : [w, h, n]))).map((j, i) => [i, j]),
    got = [],
    BY = 3;
  await Promise.all(
    [...Array(BY).keys()].map(
      (k) =>
        new Promise((ok, no) => {
          const w = new Worker(fileURLToPath(import.meta.url), { workerData: { cup, sets, jobs: jobs.filter((_, i) => i % BY === k) } }); // prettier-ignore
          w.on('message', ([i, r]) => (got[i] = r));
          w.on('error', no);
          w.on('exit', ok);
        }),
    ),
  );
  const pc = (a, b) => Math.round((100 * a) / (b || 1));
  console.log(cup ? 'First Cup, battles won in round 1 / 2 / 3, %' : 'rounds / battles won, %' + (hands.includes('lesson') ? '. Out: ring outs among the rounds "lesson" lost' : '')); // prettier-ignore
  console.log(''.padEnd(8), hands.map((h) => h.padStart(12)).join(''));
  rows.forEach((w, y) => {
    const line = hands.map((_, x) => got[y * hands.length + x]);
    if (cup) return console.log(`try ${w + 1}`.padEnd(8), line.map((r) => r.map((v) => pc(v, n)).join(' ').padStart(12)).join('')); // prettier-ignore
    const l = line[hands.indexOf('lesson')];
    console.log(w.padEnd(8), line.map((r) => `${pc(r[1], r[2])} / ${pc(r[0], n)}`.padStart(12)).join(''), l ? String(pc(l[3], l[2] - l[1])).padStart(6) : ''); // prettier-ignore
  });
}
