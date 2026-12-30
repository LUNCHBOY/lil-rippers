// What everything is worth: parts, stats, creatures, own moves. Simple hands (sim-hands.mjs), half of the matches both lean in late, half both mix,
// all arenas in turn. A measurement, checks nothing. Four at a time
//   node tests/sim-worth.mjs parts [rounds 12000]      real builds against each other: each part, over all and in each arena. creature: only its four stats
//   node tests/sim-worth.mjs builds [rounds]           whole builds: the ten best and worst of all crowns x weights x tips, played again
//   node tests/sim-worth.mjs stats [rounds]            25 more of one stat, and 25 moved from one to another, on real builds
//   node tests/sim-worth.mjs start [rounds]            each part against the starter's, everything else the starter
//   node tests/sim-worth.mjs creatures [rounds]        everybody at full friendship: creatures and own moves, with everything they can do
//   ... [seed=1] [hands=late|mix] [plain=1: stats without the trades] [group.key=value ...]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { IDS, PHASE, ARENAS } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
const STATS = ['power', 'stamina', 'speed', 'weight'],
  SLOTS = ['crown', 'weight', 'tip'],
  FIRST = { crown: 'trio', weight: 'washer', tip: 'marble', core: 'cat', cord: 'string' };
if (!isMainThread) {
  const { mode, seed, by, from, rounds, sets, hands, plain, list } = workerData,
    { set } = await import('../game/js/tuning.js'),
    { Battle } = await import('../game/js/rip/sim/battle.js'),
    { SHOUTS } = await import('../game/js/rip/sim/rules.js'),
    { Hand } = await import('./sim-hands.mjs'),
    { build } = await import('./sim-field.mjs'),
    out = [];
  for (const [k, v] of sets) set(k, v);
  let n = 0;
  for (let i = from; n < rounds / by; i += by) {
    // the last two bits of i are the seat and the hands, so everything else goes by j
    const j = i >> 2,
      r = (k) => hash(j + 1, k, seed * 101 + 7 + from),
      pick = (l, k) => l[Math.floor(r(k) * l.length)],
      some = (k) => ({ ...FIRST, core: pick(IDS.core, k), crown: pick(IDS.crown, k + 1), weight: pick(IDS.weight, k + 2), tip: pick(IDS.tip, k + 3), level: 0 }); // prettier-ignore
    let a = some(10),
      b = some(30),
      key = null;
    if (mode === 'start') {
      a = { ...FIRST, level: 0 };
      const all = SLOTS.flatMap((s) => IDS[s].filter((x) => x !== FIRST[s]).map((x) => [s, x])),
        [s, x] = all[j % all.length];
      b = { ...FIRST, level: 0, [s]: x };
      key = x;
    } else if (mode === 'creatures')
      for (const [x, k] of [[a, 50], [b, 60]]) (x.level = 4), (x.shout = pick(SHOUTS, k)); // prettier-ignore
    else if (mode === 'stats') b = a;
    else if (mode === 'some') b = { ...b, ...list[j % list.length] };
    const sa = build(a),
      sb = build(b);
    if (mode === 'stats') {
      const q = plain ? (j % 4) * 5 : j % 16,
        up = STATS[q % 4],
        down = STATS[q >> 2];
      sb[up] += 25;
      if (up !== down) sb[down] -= 25;
      key = up === down ? up : up + ' ' + down;
    }
    const swap = i & 1,
      way = hands || (i & 2 ? 'late' : 'mix'),
      arena = ARENAS[Math.floor(r(5) * ARENAS.length)],
      B = new Battle({ arena, seed: 1 + i + seed * 7919, specs: swap ? [sb, sa] : [sa, sb], rules: { toWin: 3 } }),
      p = [0, 1].map((s) => new Hand(way, s, i * 31 + s * 57 + 5, 15, mode === 'creatures')),
      how = {},
      len = [];
    while (B.phase !== PHASE.END && B.tick < 60 * 400) {
      B.step(p.map((h) => h.think(B)));
      for (const e of B.events) if (e.type === 'finish') (how[e.how] = (how[e.how] || 0) + 1), len.push(B.bag.allT / 60); // prettier-ignore
    }
    const won = swap ? [B.points[1], B.points[0]] : [B.points[0], B.points[1]];
    n += won[0] + won[1];
    out.push({ a, b, key, won, arena, how, len, way });
  }
  parentPort.postMessage(out);
} else {
  const O = { seed: 1 },
    sets = [],
    words = [];
  for (const x of process.argv.slice(2)) {
    const [k, v] = x.split('=');
    if (v === undefined) words.push(x);
    else if (k.includes('.')) sets.push([k, +v]);
    else O[k] = v;
  }
  const mode = words[0] || 'parts',
    rounds = +words[1] || 12000,
    run = async (mode, rounds, seed = +O.seed, list) =>
      (await Promise.all([0, 1, 2, 3].map((from) => new Promise((yes, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { mode, seed, from, by: 4, rounds, sets, hands: O.hands, plain: O.plain, list } }).on('message', yes).on('error', no))))).flat(), // prettier-ignore
    pc = (a, b) => (b ? Math.round((100 * a) / b) : 0),
    add = (t, k, won, of, m) => {
      const q = t.get(k) || t.set(k, [0, 0, 0, 0]).get(k);
      (q[0] += won), (q[1] += of), (q[2] += m), q[3]++; // prettier-ignore
    },
    rate = (t, k) => pc(...(t.get(k) || [0, 0])),
    sides = (g) => [[g.a, g.won[0], g.won[1]], [g.b, g.won[1], g.won[0]]], // prettier-ignore
    ends = (all) => {
      for (const arena of ['', ...ARENAS]) {
        const g = all.filter((x) => !arena || x.arena === arena),
          h = (k) => g.reduce((s, x) => s + (x.how[k] || 0), 0),
          n = h('broke') + h('out') + h('spent'),
          l = g.flatMap((x) => x.len).sort((x, y) => x - y);
        console.log(`${(arena || 'all').padEnd(8)} knockout / ring out / spent ${pc(h('broke'), n)} / ${pc(h('out'), n)} / ${pc(h('spent'), n)}   a round, half ${l[l.length >> 1]?.toFixed(1)} s, nine of ten under ${l[Math.floor(l.length * 0.9)]?.toFixed(1)}   (${n})`); // prettier-ignore
      }
    };
  if (mode === 'parts' || mode === 'creatures') {
    const all = await run(mode, rounds),
      slots = mode === 'parts' ? [...SLOTS, 'core'] : ['core', 'shout'],
      kinds = mode === 'parts' ? 13 : IDS.core.length,
      [t, at, by] = [new Map(), new Map(), new Map()];
    for (const g of all)
      for (const [x, w, l] of sides(g))
        for (const s of slots) {
          add(t, x[s], w, w + l, w > l);
          add(at, x[s] + g.arena, w, w + l, 0);
          add(by, x[s] + g.way, w, w + l, 0);
        }
    console.log('won in %'.padEnd(17), 'rounds matches  late  mix  |', ARENAS.map((a) => a.padStart(6)).join(''));
    for (const s of slots) {
      console.log(s === 'core' ? 'creature' : s === 'shout' ? 'own move' : s);
      const ids = [...new Set(all.flatMap((g) => [g.a[s], g.b[s]]))].sort(
        (x, y) => t.get(y)[0] / t.get(y)[1] - t.get(x)[0] / t.get(x)[1],
      );
      for (const id of ids) console.log('  ' + id.padEnd(16), String(rate(t, id)).padStart(5), String(pc(t.get(id)[2], t.get(id)[3])).padStart(7), String(rate(by, id + 'late')).padStart(5), String(rate(by, id + 'mix')).padStart(4), ' |', ARENAS.map((a) => String(rate(at, id + a)).padStart(6)).join('')); // prettier-ignore
    }
    console.log(`one standard error about ${(50 / Math.sqrt((2 * rounds) / kinds)).toFixed(1)}, in one arena ${(50 / Math.sqrt((2 * rounds) / (6 * kinds))).toFixed(1)}`); // prettier-ignore
    ends(all);
  } else if (mode === 'start' || mode === 'stats') {
    const all = await run(mode, rounds),
      t = new Map();
    for (const g of all) for (const k of [g.key, g.key + g.way]) add(t, k, g.won[1], g.won[0] + g.won[1], 0);
    const one = (k) => `${String(rate(t, k)).padStart(3)}   late ${rate(t, k + 'late')} mix ${rate(t, k + 'mix')}`;
    if (mode === 'start')
      for (const s of SLOTS) console.log(s), IDS[s].forEach((id) => t.has(id) && console.log('  ' + id.padEnd(10), one(id))); // prettier-ignore
    else {
      for (const k of STATS) console.log(`+25 ${k}`.padEnd(14), one(k));
      if (!O.plain) {
        console.log('25 moved: more of the row, less of the column');
        console.log(' '.repeat(9), STATS.map((k) => k.padStart(8)).join(''));
        for (const u of STATS) console.log(u.padEnd(9), STATS.map((d) => (u === d ? '·' : String(rate(t, u + ' ' + d))).padStart(8)).join('')); // prettier-ignore
      }
    }
    console.log(
      `one standard error about ${(50 / Math.sqrt(rounds / (mode === 'start' ? SLOTS.reduce((n, x) => n + IDS[x].length - 1, 0) : O.plain ? 4 : 16))).toFixed(1)}`,
    );
  } else if (mode === 'builds') {
    // each build alone is seen too seldom, so first what its three parts say together, and then the ten at either end are really played
    const all = await run('parts', rounds),
      t = new Map(),
      u = new Map();
    for (const g of all) for (const [x, w, l] of sides(g)) for (const s of SLOTS) add(t, x[s], w, w + l, 0); // prettier-ignore
    const odds = (id) => Math.log(t.get(id)[0] / (t.get(id)[1] - t.get(id)[0])),
      every = IDS.crown.flatMap((crown) => IDS.weight.flatMap((weight) => IDS.tip.map((tip) => ({ crown, weight, tip, q: odds(crown) + odds(weight) + odds(tip) })))).sort((x, y) => y.q - x.q), // prettier-ignore
      list = [...every.slice(0, 10), ...every.slice(-10)].map(({ crown, weight, tip }) => ({ crown, weight, tip })),
      { build } = await import('./sim-field.mjs'),
      own = build({ ...FIRST, level: 0 }),
      name = (x) => SLOTS.map((s) => x[s]).join(' ');
    for (const g of await run('some', rounds, +O.seed + 1, list)) add(u, name(g.b), g.won[1], g.won[0] + g.won[1], 0);
    console.log('against everybody, rounds won in %. More and less than the starter: ' + STATS.join(' '));
    for (const x of list) {
      const o = build({ ...FIRST, ...x, level: 0 });
      console.log(name(x).padEnd(24), String(rate(u, name(x))).padStart(3), '  ', STATS.map((s) => String(o[s] - own[s]).padStart(5)).join('')); // prettier-ignore
    }
    console.log(`one standard error about ${(50 / Math.sqrt(rounds / 20)).toFixed(1)}`);
  }
}
