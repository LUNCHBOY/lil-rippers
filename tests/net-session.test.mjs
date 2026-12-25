// Two computers battle over bad connections. Both must end with the same bits, every press must count, nothing loud may be taken back.
import { hashOf } from '../game/js/rip/net/wire.js';
import { duel, real, pretend, ok, over, quant, same } from './net-kit.mjs';
const NETS = [
  ['home     ', { ping: 4, jitter: 2, loss: 0 }],
  ['60 ms    ', { ping: 60, jitter: 10, loss: 1 }],
  ['120 ms   ', { ping: 120, jitter: 25, loss: 5 }],
  ['200 ms   ', { ping: 200, jitter: 40, loss: 5 }],
  ['2 s gap  ', { ping: 60, jitter: 10, loss: 2 }, [8, 10]],
];
const seedy = (name) => !name.startsWith('home') && !name.startsWith('60');
const kits = process.argv[2] === 'toy' ? [pretend] : [pretend, await real()].filter(Boolean);
for (const kit of kits) {
  console.log(
    `\n${kit.name}\nnetwork    s   ticks  replayed/s  longest  corrections p50 p99 max, at the launch max  steps p99.9  strips  taken back  guessed wrong, not shown  wait p50 max  rate`,
  );
  for (const [name, net, gap] of NETS) {
    const T0 = Date.now(),
      sum = {
        t: 0,
        rep: 0,
        deep: 0,
        un: 0,
        loud: 0,
        sec: 0,
        held: [],
        back: 0,
        jumps: [],
        starts: [],
        steps: [],
        bytes: 0,
        strips: 0,
      };
    for (let seed = 1; seed <= (kit.name === 'toy' || !seedy(name) ? 1 : 2); seed++) {
      const was = [null, null],
        W = duel({
          kit,
          seed,
          net,
          gap,
          skew: 90 * (seed % 3),
          fps: seed % 2 ? [60, 60] : [60, 144],
          // how far the other one moves on screen from one picture to the next, more than its speed explains
          look(i, me, far, s, dt) {
            const q = was[i],
              r = s.battle.rippers[1 - i],
              k = kit.name === 'toy' ? 60 : 1,
              calm =
                q && q.round === s.battle.round && q.phase === s.battle.phase && s.battle.phase === 2 ? q.calm + 1 : 0;
            // a step longer than its speed explains, away from new rounds and moves that put it somewhere else
            if (calm > 3)
              sum.steps.push(
                Math.max(
                  0,
                  Math.hypot(far.x - q.x, far.z - q.z) - Math.max(q.v, Math.hypot(r.vx, r.vz) * k) * dt * 1.1,
                ),
              );
            was[i] = {
              x: far.x,
              z: far.z,
              v: Math.hypot(r.vx, r.vz) * k,
              round: s.battle.round,
              phase: s.battle.phase,
              calm,
            };
          },
        }),
        [a, b] = W.S;
      ok(a.over && b.over, `${name} seed ${seed}: both end (${a.cur} ${b.cur} sure ${a.sure} ${b.sure})`);
      if (!a.over || !b.over) continue;
      const end = (s) => s.checks.find((c) => c.tick === s.sealed.tick);
      ok(
        end(a).hash === end(b).hash && hashOf(end(a).state) === hashOf(end(b).state),
        `${name} seed ${seed}: same bits at the end`,
      );
      ok(a.winner === b.winner && String(a.points) === String(b.points), `${name} seed ${seed}: same result`);
      ok(same(W.ears), `${name} seed ${seed}: told the same`);
      for (const i of [0, 1]) {
        ok(!W.ears[i].wrong.length, `${name} seed ${seed}: ${W.ears[i].wrong[0]}`);
        ok(
          !W.S[i].stats.desync && !W.S[i].stats.bad,
          `${name} seed ${seed}: desync ${W.S[i].stats.desync} bad ${W.S[i].stats.bad} ${W.S[i].lastBad}`,
        );
        const loud = W.ears[i].undo.filter((t) => ['sig', 'special', 'shout', 'finish', 'point', 'end'].includes(t));
        ok(!loud.length, `${name} seed ${seed}: taken back: ${loud}`);
        sum.back += loud.length;
      }
      for (const s of W.S) {
        const q = s.stats;
        sum.t += s.cur;
        sum.strips += W.ears[W.S.indexOf(s)].sure.filter((e) => /^(sig|special|shout):/.test(e)).length;
        sum.rep += q.ticks;
        sum.sec += W.seconds;
        sum.un += q.undone;
        sum.loud += q.loudUndone;
        sum.held.push(...q.heldFor);
        sum.jumps.push(...q.jumps);
        sum.starts.push(...q.starts);
        sum.bytes += q.bytes;
        q.depth.forEach((k, d) => k && (sum.deep = Math.max(sum.deep, d)));
      }
    }
    const cm = (v) => (v * 100).toFixed(1).padStart(5);
    console.log(
      `${name} ${(sum.sec / 2).toFixed(0).padStart(4)} ${String(sum.t).padStart(6)} ${(sum.rep / sum.sec).toFixed(1).padStart(9)} ${String(sum.deep).padStart(9)} ${cm(quant(sum.jumps, 0.5))} ${cm(quant(sum.jumps, 0.99))} ${cm(Math.max(0, ...sum.jumps))} launch ${cm(Math.max(0, ...sum.starts))} cm ${cm(quant(sum.steps, 0.999))} cm ${String(sum.strips).padStart(6)} ${String(sum.back).padStart(11)} ${String(sum.loud).padStart(12)} (quiet ${sum.un}) ${String(quant(sum.held, 0.5)).padStart(12)} ${String(Math.max(0, ...sum.held)).padStart(4)} ticks ${(sum.bytes / sum.sec / 1024).toFixed(1)} KB/s  ${Date.now() - T0} ms`,
    );
  }
}
over();
