// A day in the alley: nobody shares a place, nobody jumps, everybody is on time for a battle, and two computers see the same
import assert from 'node:assert';
import { Day, LONG, DUEL, IN, OUT } from '../game/js/rip/folk/day.js';
import { townOf, seatOf, lineOf } from '../game/js/rip/folk/town.js';
import { NEED } from '../game/js/rip/parts/strength.js';
import { NEIGHBOURS } from '../game/js/rip/folk/neighbours.js';
import { SEATS, STANDS, PATHS, BOWL_AT, DOORS } from '../game/js/rip/alley/plan.js';
function make(me, seed) {
  const town = townOf({ name: 'alley' }, me);
  assert.deepEqual(town.cast, []);
  assert.ok(townOf({ name: 'home' }, me).cast.length > 0);
  assert.deepEqual(town.people.map(p => p.id), [...NEIGHBOURS.map(p => p.id), town.riplord.id]);
  assert.ok(NEIGHBOURS.filter(p => seatOf(p)).length >= NEED.people);
  assert.ok(town.people.some(p => p.id === town.cat));
  const day = new Day({ seed, people: town.people.map(p => p.id), seats: SEATS, stands: STANDS,
    paths: PATHS, bowl: BOWL_AT, habits: town });
  for (const d of day.duels.filter(Boolean))
    for (const id of [d.a, d.b]) assert.ok(NEIGHBOURS.some(p => p.id === id && p.rival));
  return day;
}
let still = 0,
  walking = 0,
  meets = 0,
  worst = {};
const loud = process.argv.includes('-v');
for (const me of ['p01', 'p10', 'p14', 'p07'])
  for (const seed of [1, 7]) {
    const t0 = performance.now(),
      a = make(me, seed),
      t1 = performance.now(),
      b = make(me, seed),
      ms = Math.min(t1 - t0, performance.now() - t1); // the better one: this computer may be busy
    assert(ms < 700, 'a day takes too long: ' + ms);
    if (loud && me === 'p01' && seed === 1)
      for (const id in a.tracks) console.log(id, a.tracks[id].map((s) => `${s.t0 | 0}-${s.t1 | 0} ${s.act}@${s.place}`).join(' · ')); // prettier-ignore
    const was = {},
      ids = a.people;
    assert(!ids.includes(me));
    for (let t = 0; t < LONG * 1.2; t += 0.1) {
      const at = {};
      for (const id of ids) {
        const o = a.where(id, t),
          w = was[id];
        assert(Number.isFinite(o.x + o.y + o.z + o.yaw), id);
        at[id] = { ...o };
        if (w) {
          const d = Math.hypot(o.x - w.x, o.z - w.z);
          assert(d < 0.52, `${id} jumps ${d.toFixed(2)} m at ${t.toFixed(1)}, ${w.act}@${w.place.id} to ${o.act}@${o.place.id}`); // prettier-ignore
        }
        // nobody walks between the bowl and those who play
        if (o.walk && o.y < 1) {
          const r = Math.hypot(o.x - BOWL_AT.x, o.z - BOWL_AT.z);
          if (r < 1.9) worst[`${id} walks past the bowl at ${r.toFixed(1)} m, ${o.place.id} to ${o.to?.id}`] = 0;
        }
        // up to the deck and down again by the stairs, not through the air (they go from x 11.7 up to x 8.7)
        if (o.walk && o.y > 0.05 && o.y < 2.85)
          assert(Math.abs(o.z - 1.72) < 0.3 && Math.abs(o.y - (11.75 - o.x) * 0.983) < 0.2, `${id} is in the air at ${o.x.toFixed(1)}, ${o.y.toFixed(1)}, ${o.z.toFixed(1)}`); // prettier-ignore
        was[id] = at[id];
        o.walk ? walking++ : still++;
        if (!o.walk && ((t * 10) | 0) % 50 === 0) {
          const q = b.where(id, t);
          assert(q.x === o.x && q.act === o.act, 'the same day twice');
        }
      }
      const list = Object.entries(at);
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const [p, q] = [list[i][1], list[j][1]],
            d = Math.hypot(p.x - q.x, p.z - q.z);
          if (!p.walk && !q.walk && p.y === q.y) {
            if (d < 0.3) worst[`${list[i][0]} ${p.act}@${p.place.id} + ${list[j][0]} ${q.act}@${q.place.id}`] = d;
          } else if (d < 0.45 && Math.abs(p.y - q.y) < 1) meets++;
        }
      const d = a.duel(t);
      if (d && d.t > IN + 0.2 && d.t < OUT - 0.2) for (const id of [d.a, d.b]) assert(at[id].act === 'duel', `${id} is late for the bowl at ${t.toFixed(1)}: ${at[id].act}`); // prettier-ignore
    }
    // nobody waits in a door
    for (const id in a.tracks)
      for (const s of a.tracks[id])
        for (const k in DOORS) {
          const p = a.places[s.place];
          if (Math.hypot(p.x - DOORS[k].x, p.z - DOORS[k].z) < 0.75 && p.y < 1) worst[`${id} in the door ${k} at ${s.place}`] = 0; // prettier-ignore
        }
    assert(a.duels.filter(Boolean).length >= Math.floor(LONG / DUEL / a.h.every), 'too few battles: ' + a.duels.filter(Boolean).length);
  }
// a place that brings its own people, with a handful of stands and nobody of the alley
{
  const five = ['x1', 'x2', 'x3', 'x4', 'x5'],
    rival = { ripper: { core: 'crab' }, skill: 0.4, style: 'wall', says: { hi: ['Hola!'], won: ['Mine!'], lost: ['Yours!'] } },
    town = townOf({ name: 'somewhere', folk: { spot: 'main', people: five.map((id) => ({ id, name: id, rival })), duelists: five, chats: [['x1', 'x2', 'c', 30]] } }), // prettier-ignore
    stands = [
      ...['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id, tag: 'idle', x: 5 * Math.cos(i), y: 0, z: 5 * Math.sin(i), yaw: i })),
      { id: 'bowl-1', tag: 'bowl', x: -1.6, y: 0, z: 0, yaw: Math.PI / 2 },
      { id: 'bowl-2', tag: 'bowl', x: 1.6, y: 0, z: 0, yaw: -Math.PI / 2 },
    ],
    points = Array.from({ length: 12 }, (_, i) => [3.4 * Math.cos((i * Math.PI) / 6), 0, 3.4 * Math.sin((i * Math.PI) / 6)]),
    day = new Day({ seed: 7, people: five, seats: [], stands, paths: { points, links: points.map((_, i) => [i, (i + 1) % 12]) }, bowl: { x: 0, z: 0 }, habits: town }); // prettier-ignore
  let fights = 0;
  for (let t = 0; t < LONG; t += 1) {
    for (const id of five) assert(Number.isFinite(day.where(id, t).x), id + ' is nowhere');
    if (day.duel(t)) fights++;
  }
  assert(fights > 200, 'nobody battles there: ' + fights);
  assert.equal(seatOf(town.people[0]).person.id, 'x1');
  assert.equal(lineOf(town.people[0], 'won', 3), 'Mine!');
}
const share = walking / (walking + still);
console.log(`walking ${(share * 100).toFixed(1)}%, close meetings ${meets}`);
assert.deepEqual(worst, {}, 'two in one place');
assert(share > 0.08 && share < 0.35);
