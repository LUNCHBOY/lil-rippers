// The same Lil Ripper twice, only the tip differs: how often does the first one win on this ground? Played by the cup's own computer players,
// because they use the lane and the walls. 300 matches are right to about 3 points, 40 only to 8.
//   node tests/sim-tips.mjs [matches 300] twin,cone,rubber gaps,rubber,spring [group.key=value ...]
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { set } from '../game/js/tuning.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { build } from './sim-field.mjs';
const STYLES = ['rusher', 'waiter', 'dancer', 'gambler', 'mirror'],
  same = { core: 'cat', crown: 'trio', weight: 'washer', cord: 'string', level: 0 },
  file = fileURLToPath(import.meta.url);
function match([arena, a, b], n) {
  const f = n % 2, // who sits where
    specs = [a, b].map((tip) => build({ ...same, tip })),
    at = (s) => STYLES[((n >> 1) * 3 + (s ^ f) * 2) % 5];
  if (f) specs.reverse();
  const c = new Battle({ arena, seed: n + 1, specs }),
    bots = [0, 1].map((s) => new Bot({ seat: s, seed: n * 2 + s, skill: 0.6, style: at(s) }));
  while (c.winner < 0) c.step(bots.map((x) => x.think(c)));
  return +(c.winner === f);
}
/** pairs of [arena, tip, other tip]: in how many of 100 the first tip wins */
export async function tips(pairs, n = 300, sets = [], by = 4) {
  const won = pairs.map(() => 0);
  await Promise.all(
    [...Array(by).keys()].map(
      (k) =>
        new Promise((ok, no) => {
          const w = new Worker(file, { workerData: { tips: 1, pairs, n, sets, k, by } });
          w.on('message', (l) => l.forEach((v, i) => (won[i] += v)));
          w.on('error', no);
          w.on('exit', ok);
        }),
    ),
  );
  return won.map((v) => Math.round((100 * v) / n));
}
if (!isMainThread && workerData?.tips) {
  const { pairs, n, sets, k, by } = workerData;
  for (const [key, v] of sets) set(key, v);
  parentPort.postMessage(pairs.map((p) => { let s = 0; for (let i = k; i < n; i += by) s += match(p, i); return s; })); // prettier-ignore
} else if (process.argv[1] === file) {
  const a = process.argv.slice(2),
    pairs = a.filter((q) => q.includes(',')).map((q) => q.split(',')),
    n = +a.find((q) => +q) || 300,
    r = await tips(pairs, n, a.filter((q) => q.includes('=')).map((q) => [q.split('=')[0], +q.split('=')[1]])); // prettier-ignore
  pairs.forEach(([x, y, z], i) => console.log(`${x}: ${y} beats ${z} ${r[i]}%`));
}
