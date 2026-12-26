// Is every part a trade, and does a starter stand a chance? Bots of the same skill with random parts. Not one of the tests: it takes as long as
// you say, and what it finds depends on the simulation as much as on the catalogue.   node tests/parts-fair.mjs [seconds = 40]
import { IDS } from '../game/js/rip/words.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { Battle } from '../game/js/rip/sim/battle.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { Tally } from '../game/js/rip/stage/tally.js';
import { BIG } from '../game/js/rip/progress/achievements.js';
import { PHASE } from '../game/js/rip/words.js';
const LONG = (+process.argv[2] || 40) * 1000,
  STYLES = ['rusher', 'waiter', 'dancer', 'gambler', 'mirror'],
  T0 = Date.now(),
  tally = {},
  seen = [];
let s = 7;
const rand = () => (s = (s * 48271) % 2147483647) / 2147483647,
  pick = (l) => l[Math.floor(rand() * l.length)],
  any = () => ({ ...Object.fromEntries(Object.keys(IDS).map((k) => [k, pick(IDS[k])])), bond: 75 });
function fight(pair) {
  const b = new Battle({ seed: 1 + Math.floor(rand() * 1e9), specs: pair.map((r) => specOf(r, { person: 'p03', cord: r.cord })), rules: { toWin: 3 } }), // prettier-ignore
    bots = [0, 1].map((seat) => new Bot({ seat, seed: Math.floor(rand() * 1e9), skill: 0.55, style: pick(STYLES) }));
  const y = new Tally(0);
  for (let t = 0; b.winner < 0 && t < 60 * 300; t++) {
    b.step(bots.map((q) => q.think(b)));
    for (const e of b.events) y.on(e);
    if (b.phase === PHASE.FIGHT) y.frame(1 / 60, b.rippers[0].spin);
  }
  seen.push(y);
  return b.winner;
}
let n = 0;
while (Date.now() - T0 < LONG * 0.75) {
  const pair = [any(), any()],
    w = fight(pair);
  n++;
  if (w >= 0)
    pair.forEach((r, i) => {
      for (const k in IDS) {
        const e = (tally[k + r[k]] ||= [0, 0]);
        e[0] += i === w;
        e[1]++;
      }
    });
}
console.log(`${n} battles. How often each part wins, 50 is fair`);
for (const k in IDS)
  console.log(k.padEnd(7), IDS[k].map((id) => [id, tally[k + id] || [0, 1]]).map(([id, [w, m]]) => `${id} ${Math.round((100 * w) / m)}±${Math.round(50 / Math.sqrt(m))}`).join('  ')); // prettier-ignore
const rounds = seen.reduce((a, y) => a + y.finishes.length, 0),
  all = (f) => seen.reduce((a, y) => a + f(y), 0),
  share = (how) => all((y) => y.finishes.filter((f) => f.how === how).length) / rounds;
console.log('for SEEN in progress-pace.test.mjs:', Object.fromEntries(Object.entries({ out: share('out'), broke: share('broke'), guards: all((y) => y.stats.perfectGuards) / rounds, rips: all((y) => y.stats.perfectRips) / rounds, big: all((y) => +(y.stats.bestHit >= BIG)) / seen.length, round: all((y) => y.stats.seconds) / rounds, 'rounds a battle': rounds / seen.length }).map(([k, v]) => [k, +v.toFixed(2)]))); // prettier-ignore
let won = 0,
  m = 0;
while (Date.now() - T0 < LONG) {
  const w = fight([
    { core: pick(['schnauzer', 'crab', 'gull']), crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string', bond: 75 },
    {
      core: pick(['octopus', 'chili']),
      crown: 'bramble',
      weight: 'gyro',
      tip: pick(['wheel', 'needle']),
      cord: 'chain',
      bond: 75,
    },
  ]);
  if (w >= 0) m++, (won += w === 0);
}
console.log(`starters against the dearest parts: ${Math.round((100 * won) / m)}% of ${m}`);
