// The computer player: the same buttons from the same battle, also after going back; better skill wins more; thinking costs next to nothing.
//   FULL=1 node tests/cup-bot.test.mjs     also prints the skill ladder and the five styles against each other (a minute or two)
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { Battle } from '../game/js/rip/sim/battle.js';
import { T } from '../game/js/tuning.js';
import { Bot, KEEP } from '../game/js/rip/cup/bot.js';
import { STYLES } from '../game/js/rip/cup/rivals.js';
import { specOf } from '../game/js/rip/parts/catalogue.js';
import { ARENAS, blank, BTN } from '../game/js/rip/words.js';
const spec = specOf({ ...blank(), bond: 34 }, { person: 'p01', cord: 'string' }),
  S = Object.keys(STYLES),
  fresh = (seed, arena) => new Battle({ seed, specs: [spec, spec], arena });
const MID = { skill: 0.5, style: 'rusher' };
let thinks = 0,
  spent = 0;
function play(a, b, seed) {
  const g = fresh(seed, ARENAS[seed % ARENAS.length]),
    p = [new Bot({ seat: 0, seed: seed * 7, ...a }), new Bot({ seat: 1, seed: seed * 13, ...b })];
  while (g.winner < 0 && g.tick < 28800) {
    const t = performance.now(),
      i = [p[0].think(g), p[1].think(g)];
    spent += performance.now() - t;
    thinks += 2;
    g.step(i);
  }
  return g.winner;
}
/** how often a beats b, in percent, from both seats */
const rate = (a, b, n) => {
  let w = 0;
  for (let i = 1; i <= n; i++) w += i % 2 ? play(a, b, i) === 0 : play(b, a, i) === 1;
  return Math.round((100 * w) / n);
};
// a few battles of many, for one of the workers further down
if (!isMainThread) {
  const [x, from, to] = workerData;
  let w = 0;
  for (let i = from; i < to; i++) w += i % 2 ? play(x, MID, i) === 0 : play(MID, x, i) === 1;
  parentPort.postMessage(w);
  process.exit();
}
// the same twice, and the same again after going back a few ticks and playing them once more, as an online session does
// on every arena, and in sudden death, which comes early here so that it is seen
const at = T.ripSudden.at;
let sudden = 0;
T.ripSudden.at = 4;
for (const [n, arena] of ARENAS.entries()) {
  const style = S[n % S.length],
    log = [],
    run = (redo) => {
      const g = fresh(5, arena),
        p = [0, 1].map((seat) => new Bot({ seat, seed: 9 + seat, skill: 0.6, style })),
        said = [];
      let was = null;
      while (g.tick < 2600 && g.winner < 0) {
        if (redo && g.tick % 100 === 40) was = g.save();
        if (redo && was && g.tick % 100 === 52) {
          g.load(was);
          was = null;
        }
        const t = g.tick,
          i = p.map((b) => ({ ...b.think(g) }));
        said[t] = JSON.stringify(i);
        g.step(i);
        if (g.bag.sudden) sudden++;
      }
      return said;
    };
  log.push(run(false), run(false), run(true));
  assert.deepEqual(log[0], log[1], `${style} ${arena}: the same again`);
  assert.deepEqual(log[0], log[2], `${style} ${arena}: the same after going back`);
}
T.ripSudden.at = at;
assert(sudden > 1000, 'they were in sudden death');
assert(KEEP > 60);
// only what a person can press: small whole numbers, and a button is let go before it is pressed again
{
  const g = fresh(3),
    p = [0, 1].map((seat) => new Bot({ seat, seed: 4, skill: 1, style: S[seat] })),
    was = [0, 0];
  while (g.tick < 4000 && g.winner < 0) {
    const i = p.map((b) => ({ ...b.think(g) }));
    i.forEach((q, s) => {
      assert(Number.isInteger(q.x) && Number.isInteger(q.z) && Math.abs(q.x) <= 127 && Math.abs(q.z) <= 127);
      assert(!(q.b & was[s] & (BTN.DASH | BTN.GUARD)), 'held');
      was[s] = q.b;
    });
    g.step(i);
  }
}
// on all arenas, and often enough: 400 battles each, so that 65 cannot come out as 59
const many = async (skill, n = 400) => {
    const won = await Promise.all(
      [0, 1, 2].map(
        (k) =>
          new Promise(
            (ok, no) =>
            new Worker(fileURLToPath(import.meta.url), { workerData: [{ skill, style: 'rusher' }, 1 + Math.floor((n * k) / 3), 1 + Math.floor((n * (k + 1)) / 3)] }).on('message', ok).on('error', no), // prettier-ignore
          ),
      ),
    );
    return Math.round((100 * won.reduce((a, b) => a + b)) / n);
  },
  low = await many(0.1),
  high = await many(1);
rate({ skill: 0.1, style: 'rusher' }, MID, 4); // how quick a think is, here
assert(low <= 38 && high >= 62, `skill counts: ${low} ${high}`);
assert(spent / thinks < 0.05, 'a think is quick');
console.log(`  a think ${((1000 * spent) / thinks).toFixed(1)} µs, skill .1 wins ${low}%, 1 wins ${high}% against .5`);
if (process.env.FULL) {
  const n = 20,
    K = [0, 0.25, 0.5, 0.75, 1];
  console.log('  skill against .5   ' + K.join('  '));
  for (const s of S) console.log('  ' + s.padEnd(18), K.map((k) => rate({ skill: k, style: s }, { skill: 0.5, style: s }, n)).join('  ')); // prettier-ignore
  console.log('  style against style, both .6: ' + S.join(' '));
  for (const a of S) console.log('  ' + a.padEnd(18), S.map((b) => (a === b ? '--' : rate({ skill: 0.6, style: a }, { skill: 0.6, style: b }, n))).join('  ')); // prettier-ignore
}
