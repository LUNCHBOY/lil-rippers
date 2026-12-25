// Everything that can happen to a battle on the way: presses while the clock stands still, somebody who drops out, comes back with an empty
// page, or never comes back; two computers that differ; people who watch from the middle; rubbish on the wire.
import { duel, ear, real, pretend, ok, over, same } from './net-kit.mjs';
import { BattleSession } from '../game/js/rip/net/session.js';
import { putRun, getRun, Writer, Reader, packState, readState } from '../game/js/rip/net/wire.js';
const net = { ping: 90, jitter: 20, loss: 5 };
/** a watcher of S[from], over a sure wire that is `lag` ms long */
function watcher(W, kit, seed, from, name, lag = 80) {
  const wire = [],
    w = new BattleSession({ id: 7, kinds: ['feed', 'feed'], make: () => kit.make(seed), wait: true, clock: W.clock, ask: () => wire.push([W.now() + lag, () => W.S[from].message({ t: 'look' }, name)]) }); // prettier-ignore
  const q = { w, ears: ear(w), wire, from, next: W.now(), stood: 0, moved: 0, count: 0 };
  let last = 0;
  W.S[from].feed = (who, m) => W.fans[who](JSON.stringify(m));
  (W.fans ||= {})[name] = (c) =>
    wire.push([
      (last = Math.max(last + 0.01, W.now() + lag * (1 + Math.random() * 0.5))),
      () => w.message(JSON.parse(c)),
    ]); // sure messages stay in order
  w.ask('new');
  q.step = () => {
    for (const x of wire.splice(0)) x[0] <= W.now() ? x[1]() : wire.push(x);
    if (W.now() < q.next) return;
    q.next += 1000 / 60;
    const c = w.cur + w.acc;
    w.advance(1 / 60);
    if (w.rolling && !w.over) q.count++, w.cur + w.acc === c && q.stood++;
  };
  return q;
}
for (const kit of [pretend, await real()].filter(Boolean)) {
  // ---- no press is lost
  {
    const sent = [0, 0],
      heard = [0, 0],
      at = [0, 0],
      was = [0, 0];
    const quiet = { ...kit, Bot: class { constructor({ seat }) { this.seat = seat; this.n = 0; } think() { const n = this.n++ % 23, b = n === 7 ? 2 : 0; if (b) sent[this.seat]++; return { b, x: 0, z: 0 }; } } }; // prettier-ignore
    const W = duel({ kit: quiet, seed: 3, net, gap: [6, 8], most: 20, each: (t, W) => W.S.forEach((s, i) => { for (; at[i] < s.sure; at[i]++) { const b = s.logs[1 - i].at(at[i]).b; if (b & 2 & ~was[i]) heard[1 - i]++; was[i] = b; } }) }); // prettier-ignore
    ok(W.S[0].stats.stalled > 60, 'the clock stood still during the gap');
    for (const i of [0, 1]) {
      // what was pressed while everything stood still counts as one press, when it goes on
      const still = Math.ceil(2.2 / (23 / 60)) + 1;
      ok(sent[i] - heard[i] <= still && heard[i] > 20, `${kit.name}: presses sent ${sent[i]} heard ${heard[i]}`);
      console.log(
        `${kit.name}: ${sent[i]} presses, ${heard[i]} counted (up to ${still} fell into the 2 s without a clock)`,
      );
    }
    const W2 = ((sent[0] = sent[1] = heard[0] = heard[1] = at[0] = at[1] = 0), duel({ kit: quiet, seed: 4, net: { ping: 200, jitter: 40, loss: 5 }, most: 15, each: (t, W) => W.S.forEach((s, i) => { for (; at[i] < s.sure; at[i]++) { const b = s.logs[1 - i].at(at[i]).b; if (b & 2 & ~was[i]) heard[1 - i]++; was[i] = b; } }) })); // prettier-ignore
    ok(
      W2 && Math.abs(sent[0] - heard[0]) <= 1 && Math.abs(sent[1] - heard[1]) <= 1,
      `${kit.name}: 200 ms: ${sent} ${heard}`,
    );
  }
  // ---- one computer calculates a number differently
  {
    const W = duel({ kit, seed: 5, net, each(t, W) { const b = W.S[1].battle; if (b.odd) return; b.odd = b.step; b.step = function (i) { b.odd(i); if (b.tick === 330) b.rippers[0].x += 1e-9; }; } }); // prettier-ignore
    const [a, b] = W.S;
    ok(a.over && b.over && b.stats.desync === 1, `${kit.name}: put right once (${b.stats.desync})`);
    ok(b.report && same(W.ears) && a.winner === b.winner, `${kit.name}: healed, same end`);
    if (process.env.DBG)
      console.log(
        a.winner,
        b.winner,
        W.ears.map((e, i) => e.sure.filter((q) => !W.ears[1 - i].sure.includes(q))),
      );
    console.log(`${kit.name}: a changed number was found:`, JSON.stringify(b.report));
  }
  // ---- somebody never comes back: a computer player goes on. Two people watch, one from the middle
  {
    let w1 = null,
      w2 = null,
      gone = 0;
    const W = duel({
      kit,
      seed: 6,
      net,
      most: 300,
      each(t, W) {
        if (!w1) w1 = watcher(W, kit, 6, 0, 'early');
        if (t > 7 && !w2) w2 = watcher(W, kit, 6, 0, 'late', 150);
        if (t > 9 && !gone) (gone = 1), W.S[1].close(), (W.S[1] = null), (W.ends[0].stuck = true), W.S[0].away(1, true);
        if (t > 24 && gone === 1) (gone = 2), W.S[0].takeOver(1);
        w1.step();
        w2?.step();
      },
    });
    const a = W.S[0];
    ok(a.over, `${kit.name}: the battle came to its end`);
    ok(W.ears[0].all.includes('away') && W.ears[0].all.includes('bot'), 'told about it');
    for (let i = 0; i < 4000 && !(w1.w.over && w2.w.over); i++) W.pass(5), a.pulse(), w1.step(), w2.step();
    if (process.env.DBG)
      for (const q of [w1.w, w2.w])
        console.log(
          q.cur,
          q.sure,
          q.logs.map((l) => l.to),
          q.sealed,
          q.over,
          q.points,
          a.points,
          a.sure,
          a.watch,
          q.why,
          q.lastBad,
        );
    for (const [n, q] of [
      ['from the start', w1],
      ['from the middle', w2],
    ]) {
      ok(
        q.w.over && q.w.winner === a.winner && String(q.w.points) === String(a.points),
        `${kit.name}: watched ${n}: same end`,
      );
      ok(
        !q.w.stats.desync && !q.w.stats.bad && !q.ears.undo.length && !q.ears.wrong.length,
        `${kit.name}: watched ${n}: ${q.w.lastBad} ${q.ears.wrong[0]}`,
      );
      ok(
        q.ears.sure.every((e) => W.ears[0].sure.includes(e)),
        `${kit.name}: watched ${n}: only what happened`,
      );
    }
    console.log(`${kit.name}: watching stood still ${w1.stood} of ${w1.count} pictures`);
    ok(w1.ears.all.includes('bot'), 'watchers hear of the computer player');
  }
  // ---- somebody comes back with an empty page
  {
    let state = 0;
    const ear2 = [];
    const W = duel({
      kit,
      seed: 8,
      net,
      each(t, W) {
        if (t > 8 && !state) (state = 1), W.S[1].close(), (W.S[1] = null), W.S[0].away(1, true);
        if (t > 13 && state === 1) {
          state = 2;
          W.S[0].away(1, false);
          W.S[1] = W.mk(1, { wait: true });
          ear2.push(ear(W.S[1]));
          W.ends[1].tell({ t: 'look', seat: 1 });
        }
      },
    });
    const [a, b] = W.S;
    ok(
      a.over && b?.over && a.winner === b.winner && String(a.points) === String(b.points),
      `${kit.name}: came back, same end`,
    );
    ok(
      a.checks.at(-1).hash === b.checks.at(-1).hash && !b.stats.desync && !b.stats.bad,
      `${kit.name}: came back, same bits ${b?.lastBad}`,
    );
    ok(!ear2[0].wrong.length, 'and heard everything once ' + ear2[0].wrong[0]);
  }
}
// ---- rubbish
{
  let s = 12345;
  const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296,
    log = Array.from({ length: 64 }, (_, i) => ({ b: i % 9 ? 3 : 32, x: (i >> 3) * 9 - 40, z: -127 }));
  const w = new Writer(400);
  putRun(w, (t) => log[t - 100], 100, 163);
  const back = [];
  getRun(new Reader(w.done()), (t, i) => (back[t - 100] = { ...i }));
  ok(JSON.stringify(back) === JSON.stringify(log), 'a run of inputs comes back as it was');
  const f = Float64Array.from([0, -0, 1e-300, Math.PI, -5]);
  ok(
    readState(packState(f), 5).every((v, i) => Object.is(v, f[i])),
    'a state comes back bit for bit',
  );
  const W = duel({ kit: pretend, seed: 9, net, each(t, W) {
    const n = 1 + Math.floor(rnd() * 60), a = Uint8Array.from({ length: n }, () => rnd() * 256);
    if (rnd() < 0.5) a[0] = 0x49, a[1] = 0, a[2] = 7;
    if (rnd() < 0.2) W.S[0].packet(a);
    if (rnd() < 0.02) W.S[0].message({ t: ['state', 'feed', 'look', 'differ', 'x'][Math.floor(rnd() * 5)], tick: rnd() * 99, s: 'AAAA', logs: ['', '']}, 1);
  } }); // prettier-ignore
  ok(W.S.every((q) => q.over) && W.S[0].winner === W.S[1].winner, 'rubbish on the wire changes nothing');
  ok(W.S[0].stats.bad > 50, 'and is counted: ' + W.S[0].stats.bad);
}
over();
