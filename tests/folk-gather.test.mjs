// The Riplord is ready: everybody comes to the bowl, nobody jumps, nobody stands in somebody else, the way to the bowl stays free, and
// afterwards they all find back into their day. Then two hundred metres of trail: a day there is made quickly, too.
import assert from 'node:assert';
import { Day, LONG } from '../game/js/rip/folk/day.js';
import { Gather } from '../game/js/rip/folk/gather.js';
import { townOf } from '../game/js/rip/folk/town.js';
import { NEIGHBOURS } from '../game/js/rip/folk/neighbours.js';
import { SEATS, STANDS, PATHS, BOWL_AT } from '../game/js/rip/alley/plan.js';
const { hypot, atan2, abs, PI } = Math,
  CAST = Array.from({ length: 13 }, (_, i) => 'p' + String(i + 2).padStart(2, '0')),
  LORD = { id: 'lord', at: [['bikes-keeper', 'sit', 200], ['bikes-keeper', 'idle', 60]], early: ['a', 'b', 'c'], ready: 'd', beaten: 'e' }; // prettier-ignore
const town = townOf({ name: 'x', folk: { ...townOf({ name: 'alley' }, 'p01'), riplord: LORD } }, 'p01');
assert(town.people.at(-1) === LORD && !town.duelists.includes('lord'));
const day = new Day({ seed: 7, people: [...CAST, ...NEIGHBOURS.map((n) => n.id), 'lord'], seats: SEATS, stands: STANDS, paths: PATHS, bowl: BOWL_AT, habits: town }), // prettier-ignore
  ids = day.people,
  far = (a, b) => hypot(a.x - b.x, a.z - b.z);
// they have a place of their own, all day
for (let t = 0; t < LONG; t += 3) for (const id of ids) assert((day.where(id, t).place.id === 'bikes-keeper') === (id === 'lord') || day.where(id, t).walk, id); // prettier-ignore
for (const start of [100, 431, 700, 2 * LONG - 12]) {
  const g = new Gather(day, { lord: 'lord', now: start, small: (id) => id === 'p07' || id === 'p10' }),
    was = {};
  let t = start,
    all = 0;
  const step = () => {
    const at = {};
    for (const id of ids) {
      const o = (at[id] = { ...(g.where(id, t, {}) || day.where(id, t, {})) });
      assert(Number.isFinite(o.x + o.y + o.z + o.yaw) && o.place, id);
      if (was[id]) assert(far(o, was[id]) < 0.62, `${id} jumps ${far(o, was[id]).toFixed(2)} at ${(t - start).toFixed(1)}, ${was[id].act}@${was[id].place.id} to ${o.act}@${o.place.id}`); // prettier-ignore
      was[id] = at[id];
    }
    return at;
  };
  for (; t < start + 75; t += 0.1) {
    const at = step(),
      here = ids.filter((id) => at[id].place.tag === 'gather' && !at[id].walk);
    if (!all && here.length >= ids.length - 2) all = t - start;
  }
  assert(all > 5 && all < 60, 'they come: ' + all);
  const at = step(),
    lord = at.lord,
    front = atan2(lord.x - BOWL_AT.x, lord.z - BOWL_AT.z);
  for (const a of ids)
    for (const b of ids)
      if (a < b)
        assert(
          far(at[a], at[b]) > 0.45,
          `${a} in ${b}, ${far(at[a], at[b])} ${JSON.stringify([at[a], at[b], day.minder])}`,
        );
  for (const id of ids) {
    if (at[id].place.tag !== 'gather' || id === 'lord') continue;
    const a = atan2(at[id].x - BOWL_AT.x, at[id].z - BOWL_AT.z) - front,
      off = abs(a - 2 * PI * Math.round(a / (2 * PI)));
    assert(off > 0.4 && off < PI - 0.45, `${id} is in the way`);
  }
  g.end(t);
  const end = t;
  for (; t < end + 200 && !g.over(); t += 0.1) step();
  assert(g.over(), 'they are back');
  for (let k = 0; k < 100; k++, t += 0.1) step();
  // whoever arrives at the last moment finds them there already
  const h = new Gather(day, { lord: 'lord', now: start, here: true });
  assert(ids.filter((id) => h.where(id, start, {})?.place.tag === 'gather').length >= ids.length - 2);
  console.log('they stand round the bowl after', all.toFixed(0), 's, back after', (t - end - 10).toFixed(0), 's');
}
{
  // a long trail, with loops
  const n = 160,
    points = Array.from({ length: n }, (_, i) => [Math.sin(i / 5) * 6, 0, i * 1.3]),
    links = points.slice(1).map((_, i) => [i, i + 1]),
    stands = points.filter((_, i) => i % 4 === 0).map(([x, , z], i) => ({ id: 's' + i, tag: i % 3 ? 'look' : 'idle', x: x + 1, y: 0, z, yaw: 1 })), // prettier-ignore
    t0 = performance.now(),
    d = new Day({ seed: 7, people: Array.from({ length: 20 }, (_, i) => 'h' + i), stands, paths: { points, links }, bowl: { x: 0, y: 0, z: -9 }, habits: townOf({ name: 'x', folk: {} }, 'p01') }); // prettier-ignore
  const ms = performance.now() - t0;
  assert(ms < 2000, 'a day on a trail takes too long: ' + ms);
  for (let t = 0; t < LONG; t += 7) assert(Number.isFinite(d.where('h3', t).x));
  console.log('a day on 200 m of trail with 20 people:', ms.toFixed(0), 'ms');
}
console.log('gather ok');
