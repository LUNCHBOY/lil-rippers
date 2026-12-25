// Friends in other places: who is where, asking from afar, a yes that waits, and somebody who drops out in the middle of each step.
import { cleanWhere } from '../game/js/rip/net/where.js';
import { putBout, getBout, Flight, SIZE } from '../game/js/rip/net/bout.js';
import { putStroll } from '../game/js/rip/net/stroll.js';
import { SAMPLES } from '../game/js/rip/words.js';
import { house } from './net-house.mjs';
import { ok, over, real } from './net-kit.mjs';
const foe = { id: 'p07', name: 'Mar', ripper: SAMPLES[1] };
// ---- what a stranger could write
{
  ok(cleanWhere({ at: 'nowhere', do: 'walk' }).at === '' && !cleanWhere({ at: 'home', do: 'fly' }) && !cleanWhere(null), 'only places and doings there are'); // prettier-ignore
  const w = cleanWhere({ at: 'malibu', do: 'battle', foe: { id: '<b>', ripper: SAMPLES[0] }, extra: 'x'.repeat(9999) });
  ok(JSON.stringify(w) === '{"at":"malibu","do":"battle"}', 'and nothing else comes along');
  ok(cleanWhere({ at: 'home', do: 'battle', foe }).foe.ripper.core === SAMPLES[1].core, 'whom they battle');
}
// ---- the two in the bowl: a real battle, ten times a second over a bad line, against where they really were
{
  const { make, Bot } = await real('round'),
    b = make(5),
    bots = [0, 1].map((seat) => new Bot({ seat, seed: 3 + seat, skill: 0.5, style: 'rusher' })),
    f = new Flight(), late = [], past = new Map(), off = []; // prettier-ignore
  let bad = 0, bytes = 0; // prettier-ignore
  for (let i = 0; i < 60 * 30; i++) {
    const now = 60000 + (i * 1000) / 60;
    b.step(bots.map((q) => q.think(b)));
    const v = b.views(1);
    past.set(
      i,
      v.map((q) => ({ x: q.x, z: q.z })),
    );
    if (i % 6 === 0) { const a = putBout('alley', b, (s) => b.views(1)[s], now); bytes = a.length; if (i % 78) late.push([now + 40 + ((i * 7919) % 40), a]); } // prettier-ignore
    while (late[0]?.[0] <= now) f.add(getBout(late.shift()[1]), now + 5000);
    const o = f.at(now + 5000), was = past.get(i - 14); // prettier-ignore
    if (o && was && b.phase === 2 && o.phase === 2) for (let s = 0; s < 2; s++) off.push(Math.hypot(o.v[s].x - was[s].x, o.v[s].z - was[s].z)); // prettier-ignore
  }
  off.sort((x, y) => x - y);
  ok(bytes === SIZE && SIZE === 30, 'thirty bytes');
  ok(off.length > 500 && off[off.length >> 1] < 0.07 && off[Math.floor(off.length * 0.95)] < 0.3, `where they were a moment ago: half within ${(off[off.length >> 1] * 100).toFixed(1)} cm, 95 of 100 within ${(off[Math.floor(off.length * 0.95)] * 100).toFixed(1)}`); // prettier-ignore
  for (const a of [new Uint8Array(5), new Uint8Array(SIZE).fill(255), new Uint8Array(SIZE + 1)]) try { getBout(a); } catch { bad++; } // prettier-ignore
  ok(bad === 3, 'nonsense is thrown away');
}
const three = (net) => {
  const H = house({ ping: 60, jitter: 10, loss: 2, ...net }), all = [H.add(true), H.add(false), H.add(false)]; // prettier-ignore
  H.run(2);
  all.forEach((q) => {
    q.said = [];
    q.room.on((what, d) => what === 'dare' && q.said.push(d.id + d.how));
  });
  return [H, ...all];
};
const walk = (at) => ({ at, do: 'walk' });
// ---- where everybody is
{
  const [H, a, b, c] = three(),
    told = [[], [], []];
  [a, b, c].forEach((q, i) => q.room.on((what, id) => what === 'where' && told[i].push(id)));
  a.room.whereabouts(walk('alley'));
  b.room.whereabouts(walk('malibu'));
  c.room.whereabouts(walk('malibu'));
  H.run(0.5);
  ok([a, b, c].every((q) => [1, 2, 3].map((i) => q.room.where(i)?.at).join() === 'alley,malibu,malibu'), 'everybody knows where everybody is'); // prettier-ignore
  ok(
    told.every((l) => l.sort().join() === '1,2,3'),
    'and is told of it once, the host as well: ' + told.join(' | '),
  );
  const got = [0, 0, 0];
  [a, b, c].forEach((q, i) => (q.room.onstroll = () => got[i]++));
  for (let i = 0; i < 20; i++) b.room.stroll(putStroll('malibu', { x: 1, y: 0, z: 0, yaw: 0 }, H.now())), H.run(0.05);
  ok(!got[0] && got[2] > 15, 'steps only go to those in the same place: ' + got);
  b.room.o.spot = () => ({ at: 'malibu', x: 3, y: 0, z: 4, yaw: 1 });
  let found, none;
  a.room.find(2).then((s) => (found = s));
  a.room.find(3).then((s) => (none = s));
  for (let i = 0; i < 10; i++) H.run(0.1), await 0;
  ok(found?.x === 3 && found.at === 'malibu' && none === null, 'somebody says where they stand, somebody cannot');
  const d = H.add(false);
  H.run(1);
  ok(d.room.where(2)?.at === 'malibu', 'whoever comes later knows it too');
  // the host goes: the next one knows it, and goes on telling
  H.kill(a);
  ok(
    H.run(20, () => b.room.hosting),
    'the host is gone, the next one takes over',
  );
  H.run(2);
  c.room.whereabouts(walk('orem'));
  H.run(0.5);
  ok(d.room.where(3)?.at === 'orem' && b.room.where(3)?.at === 'orem', 'and still everybody knows');
}
// ---- the bug: X asks, begins a battle against somebody of the town, the other one says yes. Nobody is torn out of anything
{
  const [H, a, b, c] = three();
  a.room.whereabouts(walk('alley'));
  b.room.whereabouts(walk('malibu'));
  c.room.whereabouts(walk('orem'));
  H.run(0.3);
  b.room.dare(3);
  H.run(0.4);
  b.room.whereabouts({ at: 'malibu', do: 'battle', foe });
  H.run(0.3);
  ok(a.room.where(2).foe?.name === 'Mar', 'the others see against whom');
  c.room.dare(2);
  H.run(40);
  ok(!b.on && !c.on && !b.said.some((s) => /yes|ask$/.test(s)), 'the yes waits, for longer than a question stands');
  ok(c.said.at(-1) === '2wait', 'and whoever said it knows: ' + c.said);
  b.room.whereabouts(walk('malibu'));
  H.run(0.4);
  ok(b.said.at(-1) === '3yes' && b.room.theirs.get(3)?.yes, 'the battle is over: they read that it is a yes');
  b.room.dare(3);
  H.run(1);
  ok(b.on && c.on && b.on.match.at === 'malibu' && c.on.match.at === 'malibu', 'and both are at the same bowl');
  // the third one watches, from where the two are
  a.room.whereabouts(walk('malibu'));
  H.run(1);
  ok(a.room.watch(b.on.match.id), 'the third one can watch');
  ok(
    H.run(20, () => a.on?.session.ready && a.on.session.cur > 60),
    'and sees it',
  );
  // one of the two is gone in the middle: a computer goes on, the watcher sees it to its end
  H.kill(c);
  ok(
    H.run(300, () => !a.room.playing),
    'one drops out, the battle is played to its end',
  );
  ok(!a.on?.session.stats.desync, 'and everybody saw the same');
}
// ---- asked while they battle: never before it is over
{
  const [H, a, b, c] = three();
  c.room.whereabouts({ at: 'orem', do: 'battle', foe });
  H.run(0.3);
  a.room.dare(3);
  H.run(30);
  ok(!c.said.length && a.said.at(-1) === '3wait', 'nothing lies over a battle');
  c.room.whereabouts({ at: 'orem', do: 'shop' });
  H.run(1);
  ok(!c.said.length, 'nor over the shop');
  c.room.whereabouts(walk('orem'));
  H.run(0.4);
  ok(c.said.join() === '1ask' && a.said.at(-1) === '3seen', 'then they see it');
  // they begin another one instead of an answer: it comes again afterwards
  c.room.whereabouts({ at: 'orem', do: 'battle', foe });
  H.run(30);
  c.room.whereabouts(walk('orem'));
  H.run(0.4);
  ok(c.said.join() === '1ask,1ask', 'and once more after the next battle');
  // whoever asked is gone
  b.room.dare(3);
  H.run(0.3);
  b.room.leave();
  H.run(1);
  ok(
    c.said.at(-1) === '2no' && !c.room.theirs.has(2) && c.room.theirs.has(1),
    'whoever leaves takes their question along',
  );
  c.room.undare(1);
  H.run(0.3);
  ok(a.said.at(-1) === '3no' && !a.room.ours.size, 'a no is told');
}
// ---- the yes and the beginning of a battle against the town cross on the way: it never was, and they are asked again
{
  const [H, a, b, c] = three({ ping: 160, loss: 0 });
  b.room.o.busy = () => b.busy;
  b.room.dare(3);
  H.run(0.5);
  c.room.dare(2);
  H.run(0.05);
  b.busy = true;
  b.room.whereabouts({ at: 'home', do: 'battle', foe });
  H.run(3);
  ok(!b.battles.length && !a.room.playing && !c.on, 'nobody is torn out, nobody battles a computer instead');
  b.busy = false;
  b.room.whereabouts(walk('home'));
  H.run(1);
  ok(b.said.at(-1) === '3yes', 'afterwards it is there again');
  b.room.dare(3);
  H.run(1);
  ok(b.on && c.on, 'and now they do');
}
// ---- the host goes while a question waits: it is asked again of the next one
{
  const [H, a, b, c] = three();
  c.room.whereabouts({ at: 'orem', do: 'battle', foe });
  H.run(0.3);
  b.room.dare(3);
  H.run(0.5);
  H.kill(a);
  ok(
    H.run(20, () => b.room.hosting),
    'the host is gone',
  );
  H.run(3);
  c.room.whereabouts(walk('orem'));
  H.run(1);
  ok(c.said.at(-1) === '2ask', 'the question is still there');
  c.room.dare(2);
  H.run(1);
  ok(b.on && c.on, 'and the answer counts');
}
over();
