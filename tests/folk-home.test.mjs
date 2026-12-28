// Who is at home, without a page: four of the cast (and the baby with her person), nobody in a wall, in a doorway or on the bowl, and when
// two of them battle the others come over.
import assert from 'node:assert/strict';
import { way } from '../game/js/rip/folk/way.js';
import { Physics } from '../game/js/physics.js';
import { Day, LONG } from '../game/js/rip/folk/day.js';
import { BABY, MINDERS } from '../game/js/rip/folk/habits.js';
import { homeTown } from '../game/js/rip/folk/house.js';
import { ACTS } from '../game/js/rip/folk/acts.js';
import { furnish, SURF, SPAWN, SEATS, STANDS, PATHS } from '../game/js/rip/home/rooms.js';
import { DOORWAYS, EDGE, ROOMS } from '../game/js/rip/home/plan.js';
const { hypot, min } = Math,
  { col, more } = furnish(),
  phys = new Physics({ name: 'home', surf: SURF, col, more, dyn: [], edge: EDGE, spawn: SPAWN, low: -2 }, []),
  doors = DOORWAYS.filter((d) => ROOMS[d.a].y === 0 && !d.y).map((d) => (d.side[0] === 'x' ? [ROOMS[d.a].x[+d.side[1]], d.at] : [d.at, ROOMS[d.a].z[+d.side[1]]])), // prettier-ignore
  met = new Set(),
  bad = {};
let watched = 0, battles = 0, worst = 9; // prettier-ignore
for (const me of ['p01', 'p04', 'p10', 'p14'])
  for (const n of [0, 1, 2, 5]) {
    const town = homeTown(me, n * LONG + 10);
    assert.ok(town.cast.length >= 4 && town.cast.length <= 5 && !town.cast.includes(me));
    town.cast.forEach((id) => met.add(id));
    assert.deepEqual(town.cast, homeTown(me, n * LONG + 800).cast, 'the same people all day');
    const day = new Day({ seed: 7, people: town.cast, seats: SEATS, stands: [...STANDS, ...town.stands], paths: PATHS, bowl: { x: 0, z: 0 }, habits: town, clear: way(phys) }), // prettier-ignore
      last = {};
    for (let t = 0; t < LONG; t += 0.25) {
      const d = day.duel(t);
      let near = 0;
      for (const id of town.cast) {
        const o = day.where(id, t, {});
        if (id === BABY) {
          assert.ok(MINDERS.includes(day.minder));
          const m = day.where(day.minder, t, {});
          assert.ok(hypot(m.x - o.x, m.z - o.z) < 1.4, 'the baby is alone');
        }
        assert.ok(o.walk || ACTS[o.act], 'no such act: ' + o.act);
        assert.ok(!/^dog/.test(o.place.tag), 'that is the dog’s');
        const r = hypot(o.x, o.z);
        if (d && d.t > 25 && d.t < 50 && r < 3.6) near++;
        if (last[id]) {
          const v = hypot(o.x - last[id][0], o.z - last[id][1]) / 0.25;
          if (v > 3.4 && !o.place.seat) bad[`${id} jumps`] = v.toFixed(1);
        }
        last[id] = [o.x, o.z];
        if (o.place.seat && !o.walk) continue;
        const free = min(phys.near(o.x, o.y + 0.9, o.z, 0, 'crew').d, phys.near(o.x, o.y + 1.4, o.z, 0, 'crew').d);
        worst = min(worst, free);
        if (free < 0.12)
          bad[
            `at ${o.x.toFixed(1)}, ${o.y.toFixed(1)}, ${o.z.toFixed(1)} (${id} ${o.walk ? 'to ' + o.to.id : o.place.id})`
          ] = free.toFixed(2);
        if (!o.walk && o.y < 1 && doors.some(([x, z]) => hypot(x - o.x, z - o.z) < 0.6)) bad[`${id} in a doorway (${o.place.id})`] = 1; // prettier-ignore
        if (!o.walk && o.act !== 'duel' && r < 1.6) bad[`${id} on the bowl`] = r.toFixed(2);
      }
      if (d && Math.abs(d.t - 40) < 0.1) battles++, (watched += near);
    }
  }
assert.ok(met.size >= 12, 'everybody visits sometime');
assert.ok(battles >= 16 * 3, 'there are battles: ' + battles);
assert.ok(watched / battles > 3.4, 'the others come over: ' + (watched / battles).toFixed(1));
assert.deepEqual(bad, {});
console.log(`home: ${met.size} different people, ${battles} battles, ${(watched / battles).toFixed(1)} round the bowl, ${worst.toFixed(2)} m to the nearest thing`); // prettier-ignore
// ---- family practice matches the active build, even after switching back to a starter.
{
  const { atHome, practice, tutor } = await import('../game/js/rip/cup/rivals.js'),
    { specOf, strengthOf } = await import('../game/js/rip/parts/catalogue.js'),
    { TOP } = await import('../game/js/rip/parts/strength.js'),
    { CAST } = await import('../game/js/cast/index.js'),
    { blank, BOND, STATS } = await import('../game/js/rip/words.js'),
    total = (spec) => STATS.reduce((sum, stat) => sum + spec[stat.id], 0),
    builds = [
      blank(),
      { ...blank(), crown: 'rose', tip: 'paddle', steps: { crown: 0, weight: 2, tip: 1 } },
      ...BOND.map(({ at }) => ({ ...blank(), bond: at, steps: { crown: TOP, weight: TOP, tip: TOP } })),
      blank(),
    ];
  assert(homeTown('p02', 10).easy);
  for (const { id } of CAST) {
    const starter = atHome(id, blank());
    assert(starter.skill <= 0.1 && starter.gentle >= 0.5 && starter.dozy >= 0.3 && starter.soft > 0);
    assert.equal(starter.ripper.tip, blank().tip);
    for (const mine of builds) {
      const q = atHome(id, mine);
      assert.deepEqual(q, { ...starter, ...practice(strengthOf(mine)) });
      assert.equal(strengthOf(q.ripper, q), strengthOf(mine));
      assert.equal(total(specOf(q.ripper, q)), total(specOf(mine)), id);
    }
  }
  // the one in the tutorial is weaker than all of them, however strong you are. battle.js would level whoever has the region home
  for (const mine of builds) {
    const q = tutor('p04', mine);
    assert(q.skill === 0 && q.dozy > practice(0).dozy && q.region !== 'home' && q.soft);
    assert(strengthOf(q.ripper, q) < strengthOf(blank()) - 40);
  }
  // they get better as you grow stronger, never worse
  for (let at = 100; at < 400; at += 10) {
    const a = practice(at),
      b = practice(at + 10);
    assert(b.skill >= a.skill && b.gentle <= a.gentle && b.dozy <= a.dozy && a.skill <= 0.3);
  }
}
