// How exciting is a battle? Bots with random parts; the aims are in docs/BATTLE.md. Not one of the tests.
//   node tests/battle-drama.mjs [battles 250] [--arena=round|deep|hill|gaps|track|twin|all] [log] [ripMove.g=20 ...]    log: also tell one battle, event by event
const B = '../game/js/rip/';
const { IDS, PHASE, ARENAS } = await import(B + 'words.js');
const { specOf } = await import(B + 'parts/catalogue.js');
const { Battle } = await import(B + 'sim/battle.js');
const { Bot } = await import(B + 'cup/bot.js');
const { set } = await import('../game/js/tuning.js');
let arena = 'round',
  MOST = 250,
  tell = false;
for (const a of process.argv.slice(2)) {
  const [k, v] = a.split('=');
  if (k === '--arena') arena = v;
  else if (v !== undefined) set(k, v);
  else if (a === 'log') tell = true;
  else MOST = +a;
}
let s = 11;
const rand = () => (s = (s * 48271) % 2147483647) / 2147483647,
  pick = (l) => l[Math.floor(rand() * l.length)];
const T0 = Date.now();
let n = 0,
  R = [],
  speeds = [],
  dist = [],
  types = {},
  gapsAll = [],
  forces = [],
  conf = 0,
  freeze = 0,
  ft = 0,
  leads = [],
  log = null,
  stuck = [],
  close = 0,
  half = [0, 0];
while (Date.now() - T0 < 25000 && n < MOST) {
  n++;
  const pair = [0, 1].map(() => ({ ...Object.fromEntries(Object.keys(IDS).map((k) => [k, pick(IDS[k])])), bond: 75 }));
  const b = new Battle({
    arena: arena === 'all' ? ARENAS[n % ARENAS.length] : arena,
    seed: 1 + Math.floor(rand() * 1e9),
    specs: pair.map((r) => specOf(r, { person: 'p03', cord: r.cord })),
    rules: { toWin: 3 },
  });
  const bots = [0, 1].map(
    (seat) =>
      new Bot({
        seat,
        seed: Math.floor(rand() * 1e9),
        skill: 0.6,
        style: pick(['rusher', 'waiter', 'dancer', 'gambler', 'mirror']),
      }),
  );
  let clock = 0,
    last = 0,
    sec = 0,
    lead = 0,
    ch = 0,
    L = [],
    hits = 0,
    heavy = 0,
    all = 0,
    first = 0,
    locks = 0,
    q = [],
    specials = 0;
  for (let t = 0; b.winner < 0 && t < 18000; t++) {
    if (!b.freeze) clock++; // quiet stretches are counted without the stops too
    b.step(bots.map((q) => q.think(b)));
    for (const e of b.events) {
      types[e.type] = (types[e.type] || 0) + 1;
      if (n === 2)
        L.push(
          `${(t / 60).toFixed(1)} ${e.type}${e.seat ?? ''}${e.id ? ':' + e.id : ''}${e.force ? ' ' + e.force.toFixed(2) : ''}${e.heavy ? ' HEAVY' : ''}`,
        );
      if (e.type === 'round' || e.type === 'fight') {
        last = clock;
      }
      if (e.type === 'lock') locks++;
      if (e.type === 'special' || e.type === 'sig') specials++;
      if ((e.type === 'hit' || e.type === 'lock') && !first) first = sec / 60;
      if (e.type === 'hit') {
        forces.push(e.force);
        hits++;
        if (e.heavy) heavy++;
      }
      if (
        (e.type === 'hit' && e.force > 0.3) ||
        ['special', 'sig', 'shout', 'lock', 'unlock'].includes(e.type) ||
        (e.type === 'guard' && e.perfect) ||
        e.type === 'edge'
      ) {
        if (b.phase === PHASE.FIGHT) gapsAll.push((clock - last) / 60);
        last = clock;
      }
      if (e.type === 'finish') {
        // who was behind when half of the round was over, and did it still win?
        const m = q[Math.floor(q.length / 2)] || 0;
        if (Math.abs(m) > 0.02) {
          half[1]++;
          if (m > 0 === (e.seat === 0)) half[0]++;
        }
        R.push({
          arena: b.arena,
          sudden: b.bag.sudden / 60,
          led: b.bag.sudden && b.bag.ahead ? +(b.bag.ahead > 0 === (e.seat === 1)) : -1,
          sec: sec / 60,
          all: all / 60,
          first,
          locks,
          specials,
          how: e.how,
          hits,
          heavy,
          ch,
          spin: Math.max(b.rippers[0].spin, b.rippers[1].spin),
        });
        sec = all = first = locks = specials = hits = heavy = ch = lead = 0;
        q = [];
      }
    }
    if (b.phase === PHASE.FIGHT) {
      all++;
      ft++;
      if (b.freeze) freeze++;
      else {
        sec++;
        const [p, o] = b.rippers;
        speeds.push(Math.hypot(p.vx, p.vz), Math.hypot(o.vx, o.vz));
        dist.push(Math.hypot(p.x - o.x, p.z - o.z));
        // side by side and not in a lock: for how long at a time?
        const by = Math.hypot(p.x - o.x, p.z - o.z) < 0.36 && !b.bag.lock;
        if (by) close++;
        else if (close) {
          stuck.push(close / 60);
          close = 0;
        }
        const d = p.whole - o.whole;
        q.push(d);
        const l = d > 0.03 ? 1 : d < -0.03 ? -1 : 0;
        if (l && lead && l !== lead) ch++;
        if (l) lead = l;
      }
    }
  }
  if (n === 2) log = L;
}
const pc = (a, p) => +([...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)] || 0).toFixed(2),
  avg = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2),
  of = (f) => Math.round((100 * R.filter(f).length) / R.length) + '%',
  row = (name, is, aim) => console.log(name.padEnd(38), String(is).padEnd(30), aim),
  secs = R.map((r) => r.sec),
  all = R.map((r) => r.all);
row(`${n} battles, ${R.length} rounds`, '', 'aim');
row('a round without stops: 10 50 90 97%', [0.1, 0.5, 0.9, 0.97].map((p) => pc(secs, p)).join(' '), 'half 9');
row('  under 15 s · under 4 s', of((r) => r.sec < 15) + ' · ' + of((r) => r.sec < 4), '97% · hardly any');
row(
  '  with stops: 50 90 97 100%, over 15 s',
  [0.5, 0.9, 0.97, 1].map((p) => pc(all, p)).join(' ') + ' · ' + of((r) => r.all > 15),
  '5-10% over 15 s',
); // prettier-ignore
row('first clash after: 50 90%', [0.5, 0.9].map((p) => pc(R.map((r) => r.first), p)).join(' '), 'about 1 s'); // prettier-ignore
row('speed: 25 50 75 95%', [0.25, 0.5, 0.75, 0.95].map((p) => pc(speeds, p)).join(' '), 'half 2.0 · 95% 4.5');
row('hits · heavy hits a round', avg(R.map((r) => r.hits)) + ' · ' + avg(R.map((r) => r.heavy)), 'heavy about 1');
row('quiet for: 50 90 97%', [0.5, 0.9, 0.97].map((p) => pc(gapsAll, p)).join(' '), '97% under 1.5 s');
row('the lead changes, a round', avg(R.map((r) => r.ch)), '1 or more');
row('behind at half time and still won', Math.round((100 * half[0]) / half[1]) + '%', '30-40%');
row('locks a round', avg(R.map((r) => r.locks)), 'about 0.5');
row('special · signature a round', ['special', 'sig'].map((k) => ((types[k] || 0) / R.length).toFixed(2)).join(' · '), 'about 1 · one a match'); // prettier-ignore
row('spent · out · broke', ['spent', 'out', 'broke'].map((h) => of((r) => r.how === h)).join(' · '), '5 20 75%');
row('force: 25 50 75 90%', [0.25, 0.5, 0.75, 0.9].map((p) => pc(forces, p)).join(' '), '');
row('distance: 25 50 75 95%', [0.25, 0.5, 0.75, 0.95].map((p) => pc(dist, p)).join(' '), '');
row('stuck together for: 50 90 99%', [0.5, 0.9, 0.99].map((p) => pc(stuck, p)).join(' '), '99% under 0.6 s');
{
  const q = R.filter((r) => r.sudden),
    led = q.filter((r) => r.led >= 0),
    k = q.map((r) => r.sudden),
    in_ = (id) => Math.round((100 * q.filter((r) => r.arena === id).length) / R.filter((r) => r.arena === id).length);
  row('sudden death, share of rounds', of((r) => r.sudden) + (arena === 'all' ? ' (' + ARENAS.map(in_).join(' ') + ')' : ''), '5-10%'); // prettier-ignore
  if (k.length) row('  lasts with its breath: 50 97 100%', [0.5, 0.97, 1].map((p) => pc(k, p)).join(' '), '2-4 s');
  if (led.length) row('  whoever was ahead wins', Math.round((100 * led.filter((r) => r.led).length) / led.length) + '% of ' + led.length, 'at most 60%'); // prettier-ignore
}
row('time stopped', Math.round((100 * freeze) / ft) + '%', '');
console.log(Object.entries(types).map(([k, v]) => k + ' ' + (v / R.length).toFixed(1)).join(' · ')); // prettier-ignore
if (tell) console.log(log.filter((x) => !/scrape|effect|raise|count/.test(x)).join(' | ')); // prettier-ignore
