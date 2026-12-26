// The mall in Orem without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room.
import assert from 'node:assert/strict';
import { check } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/orem/map.js';
import { LINES } from '../game/js/rip/cities/orem/lines.js';
import { WEST } from '../game/js/rip/cities/orem/plan.js';
import { Dust, SECS, FREE } from '../game/js/rip/cities/orem/dust.js';
import { SIGNS } from '../game/js/rip/cities/orem/signs.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'over the bridge to the big store': [[-53.9, WEST], [[-56.8, WEST, 0.32], [-59.45, WEST]]],
      'the steps round the trunk': [[-6.95, -35.4], [[-6.8, -36.9, 0.6], [-6.0, -38.3, 1.2], [-3.4, -39.05, 2.0], [-2.45, -37.1, 2.52]]],
      'along the ledge over the shops': [[8.72, -8.0, 3.42], [[8.72, -5.0, 3.42]]],
      'over the bowl on the planks': [[4.6, 3.3, 5.92], [[4.6, 0, 5.92], [4.6, -3.3, 5.92]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log(
  'signs nobody hung up:',
  Object.keys(SIGNS).filter((k) => !used.has(k)),
);
// the dig, played by a hand that goes along the bone in rows and leaves what is bare, and by one that rubs where it likes
const play = (which, turn, careful) => {
  const D = new Dust(which, turn),
    dt = 1 / 60;
  let t = 0;
  for (; t < SECS && !D.won && !D.lost; t += dt) {
    // rows from the back to the front, 9 s for one time over the square. The careful one lifts the brush where it is bare
    const u = (t / 9) % 1, row = Math.floor(u * 7), k = u * 7 - row, x = (row % 2 ? 1 - 2 * k : 2 * k - 1) * 0.6, z = -0.38 + row * 0.127; // prettier-ignore
    if (careful ? !D.bare(x, z) : 1) careful ? D.brush(x, z, dt) : D.brush(0.1 * Math.sin(t * 3), 0.02, dt);
  }
  // what shows as bone (dig.js) is what counts, no more and no less
  const bone = D.sand.filter((s, k) => D.bone[k] > 0 && s < FREE).length;
  assert.ok(Math.abs(D.free - bone / D.n) < 1e-9);
  return { won: D.won, lost: D.lost, t, free: D.free, marks: D.marks.length };
};
for (const which of [0, 1, 2])
  for (const turn of [1, -1]) {
    const good = play(which, turn, true),
      rough = play(which, turn, false);
    console.log('the dig', which, turn, good, rough);
    assert.ok(good.won, 'a careful hand frees the bone');
    assert.ok(rough.lost || !rough.won, 'rubbing in one place does not');
  }
