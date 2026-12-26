// The river between Namibia and Angola without a page: nothing broken, nobody in a wall, one can walk and climb everywhere, the battle's camera has room, and
// every boat finds its way over and back.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check, solid } from '../game/js/rip/cities/kit/check.js';
import { CITY } from '../game/js/rip/cities/cuando/map.js';
import { HIDDEN } from '../game/js/rip/cities/cuando/plan.js';
import { checkSecrets } from '../game/js/rip/roam/secrets/check.js';
import { LINES } from '../game/js/rip/cities/cuando/lines.js';
import { SIGNS } from '../game/js/rip/cities/cuando/signs.js';
import { swim, settle, ashore } from '../game/js/rip/cities/cuando/boats.js';
import { WATER, shoreE, shoreW, landAt, FLOATS, GAP } from '../game/js/rip/cities/cuando/ground.js';
import { simOf, forget } from '../game/js/rip/roam/sim.js';
import { BTN, pack } from '../game/js/sim/input.js';
const t = Date.now(),
  { bad, got, text, outs } = check(CITY, {
    show: process.env.SHOW,
    ways: {
      'out on the landing stage': [[1.6, 2.2], [[-1.2, 1.5, 0.14], [-7.0, 1.5, 0.14]]],
      'village landing to the carver': [[-59.6, 1], [[-62.1, 1.5], [-62.4, 2.4]]],
      'into the hide': [[2.6, 17.0], [[0.6, 16.95]]],
    },
    lines: LINES,
    wander: +(process.env.WANDER || 10),
  }); // prettier-ignore
console.log(text, Date.now() - t, 'ms', got);
assert.deepEqual(bad, []);
const used = new Set(outs.flatMap((o) => (o.soft || []).map((q) => q.sign).filter(Boolean)));
console.log('signs nobody hung up:', Object.keys(SIGNS).filter((k) => !used.has(k))); // prettier-ignore
// what is hidden can be reached, climbed, and paddled through
const { bad: lost, got: found } = checkSecrets(solid(CITY), { ...HIDDEN, 'cuando.reeds': { ...HIDDEN['cuando.reeds'], start: { vx: 0, vz: 0, spin: 0 }, step: (s, h, dt) => swim(s, h, dt, (s.beat = ((s.beat || 0) + dt) % 1.8) < 0.9 ? 1 : 0, []) } }); // prettier-ignore
console.log(found);
assert.deepEqual(lost, []);
// Sprint, jump repeatedly or slide from either bank, including the old ford and the jetty.
const W = solid(CITY);
for (const z of [-19, -16.6, -10, -3, 1.5, 5, 9, 13.6, 19]) {
  const east = shoreE(z), west = shoreW(z);
  assert.ok(east - west > 51);
  for (const dir of [-1, 1]) for (const move of [0, BTN.JUMP, BTN.SLIDE]) {
    const sim = simOf(W.place, W.phys), p = sim.players[0];
    const x = dir < 0 ? z === 1.5 ? -6.8 : east + 1 : west - 1;
    const y = x === -6.8 ? 0.14 : landAt(x, z);
    Object.assign(p, { x, y, gy: y, z });
    for (let i = 0; i < 1200; i++) {
      sim.step([pack({ b: BTN.SPRINT | (i % 39 < 30 ? move : 0), mx: 0, mz: 1, yaw: dir * Math.PI / 2, pitch: 0 })]);
      const into = dir < 0 ? shoreE(p.z) - p.x : p.x - shoreW(p.z);
      assert.ok(into <= 8.401, `left the shallows at z=${z}, move=${move}, direction=${dir}`);
    }
    if (z === -19 && !move) {
      for (let i = 0; i < 240; i++) sim.step([pack({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 })]);
      const into = dir < 0 ? shoreE(p.z) - p.x : p.x - shoreW(p.z);
      assert.ok(into < 3, 'current should carry an idle wader back to the shallows');
    }
    forget(sim);
  }
}
assert.equal(ashore({ x: -32, z: -7, yaw: 0 }), null, 'no disembarking on midstream islands');
// From either bank the current pushes a straight paddle into a sandbar.
// Reading the flags and counter-steering gets through both ways.
for (const dir of [-1, 1]) for (const steer of [false, true]) {
  const s = dir < 0 ? settle(-4.5, -0.16, -Math.PI / 2) : settle(-52, -2, Math.PI / 2),
    points = dir < 0 ? [...FLOATS, [-57, -2]] : [...FLOATS.slice().reverse(), [-5, 1.5]];
  let i = 0, boosts = 0, landing;
  for (let n = 0; n < 35 * 60 && !landing; n++) {
    const [x, z] = points[i], d = Math.atan2(x - s.x, z - s.z) - s.yaw, a = Math.atan2(Math.sin(d), Math.cos(d));
    swim(s, { mx: steer && Math.abs(a) > 0.12 ? -Math.sign(a) : 0, mz: !steer || Math.abs(a) < 0.9 ? 1 : 0 },
      1 / 60, n % 108 < 54 ? 1 : 0, []);
    if (i < FLOATS.length && (s.x - x) * dir > 0) {
      i++;
      if (Math.abs(s.z - z) <= GAP) s.boost = 3.4, boosts++;
    }
    if (dir * (s.x + 29) > 0) landing = ashore(s);
  }
  if (!steer) assert.ok(!landing && boosts < FLOATS.length, 'holding forward should miss the channel');
  else {
    assert.equal(boosts, FLOATS.length);
    assert.ok(landing && landing[1] >= WATER - 0.2 && (dir < 0 ? landing[0] < -53 : landing[0] > -8), 'land on the far shore');
  }
}
// city.js names every file of this place and of the kit it needs, so that a browser asks for all of them at once
const CITIES = new URL('../game/js/rip/cities/', import.meta.url),
  asks = (url) => [...readFileSync(url, 'utf8').matchAll(/^(?:import|export)\b[^;]*?['"](\.[^'"]+)['"];/gm)].map((m) => new URL(m[1], url).href).filter((u) => u.startsWith(CITIES.href)), // prettier-ignore
  first = asks(new URL('cuando/city.js', CITIES)),
  all = new Set(first);
for (const u of all) for (const v of asks(new URL(u))) all.add(v);
assert.deepEqual([...all].filter((u) => !first.includes(u)), [], 'add these to cuando/city.js'); // prettier-ignore
