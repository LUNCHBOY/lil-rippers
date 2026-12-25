// What stage tells the save after a battle
import assert from 'node:assert/strict';
import { Tally } from '../game/js/rip/stage/tally.js';
const t = new Tally(1);
for (const e of [
  { type: 'rip', seat: 1, perfect: true },
  { type: 'rip', seat: 0, perfect: true },
  { type: 'hit', seat: 1, by: 1, force: 0.4 },
  { type: 'hit', seat: 0, by: 0, force: 0.9 },
  { type: 'hit', seat: 1, by: 1, force: 0.7 },
  { type: 'guard', seat: 1, perfect: false },
  { type: 'guard', seat: 1, perfect: true },
  { type: 'dash', seat: 1 },
  { type: 'finish', seat: 0, how: 'out' },
  { type: 'point', seat: 1, points: 1 },
])
  t.on(e, { rippers: [{ whole: 0.6 }, { whole: 0.08 }] });
for (let i = 0; i < 96; i++) t.frame(1 / 60, 0.4);
const r = t.result({ winner: 1, points: [0, 1] }, [{}, {}]);
assert.deepEqual(r.stats, { hits: 2, perfectGuards: 1, perfectRips: 1, dashes: 1, specials: 0, sigs: 0, shouts: 0, bestHit: 0.7, seconds: 2, spinLeft: 0.4, healthLeft: 0.08, saves: 0 }); // prettier-ignore
assert.deepEqual(r.finishes, [{ how: 'out', seat: 1, points: 1, healthLeft: 0.08 }]);
assert.equal(r.won, true);
// sudden death stands on `finish`, and only for that round
for (const sudden of [1, 0])
  t.on({ type: 'finish', seat: 0, how: 'broke', sudden }), t.on({ type: 'point', seat: 1, points: 1 });
assert.deepEqual(r.finishes.map((f) => f.sudden), [undefined, 1, undefined]); // prettier-ignore
// the other one left in the middle of a round: what the winner has right now
assert.equal(t.result({ winner: 0, toWin: 3, points: [0, 1], rippers: [{ whole: 0.3 }, { whole: 1 }] }, []).stats.healthLeft, 0.3); // prettier-ignore
assert.equal(new Tally(-1).result({ winner: 0, points: [3, 0] }, []).won, false);
