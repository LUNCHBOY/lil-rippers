// Check replay, legal inputs and the time spent thinking.
import assert from 'node:assert/strict';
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
for (let i = 1; i <= 4; i++) play({ skill: 0.1, style: 'rusher' }, MID, i);
assert(spent / thinks < 0.05, 'a think is quick');
