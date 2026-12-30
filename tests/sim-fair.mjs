// Are the parts fair? Real computer players of the same skill, many battles, several at a time. Not a test: a measurement.
//   node tests/sim-fair.mjs field 3000 [ripHit.hurt=0.004 ...]    everybody random: how often each part wins against the average field
//   node tests/sim-fair.mjs stats 600 ...                         the same build twice, one with 25 more of one stat
//   node tests/sim-fair.mjs piece 1200 ...                        the starter set twice, one with a single other part: how often the starter wins
//   node tests/sim-fair.mjs start 1200 ...                        starter sets against the dearest sets, as in parts-fair.mjs
//   node tests/sim-fair.mjs lands 6000 ...                        everybody random: how each part does in each arena, next to the average of all
//   node tests/sim-fair.mjs ends 700 ...                          how the rounds end in each arena, as the cup's players fight them. first=1: starter parts
//        hill.open=0.4: also tries a number of an arena, as it stands in SHAPES (arena/shape.js), gaps.gaps.lip=0.07 one further in
//   node tests/sim-fair.mjs moves 400 ...                         the same build twice, one may not use its shout, special or signature
// The same count gives the same battles, so two settings can be compared. ± is one standard error.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { IDS, PHASE, BTN, ARENAS } from '../game/js/rip/words.js';
import { hash } from '../game/js/sim/dmath.js';
const STYLES = ['rusher', 'waiter', 'dancer', 'gambler', 'mirror'],
  STATS = ['power', 'stamina', 'speed', 'weight'],
  LEGEND = { crown: 'bramble', weight: 'gyro', cord: 'chain' },
  PIECES = Object.keys(IDS).filter((s) => s !== 'core').flatMap((s) => IDS[s].filter((id) => id !== { crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string' }[s]).map((id) => [s, id])), // prettier-ignore
  FIRST = { crown: 'trio', weight: 'washer', tip: 'marble', cord: 'string' };
if (!isMainThread) {
  const { mode, from, n, sets, by } = workerData,
    test = sets.some(([k]) => k === 'test'), // test=1: the simple bots of the tests instead of the real ones, for a second opinion
    { set } = await import('../game/js/tuning.js');
  const { Battle } = await import('../game/js/rip/sim/battle.js'),
    { Bot } = await import('../game/js/rip/cup/bot.js'),
    { TestBot } = await import('./sim-bot.mjs'),
    { specOf, SHOUTS } = await import('../game/js/rip/parts/catalogue.js'),
    { SHAPES, build: shaped } = await import('../game/js/rip/arena/shape.js'),
    tried = {},
    first = sets.some(([k]) => k === 'first'),
    from0 = sets.find(([k]) => k === 'seed')?.[1] || 0, // seed=5: other battles than last time
    land = sets.find(([k]) => k === 'arena')?.[1] ?? 99, // arena=2: only that one of ARENAS. Otherwise all of them in turn
    out = [];
  for (const [k, v] of sets) {
    const way = k.split('.'),
      last = way.pop(),
      at = way.reduce((o, q) => o?.[q], SHAPES);
    if (way.length && at && last in at) (at[last] = v), (tried[way[0]] = shaped(way[0], SHAPES[way[0]]));
    else if (!['test', 'seed', 'arena', 'first'].includes(k)) set(k, v);
  }
  for (let i = from; i < n; i += by) {
    const r = (k) => hash(i + 1, k, 77 + from0),
      pick = (l, k) => l[Math.floor(r(k) * l.length)],
      any = (k) => ({ ...Object.fromEntries(Object.keys(IDS).map((s, j) => [s, pick(IDS[s], k + j)])), bond: 75, shout: pick(SHOUTS, k + 9) }); // prettier-ignore
    let a = any(10),
      b = any(30),
      key = '',
      off = 0;
    if (first) [a, b] = [a, b].map((x) => ({ ...x, ...FIRST, core: 'cat', bond: 0 }));
    if (mode === 'stats') {
      b = a;
      key = STATS[i % 4];
    } else if (mode === 'moves') {
      b = a;
      [off, key] = [[3, 'shout ' + a.shout], [1, 'special ' + a.core], [2, 'signature ' + a.core]][i % 3]; // prettier-ignore
    } else if (mode === 'piece') {
      // a starter set, the same core on both sides, one of them with a single dear piece
      a = { ...a, ...FIRST, core: pick(IDS.core, 60) };
      const [slot, id] = PIECES[i % PIECES.length];
      b = { ...a, [slot]: id };
      key = id;
    } else if (mode === 'start') {
      a = { ...a, ...FIRST, core: pick(['schnauzer', 'crab', 'gull'], 60) };
      b = { ...b, ...LEGEND, core: pick(['octopus', 'chili'], 61), tip: pick(['wheel', 'needle'], 62) };
      key = b.core + ' ' + b.tip;
    }
    const spec = (x) => specOf(x, { person: x.shout, cord: x.cord }),
      sa = spec(a),
      sb = spec(b);
    if (mode === 'stats') sa[key] += 25;
    const turn = Math.floor(i / 15) % 2, // half of them the other way round
      arena = ARENAS[land < ARENAS.length ? land : Math.floor(i / 4) % ARENAS.length],
      battle = new Battle({ arena, seed: 1 + i + from0 * 7919, specs: turn ? [sb, sa] : [sa, sb] }),
      bots = [0, 1].map((seat) => new (test ? TestBot : Bot)({ seat, seed: 1 + Math.floor(r(50 + seat) * 1e9), skill: test ? 0.75 : 0.55, style: test ? r(52) : pick(STYLES, 52 + (mode === 'field' || mode === 'start' ? seat : 0)) })), // prettier-ignore
      how = [0, 0, 0];
    if (tried[arena]) (battle.land = tried[arena]), battle.setUp(), battle.keepOld();
    let secs = 0,
      hits = 0;
    const rounds = [];
    while (battle.phase !== PHASE.END && battle.tick < 60 * 400) {
      const inp = bots.map((q) => q.think(battle));
      if (off) {
        // small and big are one button: only the press that would become the one that is off is taken away
        const s = 1 - turn,
          big = battle.can(s, 2);
        if (off === 3 || (off === 2) === big)
          inp[s] = { ...inp[s], b: inp[s].b & ~(off === 3 ? BTN.SHOUT : BTN.SPECIAL) };
      }
      battle.step(inp);
      for (const e of battle.events)
        if (e.type === 'hit') hits++;
        else if (e.type === 'finish') {
          how[['spent', 'out', 'broke'].indexOf(e.how)]++;
          secs += battle.bag.fightT / 60;
          rounds.push({ s: battle.bag.fightT / 60, how: e.how, sudden: +!!e.sudden });
        }
    }
    out.push({ arena, a, b, key, won: battle.winner < 0 ? 0.5 : +(battle.winner === turn), how, secs, hits, rounds });
  }
  parentPort.postMessage(out);
} else if (process.argv[1]?.endsWith('sim-fair.mjs')) {
  const [mode = 'field', count = '1000', ...rest] = process.argv.slice(2),
    n = +count,
    t = Date.now(),
    r = await fair(mode, n, rest.map((x) => [x.split('=')[0], +x.split('=')[1]])); // prettier-ignore
  const rounds = r.reduce((q, x) => q + x.how[0] + x.how[1] + x.how[2], 0),
    share = (k) => Math.round((100 * r.reduce((q, x) => q + x.how[k], 0)) / rounds);
  console.log(`${r.length} battles, spun out ${share(0)}% ring out ${share(1)}% broken ${share(2)}%, ${(r.reduce((q, x) => q + x.secs, 0) / rounds).toFixed(1)} s a round, ${(r.reduce((q, x) => q + x.hits, 0) / r.reduce((q, x) => q + x.secs, 0)).toFixed(2)} hits a second (${((Date.now() - t) / 1000).toFixed(0)} s)`); // prettier-ignore
  if (mode === 'ends') {
    console.log('arena     knockout ring out  spent  sudden death   half over   nine of ten   rounds');
    for (const id of ['all', ...ARENAS]) {
      const l = r
          .filter((x) => id === 'all' || x.arena === id)
          .flatMap((x) => x.rounds)
          .sort((x, y) => x.s - y.s),
        p = (f) => String(Math.round((100 * l.filter(f).length) / l.length)).padStart(7),
        at = (q) => l[Math.floor(q * (l.length - 1))].s.toFixed(1).padStart(10);
      if (l.length) console.log(id.padEnd(8), p((x) => x.how === 'broke'), p((x) => x.how === 'out'), p((x) => x.how === 'spent'), p((x) => x.sudden), at(0.5), at(0.9), String(l.length).padStart(12)); // prettier-ignore
    }
  } else if (mode === 'lands') {
    const all = strengths(r),
      each = ARENAS.map((id) => strengths(r.filter((x) => x.arena === id)));
    console.log(' '.repeat(17) + 'all   ' + ARENAS.map((id) => id.padStart(6)).join(''));
    for (const s of Object.keys(IDS)) for (const { id, rate, err } of all[s]) console.log(`${s.padEnd(7)}${id.padEnd(9)}${rate}±${Math.ceil(err)}  ${each.map((e) => { const d = e[s].find((x) => x.id === id).rate - rate; return ((d > 0 ? '+' : '') + d).padStart(6); }).join('')}`); // prettier-ignore
  } else if (mode === 'field') {
    const all = strengths(r);
    for (const s in all) console.log(s.padEnd(7), all[s].sort((x, y) => y.rate - x.rate).map((x) => `${x.id} ${x.rate}±${x.err}`).join('  ')); // prettier-ignore
  } else {
    const g = { all: [0, 0] };
    for (const x of r) for (const k of ['all', x.key]) (g[k] ||= [0, 0])[0]++, (g[k][1] += x.won);
    for (const k of Object.keys(g).sort()) console.log(k.padEnd(18), `${Math.round((100 * g[k][1]) / g[k][0])}±${Math.round(50 / Math.sqrt(g[k][0]))} of ${g[k][0]}`); // prettier-ignore
  }
}
export async function fair(mode, n, sets = [], by = 4) {
  const file = fileURLToPath(import.meta.url);
  return (await Promise.all(Array.from({ length: by }, (_, from) => new Promise((ok, no) => new Worker(file, { workerData: { mode, from, n, sets, by } }).on('message', ok).on('error', no))))).flat(); // prettier-ignore
}
/** plain counting: how often a build with this part wins, everything else random on both sides */
export function strengths(r) {
  const o = {};
  for (const s of [...Object.keys(IDS), 'shout']) {
    const g = {};
    for (const x of r) for (const [q, w] of [[x.a, x.won], [x.b, 1 - x.won]]) (g[q[s]] ||= [0, 0])[0]++, (g[q[s]][1] += w); // prettier-ignore
    o[s] = Object.entries(g).map(([id, [m, w]]) => ({ id, n: m, rate: Math.round((100 * w) / m), err: +(50 / Math.sqrt(m)).toFixed(1) })); // prettier-ignore
  }
  return o;
}
