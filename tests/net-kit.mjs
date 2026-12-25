// Two computers and a bad network between them, in one process and faster than real time. For tests/net*.test.mjs
import { BadNet } from '../game/js/net/transport.js';
import { BattleSession } from '../game/js/rip/net/session.js';
import * as toy from './net-toy.mjs';
export const real = async (arena = 'round') => {
  try {
    const { Battle } = await import('../game/js/rip/sim/battle.js'),
      { SAMPLES } = await import('../game/js/rip/words.js'),
      { specOf } = await import('../game/js/rip/parts/catalogue.js'),
      { Bot } = await import('../game/js/rip/cup/bot.js');
    const specs = (n) => [SAMPLES[(n + 1) % 3], SAMPLES[(n + 2) % 3]].map((r, i) => specOf({ ...r, bond: Math.max(r.bond, 75) }, { person: ['p01', 'p05', 'p09'][(n + i) % 3], cord: 'string' })); // prettier-ignore
    return {
      name: arena === 'round' ? 'battle' : arena,
      make: (seed) => new Battle({ seed, arena, specs: specs(seed), rules: { toWin: 3 } }),
      Bot,
    };
  } catch (e) {
    console.log('no real battle yet:', e.message);
    return null;
  }
};
export const pretend = { name: 'toy', make: (seed) => new toy.Battle({ seed, rules: { toWin: 9 } }), Bot: toy.Bot };
const fold = (e) => `${e.type}:${e.seat}:${e.tick}`;
/** everything somebody was told, and what they were told twice or never */
export function ear(s, l = []) {
  const o = { first: new Map(), sure: [], undo: [], all: l, wrong: [] };
  s.on((e, sure) => {
    l.push(e.type);
    if (e.type === 'undo')
      return void (o.undo.push(e.of.type),
      o.first.has(e.key) || o.wrong.push('undo of nothing ' + e.key),
      o.first.delete(e.key));
    if (['away', 'back', 'bot'].includes(e.type)) return;
    if (e.first) o.first.has(e.key) ? o.wrong.push('first twice ' + e.key) : o.first.set(e.key, e.type);
    if (sure) o.first.has(e.key) || o.wrong.push('sure before first ' + e.key), o.sure.push(fold(e));
  });
  return o;
}
/**
 * o: { kit, seed, net: { ping, jitter, loss }, gap: [from, to] seconds without any network, fps: [60, 60], skew: ms, most: seconds,
 *      each(t, S): called every frame }
 */
export function duel(o) {
  let now = 1000;
  const clock = () => now,
    net = new BadNet({ seed: o.seed * 7 + 1, ...o.net }, clock),
    ends = net.pair(),
    kit = o.kit,
    seen = [0, 1].map(() => ({ presses: 0, took: 0, jump: 0, last: null })),
    brains = [0, 1].map((seat) => new kit.Bot({ seat, seed: o.seed * 31 + seat, skill: 0.8, style: 'rusher' }));
  const mk = (seat, more = {}) => {
    const s = new BattleSession({
      id: 7,
      make: () => kit.make(o.seed),
      kinds: seat ? ['far', 'me'] : ['me', 'far'],
      boss: seat === 0,
      clock,
      send: (a) => ends[seat].send(a),
      tell: (m) => ends[seat].tell(m),
      bot: (k, t) => new kit.Bot({ seat: k, seed: o.seed + t, skill: 0.5, style: 'rusher' }),
      ...more,
    });
    ends[seat].onpacket = (a) => s.packet(a);
    ends[seat].onmessage = (m) => s.message(m, 1 - seat);
    return s;
  };
  const S = [mk(0), mk(1)],
    ears = S.map((s) => ear(s)),
    fps = o.fps || [60, 60],
    next = [now, now + (o.skew ?? 5)],
    end = now + (o.most || 240) * 1000,
    W = { S, ears, seen, net, ends, mk, clock, now: () => now, pass: (ms) => ((now += ms), net.pump()), stop: false };
  while (now < end && !W.stop) {
    now += 1;
    net.pump();
    const g = o.gap && now - 1000 > o.gap[0] * 1000 && now - 1000 < o.gap[1] * 1000;
    ends[0].stuck = !!g;
    for (const i of [0, 1]) {
      if (now < next[i] || !S[i]) continue;
      const dt = 1 / fps[i];
      next[i] += dt * 1000;
      const s = S[i],
        q = seen[i];
      // a person looks at the screen and decides about every tenth of a second; here: whatever the bot would do with what it sees
      const I = { ...brains[i].think(s.battle) };
      if (I.b & ~(q.was || 0)) q.presses++;
      q.was = I.b;
      const inputs = [null, null];
      inputs[i] = I;
      s.advance(dt, inputs);
      const v = s.view(i),
        w = s.view(1 - i);
      o.look?.(i, v, w, s, dt);
    }
    o.each?.((now - 1000) / 1000, W);
    if (S.every((s) => !s || s.over)) break;
  }
  W.seconds = (now - 1000) / 1000;
  return W;
}
export const quant = (l, q) =>
  l.length ? [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] : 0;
let bad = 0,
  n = 0;
export const ok = (x, what) => (n++, x || (bad++, console.log('  NO: ' + what)), x);
export const over = () => {
  console.log(bad ? `${bad} of ${n} checks failed` : `${n} checks passed`);
  process.exit(bad ? 1 : 0);
};
/** both were told the same, up to the end. What a loser still scrapes afterwards interests nobody */
export const same = (ears) => {
  const [a, b] = ears.map((e) => e.sure.slice(0, e.sure.findIndex((q) => q.startsWith('end:')) + 1).join());
  return a === b && a.length > 0;
};
