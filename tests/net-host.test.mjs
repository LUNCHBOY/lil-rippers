// The host who disappears, twice; two guests without a straight wire; leaving in the middle; the wrong version; rubbish at the door.
import { cleanDoc } from '../game/js/rip/net/room.js';
import { house } from './net-house.mjs';
import { ok, over } from './net-kit.mjs';
const T0 = Date.now(),
  wake = () => new Promise((r) => setTimeout(r));
{
  const H = house(),
    [a, b, c] = [H.add(true), H.add(false), H.add(false)];
  H.run(2);
  a.room.choose({ duel: 'pick', pick: [2, 3] });
  for (const q of [b, c]) q.room.set({ ready: true });
  H.run(0.5);
  ok(a.room.start(), 'two guests battle ' + a.room.wait);
  H.run(8);
  const cur = b.on.session.cur;
  H.kill(a);
  for (let i = 0; i < 12; i++) H.run(1), await wake();
  ok(
    b.room.hosting && c.room.doc.host === 2 && !c.ended,
    `the next one is host: ${b.room.doc.host} ${c.room.doc.host}`,
  );
  ok(b.opened?.code === 'CATS', 'and answers at the door');
  ok(b.on.session.cur > cur + 500 || b.on.session.over, 'the battle did not stop for it');
  ok(
    H.run(200, () => !b.room.playing && !c.room.playing),
    'it ends',
  );
  ok(b.room.doc.matches[0].winner === c.room.doc.matches[0].winner && b.on.session.winner === c.on.session.winner, 'same result'); // prettier-ignore
  const d = H.add(false);
  H.run(1);
  ok(d.room.id > 3, 'somebody new came in at the new host');
  // the new host battles, and goes as well
  b.room.choose({ duel: 'pick', pick: [2, 3] });
  c.room.set({ ready: true });
  H.run(0.5);
  ok(b.room.start(), 'again ' + b.room.wait);
  H.run(6);
  H.kill(b);
  for (let i = 0; i < 30; i++) H.run(1), await wake();
  ok(c.room.hosting && d.room.doc.host === 3 && !d.ended, 'third host');
  ok(c.ears.at(-1).all.includes('bot'), 'a computer player goes on for the host');
  ok(H.run(200, () => !c.room.playing) && c.on.session.over, 'and it ends');
  c.room.leave();
  c.dead = true;
  H.run(3);
  ok(d.room.hosting, 'whoever is left has the room');
  console.log('host', Date.now() - T0, 'ms');
}
{
  const H = house();
  H.cut = true;
  const [a, b, c] = [H.add(true), H.add(false), H.add(false)];
  H.run(2);
  a.room.choose({ duel: 'pick', pick: [2, 3] });
  for (const q of [b, c]) q.room.set({ ready: true });
  H.run(0.5);
  a.room.start();
  H.run(10);
  ok(
    b.on.session.cur > 400 && Math.abs(b.on.session.cur - c.on.session.cur) < 12,
    'two guests battle through the host',
  );
  c.room.quit();
  c.on = null;
  H.run(1);
  ok(b.ears[0].all.includes('bot') && !c.on, 'whoever leaves the battle is replaced at once');
  const old = H.add(false, { print: 'other' });
  H.run(1);
  ok(old.ended === 'version', 'another version stays outside: ' + old.ended);
  let s = 99;
  const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296,
    junk = (d) => {
      const k = Math.floor(rnd() * 8);
      if (k < 2) return rnd() * 1e9;
      if (k === 2) return '<b>' + 'x'.repeat(rnd() * 40);
      if (k === 3) return null;
      if (k === 4 || d > 3) return -1;
      if (k === 5) return [junk(d + 1), junk(d + 1)];
      return { t: 'x', id: junk(d + 1), m: junk(d + 1), type: 'leave', human: junk(d + 1), seats: junk(d + 1) };
    },
    kinds = ['me', 'q', 'result', 'via', 's', 'sig', 'ask', 'keys', 'welcome', 'look'],
    w = [...a.room.wires.values()][0],
    was = JSON.stringify(a.room.doc.people.map((p) => p.id));
  let threw = 0;
  for (let i = 0; i < 1500; i++) {
    const m = { t: kinds[i % kinds.length], me: junk(0), a: junk(0), m: junk(0), to: 3, q: junk(0), winner: junk(0) };
    try {
      a.room.fromGuest(w, m);
      b.room.fromPeer(3, m);
      cleanDoc({ ...a.room.doc, matches: junk(0), cup: junk(0), people: [...a.room.doc.people, junk(0)] });
    } catch (e) {
      threw++ || console.log(m, e);
    }
  }
  ok(!threw, threw + ' messages broke something');
  ok(JSON.stringify(a.room.doc.people.map((p) => p.id)) === was, 'and changed nothing');
  for (let i = 0; i < 300; i++) b.room.up.l.tell({ t: 'q', a: 1 });
  H.run(0.5);
  ok(!a.room.who(2)?.here, 'somebody who shouts is put out');
  console.log('door', Date.now() - T0, 'ms');
}
over();
