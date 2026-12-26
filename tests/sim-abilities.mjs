// Paired trials: node tests/sim-abilities.mjs [trials per ability] [seed] [comma-separated move IDs]
// Print JSON to stdout. The control uses the same gear, seat, arena, steering policy and seed.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Battle, BTN, PHASE } from '../game/js/rip/sim/battle.js';
import { IDS, ARENAS } from '../game/js/rip/words.js';
import { SPECIAL, SIGNATURE } from '../game/js/rip/sim/moves.js';
import { SHOUTS, plainSpec } from '../game/js/rip/sim/rules.js';
import { hash } from '../game/js/sim/dmath.js';
import { Hand } from './sim-hands.mjs';

const catalog = IDS.core.flatMap((core, index) => [
  { kind: 'special', id: SPECIAL[core].id, core, index },
  { kind: 'full', id: SIGNATURE[core].id, core, index },
  { kind: 'trait', id: 'trait_' + core, core, index },
]).concat(SHOUTS.map((name, index) => ({ kind: 'own', id: 'shout_' + name, index })));

function trial(i, seed, ability, enabled) {
  const seat = i % 2, other = 1 - seat, arena = ARENAS[Math.floor(i / 2) % ARENAS.length];
  const pick = (n, k) => Math.floor(hash(seed, i, k) * n);
  const level = [40, 50, 60, 76][pick(4, 1)];
  const base = plainSpec({ power: level, speed: level, weight: level, stamina: level });
  if (i % 4 < 2) Object.assign(base, {
    crown: pick(IDS.crown.length, 2), disc: pick(IDS.weight.length, 3), tip: pick(IDS.tip.length, 4),
  });
  const specs = [{ ...base }, { ...base }];
  specs[other].core = pick(IDS.core.length, 5);
  specs[other].bond = 2;
  const { kind } = ability, passive = kind === 'trait';
  if (kind === 'own') specs[seat].shout = ability.index;
  else specs[seat].core = ability.index;
  specs[seat].bond = passive ? 2 : (process.env.FAMILY === '1' ? 4 : 3);
  const b = new Battle({ specs, arena, seed: seed * 7919 + i, rules: { toWin: 1 } });
  // Isolate active moves from their associated traits. Passive tests face one enemy special.
  if (!passive || !enabled) b.kits[seat].trait = '';
  const hands = [0, 1].map(j => new Hand(['mix', 'lesson', 'late', 'feel'][pick(4, 6 + j)], j, seed + i * 31 + j, 12));
  const actor = passive ? other : seat, a = b.rippers[actor], o = b.rippers[1 - actor];
  const start = 45 + pick(150, 9), close = pick(2, 10) ? 0.75 : 1.3;
  // Measure both HP bars over the same fight clock window. Include healing, recoil
  // and follow-ups. A short window understates effects that pay off much later.
  let press = false, cast = false, held = 0, peak = 0;
  for (let t = 0; t < 3000; t++) {
    const inputs = hands.map(h => h.think(b)), g = b.bag;
    if (b.phase === PHASE.FIGHT && !g.lock && !g.sudden && !press && g.fightT >= start &&
        Math.hypot(a.x - o.x, a.z - o.z) <= close && !a.stuck) {
      press = true;
      a.heat = kind === 'full' ? 1 : 0.5;
      if (enabled || passive) inputs[actor].b = kind === 'own' ? BTN.SHOUT : BTN.SPECIAL;
    }
    const clock = g.fightT;
    b.step(inputs);
    for (const e of b.events) {
      if (e.seat === actor && ['special', 'sig', 'shout'].includes(e.type)) cast = true;
      if (e.type === 'hit' && e.to === other && cast) peak = Math.max(peak, e.hurtHp);
    }
    if (o.stuck && g.fightT !== clock) held++;
    if (g.fightT >= start + 180 || b.events.some(e => e.type === 'finish')) {
      const hp = j => b.rippers[j].whole * b.kits[j].hp;
      return { cast, held, peak, mine: hp(seat), theirs: hp(other) };
    }
  }
  throw Error('unfinished trial ' + i);
}

if (!isMainThread) {
  const { n, seed, worker, count, list } = workerData;
  const sums = list.map(() => ({ samples: 0, saved: 0, dealt: 0, held: 0, peak: 0 }));
  for (let i = worker; i < n; i += count) {
    list.forEach((ability, j) => {
      const r = trial(i, seed, ability, true);
      if (!r.cast && ability.kind !== 'trait') return;
      const baseline = trial(i, seed, ability, false), row = sums[j];
      row.samples++;
      row.saved += r.mine - baseline.mine;
      row.dealt += baseline.theirs - r.theirs;
      row.held += r.held;
      row.peak = Math.max(row.peak, r.peak);
    });
  }
  parentPort.postMessage(sums);
} else {
  const n = +(process.argv[2] || 120), seed = +(process.argv[3] || 1), ids = process.argv[4]?.split(',');
  if (!Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(seed)) throw Error('Expected a positive trial count and integer seed');
  if (ids?.some(id => !catalog.some(a => a.id === id))) throw Error('Unknown ability');
  const list = catalog.filter(a => !ids || ids.includes(a.id));
  const count = Math.min(n, 6);
  const batches = await Promise.all(Array.from({ length: count }, (_, worker) => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { n, seed, worker, count, list } });
    w.on('message', resolve).on('error', reject);
  })));
  console.log(JSON.stringify(list.map(({ kind, id, core }, j) => {
    const sum = key => batches.reduce((n, batch) => n + batch[j][key], 0);
    const samples = sum('samples');
    const mean = key => samples ? +(sum(key) / samples).toFixed(2) : null;
    const row = { kind, id, core, n, seed, samples, hpSaved: mean('saved'), extraDamage: mean('dealt') };
    if (kind !== 'trait') {
      row.holdTicks = mean('held');
      row.peakHit = +Math.max(...batches.map(batch => batch[j].peak)).toFixed(2);
    }
    return row;
  }), null, 2));
}
