// The battle keeps its promises: same inputs, same bits; the whole state in save(); never a broken number; a stop stops everything.
import assert from 'node:assert';
import { Battle, SIZE, PHASE } from '../game/js/rip/sim/battle.js';
import { Local } from '../game/js/rip/sim/local.js';
import { packInput, readInput, writeInput, sameInput, BYTES } from '../game/js/rip/sim/input.js';
import { bowlY, R, TOP } from '../game/js/rip/sim/bowl.js';
import { SHOUTS, T, plainSpec } from '../game/js/rip/sim/rules.js';
import { blow } from '../game/js/rip/sim/clash.js';
import { BTN, IDS, BOWL, ARENAS } from '../game/js/rip/words.js';
import { SPEC_KEYS, SHOUTS as THEIRS } from '../game/js/rip/parts/catalogue.js';
import { hash } from '../game/js/sim/dmath.js';
import { build, anybody } from './sim-field.mjs';
import { TestBot } from './sim-bot.mjs';

assert.deepEqual([...SHOUTS], [...THEIRS], 'one list of shouts');
assert.equal(SPEC_KEYS.length, 11);
assert.ok(
  Math.abs(bowlY(R) - (BOWL.deep + BOWL.lip)) < 1e-9 && Math.abs(TOP - bowlY(R)) < 1e-9,
  'the lip ends where the bowl says',
);

// input: 4 bytes there and back
const v = new DataView(new ArrayBuffer(8));
for (let i = 0; i < 200; i++) {
  const p = packInput({ b: Math.floor(hash(i, 1) * 64), x: hash(i, 2) * 3 - 1.5, z: hash(i, 3) * 3 - 1.5 });
  assert.equal(writeInput(v, 2, p), 2 + BYTES);
  assert.ok(sameInput(readInput(v, 2), p));
}

// fuzz: random buttons and sticks, all kinds of builds. Saved at random ticks, loaded into ANOTHER battle, played again: the same bits
const noise = (n, t, s) => {
  const h = Math.floor(t / (3 + Math.floor(hash(n, s) * 12)));
  let b = 0;
  for (let k = 0; k < 6; k++) if (hash(n * 7 + s, h, k) < [0.9, 0.3, 0.25, 0.3, 0.3, 0.1][k]) b |= 1 << k;
  return { b, x: Math.round(hash(n, h, 20 + s) * 254 - 127), z: Math.round(hash(n, h, 30 + s) * 254 - 127) };
};
let ticks = 0,
  longest = 0; // of all rounds, freezes counted
const seen = new Set();
for (let n = 0; n < 48; n++) {
  const o = { arena: ARENAS[n % 6], seed: n, specs: [1, 2].map((s) => build({ ...anybody(n, s, 2 + (n % 3)), core: IDS.core[(n + s * 3) % IDS.core.length], shout: SHOUTS[(n + s * 5) % 14] })), rules: { toWin: 9 } }, // prettier-ignore
    a = new Battle(o),
    b = new Battle(o),
    from = 300 + Math.floor(hash(n, 9) * 1200),
    marks = [];
  let buf;
  for (let t = 0; t < from + 1000; t++) {
    if (t > 230 && t % 120 === 0) for (const r of a.rippers) r.heat = 1; // so that every move is used
    if (t === from) buf = a.save();
    a.step([noise(n, t, 0), noise(n, t, 1)]);
    ticks++;
    longest = Math.max(longest, a.bag.allT);
    for (const e of a.events) seen.add(e.type + (e.id && e.type !== 'effect' && e.type !== 'patch' ? ' ' + e.id : ''));
    if (t >= from) marks.push(a.hash());
    if (t % 10 === 0) for (const x of a.save()) assert.ok(Number.isFinite(x), `broken number, build ${n} tick ${t}`);
    for (const r of a.rippers)
      assert.ok(r.spin >= 0 && r.spin <= 1 && r.heat >= 0 && r.heat <= 1 && Math.abs(r.x) < 9 && r.y < 6);
  }
  b.load(buf);
  assert.equal(b.arena, o.arena);
  assert.equal(buf.length, SIZE);
  for (let t = from, k = 0; k < marks.length; t++, k++) {
    if (t > 230 && t % 120 === 0) for (const r of b.rippers) r.heat = 1;
    b.step([noise(n, t, 0), noise(n, t, 1)]);
    assert.equal(b.hash(), marks[k], `replay differs, build ${n} tick ${t}`);
  }
}
// sudden death always ends, and soon: in every arena, when nobody does anything, when both run away, guard all the time or press at random
{
  const N = { b: 0, x: 0, z: 0 },
    away = (b, i) => {
      const [r, o] = [b.rippers[i], b.rippers[1 - i]],
        x = r.x - o.x,
        z = r.z - o.z,
        d = Math.hypot(x, z) || 1;
      return { b: 0, x: Math.round((x / d) * 127), z: Math.round((z / d) * 127) };
    },
    ways = {
      idle: () => [N, N],
      away: (b) => [away(b, 0), away(b, 1)],
      guard: (b, t) => [0, 1].map((i) => ({ ...away(b, i), b: t % 2 ? BTN.GUARD : 0 })),
      noise: (b, t, n) => [noise(n, t, 0), noise(n, t, 1)],
    },
    won = [0, 0],
    took = [];
  for (const way in ways)
    for (let n = 0; n < 60; n++) {
      const spec = build({ tip: IDS.tip[n % 7], weight: IDS.weight[n % 5] }),
        o = { arena: ARENAS[n % 6], seed: 900 + n, specs: [spec, spec], rules: { toWin: 1 } },
        b = new Battle(o);
      while (b.phase !== PHASE.FIGHT) b.step([N, N]);
      b.bag.allT = T.ripSudden.at * 60; // as if they had fought all that time
      let told = 0,
        buf = null,
        t = 0;
      const inp = [],
        marks = [];
      for (; b.phase === PHASE.FIGHT && t < 3000; t++) {
        const i = ways[way](b, t, n);
        b.step(i);
        told += b.events.filter((e) => e.type === 'sudden').length;
        for (const e of b.events) if (e.type === 'finish') assert.equal(e.sudden, b.bag.sudden ? 1 : 0), won[e.seat]++;
        if (buf) inp.push(i), marks.push(b.hash());
        else if (b.bag.sudden === 60) buf = b.save();
      }
      assert.ok(t < 3000, `sudden death without an end: ${way} in ${o.arena}`);
      assert.ok(told <= 1);
      if (b.bag.sudden) took.push(b.bag.sudden / 60);
      if (!buf) continue;
      const c = new Battle({ ...o, arena: 'round' });
      c.load(buf);
      inp.forEach((i, k) => (c.step(i), assert.equal(c.hash(), marks[k], 'replay in sudden death differs')));
    }
  took.sort((x, y) => x - y);
  const share = Math.round((100 * won[1]) / (won[0] + won[1]));
  console.log(`sudden death ${took.length} times, the breath included: half over after ${took[took.length >> 1].toFixed(1)} s, the longest ${took.at(-1).toFixed(1)}. Seat 0 wins ${share}%`); // prettier-ignore
  assert.ok(took.length > 200 && took.at(-1) < 15);
  assert.ok(share > 40 && share < 60, 'one seat is better off');
}

// the lock, saved in the middle of it, in every arena
{
  let locks = 0;
  for (let n = 0; n < 18; n++) {
    const o = {
        arena: ARENAS[n % 6],
        seed: 50 + n,
        specs: [build({ level: 4 }), build({ core: 'bulldog', level: 4 })],
      },
      a = new Battle(o),
      bots = [0, 1].map((seat) => new TestBot({ seat, seed: n * 3 + seat, skill: 0.8 }));
    let buf = null,
      inp = [],
      marks = [];
    for (let t = 0; t < 4000 && a.winner < 0 && marks.length < 200; t++) {
      const i = bots.map((q) => ({ ...q.think(a) }));
      a.step(i);
      for (const e of a.events) seen.add(e.type);
      if (buf) inp.push(i), marks.push(a.hash());
      else if (a.bag.lock === 20) buf = a.save();
    }
    if (!buf) continue;
    locks++;
    const b = new Battle({ ...o, arena: 'round' }); // the arena is in the state too
    b.load(buf);
    assert.equal(b.bag.lock, 20);
    inp.forEach((i, k) => (b.step(i), assert.equal(b.hash(), marks[k], 'replay out of a lock differs')));
  }
  assert.ok(locks >= 5, 'only ' + locks + ' locks');
}
// whoever has not had a turn yet: everybody's moves are seen, and nobody's breaks a number
for (let n = 0; n < IDS.core.length; n++) {
  const b = new Battle({ arena: ARENAS[n % 6], seed: 300 + n, specs: [n, n + 1].map((c) => build({ level: 4, core: IDS.core[c % IDS.core.length] })), rules: { toWin: 9 } }); // prettier-ignore
  for (let t = 0; t < 1700; t++) {
    if (t > 200 && t % 70 === 0) for (const r of b.rippers) r.heat = t % 140 ? 1 : 0.6;
    b.step(
      [0, 1].map((s) => ({ ...noise(n, t, s), b: b.phase === PHASE.FIGHT ? (t % 14 < 2 ? BTN.SPECIAL : 0) : BTN.RIP })),
    );
    for (const e of b.events) if (e.type === 'special' || e.type === 'sig') seen.add(e.type + ' ' + e.id);
  }
  for (const x of b.save()) assert.ok(Number.isFinite(x), 'broken number, ' + IDS.core[n]);
}
for (const s of ['lock', 'push', 'unlock', 'last', 'saved', 'edge']) assert.ok(seen.has(s), 'never seen: ' + s);
for (const s of SHOUTS) assert.ok(seen.has('shout ' + s), 'never seen: shout ' + s);
assert.equal([...seen].filter((s) => s.startsWith('special ')).length, IDS.core.length);
assert.equal([...seen].filter((s) => s.startsWith('sig ')).length, IDS.core.length);

// a stop stops everything in the bowl, whatever anybody presses, and a signature is seen coming
{
  const b = new Battle({ seed: 3, specs: [build({ core: 'cat', level: 4 }), build({ core: 'crab', level: 4 })] }),
    bots = [0, 1].map((seat) => new TestBot({ seat, seed: 5 + seat, moves: false }));
  while (b.phase !== PHASE.FIGHT) b.step(bots.map((q) => q.think(b)));
  for (let i = 0; i < 30; i++) b.step([null, null]);
  while (b.freeze) b.step([null, null]);
  b.rippers[0].heat = 1;
  b.step([{ b: BTN.SPECIAL, x: 0, z: 0 }, null]);
  assert.ok(b.events.some((e) => e.type === 'tell') && !b.events.some((e) => e.type === 'sig'));
  let wait = 1;
  while (!b.events.some((e) => e.type === 'sig')) {
    const stopped = b.freeze > 0;
    b.step([null, null]);
    if (!stopped) wait++;
    assert.ok(wait < 40);
  }
  assert.ok(wait >= 2 && wait <= 4, 'a special begins after ' + wait + ' ticks');
  assert.equal(b.freezeBy, 2);
  assert.equal(b.freeze, T.ripHeat.sig);
  const where = () => b.rippers.flatMap((r) => [r.x, r.y, r.z, r.vx, r.vz, r.spin, r.angle, r.tilt]).join();
  const at = where();
  let n = 0;
  while (b.freeze) {
    b.step([{ b: 63 * (n % 2), x: 127, z: 0 }, { b: 63 * ((n + 1) % 2), x: 0, z: 127 }]); // prettier-ignore
    assert.equal(where(), at, 'something moved in a stop');
    n++;
  }
  assert.equal(n, T.ripHeat.sig);
}

// Local has the face everybody was promised, and the frame rate changes nothing
const run = (fps) => {
  const specs = [build({ level: 4 }), build({ core: 'gull', level: 4 })],
    l = new Local({
      seed: 8,
      specs,
      me: [],
      bots: { 0: new TestBot({ seat: 0, seed: 1 }), 1: new TestBot({ seat: 1, seed: 2 }) },
    }),
    list = [];
  l.on((e, sure) => list.push(e.type + e.tick + sure));
  while (l.battle.tick < 1500) l.advance(1 / fps);
  const q = l.view(0);
  for (const k of ['x', 'y', 'z', 'spin', 'angle', 'tilt', 'tiltX', 'tiltZ', 'size'])
    assert.ok(Number.isFinite(q[k]), k);
  return list.filter((s) => +s.match(/\d+/)[0] < 1490).join();
};
assert.equal(run(144), run(47));

// what online play pays: a step and a save. Told, and only a wild number fails
{
  const b = new Battle({
      seed: 3,
      specs: [build({ level: 4 }), build({ core: 'chili', level: 4 })],
      rules: { toWin: 99 },
    }),
    buf = b.save(),
    inp = [];
  for (let t = 0; t < 6000; t++) inp.push([noise(1, t, 0), noise(1, t, 1)]);
  for (let t = 0; t < 2000; t++) b.step(inp[t]); // warm
  let t0 = performance.now();
  for (let t = 2000; t < 6000; t++) b.step(inp[t]);
  const step = (performance.now() - t0) / 4;
  t0 = performance.now();
  for (let t = 0; t < 4000; t++) b.save(buf);
  const save = (performance.now() - t0) / 4;
  t0 = performance.now();
  for (let t = 0; t < 4000; t++) b.load(buf);
  const load = (performance.now() - t0) / 4;
  console.log(`${ticks} ticks of noise, longest round ${(longest / 60).toFixed(1)} s. A step ${step.toFixed(1)} µs, a save ${save.toFixed(1)}, a load ${load.toFixed(1)}. State: ${SIZE} numbers`); // prettier-ignore
  assert.ok(12 * (step + save) < 4000, '12 ticks again take more than a quarter of a frame');
}

// health is points: the same blow takes the same from the light and from the heavy, who has more. A block, a hit and a sting tell what they took
{
  const took = [5, 50, 95].map((weight) => {
    const b = new Battle({ arena: 'round', seed: 4, specs: [plainSpec(), plainSpec({ weight })] }),
      [x, y] = b.rippers,
      hp = b.kits[1].hp;
    b.events.length = 0;
    blow(b, x, y, 2.5, 1, 0, 0, 0, 0);
    const e = b.events.find((e) => e.type === 'hit'),
      v = b.views(1)[1];
    assert.ok(Math.abs(e.hurt * hp - e.hurtHp) < 1e-9 && Math.abs(v.hp - (hp - e.hurtHp)) < 1e-9 && v.hpMax === hp);
    return [hp, Math.round(e.hurtHp * 1e6)];
  });
  assert.ok(
    took[0][0] >= 75 && took[1][0] === 100 && took[2][0] <= 130 && took[0][0] < 90 && took[2][0] > 110,
    'health ' + took,
  );
  assert.ok(took[0][1] > 0 && took[0][1] === took[1][1] && took[1][1] === took[2][1], 'points ' + took);
}
