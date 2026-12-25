// A whole city from the ticket to the stamp, as somebody plays it: the map, the trip, three locals, the hero, the stamp, back in the city.
// Real keys and buttons all the way. Only how a fight ends is set here: once it runs, the other one is out of breath in the last round.
//   CITY=orem  WHO=orem-1,orem-3,orem-5  whom to beat      pictures: tour-01-map.jpg and so on
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait, log }) => {
  const id = process.env.CITY || 'orem',
    before = id === 'mexico' ? '' : 'mexico',
    who = (process.env.WHO || [1, 3, 5].map((n) => `${id}-${n}`).join()).split(',');
  let n = 0;
  const pic = (name) => shot(`tour-${String(++n).padStart(2, '0')}-${name}`),
    name = () => page.eval('rip.name'),
    tap = async (k) => (await page.key(k), await page.key(k, false)),
    till = async (what, code, secs = 12) => {
      for (let t = 0; t < secs; t += 0.1) {
        if (await page.eval(code)) return true;
        await page.run(0.1);
        await wait(40);
      }
      log('STUCK:', what, '· screen', await name(), '· buttons', await page.eval(`[...rip.ui.querySelectorAll('button')].map((b) => b.textContent.trim()).join(' | ')`)); // prettier-ignore
      await pic('stuck');
      return false;
    },
    open = () => till('the coloured page', `import('/js/rip/roam/wipe.js').then((m) => !m.wipe.on)`, 40),
    state = async (t) =>
      log(t, await page.eval((id) => { const d = rip.save.data.tour, c = d.cities[id] || {}; return `at ${d.at} · beaten ${JSON.stringify(c.beat || {})} · stamp ${c.done ? 'yes' : 'no'}`; }, id)); // prettier-ignore
  await page.play('title');
  await page.eval(`(async () => { await ${seed(3)}; const d = rip.save.data; d.stats.wins = 9; (d.settings.learned ||= {}).lesson = 1;
    d.tour = { v: 1, at: '', cities: ${before ? `{ ${before}: { been: 1, found: 0, done: 1766500000000, beat: {} } }` : '{}'} }; })()`);
  // ---- the ticket
  await page.play('tour', { to: id });
  await wait(1200);
  await page.run(0.5);
  await pic('map');
  log('the ticket:', await page.eval((id) => import('/js/rip/tour/index.js').then((m) => { const T = m.tour(rip); return `${T.tickets} in the pocket, ${id} is ${T.status(id)}`; }), id)); // prettier-ignore
  await page.eval((id) => void rip.screen.map.travel(id), id);
  for (let k = 0; k < 4; k++) await wait(450), await page.run(0.3);
  await pic('trip');
  await till('arriving', `rip.name === 'roam' && !!rip.screen?.me && !document.querySelector('.tarrive')`, 30);
  await open();
  await page.run(1);
  await pic('there');
  await state('there:');
  // ---- a fight, won in the last round
  const fight = async (t) => {
    if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 20))) return false;
    await open();
    await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
    if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 25))) return false;
    await page.run(1.2);
    await pic(t + '-fight');
    await page.eval(() => {
      const b = rip.screen.now.session.battle;
      b.bag.p0 = b.toWin - 1;
      b.rippers[1].spin = 0.004;
      b.rippers[1].whole = 0.01;
    });
    if (!(await till('the end', `rip.screen.now.session.battle.phase === PH.END`, 20))) return false;
    if (
      !(await till(
        'the card',
        `[...rip.ui.querySelectorAll('button')].some((b) => /done/i.test(b.textContent) && b.getBoundingClientRect().width)`,
        25,
      ))
    )
      return false;
    await page.run(1.5);
    await wait(500);
    await pic(t + '-card');
    log('  won by', await page.eval('rip.screen.now.session.battle.winner'));
    const b = await page.eval(() => { const q = [...rip.ui.querySelectorAll('button')].find((b) => /done/i.test(b.textContent)); q?.click(); return q?.textContent.trim(); }); // prettier-ignore
    log('  pressed', b);
    return true;
  };
  // ---- three of the five
  for (const w of who) {
    // people walk about: somebody who is on the slide or in a corner just now is there again a little later
    let near = '';
    for (let k = 0; k < 40 && near !== 'found'; k++) {
      if (k) await page.run(1.5);
      near = await page.eval((w) => {
      const s = rip.screen, p = s.folk.of(w)?.s, P = rip.phys;
      if (!p) return 'nobody';
      for (const r of [1.2, 1.5, 0.95])
        for (let k = 0; k < 16; k++) {
          const a = (p.yaw || 0) + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 8, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = P.ground(x, (p.y || 0) + 0.6, z, 0, 'crew');
          if (Math.abs(y - (p.y || 0)) > 0.3 || Math.min(...[0.5, 1, 1.5].map((h) => P.near(x, y + h, z, 0, 'crew').d)) < 0.3) continue;
          if (s.folk.near({ x, y, z, yaw: a + Math.PI })?.who !== w) continue;
          s.body.put(x, y, z, a + Math.PI); s.view.yaw = a + Math.PI; s.view.snap();
          return 'found';
        }
      return 'no way to them';
      }, w); // prettier-ignore
      if (near !== 'found') continue;
      await page.run(0.35);
      // whoever passes by just now may be nearer: then once more
      const meant = (word) => page.eval((w, word) => rip.screen.near?.id === w && !!document.querySelector('.hint')?.textContent.includes(word), w, word); // prettier-ignore
      if (!(await meant('Talk'))) {
        near = 'somebody else is nearer';
        continue;
      }
      await tap('KeyE');
      await page.run(0.9);
      if (!(await meant('Battle'))) near = 'somebody came between';
    }
    log(w, near, '· hint:', await page.eval(() => document.querySelector('.hint')?.textContent));
    await pic(w + '-talk');
    await tap('KeyE');
    if (!(await fight(w))) return;
    if (!(await till('back', `rip.name === 'roam' && !!rip.screen?.me`, 20))) return;
    await open();
    await page.run(1.2);
    await pic(w + '-back');
    await state('  after:');
  }
  // ---- the hero comes to the bowl
  await page.run(2.5);
  await pic('hero-comes');
  await page.run(12);
  log('hero:', await page.eval(() => {
    const h = rip.screen.town?.state?.hero, { body, view } = rip.screen;
    if (!h) return 'NOBODY';
    const s = h.s, a = Math.atan2(s.x, s.z);
    body.put(s.x + Math.sin(a) * 1.3, s.y || 0, s.z + Math.cos(a) * 1.3, a + Math.PI); view.yaw = a + Math.PI + 0.2; view.snap();
    return `${h.who.name} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}, ${h.walk.s.there ? 'there' : 'still walking'}`;
  })); // prettier-ignore
  await page.run(1);
  await pic('hero-here');
  await tap('KeyE');
  if (!(await fight('hero'))) return;
  // ---- the stamp comes down
  if (!(await till('the passport', `rip.name === 'tour'`, 20))) return;
  for (let k = 0; k < 6; k++) await wait(350), await page.run(0.3), k % 2 && (await pic('stamp'));
  await state('stamp:');
  await wait(1500);
  await page.run(1);
  const last = await page.eval(() => { const l = [...rip.ui.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width && !b.disabled), q = l.find((b) => b.matches('.hot')) || l.find((b) => /on|done|next|go/i.test(b.textContent)); q?.click(); return (q?.textContent || 'none').trim() + ' of ' + l.map((b) => b.textContent.trim()).join(' | '); }); // prettier-ignore
  log('pressed', last);
  if (!(await till('the city again', `rip.name === 'roam' && !!rip.screen?.me`, 20))) return;
  await open();
  await page.run(1.5);
  await pic('end');
  log('at the end:', await page.eval('rip.place.name'));
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
