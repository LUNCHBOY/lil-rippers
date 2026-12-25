// Can a person read the computer players? Not a test: a measurement. Everybody random parts, arenas in turn.
//   node tests/cup-read.mjs <battles> <skill> [skill of the other]     A=hill only there, SEED=3 other battles
// "seen": ticks from the first lean of a dash (drawing back counts) to the hit. "at you": only the lean towards the other one, or the run
const P = '../game/js/rip/';
const { Battle } = await import(P + 'sim/battle.js');
const { Bot } = await import(P + 'cup/bot.js');
const { ARENAS, IDS, blank } = await import(P + 'words.js');
const { specOf } = await import(P + 'parts/catalogue.js');
const { hash } = await import(P + '../sim/dmath.js');
const n = +process.argv[2],
  k1 = +process.argv[3],
  k2 = +(process.argv[4] || k1),
  ST = ['rusher', 'waiter', 'dancer', 'gambler', 'mirror'];
const only = process.env.A ? [process.env.A] : ARENAS;
const seed0 = +(process.env.SEED || 0);
const q = (a, p) => (a.length ? a.sort((x, y) => x - y)[Math.floor(a.length * p)] : NaN);
const pc = (a, f) => Math.round((100 * a.filter(f).length) / a.length);
const per = {},
  all = { broke: 0, out: 0, spent: 0 };
let sud = 0,
  R = 0,
  secs = [],
  w1 = 0,
  nd = 0,
  land = 0,
  miss = 0,
  gd = 0,
  gp = 0,
  wh = 0,
  hits = 0,
  both = 0,
  one = 0,
  seen = [],
  f1 = [],
  f2 = [],
  f3 = [],
  strict = [],
  fly = [],
  from = [],
  share = [],
  braceAt = [],
  late0 = 0,
  brAll = [],
  quiet = [],
  wst = {};
let t00 = performance.now(),
  th = 0;
for (let i = 0; i < n; i++) {
  const r = (k) => hash(i + 1, k, 500 + seed0),
    pk = (l, k) => l[Math.floor(r(k) * l.length)],
    any = (k) => ({
      ...blank(),
      ...Object.fromEntries(Object.keys(IDS).map((s, j) => [s, pk(IDS[s], k + j)])),
      bond: process.env.BOND ?? 75,
    });
  const arena = only[i % only.length],
    a = any(10),
    b = any(30),
    s1 = (i >> 3) & 1,
    B = new Battle({
      seed: i + 1 + seed0 * 7919,
      arena,
      specs: [a, b].map((x, j) => specOf(x, { person: 'p0' + (1 + j), cord: x.cord })),
    }),
    st = [pk(ST, 50), pk(ST, 51)],
    bots = [0, 1].map((s) => new Bot({ seat: s, seed: i * 17 + s + seed0, skill: s === s1 ? k1 : k2, style: st[s] }));
  const p = (per[arena] ??= { broke: 0, out: 0, spent: 0 }),
    tell = [-1, -1],
    press = [-1, -1],
    pd = [0, 0],
    lean = [0, 0];
  let g = 0;
  const IX = 20;
  while (B.winner < 0 && g++ < 30000) {
    const inp = [0, 1].map((s) => ({ ...bots[s].think(B) }));
    const pre = B.rippers.map((x, s) => {
      const o = B.rippers[1 - s],
        dx = o.x - x.x,
        dz = o.z - x.z,
        d = Math.hypot(dx, dz) || 1;
      const l = (x.leanX * dx + x.leanZ * dz) / d;
      lean[s] = l > 0.5 ? lean[s] + 1 : 0;
      return { d };
    });
    const br = [0, 1].map((s) => B.brace(s));
    for (const s of [0, 1]) {
      const da = bots[s].rows[((B.tick % 128) * bots[s].rows.length) / 128 + 11];
      if (da > 0) {
        if (tell[s] < 0) tell[s] = B.tick;
      } else if (!B.rippers[s].dashT && !B.rippers[s].dashW && !(inp[s].b & 2)) tell[s] = -1;
    }
    if (B.phase === 2 && !B.freeze && g % 30 === 0) brAll.push(br[0], br[1]);
    B.step(inp);
    for (const e of B.events) {
      if (e.type === 'dash') {
        nd++;
        press[e.seat] = B.tick;
        pd[e.seat] = pre[e.seat].d;
        from.push(pre[e.seat].d);
      }
      if (e.type === 'hit') {
        hits++;
        if (e.why === 'dash' || e.why === 'back') {
          one++;
          both += [0, 1].every((s) => press[s] > 0 && B.tick - press[s] < 32);
        }
        share.push(e.share);
        for (const s of [0, 1])
          if (e.why === 'dash' || e.why === 'back') {
            if (press[s] > 0 && B.tick - press[s] < 32) {
              if (!(press[1 - s] > 0 && press[1 - s] < press[s])) {
                f1.push(B.tick - press[s]);
                f2.push(B.tick - (tell[s] > 0 ? tell[s] : press[s]));
                f3.push(pd[s]);
              }
              land++;
              fly.push(B.tick - press[s]);
              const T = B.tick - (tell[s] > 0 ? tell[s] : press[s]);
              seen.push(T);
              strict.push(Math.max(lean[s], B.tick - press[s]));
              braceAt.push(br[1 - s]);
            }
          }
        press[0] = press[1] = -1;
      }
      if (e.type === 'guard') {
        gd++;
        if (e.perfect) gp++;
      }
      if (e.type === 'whiff') wh++;
      if (e.type === 'finish') {
        R++;
        p[e.how]++;
        all[e.how]++;
        sud += !!e.sudden;
        secs.push(B.bag.fightT / 60);
      }
    }
  }
  if (st[0] !== st[1])
    for (const s of [0, 1]) {
      (wst[st[s]] ??= [0, 0])[0]++;
      wst[st[s]][1] += B.winner === s;
    }
  w1 += B.winner === s1;
}
const f = (o) => {
  const t = o.broke + o.out + o.spent;
  return [o.broke, o.out, o.spent].map((x) => Math.round((100 * x) / t)).join(' ');
};
console.log(
  `skill ${k1} v ${k2}  n ${n} rounds ${R}  finishes ${f(all)}  | ${Object.keys(per)
    .map((a) => a + ' ' + f(per[a]))
    .join(' | ')}`,
);
console.log(
  ` round ${q(secs, 0.5).toFixed(1)}s sudden ${((100 * sud) / R).toFixed(1)}%  first wins ${Math.round((100 * w1) / n)}%  hits/round ${(hits / R).toFixed(1)} dashes/round ${(nd / R).toFixed(1)} landed ${Math.round((100 * land) / nd)}%  guards ${(gd / R).toFixed(2)} perfect ${(gp / R).toFixed(2)} missed ${(wh / R).toFixed(2)}`,
);
console.log(
  ` press to hit ${q(fly, 0.1)} ${q(fly, 0.5)} ${q(fly, 0.9)}  from ${q(from, 0.1).toFixed(2)} ${q(from, 0.5).toFixed(2)} ${q(from, 0.9).toFixed(2)} m   seen >=18: ${pc(seen, (x) => x >= 18)}%  at you >=18: ${pc(strict, (x) => x >= 18)}%  press>=12 ${pc(fly, (x) => x >= 12)}% seen 10/50 ${q(seen, 0.1)} ${q(seen, 0.5)}  even ${pc(share, (x) => x < 0.58)}%  brace of the target ${q(braceAt, 0.25).toFixed(2)} ${q(braceAt, 0.5).toFixed(2)} ${q(braceAt, 0.75).toFixed(2)} any time ${q(brAll, 0.25).toFixed(2)} ${q(brAll, 0.5).toFixed(2)} ${q(brAll, 0.75).toFixed(2)}`,
);
console.log(
  ` who went first: press to hit ${q(f1, 0.1)} ${q(f1, 0.5)} ${q(f1, 0.9)} (>=12 ${pc(f1, (x) => x >= 12)}%) from ${q(f3, 0.25).toFixed(2)} ${q(f3, 0.5).toFixed(2)}  seen>=18 ${pc(f2, (x) => x >= 18)}% of ${f1.length} (${fly.length}) both ran ${Math.round((100 * both) / one)}%`,
);
console.log(
  ' styles ' +
    Object.entries(wst)
      .map(([k, [a, b]]) => k + ' ' + Math.round((100 * b) / a))
      .join(' ') +
    `  ${((performance.now() - t00) / 1000).toFixed(0)}s`,
);
