// Sudden death in pictures: the breath and what follows it, every EVERY frames, then the hit that decides, every few frames, and what is left.
//
//   node tools/look.mjs tools/scenes/fx-sudden.mjs --out previews/fx      SEED=7  ARENA=hill  AT=alley  WHO=p01,p13  SOFT=1  NAME=sudden
//
// Two computer players. The clock of the first round is put forward, everything else is the real thing.
import fs from 'node:fs';
import path from 'node:path';
const E = process.env,
  arg = process.argv.indexOf('--out'),
  out = arg < 0 ? 'previews' : process.argv[arg + 1];
export default async ({ page, log, shot }) => {
  await page.play('title');
  await page.eval(begin, {
    seed: +(E.SEED || 7),
    who: (E.WHO || 'p01,p13').split(','),
    arena: E.ARENA || 'round',
    at: E.AT ? { at: E.AT, spot: E.SPOT || 'yard' } : {},
    soft: !!E.SOFT,
  });
  const pics = [],
    every = +(E.EVERY || 7);
  let was = '',
    n = 0,
    after = 0;
  for (let i = 0; i < 1500 && after < 80; i++) {
    const s = await page.eval(() => go());
    if (s.state !== was) log(`${s.tick}: ${(was = s.state)}`);
    if (s.state === 'over') after++;
    const want =
      s.state === 'sudden'
        ? n % every === 0 && pics.length < 21
        : s.state === 'over' && (after < 8 ? after % 2 === 1 : after % 4 === 0);
    if (s.state !== 'before') n++;
    if (want) {
      const f = '.sudden-' + String(pics.length).padStart(2, '0');
      await shot(f);
      pics.push([path.join(out, f + '.jpg'), s.said]);
    }
  }
  await page.eval(
    (pics) => {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:grid;grid-template-columns:repeat(7,1fr);gap:2px;align-content:start;font:12px sans-serif;color:#fff'; // prettier-ignore
      d.innerHTML = pics.map(([src, t]) => `<div style="position:relative"><img style="width:100%;display:block" src="${src}"><b style="position:absolute;left:2px;top:0">${t}</b></div>`).join(''); // prettier-ignore
      document.body.append(d);
    },
    pics.map(([f, t]) => ['data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64'), t]),
  );
  await shot(E.NAME || 'sudden');
  for (const [f] of pics) fs.rmSync(f, { force: true });
};
async function begin(o) {
  const { Local } = await import('/js/rip/sim/local.js'),
    { Bot } = await import('/js/rip/cup/bot.js'),
    { specOf } = await import('/js/rip/parts/catalogue.js'),
    { SAMPLES } = await import('/js/rip/words.js'),
    { T } = await import('/js/tuning.js');
  rip.save?.first?.(o.who[0], { core: 'cat', name: 'Pickle' });
  if (o.soft) rip.save.data.settings.flashes = 'soft';
  const seats = o.who.map((person, i) => ({ person, cord: 'string', ripper: { ...SAMPLES[i], bond: 60 } })),
    s = new Local({
      seed: o.seed,
      arena: o.arena,
      specs: seats.map((x) => specOf(x.ripper, x)),
      me: [],
      bots: [0, 1].map((seat) => new Bot({ seat, seed: o.seed + seat, skill: 0.75 })),
    }),
    b = s.battle;
  let said = '',
    over = 0;
  s.on((e) => {
    if (/^(sudden|hit|lock|unlock|finish|guard)$/.test(e.type))
      said += ` ${e.type}${e.force ? ' ' + e.force.toFixed(1) : ''}`;
    if (e.type === 'finish') over = 1;
  });
  await rip.go('battle', { seats, session: s, me: 0, seed: o.seed, arena: o.arena, ...o.at, onEnd() {} });
  window.go = () => {
    const n = b.bag.sudden ? 1 : 40;
    said = '';
    for (let i = 0; i < n && !b.bag.sudden; i++) {
      rip.step(1 / 60);
      if (b.phase === 2 && b.bag.fightT > 90) b.bag.allT = Math.max(b.bag.allT, T.ripSudden.at * 60);
    }
    if (n === 1) rip.step(1 / 60);
    if (b.rippers.some((r) => r.gone)) over = 1;
    return { state: over ? 'over' : b.bag.sudden ? 'sudden' : 'before', said: b.bag.sudden + said, tick: b.tick };
  };
}
