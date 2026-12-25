// What a room of eight costs on the line: bytes and packets a second for each person, by what they do. Not a test, a scale.
//   node tests/net-weigh.mjs
import { putStroll } from '../game/js/rip/net/stroll.js';
import { putBout } from '../game/js/rip/net/bout.js';
import { house } from './net-house.mjs';
const SECS = 20,
  THIN = 20; // metres, as in roam/mates.js
function weigh(what, place, { battle = false, step = 1 } = {}) {
  const H = house({ ping: 60, jitter: 5, loss: 0 }),
    sent = new Map(); // room -> { fast, sure, packets }
  const all = Array.from({ length: 8 }, (_, i) => H.add(i === 0));
  H.run(3);
  // who is out walking says where, as net/screen.js does it
  all.forEach((c, i) => c.room.whereabouts?.({ at: place(i), do: 'walk' }));
  H.run(1);
  const bowl = () => {
    // whoever sits on the first side sends the two in the bowl, ten times a second (net/screen.js, show)
    const c = all.find((q) => q.on && q.on.me === 0),
      s = c?.on.session;
    if (s && !s.closed) c.room.show(putBout(place(2), s.battle, (i) => s.view(i), H.now()));
  };
  if (battle) {
    all[2].room.dare(all[3].room.id);
    H.run(0.6);
    all[3].room.dare(all[2].room.id);
    H.run(4);
    for (const i of [2, 3]) all[i].room.whereabouts({ at: place(i), do: 'battle' });
  }
  H.run(1);
  for (const c of all) {
    const n = { fast: 0, sure: 0, packets: 0 };
    sent.set(c, n);
    for (const p of c.pipes) {
      const { send, tell } = p;
      p.send = (a) => ((n.fast += a.length), n.packets++, send(a));
      p.tell = (m) => ((n.sure += m instanceof Uint8Array ? m.length : JSON.stringify(m).length), n.packets++, tell(m));
    }
  }
  const from = H.now();
  let k = 0,
    b = 0;
  H.run(SECS, () => {
    // fifteen a second, everybody runs
    if (H.now() - from >= (k * 1000) / 15) {
      k++;
      all.forEach((c, i) => {
        if (c.room.game) return;
        const s = { x: i * step, y: 0, z: k / 9, yaw: 1, vx: 3, vz: 2, move: 0 };
        all.forEach((q, j) => {
          const thin = Math.abs(i - j) * step > THIN;
          if (i !== j && (!thin || k % 3 === 0)) c.room.stroll(putStroll(place(i), s, H.now(), thin), q.room.id);
        });
      });
    }
    if (battle && H.now() - from >= b * 100) b++, bowl();
    return false;
  });
  const row = [...sent.values()].map((n) => ({
      kb: (n.fast + n.sure) / SECS / 1000,
      sure: n.sure / SECS / 1000,
      p: n.packets / SECS,
    })),
    f = (r) => `${r.kb.toFixed(2)} KB/s (sure ${r.sure.toFixed(2)}), ${r.p.toFixed(0)} packets/s`,
    guests = row.slice(1).filter((_, i) => !battle || (i !== 1 && i !== 2)),
    mid = { kb: 0, sure: 0, p: 0 };
  for (const g of guests) for (const q in mid) mid[q] += g[q] / guests.length;
  console.log(
    `${what}\n  host sends ${f(row[0])}\n  guest sends ${f(mid)}${battle ? `\n  battling sends ${f(row[2])}` : ''}`,
  );
}
weigh('eight in one place, all running', () => 'alley');
weigh('two in each of four places', (i) => ['alley', 'home', 'mexico', 'malibu'][i >> 1]);
weigh('eight in one place, two of them battle', () => 'alley', { battle: true });
weigh('eight in one place, eight metres from one to the next', () => 'alley', { step: 8 });
