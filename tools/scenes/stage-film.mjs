// One round of a battle between two computer players, as film. Everybody judges the battle by this.
//
//   node tools/look.mjs tools/scenes/stage-film.mjs
//   previews/film/<name>-round.jpg   one picture every quarter second, left to right, top to bottom
//   previews/film/<name>-hit.jpg     every second frame round the biggest hit of that round
//   previews/film/<name>-end.jpg     with END=1: the last finish, everybody's joy, up to the card, five pictures a second
//
//   SEED=7  WHO='["p01","p13"]' (n1 to n8: the neighbours, with their own Lil Rippers)  ROUND=1 (or all, or 0: no round sheet)  SKILL=0.75  NAME=film  BOND=60  CELL=400 (width of one picture)
//   ME=0    whose side we sit on. -1: only watching
//   GEAR='[{"core":"gull"},{"crown":"hammer"}]'      TICKS=300-360: these ticks of the battle's clock in place of the biggest hit
//   ARENA=hill   which ground.   AT=alley: outside, at the bowl in the yard
//   SUDDEN=1  look for a battle with a round that goes into sudden death, from SEED on, and film that round from 3 s before it to its end,
//             eight pictures a second, into <name>-sudden.jpg
//   HIT=0   no hit sheet.   OUT=folder
// The same seed is the same battle for as long as nobody changes the simulation or the computer player. It is played once without pictures to
// find the biggest hit; what happened when is printed.
import fs from 'node:fs';
import path from 'node:path';
const E = process.env,
  out = path.resolve(E.OUT || 'previews/film');
export default async ({ page, log, size: [W, H] }) => {
  const name = E.NAME || 'film',
    round = E.ROUND === 'all' ? -1 : +(E.ROUND ?? 1),
    cell = +(E.CELL || 400),
    high = Math.round((cell * H) / W),
    o = {
      seed: +E.SEED || 7,
      who: JSON.parse(E.WHO || '["p01","p13"]'),
      me: +(E.ME ?? 0),
      skill: +E.SKILL || 0.75,
      bond: +(E.BOND ?? 60),
      gear: JSON.parse(E.GEAR || '[{},{}]'),
      round,
      arena: E.ARENA || 'round',
      at: E.AT ? { at: E.AT, spot: E.SPOT || 'yard' } : {},
    };
  await page.play('title');
  let plan = await page.eval(prepare, o);
  if (E.SUDDEN)
    for (let k = 0; k < 60 && !plan.sudden; k++) {
      o.seed++;
      plan = await page.eval(prepare, o);
    }
  if (E.SUDDEN)
    log(plan.sudden ? `seed ${o.seed}: sudden death at tick ${plan.sudden}` : 'no sudden death in 60 matches');
  const from = E.SUDDEN && plan.sudden ? plan.sudden - 120 : 0;
  log(
    `match ${plan.points.join(':')} in ${(plan.end / 60).toFixed(0)} s. Biggest hit ${plan.best?.force.toFixed(2)} at tick ${plan.best?.tick}`,
  );
  log(plan.list.join(' · '));
  await page.eval(begin, o);
  const pics = { round: [], hit: [], end: [], sudden: [] },
    [h0, h1] = E.TICKS ? E.TICKS.split('-').map(Number) : plan.best && E.HIT !== '0' ? [plan.best.tick - 10, plan.best.tick + 34] : [1e9, 0]; // prettier-ignore
  const take = async (list, said) => {
    const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: W, height: H, scale: cell / W } }); // prettier-ignore
    pics[list].push([r.data, said]);
  };
  for (let after = 0; ; ) {
    // on to the next frame anybody wants a picture of. Frames, not ticks: the battle's clock stands still in a cut-in
    const s = await page.eval((h) => film.next(h), {
      h0,
      h1,
      round: from ? 99 : round,
      end: !!E.END,
      lost: plan.lost,
      from,
      to: plan.suddenEnd,
    });
    if (s.hit && pics.hit.length < 40) await take('hit', s.said);
    if (s.round) await take('round', s.said);
    if (s.end) await take('end', s.said);
    if (s.sudden) await take('sudden', s.said);
    if (s.stop || ++after > 900) break;
  }
  fs.mkdirSync(out, { recursive: true });
  for (const k in pics) {
    if (!pics[k].length) continue;
    const f = path.join(out, `${name}-${k}.jpg`);
    fs.writeFileSync(f, Buffer.from(await sheet(page, pics[k], cell, high, k === 'hit' ? 4 : 6), 'base64'));
    log('saved ' + f);
  }
};
/** in the page: the same battle without a picture */
async function prepare(o) {
  const { Local } = await import('/js/rip/sim/local.js'),
    { Bot } = await import('/js/rip/cup/bot.js'),
    { specOf } = await import('/js/rip/parts/catalogue.js'),
    { SAMPLES } = await import('/js/rip/words.js'),
    { neighbour } = await import('/js/rip/folk/neighbours.js'),
    { shoutOf, whole } = await import('/js/rip/stage/who.js');
  rip.save?.first?.(neighbour(o.who[Math.max(0, o.me)]) ? 'p01' : o.who[Math.max(0, o.me)], {
    core: 'cat',
    name: 'Pickle',
  });
  const seats = o.who.map((id, i) => ({
      person: neighbour(id) || id,
      cord: 'string',
      ripper: { ...(neighbour(id)?.toy || SAMPLES[i]), ...o.gear[i], bond: o.bond },
    })),
    make = () =>
      new Local({
        seed: o.seed,
        arena: o.arena,
        specs: seats.map((s) => specOf(s.ripper, { ...s, person: shoutOf(whole(s.person)) })),
        me: [],
        bots: [0, 1].map((seat) => new Bot({ seat, seed: o.seed + seat, skill: o.skill })),
      });
  window.film = { seats, make };
  const s = make(),
    b = s.battle,
    first = b.round,
    list = [];
  let best = null,
    lost = 0,
    sudden = 0,
    suddenEnd = 0;
  s.on((e) => {
    if (e.type === 'sudden' && !sudden) sudden = e.tick;
    if (e.type === 'finish' && sudden && !suddenEnd) suddenEnd = e.tick;
    const n = b.round - first + 1;
    if (e.type === 'hit' && (o.round < 1 || n === o.round) && (!best || e.force > best.force))
      best = { tick: e.tick, force: e.force };
    if (e.type === 'finish') lost = e.tick;
    if (!/^(scrape|count|effect|patch|raise|land|push)$/.test(e.type) && (e.type !== 'hit' || e.force > 0.35))
      list.push(`${(e.tick / 60).toFixed(1)}s ${e.type}${e.how ? ' ' + e.how : ''}${e.seat >= 0 ? ' ' + e.seat : ''}${e.force ? ' ' + e.force.toFixed(2) : ''}`); // prettier-ignore
  });
  for (let i = 0; i < 60 * 400 && b.phase !== 4; i++) s.advance(1 / 60, []);
  return { list, best, lost, sudden, suddenEnd, end: b.tick, points: [...b.points] };
}
/** in the page: now with pictures */
async function begin(o) {
  const f = window.film,
    s = f.make(),
    b = s.battle,
    first = b.round;
  let said = [],
    n = 0,
    over = 0;
  await rip.go('battle', { seats: f.seats, session: s, me: o.me, seed: o.seed, ...o.at, onEnd() {} });
  if (!rip.screen?.now) throw new Error('the battle did not open: ' + (rip.err?.stack || rip.err));
  s.on((e) => {
    if (/^(rip|fight|dash|guard|special|sig|shout|lock|unlock|last|edge|saved|sudden|finish|end)$/.test(e.type))
      said.push(e.type);
    else if (e.type === 'hit' && e.force > 0.2) said.push('hit ' + e.force.toFixed(1));
  });
  f.next = ({ h0, h1, round, end, lost, from, to }) => {
    for (let k = 0; k < 400; k++) {
      rip.step(1 / 60);
      n++;
      const at = b.round - first + 1;
      if (b.phase === 4) over++;
      const q = {
        hit: b.tick >= h0 && b.tick <= h1 && n % 2 === 0,
        round: (round < 0 || at === round) && b.phase < 4 && n % 15 === 0,
        end: end && b.tick >= lost - 30 && n % 12 === 0,
        sudden: from > 0 && b.tick >= from && b.tick <= to + 110 && n % 8 === 0,
        stop:
          (from > 0 && !end && b.tick > to + 110) ||
          over > (end ? 480 : 0) ||
          (!end && !from && round >= 0 && at > round && b.tick > h1),
      };
      if (q.hit || q.round || q.end || q.sudden || q.stop) {
        q.said = `${(n / 60).toFixed(2)}  ${[...new Set(said)].join(' ')}`;
        said = [];
        return q;
      }
    }
    return {};
  };
}
/** all of them on one sheet, put together by the browser itself */
async function sheet(page, pics, w, h, cols) {
  await page.eval(
    ([W, H]) => {
      const c = (film.sheet = document.createElement('canvas'));
      c.width = W;
      c.height = H;
      film.g = c.getContext('2d');
      film.g.font = 'bold 13px sans-serif';
    },
    [cols * w, Math.ceil(pics.length / cols) * h],
  );
  for (let i = 0; i < pics.length; i++)
    await page.eval(
      async ([data, text, x, y, w, h]) => {
        const m = new Image(),
          g = film.g;
        m.src = 'data:image/jpeg;base64,' + data;
        await m.decode();
        g.drawImage(m, x, y, w, h);
        g.fillStyle = '#000a';
        g.fillRect(x, y, g.measureText(text).width + 10, 18);
        g.fillStyle = '#fff';
        g.fillText(text, x + 5, y + 13);
      },
      [...pics[i], (i % cols) * w, Math.floor(i / cols) * h, w, h],
    );
  return page.eval(() => film.sheet.toDataURL('image/jpeg', 0.86).split(',')[1]);
}
