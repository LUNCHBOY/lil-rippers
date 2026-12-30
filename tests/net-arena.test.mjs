// Two computers on each arena, over bad connections: the same bits, nothing loud taken back, the same end.
//   node tests/net-arena.test.mjs            all side by side, each in a process of its own
//   node tests/net-arena.test.mjs twin       one of them
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ARENAS } from '../game/js/rip/words.js';
import { SHAPES, build, shapeOf } from '../game/js/rip/arena/shape.js';
import { ground } from '../game/js/rip/net/print.js';
import { hashOf } from '../game/js/rip/net/wire.js';
import { duel, real, ok, over, quant, same } from './net-kit.mjs';
const NETS = [
  ['60 ms, 1% lost ', { ping: 60, jitter: 10, loss: 1 }],
  ['120 ms, 5% lost', { ping: 120, jitter: 25, loss: 5 }],
  ['200 ms, 5% lost', { ping: 200, jitter: 40, loss: 5 }],
  ['60 ms, 2 s gap ', { ping: 60, jitter: 10, loss: 2 }, [8, 10]],
];
const one = process.argv[2];
if (!one) {
  // two versions of a shape, only a little different, must not pass for the same
  const all = ARENAS.map((id) => ground(shapeOf(id)));
  ok(new Set(all).size === ARENAS.length && ARENAS.every((id, i) => ground(build(id, SHAPES[id])) === all[i]), 'a print for each');
  let n = 0;
  const vary = (id, o, C, path) => {
    for (const [k, v] of Object.entries(o)) {
      if (v && typeof v === 'object') vary(id, v, C, `${path}.${k}`);
      else if (typeof v === 'number') {
        o[k] = v * (1 + 1e-9);
        ok(ground(build(id, C)) !== all[ARENAS.indexOf(id)], `another print when ${id}${path}.${k} moves`);
        o[k] = v;
        n++;
      }
    }
  };
  for (const id of ARENAS) {
    const C = JSON.parse(JSON.stringify(SHAPES[id]));
    vary(id, C, C, '');
  }
  console.log(`${n} numbers of the shapes, each moved by a billionth`);
  await Promise.all(
    ARENAS.map(
      (id) =>
        new Promise((done) => {
          const p = spawn(process.execPath, [fileURLToPath(import.meta.url), id]);
          let s = '';
          p.stdout.on('data', (d) => (s += d));
          p.stderr.on('data', (d) => (s += d));
          p.on('close', (c) => (ok(!c, id), process.stdout.write(s), done()));
        }),
    ),
  );
  over();
}
const kit = await real(one);
for (const [name, net, gap] of NETS) {
  const seed = 3 + ARENAS.indexOf(one),
    W = duel({ kit, seed, net, gap, skew: 40 }),
    [a, b] = W.S,
    say = `${one} ${name}`;
  if (!ok(a.over && b.over, `${say}: both end`)) continue;
  const end = (s) => s.checks.find((c) => c.tick === s.sealed.tick);
  ok(a.battle.arena === one && b.battle.arena === one, `${say}: on it`);
  ok(end(a).hash === end(b).hash && hashOf(end(a).state) === hashOf(end(b).state), `${say}: same bits`);
  ok(a.winner === b.winner && String(a.points) === String(b.points) && same(W.ears), `${say}: same story`);
  let jumps = [];
  for (const i of [0, 1]) {
    const s = W.S[i],
      loud = W.ears[i].undo.filter((t) => ['sig', 'special', 'shout', 'finish', 'point', 'end'].includes(t));
    ok(!s.stats.desync && !s.stats.bad, `${say}: desync ${s.stats.desync} bad ${s.stats.bad} ${s.lastBad}`);
    ok(!W.ears[i].wrong.length && !loud.length, `${say}: ${W.ears[i].wrong[0]} taken back: ${loud}`);
    jumps = jumps.concat(s.stats.jumps);
  }
  const cm = (v) => (v * 100).toFixed(1).padStart(5);
  console.log(`${one.padEnd(6)} ${name} ${W.seconds.toFixed(0).padStart(4)} s  ${String(a.points)}  corrections p99 ${cm(quant(jumps, 0.99))} max ${cm(Math.max(0, ...jumps))} cm`); // prettier-ignore
}
over();
