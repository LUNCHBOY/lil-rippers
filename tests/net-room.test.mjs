// Whole rooms: a duel with somebody watching, people who drop out and come back, a cup with matches side by side.
import { house } from './net-house.mjs';
import { ok, over, same } from './net-kit.mjs';
const T0 = Date.now(),
  results = (l) =>
    l.map((c) => c.room.doc.matches.map((q) => [q.id, q.on, q.winner, q.points.join('-')].join(':')).join()),
  alike = (l, what) => ok(new Set(l).size === 1, what + ' ' + [...new Set(l)].join(' | ').slice(0, 300));

// The host chooses a shared world before anyone joins. It has no start,
// ready check or computer opponent. Friends can still challenge each other.
{
  const H = house({ ping: 40 }),
    a = H.add(true);
  ok(a.room.choose({ mode: 'world' }), 'choose open world');
  const b = H.add(false);
  H.run(2);
  ok(b.room.doc.mode === 'world' && !b.room.upNext.length, 'invite carries open world');
  ok(!a.room.start() && !a.room.start(true) && !a.room.playing, 'no accidental brackets or duels');
  a.room.dare(b.room.id);
  H.run(0.6);
  b.room.dare(a.room.id);
  H.run(1);
  ok(a.on && b.on && !a.room.doc.cup, 'friends can still battle in the world');
}

// ---- a duel, a third one watches, the winner stays
{
  const H = house({ ping: 60, jitter: 10, loss: 3 }),
    [a, b, c] = [H.add(true), H.add(false), H.add(false)];
  H.run(2);
  alike(
    [a, b, c].map((q) => q.room.doc.people.map((p) => p.name).join()),
    'three in the room',
  );
  ok(!a.room.start() && a.room.wait === 'ready', 'not before they are ready');
  b.room.set({ ready: true });
  c.room.set({ ready: true });
  H.run(0.5);
  ok(a.room.start(), 'the host starts');
  H.run(1);
  ok(a.on?.me === 0 && b.on?.me === 1 && !c.on, 'two battle');
  H.run(5);
  ok(c.room.watch(c.room.watchable[0]?.id), 'the third one can watch, from the middle');
  ok(
    H.run(240, () => !a.room.playing && !b.room.playing && c.on?.session.over),
    'it ends',
  );
  H.run(1);
  alike(results([a, b, c]), 'same result in three places');
  ok(same([a.ears[0], b.ears[0]]), 'both were told the same');
  ok(
    c.on.session.winner === a.on.session.winner && !c.on.session.stats.desync && !c.ears[0].undo.length,
    'watched the same end',
  );
  const d = a.room.doc,
    won = d.matches[0].seats[d.matches[0].winner].who;
  ok(d.line[0] === won && d.line[1] === 3 && a.room.who(won).wins === 1, 'the third one is next: ' + d.line);
  ok(b.room.wires.get(3)?.l.open, 'guests have a straight wire');
  for (const q of [b, c]) q.room.set({ ready: true });
  H.run(0.5);
  ok(a.room.start(), 'and again');
  H.run(1);
  const m = a.room.doc.matches[0].seats.map((s) => s.who);
  ok(m.includes(3) && m.includes(won), 'winner against the third: ' + m);
  console.log('duel', Date.now() - T0, 'ms');
}
// ---- somebody drops out and comes back in time, and later for good
{
  const H = house(),
    [a, b] = [H.add(true), H.add(false)];
  H.run(1);
  b.room.set({ ready: true });
  H.run(0.3);
  a.room.start();
  H.run(9);
  const token = b.room.token;
  H.kill(b);
  H.run(6);
  ok(a.ears[0].all.includes('away') && a.on.session.waiting?.seat === 1, 'waiting for them');
  const b2 = H.add(false, { token, me: { name: 'P1', person: 'p02' } });
  H.run(3);
  ok(b2.room.id === 2 && b2.on?.me === 1 && b2.on.session.ready && a.ears[0].all.includes('back'), 'in their own seat');
  const [x, y] = [a.on.session, b2.on?.session];
  ok(x.cur > 300 && Math.abs(x.cur - y?.cur) < 15 && !x.waiting, `it goes on ${x.cur} ${y?.cur}`);
  H.run(2);
  H.kill(b2);
  H.run(12);
  ok(!a.ears[0].all.includes('bot'), 'not yet');
  H.run(9);
  ok(a.ears[0].all.includes('bot'), 'a computer player goes on');
  ok(
    H.run(200, () => !a.room.playing),
    'and it ends',
  );
  ok(x.over && a.room.doc.matches[0].winner === x.winner, 'with a result');
  console.log('drop', Date.now() - T0, 'ms');
}
// ---- a cup of five: the bracket is the same everywhere, somebody leaves for good in the middle
{
  const H = house({ ping: 20, jitter: 3, loss: 0 }),
    l = [H.add(true), ...[1, 2, 3, 4].map(() => H.add(false))],
    a = l[0];
  H.run(1.5);
  a.room.choose({ mode: 'cup', cup: 'alley' });
  let rounds = 0,
    most = 0;
  for (; rounds < 5 && a.room.cup?.champion == null; rounds++) {
    for (const c of l) if (!c.dead && c !== a) c.room.set({ ready: true });
    H.run(0.5);
    if (!ok(a.room.playing || a.room.start(), `round ${rounds + 1} starts: ${a.room.wait}`)) break;
    H.run(0.5);
    most = Math.max(most, a.room.doc.matches.filter((m) => m.on).length);
    if (rounds === 0) {
      H.run(3);
      l[4].room.leave();
      H.run(1);
      l[4].dead = true;
      ok(a.room.doc.people.length === 4, 'somebody left');
    }
    const idle = l.find((c) => !c.dead && !c.on && c.room.watchable.length);
    if (idle) ok(idle.room.watch(idle.room.watchable[0].id), 'a free one watches');
    ok(
      H.run(300, () => l.every((c) => c.dead || (!c.room.playing && c.room.settled))),
      'the round ends',
    );
    for (const c of l) if (c.on && !c.dead) c.room.stop(), (c.on = null);
  }
  ok(most > 1, `${most} matches at once`);
  ok(a.room.cup?.champion != null, 'somebody wins the cup');
  alike(
    l.filter((c) => !c.dead).map((c) => JSON.stringify(c.room.cup)),
    'the same bracket everywhere',
  );
  console.log('cup', Date.now() - T0, 'ms');
}
over();
