// The people of a city: they can battle, they have places, they walk through no wall, nobody stands in somebody else
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CITIES } from '../game/js/rip/screens.js';
import { check as whole } from '../game/js/rip/parts/catalogue.js';
import { solid } from '../game/js/rip/cities/kit/check.js';
import { Day, LONG } from '../game/js/rip/folk/day.js';
import { way } from '../game/js/rip/folk/way.js';
import { townOf } from '../game/js/rip/folk/town.js';
for (const id of CITIES) {
  // one that is being built joins as soon as its people are there. ONLY=timp: that one alone, and it has to be
  if (process.env.ONLY ? process.env.ONLY !== id : !['map', 'people'].every((f) => fs.existsSync(new URL(`../game/js/rip/cities/${id}/${f}.js`, import.meta.url)))) continue; // prettier-ignore
  const { CITY: C } = await import(`../game/js/rip/cities/${id}/map.js`),
    { LOCALS, HERO, FOLK } = await import(`../game/js/rip/cities/${id}/people.js`),
    { phys } = solid(C),
    town = townOf({ name: id, folk: C.folk }, 'p04'),
    ids = town.people.map((p) => p.id),
    places = new Set([...C.seats, ...C.stands].flatMap((p) => [p.id, p.tag])),
    bad = {};
  assert.equal(C.folk, FOLK);
  assert.equal(new Set([...ids, HERO.id]).size, ids.length + 1);
  for (const p of [...LOCALS, HERO]) assert(places.has(p.spot), `${p.id} at ${p.spot}`);
  // whoever is there to battle can be spoken to, from more than one side
  for (const p of LOCALS) {
    const q = [...C.seats, ...C.stands].find((o) => o.id === p.spot);
    let n = 0;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283,
        x = q.x + Math.sin(a) * 1.35,
        z = q.z + Math.cos(a) * 1.35;
      if (Math.min(...[0.5, 1, 1.6].map((h) => phys.near(x, q.y + h, z, 0, 'crew').d)) < 0.28 || phys.ground(x, q.y + 1, z, 0, 'crew') > q.y + 0.3) continue; // prettier-ignore
      if (phys.ray(x, q.y + 1.4, z, -Math.sin(a), 0, -Math.cos(a), 1.3, 0, 0, 'crew') >= 1.25) n++;
    }
    if (process.env.SHOW) console.log(p.name, 'can be spoken to from', n, 'of 24 sides');
    assert(n >= 5, `${p.name}: only ${n} of 24 sides are free`);
  }
  for (const p of [...town.people, HERO].filter((p) => p.rival))
    for (const k of ['core', 'crown', 'weight', 'tip']) assert.equal(whole(p.rival.ripper)?.[k], p.rival.ripper[k], p.id + ' ' + k); // prettier-ignore
  for (const k in town.rounds)
    if (k !== 'any') for (const [w] of town.rounds[k]) assert(ids.includes(k) && places.has(w), `${k}: ${w}`);
  const bowl = C.bowl,
    day = new Day({
      seed: 1,
      people: ids,
      seats: C.seats,
      stands: C.stands,
      paths: C.paths,
      bowl,
      habits: town,
      clear: town.tight ? way(phys) : null,
    }),
    was = {},
    at = {};
  for (let t = 0; t < LONG; t += 0.2) {
    for (const p of ids) {
      const o = (at[p] = { ...day.where(p, t) }),
        w = was[p];
      if (w && Math.hypot(o.x - w.x, o.z - w.z) > 1.05 && t > 0.3)
        bad[
          `${p} jumps at ${t.toFixed(1)} by ${Math.hypot(o.x - w.x, o.z - w.z).toFixed(1)}, ${w.place.id} to ${o.place.id}`
        ] = 1;
      if (o.walk) {
        const n = phys.near(o.x, o.y + 0.9, o.z, 0, 'crew');
        if (n.d < 0.12)
          bad[`${o.place.id} > ${o.to?.id}: in something at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`] ||= n.d;
      }
      was[p] = o;
    }
    const still = ids.filter((p) => !at[p].walk);
    for (const p of still)
      for (const q of still)
        if (p < q && Math.hypot(at[p].x - at[q].x, at[p].z - at[q].z) < 0.3 && Math.abs(at[p].y - at[q].y) < 1) bad[`${p} in ${q} at ${at[p].place.id}`] = 1; // prettier-ignore
  }
  const n = day.duels.length;
  if (process.env.SHOW)
    for (const p of ids) console.log(p, day.tracks[p].map((s) => `${s.t0 | 0}-${s.t1 | 0} ${s.act}@${s.place}`).join(' · ')); // prettier-ignore
  assert.deepEqual(bad, {}, id);
  console.log(id, ids.length, 'people,', n, 'battles at the bowl in', LONG, 's');
}
