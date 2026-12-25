// Walking about together: what travels, how it is drawn, and how two who both want to battle get to.
import { putStroll, getStroll, Trail } from '../game/js/rip/net/stroll.js';
import { house } from './net-house.mjs';
import { ok, over } from './net-kit.mjs';
const near = (a, b, e) => Math.abs(a - b) <= e;
{
  const me = { x: -12.34, y: 3.36, z: 101.5, yaw: -1, vx: 4.2, vz: -7, move: 6, way: [0.6, -0.8, 3, 0.25] },
    s = getStroll(putStroll('alley', me, 70000));
  ok(
    s.place === 'alley' && s.move === 6 && near(s.x, me.x, 0.011) && near(s.y, me.y, 0.011) && near(s.z, me.z, 0.011),
    'the place',
  );
  ok(
    near(s.yaw, Math.PI * 2 - 1, 1e-3) && near(s.vx, 4.2, 0.1) && near(s.vz, -7, 0.1) && near(s.way[3], 0.25, 1e-6),
    'the way they go',
  );
  let bad = 0;
  for (const f of [(a) => a.slice(0, 9), (a) => ((a[1] = 200), a), (a) => ((a[14] = 77), a), (a) => ((a[15] = 9), a), (a) => (a.fill(255, 16, 20), a)])
    try { getStroll(f(putStroll('home', me, 5))); } catch { bad++; } // prettier-ignore
  ok(bad === 5, 'nonsense is thrown away: ' + bad);
}
// ---- somebody runs in a circle over a bad line, and the clock goes round: no jerks, and where they really were a moment ago
{
  const t = new Trail(),
    o = {},
    late = [],
    at = (ms) => ({ x: 5 * Math.sin(ms / 1000), z: 5 * Math.cos(ms / 1000) });
  let worst = 0, step = 0, was = null, off = 0; // prettier-ignore
  for (let ms = 64000; ms < 76000; ms += 1) {
    if (ms % 66 === 0) late.push([ms + 40 + ((ms * 7919) % 50), putStroll('home', { ...at(ms), y: 0, yaw: ms / 1000 + Math.PI / 2, vx: 5 * Math.cos(ms / 1000), vz: -5 * Math.sin(ms / 1000), move: 0 }, ms), (ms * 31) % 100 < 5]); // prettier-ignore
    for (const q of late.filter((l) => l[0] === ms)) q[2] || t.add(getStroll(q[1]), ms + 9000);
    if (ms % 16 || ms < 64500 || !t.at(ms + 9000, o)) continue;
    if (was) step = Math.max(step, Math.hypot(o.x - was.x, o.z - was.z));
    was = { x: o.x, z: o.z };
    off = Math.hypot(o.x - at(ms - 170).x, o.z - at(ms - 170).z);
    worst = Math.max(worst, off);
  }
  ok(worst < 0.45, 'where they were a moment ago: ' + worst.toFixed(2));
  ok(step < 0.2, 'no jerks: ' + step.toFixed(2));
}
// ---- three in a room: everybody sees everybody walk, two guests want to battle, the host walks on
{
  const H = house({ ping: 60, jitter: 10, loss: 2 }), [a, b, c] = [H.add(true), H.add(false), H.add(false)], got = [0, 0, 0], asked = [[], [], []]; // prettier-ignore
  [a, b, c].forEach((q, i) => {
    q.room.onstroll = (id, bytes) => getStroll(bytes).place === 'alley' && id !== q.room.id && (got[i] |= 1 << id);
    q.room.on((what, d) => what === 'dare' && asked[i].push(d.id + d.how));
  });
  H.run(2);
  for (let i = 0; i < 10; i++) {
    for (const q of [a, b, c]) q.room.stroll(putStroll('alley', { x: q.i, y: 0, z: 0, yaw: 0, move: 0 }, H.now()));
    H.run(0.1);
  }
  ok(got.join() === '12,10,6', 'everybody is seen by both others: ' + got);
  b.room.dare(3);
  H.run(0.5);
  ok(
    asked[2].join() === '2ask' && asked[1].join() === '3asked,3seen' && !b.on && !c.on,
    'asked, and nobody battles yet',
  );
  c.room.dare(2);
  H.run(1);
  ok(b.on?.me === 0 && c.on?.me === 1 && !a.on, 'the other one says yes, and the host walks on');
  a.room.dare(2);
  H.run(0.2);
  ok(asked[0].at(-1) === '2wait' && !asked[1].includes('1ask') && !a.on, 'whoever battles is not asked now');
  a.room.undare(2);
  const d = H.add(false);
  H.run(1);
  a.room.dare(4);
  H.run(0.3);
  d.room.dare(1);
  H.run(1);
  ok(a.on && d.on && a.room.doc.matches.filter((m) => m.on).length === 2, 'two battles at once');
  ok(
    H.run(240, () => !a.room.playing && !d.room.playing),
    'both end',
  );
  H.run(1);
  ok(a.room.doc.matches.every((m) => m.winner >= 0) && !a.on?.session.stats.desync, 'with a winner each');
  ok(!asked[1].includes('1ask'), 'what was taken back is never put to anybody');
  a.room.dare(2);
  H.run(21);
  ok(asked[0].at(-1) === '2late' && asked[1].at(-1) === '1no', 'nobody answered: it is off for both');
  b.room.dare(1);
  H.run(0.5);
  ok(!a.room.playing && asked[0].at(-1) === '2ask', 'a yes that comes too late is a new question');
}
over();
