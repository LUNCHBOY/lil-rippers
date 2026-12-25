// Other parts between two rounds of an online cup: everybody ends up with the same, whatever is asked, however late, whoever is host.
import * as bracket from '../game/js/rip/cup/bracket.js';
import { rival } from '../game/js/rip/cup/rivals.js';
import { SAMPLES } from '../game/js/rip/words.js';
import { cleanDoc, SWAP } from '../game/js/rip/net/room.js';
import { house } from './net-house.mjs';
import { ok, over } from './net-kit.mjs';
const T0 = Date.now(),
  bag = { crown: ['trio', 'petal'], weight: ['washer'], tip: ['marble', 'cone', 'flat'], cord: ['string', 'zip'] },
  copy = (o) => JSON.parse(JSON.stringify(o)),
  one = (l) => new Set(l.map((o) => JSON.stringify(o))).size === 1;
/** a cup of n people whose first round is over: everybody has won, without a battle. Then there is time to change parts */
function second(n, o = {}) {
  const H = house({ ping: 60, jitter: 15, loss: 3 }),
    ripper = { ...SAMPLES[0], crown: 'trio', weight: 'washer', tip: 'marble' },
    l = Array.from({ length: n }, (_, i) => H.add(!i, { me: { name: 'P' + i, person: 'p0' + (i + 1), ripper, cord: 'string', bag, ...o.me?.[i] } })), // prettier-ignore
    a = l[0].room;
  H.run(1.5);
  a.choose({ mode: 'cup', cup: o.cup || 'harbour' });
  for (const c of l.slice(1)) c.room.set({ ready: true });
  H.run(0.5);
  ok(a.start(), 'it starts ' + a.wait);
  H.run(0.5);
  win(H, l, o.stay);
  return { H, l, a };
}
/** everybody real wins their match against a computer player */
function win(H, l, stay) {
  const a = l.find((c) => c.room.hosting && !c.dead).room;
  for (const m of a.doc.matches) {
    const w = m.seats.findIndex((s) => s.who);
    for (const s of m.seats)
      if (s.who) a.report(s.who, { m: m.id, winner: w, points: [w ? 0 : 3, w ? 3 : 0], hash: 1 });
  }
  H.run(0.5);
  for (const c of l) if (c.i !== stay) c.room.stop(), (c.on = null);
  H.run(6, () => a.swap);
  H.run(0.4);
}
const notes = (c) => {
  const l = [];
  c.room.on((what, d) => what === 'note' && d.what === 'nofit' && l.push(d.why));
  return l;
};
const worn = (l, id) => l.map((c) => c.room.wear(id));
{
  const { H, l, a } = second(3),
    [, b, c] = l,
    said = l.map(notes);
  ok(
    l.every((q) => q.room.swap?.round === 1),
    'everybody has the time to change',
  );
  ok(one(l.map((q) => q.room.arena)) && a.arena === bracket.arenaOf(a.cup, 1), 'and sees the next arena: ' + a.arena);
  ok(
    H.run(3, () => a.swap.go),
    'it runs',
  );
  H.run(0.3);
  const left = l.map((q) => q.room.swap.left);
  ok(a.swap.go && Math.max(...left) - Math.min(...left) < 0.5, `the same time left: ${left.map((t) => t.toFixed(1))}`);
  // three change something, one of them twice
  b.room.fit('tip', 'cone');
  c.room.fit('crown', 'petal');
  a.fit('cord', 'zip');
  H.run(0.3);
  b.room.fit('tip', 'flat');
  b.room.fit('cord', 'zip');
  H.run(0.5);
  ok(b.room.wear(2).tip === 'flat' && b.room.wear(2).cord === 'zip', JSON.stringify(b.room.wear(2)));
  ok(
    [1, 2, 3].every((id) => one(worn(l, id))),
    'the same parts on all three',
  );
  // what is refused, and why
  const was = JSON.stringify(a.doc.swap.parts),
    no = [['tip', 'trio', 'part'], ['core', 'crab', 'part'], ['hat', 'cone', 'part'], ['tip', 'moon', 'part'], ['__proto__', 'cone', 'part'], ['tip', 'rubber', 'owned']]; // prettier-ignore
  for (const [slot, part, why] of no) {
    for (const [i, q] of [a, b.room].entries()) {
      q.fit(slot, part);
      H.run(0.4);
      ok(said[i].at(-1) === why, `${slot} ${part}: ${said[i].at(-1)}`);
    }
  }
  ok(JSON.stringify(a.doc.swap.parts) === was && !b.ended, 'nothing changed by it');
  for (let i = 0; i < 30; i++) b.room.fit('tip', i % 2 ? 'cone' : 'flat');
  H.run(0.4);
  ok(said[1].includes('busy') && !b.ended && one(worn(l, 2)), 'too many at once');
  H.run(1.2);
  b.room.fit('tip', 'flat');
  H.run(0.4);
  // everybody ready: at once
  for (const q of l) q.room.set({ ready: true });
  H.run(0.4);
  ok(a.playing && !a.swap && a.clock() < Infinity, 'over at once when everybody is ready');
  ok(one(l.map((q) => q.room.cup)), 'the same cup everywhere');
  b.room.fit('tip', 'cone');
  H.run(0.5);
  ok(said[1].at(-1) === 'late', 'too late: ' + said[1].at(-1));
  H.run(1);
  for (const q of l) {
    const m = q.on.match,
      me = m.seats[q.on.me],
      want = [, ['trio', 'marble', 'zip'], ['trio', 'flat', 'zip'], ['petal', 'marble', 'string']][q.room.id];
    ok(String([me.ripper.crown, me.ripper.tip, me.cord]) === String(want), `${me.name} battles with ${want}`);
  }
  H.run(5);
  ok(
    l.every((q) => q.on.session.battle.phase >= 2 && !q.on.session.stats.desync),
    'and the same bits in the battle',
  );
  // and into the next round, where two of them may meet
  win(H, l);
  H.run(0.5);
  ok(!a.swap || a.swap.round === 2, 'round three');
  console.log('swap', Date.now() - T0, 'ms');
}
// ---- somebody does nothing, and somebody asks in the last moment
{
  const { H, l, a } = second(2),
    [, b] = l,
    said = notes(b),
    before = copy(a.wear(2));
  ok(
    H.run(3, () => a.swap?.go),
    'it runs',
  );
  a.set({ ready: true });
  const t0 = a.clock();
  H.run(SWAP / 1000 - 1);
  ok(a.swap && !a.playing, 'one is ready, the other one has their time');
  a.fit('tip', 'cone');
  ok(
    H.run(3, () => a.playing),
    'then it goes on by itself',
  );
  b.room.fit('tip', 'flat'); // on their screen there may still be a moment left
  const t = (a.clock() - t0) / 1000;
  ok(Math.abs(t - SWAP / 1000) < 1.5, `after ${t.toFixed(1)} s`);
  H.run(1);
  ok(said.at(-1) === 'late', 'and is told so');
  ok(
    JSON.stringify(b.room.wear(2)) === JSON.stringify(before) && b.room.wear(1).tip === 'cone',
    'they keep their parts',
  );
  ok(one(l.map((q) => q.room.cup)) && l.every((q) => q.on), 'the same cup, both battle');
}
// ---- still looking at the end of the battle: the time waits, but not for ever
{
  const { H, l, a } = second(2, { stay: 1 });
  H.run(5);
  ok(a.swap && !a.swap.go && l[1].room.swap.left === SWAP / 1000, 'it waits');
  ok(
    H.run(9, () => a.swap?.go),
    'twelve seconds at most',
  );
}
// ---- the host goes in the middle of it: what was changed stays, and so does the time
{
  const { H, l } = second(3),
    [a, b, c] = l;
  H.run(3, () => a.room.swap?.go);
  c.room.fit('tip', 'cone');
  b.room.fit('crown', 'petal');
  H.run(4);
  H.kill(a);
  for (let i = 0; i < 9; i++) H.run(1), await new Promise((r) => setTimeout(r));
  ok(b.room.hosting && b.room.swap && c.room.swap, 'the next host has it too');
  ok(b.room.swap.left < SWAP / 1000 - 9, `the time went on: ${b.room.swap?.left.toFixed(1)}`);
  c.room.fit('cord', 'zip');
  H.run(0.6);
  for (const q of [b, c]) q.room.set({ ready: true });
  H.run(0.6);
  ok(b.room.playing && one([b.room.cup, c.room.cup]), 'the round starts, the same cup');
  const w = c.room.wear(3);
  ok(w.tip === 'cone' && w.cord === 'zip' && c.room.wear(2).crown === 'petal', 'with what they had put on');
}
// ---- somebody drops out after a change: the computer goes on with it. And parts nobody has are not taken
{
  const { H, l, a } = second(2),
    [, b] = l;
  b.room.fit('tip', 'flat');
  H.run(0.5);
  const d = copy(a.doc);
  d.swap.parts[2].tip = 'moon';
  ok(cleanDoc(d) === null, 'a part we do not have');
  const e = copy(a.doc);
  e.cup.acts.push({ type: 'change', human: 2, ripper: { ...SAMPLES[0], tip: 'moon' }, cord: 'zip' });
  ok(cleanDoc(e) === null, 'nor in the cup');
  H.kill(b);
  ok(
    H.run(40, () => a.playing),
    'it goes on without them',
  );
  const s = a.cup.seats[bracket.seatOf(a.cup, 2)];
  ok(s.cpu && s.ripper.tip === 'flat' && a.leftCup(2), 'a computer player, with the new tip');
  ok(rival('p05', 'alley') && !a.swap, 'and no time left');
}
console.log('all', Date.now() - T0, 'ms');
over();
