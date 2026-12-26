import assert from 'node:assert/strict';
import { CITY } from '../game/js/rip/cities/cincinnati/map.js';
import { LINES } from '../game/js/rip/cities/cincinnati/lines.js';
import { RUN, TICKETS } from '../game/js/rip/cities/cincinnati/secrets.js';
import { LOCALS as locals, HERO as hero, RIPLORD as riplord } from '../game/js/rip/cities/cincinnati/people.js';
import { check } from '../game/js/rip/cities/kit/check.js';
import { runLine } from '../game/js/rip/cities/kit/line.js';
import { simOf } from '../game/js/rip/roam/sim.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { PLACE } from '../game/js/rip/tour/cities.js';
import { open } from '../game/js/rip/progress/save.js';
import { at } from '../game/js/rip/secrets/index.js';
import { card } from '../game/js/rip/tour/cards.js';
import { stamp, sticker, charm } from '../game/js/rip/tour/stamps.js';
const id = CITY.id;
const { bad, text, got, phys, place, free } = check(CITY, {
  lines: LINES,
  ways: {
    shop: [
      [0.3, 14.3],
      [
        [0, 9],
        [-9.3, 9],
      ],
    ],
    deck: [
      [11.5, 4.2],
      [
        [11.5, -3, 2.88],
        [11.55, -8.15, 2.88],
      ],
    ],
    cove: [
      [-7.5, 0],
      [
        [-11, -2],
        [-12.64, -3.6],
      ],
    ],
    panda: [
      [0.3, 14.3],
      [
        [3, 12.5],
        [7.94, 12.45],
      ],
    ],
  },
});
console.log(text, got);
assert.deepEqual(bad, []);
assert.equal(TICKETS.length, 5);
for (const [x, y, z] of TICKETS) assert(free(x, z, y) > 0.25);
const lap = runLine(simOf(place, phys, { person: 'p09' }), LINES.express);
assert(lap.t < RUN.secs);
for (const [x, y, z, r] of RUN.gates) assert(lap.path.some(([u, v, w]) => Math.hypot(x - u, y - v, z - w) < r));
console.log('Lap', lap.t.toFixed(2), 'seconds');
assert.equal(CITY.arena, PLACE[id].arena);
for (const draw of [card, stamp, sticker, charm]) {
  const svg = draw(id);
  assert.match(svg, /<svg/);
  assert.doesNotMatch(svg, /NaN|undefined/);
}
const save = open(null);
save.first('p04', { core: 'schnauzer' });
const tour = rules(save, (city) => (city === id ? { locals, hero, riplord } : null), { ready: () => true });
save.data.tour.cities[id] = { been: 1, found: 0, done: 0, beat: {} };
const beat = (p) => tour.after({ won: true, me: 0, seats: [{ person: 'p04' }, { person: p.id }] }, id);
for (const [i, p] of locals.entries()) assert.equal(beat(p).hero, i === 2);
assert.equal(beat(hero).creature, 'giraffe');
assert(!save.owned('core', 'giraffe') && save.unlocked('core', 'giraffe'));
assert.equal(tour.find(id).creature, 'redpanda');
assert(!save.owned('core', 'redpanda') && save.unlocked('core', 'redpanda'));
assert.equal(tour.page(id).riplord, 'early');
for (const q of at(id)) save.data.finds[q.id] = 1;
assert.equal(tour.page(id).riplord, 'ready');
assert(beat(riplord).crest);
assert.equal(tour.page(id).riplord, 'beaten');
assert(save.owned('sticker', 'crest_cincinnati'));
assert(!save.owned('core', 'tiger'));
assert(!beat(riplord).crest);
