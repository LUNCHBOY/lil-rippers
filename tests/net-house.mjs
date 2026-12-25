// Several computers in one process, faster than real time: rooms, their wires, and somebody who plays at each screen. For tests/net-room*.test.mjs
import { BadNet } from '../game/js/net/transport.js';
import { SAMPLES } from '../game/js/rip/words.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { Room } from '../game/js/rip/net/room.js';
import { ear } from './net-kit.mjs';
export function house(net = {}) {
  let now = 1000,
    n = 0;
  const air = new BadNet({ ping: 30, jitter: 5, loss: 1, seed: 5, ...net }, () => now),
    H = { all: [], air, now: () => now, host: null, offers: [] };
  const pair = air.pair.bind(air);
  // closing a wire tells both ends, yourself at once: as the real one does
  air.pair = () => {
    const l = pair();
    for (const e of l) {
      const shut = e.close;
      e.close = (why) => e.open && (shut(why), e.onclose('left'));
    }
    return l;
  };
  H.add = (host, o = {}) => {
    const i = n++,
      c = { i, battles: [], notes: [], pipes: [], ears: [], on: null, dead: false, next: now + i * 3, ended: null },
      me = { name: 'P' + i, person: 'p0' + (i + 1), ripper: { ...SAMPLES[i % 3], bond: 145, name: 'R' + i }, cord: 'string', ...o.me }; // prettier-ignore
    // two guests meet by passing notes through the host, like the real thing. Here the note is a number
    const wire = (id, signal, first) => {
      const h = { open: false, send() {}, tell() {}, onmessage() {}, onpacket() {}, onclose() {}, close: () => h.real?.close() }; // prettier-ignore
      h.hear = (m) => {
        const q = m?.offer !== undefined && H.offers[m.offer];
        if (!q || H.cut) return;
        const [a, b] = air.pair();
        for (const [x, y, z] of [[h, a, c], [q.h, b, q.from]]) {
          Object.assign(x, { real: y, open: true, send: (d) => y.send(d), tell: (d) => y.tell(d) });
          y.onmessage = (d) => z.dead || x.onmessage(d);
          y.onpacket = (d) => z.dead || x.onpacket(d);
          y.onclose = (w) => ((x.open = false), z.dead || x.onclose(w));
          z.pipes.push(y);
        } // prettier-ignore
      };
      if (first) H.offers.push({ h, from: c }), signal({ offer: H.offers.length - 1 });
      return h;
    };
    const door = () => {
      const h = H.host;
      if (!h || h.dead) return null;
      const [a, b] = air.pair();
      c.pipes.push(a);
      h.pipes.push(b);
      h.room.link(b);
      return a;
    };
    c.room = new Room({
      host,
      me,
      clock: () => now,
      print: o.print || 'same',
      token: o.token,
      wire,
      again: async () => door(),
      mail: () => ({ code: 'CATS', key: 'k' }),
      open: (m) => ((H.host = c), (c.opened = m)),
    });
    if (host) H.host = c;
    c.room.on((what, d) => {
      if (c.dead) return;
      if (what === 'note') c.notes.push(d.what);
      if (what === 'end') c.ended = d.why;
      if (what === 'quiet') c.on = null;
      if (what !== 'battle') return;
      c.on = d;
      c.battles.push(d);
      c.ears.push(ear(d.session));
      c.brain = d.me < 0 ? null : new Bot({ seat: d.me, seed: 9 + i, skill: 0.4 + 0.1 * (i % 5), style: 'rusher' });
    });
    if (!host) c.room.link(door());
    H.all.push(c);
    return c;
  };
  /** gone without a word, as when the plug is pulled */
  H.kill = (c) => ((c.dead = true), c.pipes.forEach((p) => (p.stuck = true)));
  H.run = (seconds, until) => {
    for (const end = now + seconds * 1000; now < end; ) {
      now += 2;
      air.pump();
      for (const c of H.all) {
        if (c.dead) continue;
        if (now >= c.next) {
          c.next += 1000 / 60;
          const s = c.on?.session;
          if (s && !s.closed) {
            const I = [];
            if (c.brain && s.battle.tick !== c.was) I[c.on.me] = c.brain.think(s.battle);
            c.was = s.battle.tick;
            s.advance(1 / 60, I);
          }
        }
        if (now % 50 < 2) c.room.tick();
      }
      if (until?.()) return true;
    }
    return !until;
  };
  return H;
}
