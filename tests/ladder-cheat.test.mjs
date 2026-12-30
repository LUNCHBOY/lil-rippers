// People who cheat in ranked play, and honest ones with a bad connection. Both sides are the real page code (Duel in net/ladder.js) and the real
// server (ladder.mjs, replay.mjs); only the network between them is made up, and one of the two is bent. Real battles take their time: some minutes for
// all of them.   node tests/ladder-cheat.test.mjs [part of a name, or 2/6: the second sixth]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ladder } from '../ladder.mjs';
import { replayer } from '../replay.mjs';
import { Duel } from '../game/js/rip/net/ladder.js';
import { Bot } from '../game/js/rip/cup/bot.js';
import { packRun, readRun, toText, Reader, Writer, KIND } from '../game/js/rip/net/wire.js';
import { print } from '../game/js/rip/net/print.js';
import { SAMPLES } from '../game/js/rip/words.js';
import { ok, over } from './net-kit.mjs';
if (!process.argv[2]) {
  // three processes at a time, more is too much for one computer
  const left = [1, 2, 3, 4, 5, 6];
  let bad = 0;
  const some = async () => {
    for (let i; (i = left.shift()); ) bad += await new Promise((r) => spawn(process.execPath, [process.argv[1], i + '/6'], { stdio: 'inherit' }).once('exit', (c) => r(c ? 1 : 0)));
  };
  await Promise.all([some(), some(), some()]);
  process.exit(bad ? 1 : 0);
}
// time runs faster here, for everybody alike: SPEED seconds in one
const SPEED = +process.env.SPEED || 3,
  { setTimeout: later, setInterval: often } = globalThis,
  clock = performance.now.bind(performance),
  began = Date.now();
performance.now = () => clock() * SPEED;
globalThis.setTimeout = (f, ms, ...a) => later(f, (ms || 0) / SPEED, ...a);
globalThis.setInterval = (f, ms, ...a) => often(f, ms / SPEED, ...a);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-cheat-')),
  only = process.argv[2] || '',
  R = replayer({ from: 'game', dir: path.join(dir, 'versions'), log() {}, most: 60000 * SPEED }),
  P = print(),
  EC = { name: 'ECDSA', namedCurve: 'P-256' },
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  gone = () => {},
  STRONG = { ...SAMPLES[1], bond: 9000, steps: { crown: 5, weight: 5, tip: 5 } };
let count = 0;
const server = (name, o = {}) => ladder({ dir: path.join(dir, name.replace(/\W/g, '-')), now: () => began + performance.now(), log: (...a) => a.join(' ').includes('has begun') || said.push(name + ': ' + a.join(' ')), pair: () => [{ code: 'BBBBB', id: 'host', key: 'a' }, { code: 'BBBBB', id: 'g1', key: 'b' }], ...R, ...o }), // prettier-ignore
  said = [];
async function person(ripper, name) {
  const pair = await crypto.subtle.generateKey(EC, false, ['sign', 'verify']);
  return { key: String(++count).padStart(32, 'k'), n: count, pair, name, seat: { person: 'p02', name, cord: 'string', ripper }, pub: toText(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))) }; // prettier-ignore
}
/** the way between the two. o: ping, jitter (ms), loss (0..1), cut(seconds) -> true: nothing gets through */
function lines(o, t0) {
  const ends = [0, 1].map(() => ({ onpacket() {}, onmessage() {}, tick() {}, end() {}, tell() {} }));
  for (const [i, e] of ends.entries())
    e.send = (a) => {
      if (Math.random() < (o.loss || 0) || o.cut?.((performance.now() - t0) / 1000)) return;
      setTimeout(() => ends[1 - i].onpacket(a.slice()), (o.ping || 20) / 2 + Math.random() * (o.jitter || 0));
    };
  return ends;
}
/**
 * One battle: H is honest and strong, C is bent and hardly fights, so C should lose. o: { L, net, up: the way to the server of [C, H] { wait, fail, cut },
 * bend(duel, line): what C does differently, post(body, duel) -> body of C, or null: does not ask at all, skill: [C, H], most: seconds }
 */
async function battle(name, o = {}) {
  const L = o.L || server(name, o.ladder),
    C = await person(o.fair ? STRONG : SAMPLES[0], 'C'),
    H = await person(STRONG, 'H'),
    ask = (p, more) => L.does.seek({ key: p.key, league: 'full', n: p.n, ...more }, null, gone);
  for (const p of [C, H]) await ask(p, { seat: p.seat, print: P, pub: p.pub });
  for (const p of [C, H]) await ask(p, { yes: true, v: -1 });
  const views = [await ask(C, { v: -1 }), await ask(H, { v: -1 })],
    t0 = performance.now(),
    ends = lines(o.net || {}, t0);
  if (views.some((v) => v.state !== 'play')) throw new Error(name + ': no battle ' + JSON.stringify(views).slice(0, 200));
  let honest;
  const duels = views.map((v, i) => {
    const who = [C, H][i],
      up = o.up?.[i] || {},
      line = ends[v.i],
      post = async (b) => {
        if (!i && o.post) b = o.post(b, duels[0], honest);
        const s = (performance.now() - t0) / 1000;
        await wait((up.wait || 15) * (0.5 + Math.random()));
        if (!b || Math.random() < (up.fail || 0) || up.cut?.(s)) throw new Error('lost');
        return JSON.parse(JSON.stringify(L.does.moves({ key: who.key, m: v.m, ...JSON.parse(JSON.stringify(b)) })));
      },
      d = new Duel(v, {}, { pair: who.pair, between: () => line, post });
    if (!i) o.bend?.(d, line);
    return d;
  });
  honest = duels[1];
  const bots = duels.map((d, i) => new Bot({ seat: d.me, seed: 7 + i, skill: (o.skill || [0.1, 0.95])[i], style: 'rusher' }));
  let was = t0,
    ended = 0;
  while (duels.some((d, i) => !d.over && (i || !o.post || !honest.over)) && performance.now() - t0 < (o.most || 330) * 1000) {
    await new Promise((r) => later(r, 1));
    const t = performance.now(),
      dt = (t - was) / 1000;
    was = t;
    for (const [i, d] of duels.entries()) {
      if (d.over) continue;
      const inputs = [null, null];
      inputs[d.me] = bots[i].think(d.session.battle);
      if (!d.frozen) d.session.advance(dt, inputs);
      d.tick();
    }
    if (honest.end && !ended) ended = t;
  }
  L.stop();
  const r = honest.over,
    row = L.does.ranked({ key: H.key }).leagues.full.you,
    foe = L.does.ranked({ key: C.key }).leagues.full.you;
  L.close?.();
  console.log(`${name}: ${r ? `${r.how} ${r.why} ${r.how === 'none' ? '' : r.win ? 'H wins' : 'C wins'}` : 'NOTHING'}, ${((performance.now() - t0) / 1000).toFixed(0)} s, told ${ended ? Math.round(performance.now() - ended) + ' ms after the end' : 'before the end'}, H stood still ${honest.session.stats.stalled}`);
  return { r, H: row, C: foe, duels, truth: honest.session.winner === honest.me, ended };
}
const E = ({ r, H, C }) => r?.win === true && H.w === 1 && H.l === 0 && H.p > 0 && C.l === 1 && C.w === 0 && C.p === 0; // the cheat has lost, on the books too
const flip = (runs) => runs.map((q) => {
    const at = [];
    let from = -1;
    readRun(q, (t, i) => (from < 0 && (from = t), at.push({ ...i, x: Math.max(-127, Math.min(127, -i.x || 40)) })), 256);
    return packRun((t) => at[t - from], from, from + at.length - 1);
  }), // prettier-ignore
  all = {
    // ---------- honest ones
    'both honest': async (n) => {
      const q = await battle(n, { fair: true, skill: [0.6, 0.6] });
      ok(q.r?.how === 'won' && q.r.win === q.truth && q.duels.every((d) => !d.bad && !d.caught), n);
    },
    'honest, a bad connection on both ways': async (n) => {
      const q = await battle(n, { fair: true, skill: [0.6, 0.6], net: { ping: 160, jitter: 60, loss: 0.12 }, up: [{ wait: 900, fail: 0.25 }, { wait: 500, fail: 0.1 }] }); // prettier-ignore
      ok(q.r?.how === 'won' && q.r.win === q.truth && q.duels.every((d) => !d.caught), n);
    },
    'honest, the straight way breaks for good': async (n) => {
      const q = await battle(n, { fair: true, skill: [0.6, 0.6], net: { cut: (s) => s > 8 }, up: [{ wait: 60 }, { wait: 60 }] });
      ok(q.r?.how === 'won' && q.r.win === q.truth && q.duels.every((d) => !d.caught), n);
    },
    'honest, everything of one breaks for 9 seconds': async (n) => {
      const cut = (s) => s > 12 && s < 21,
        q = await battle(n, { net: { ping: 60, cut }, up: [{ cut }, {}] });
      ok(q.r?.how === 'won' && q.r.win === q.truth && q.duels.every((d) => !d.caught), n);
    },
    'honest, one hardly reaches the server': async (n) => {
      const q = await battle(n, { fair: true, skill: [0.9, 0.2], net: { ping: 60 }, up: [{ wait: 2500, fail: 0.6 }, {}] });
      ok(q.r?.how === 'won' && q.r.win === q.truth && q.duels.every((d) => !d.caught), n);
    },
    // ---------- the end
    'says early that it is over': async (n) => ok(E(await battle(n, { post: (b) => ({ ...b, end: Math.max(0, b.got - 40) || undefined }) })), n),
    'says nothing at the end, only that they are there': async (n) => ok(E(await battle(n, { post: (b, d, h) => (h.session.points[h.me] > 1 || h.end ? { got: 0 } : b) })), n),
    'keeps the last presses to themself, also from the other one': async (n) => {
      const hide = (h) => h.session.points[h.me] > 1;
      let H;
      const q = await battle(n, { post: (b, d, h) => ((H = h), hide(h) ? { got: b.got } : b), bend: (d, line) => { const s = line.send; line.send = (a) => H && hide(H) ? 0 : s(a); } }); // prettier-ignore
      ok(E(q), n);
    },
    'stops asking once they have lost': async (n) => ok(E(await battle(n, { post: (b, d, h) => (h.end ? null : b) })), n),
    'leaves once they have lost': async (n) => ok(E(await battle(n, { post: (b, d, h) => (h.end ? { got: 0, quit: true } : b) })), n),
    'never looks at what the server has': async (n) => ok(E(await battle(n, { post: (b) => ({ ...b, got: 0 }) })), n),
    // ---------- the presses
    'sends rubbish to the server': async (n) => ok(E(await battle(n, { post: (b) => ({ ...b, runs: b.runs.map(() => 'AAAABBBBCCCC') }) })), n),
    'sends the server nothing': async (n) => ok(E(await battle(n, { post: (b) => ({ got: b.got }) })), n),
    'tells the server other presses': async (n) => {
      const q = await battle(n, { post: (b) => ({ ...b, runs: flip(b.runs) }) });
      ok(E(q) && q.r.how === 'lied', n);
    },
    'other presses for the server, only at the very end': async (n) => {
      const q = await battle(n, { post: (b, d, h) => (h.end ? { runs: flip(b.runs), got: b.got, end: b.end } : { got: b.got }) });
      ok(E(q), n);
    },
    'changes signed presses afterwards': async (n) => {
      const q = await battle(n, {
        bend: (d) => {
          const s = d.sign.bind(d);
          // every now and then one with another past in it
          d.sign = (b, k) => {
            if (d.session.cur > 900 && Math.random() < 0.2) {
              const r = new Reader(b), w = new Writer(400), l = d.session.logs[d.me]; // prettier-ignore
              w.u8(r.u8()), w.u16(r.u16()), w.u16(r.u16()), w.num(r.num()), w.u8(r.u8());
              for (let i = 0; i < 3; i++) w.u16(r.u16());
              w.num(r.num()), w.num(r.num() * 0);
              const to = l.to, from = Math.max(0, to - 60); // prettier-ignore
              w.num(from), w.num(to - from + 1);
              for (let t = from; t <= to; t++) w.u8(0), w.u8(200), w.u8(200);
              b = w.done();
            }
            return s(b, k);
          };
        },
      });
      ok(E(q) && q.r.how === 'lied', n);
    },
    'signs nothing': async (n) => ok(E(await battle(n, { bend: (d, line) => (d.sign = async (b) => { const a = new Uint8Array(b.length + 64); a.set(b); line.send(a); }), })), n), // prettier-ignore
    'says that the other one has lied': async (n) => {
      const q = await battle(n, { post: (b, d) => ({ ...b, proof: d.proofs.slice(-3).map(({ a }) => { const x = a.slice(); x[x.length - 70] ^= 1; return toText(x); }) }) }); // prettier-ignore
      ok(E(q) && q.r.how === 'won', n);
    },
    // ---------- the other one's page
    'wrong sums and made-up states': async (n) => {
      const q = await battle(n, { bend: (d, line) => { const m = d.session.moment('differ'); d.session.battle.hash; const c = d.session.check.bind(d.session); d.session.check = () => { c(); d.session.checks.at(-1).hash ^= 1; }; setInterval(() => line.tell({ t: 's', q: m }), 500).unref(); } }); // prettier-ignore
      ok(E(q) && q.r.how === 'won', n);
    },
    'stands still and stays there': async (n) => ok(E(await battle(n, { bend: (d) => setTimeout(() => (d.frozen = true), 9000), post: (b, d) => b })), n), // prettier-ignore
    'a few presses now and then': async (n) => {
      const q = await battle(n, { bend: (d) => { setTimeout(() => { d.frozen = true; const a = d.session.advance.bind(d.session); setInterval(() => a(0.08, []), 1000).unref(); }, 6000); } }); // prettier-ignore
      ok(E(q) && q.r.how === 'left', n);
    },
    // ---------- before it begins
    'an unknown game, no Lil Ripper, no key': async (n) => {
      const L = server(n),
        p = await person(SAMPLES[0], 'X'),
        ask = async (o) => (await L.does.seek({ key: p.key, league: 'full', n: ++count, seat: p.seat, print: P, pub: p.pub, ...o }, null, gone)).why;
      ok((await ask({ print: '7.abcdef' })) === 'version', 'an unknown game');
      ok((await ask({ seat: { ...p.seat, ripper: { crown: 'none' } } })) === 'version', 'no Lil Ripper');
      ok((await ask({ pub: 'BAAA' })) === 'version' && (await ask({ pub: toText(new Uint8Array(65).fill(4)) })) === 'version' && (await ask({ pub: undefined })) === 'version', 'no key');
      ok(!L.seekers.size, 'and none of them looks for a battle');
      L.stop();
      L.close?.();
    },
    'cannot be played again': async (n) => {
      const q = await battle(n, { ladder: { verify: async () => null } });
      ok(q.r?.how === 'none' && q.r.why === 'unchecked' && q.H.w + q.H.l === 0, n);
    },
  };
const [, part, of] = /^(\d)\/(\d)$/.exec(only) || [],
  jobs = Object.entries(all).filter(([k], i) => (of ? i % of === part - 1 : k.includes(only)));
// the server gets to know this game first, and these two
for (const [ripper, name] of [[SAMPLES[0], 'C'], [STRONG, 'C'], [STRONG, 'H']]) await R.knows(P, { person: 'p02', name, ripper, cord: 'string' }); // prettier-ignore
// not all in the same moment: the computer has other things to do, too
await Promise.all(jobs.map(([k, f], i) => wait(i * 150).then(() => f(k)).catch((e) => ok(false, `${k}: ${e.message}`)))); // prettier-ignore
if (said.length) console.log([...new Set(said)].slice(0, 20).join('\n'));
await R.close?.();
fs.rmSync(dir, { recursive: true, force: true });
over();
