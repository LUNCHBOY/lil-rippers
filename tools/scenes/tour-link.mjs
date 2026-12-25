// The whole tour once, in the real Mexico City: map, ticket, journey, a battle through folk, the hero, the stamp, the creature that hides.
// The battles are the real ones, only the other top is tired early.  Every line it writes is a check
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  // a save of its own, only in memory
  await page.eval(`(async () => { const { open } = await import('./js/rip/progress/save.js'), m = new Map(); rip.save = open({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) });
    rip.save.first('p08', { core: 'cat', name: 'Pickle' }); const { tour } = await import('./js/rip/tour/index.js'); window.T = () => tour(rip);
    window.how = () => T().tickets + ' tickets, ' + ['mexico', 'orem', 'malibu', 'anatolia'].map((c) => c + ' ' + T().status(c)).join(', ') + ', at ' + (T().at || 'home') + ', has ' + rip.save.data.rippers.map((r) => r.core); })()`); // prettier-ignore
  const say = async (n) =>
    log(n + ':', await page.eval('how()'), '|', await page.eval('rip.name + " in " + rip.place?.name'));
  await say('new player');
  const until = async (code, secs = 25) => {
    for (const t0 = Date.now(); Date.now() - t0 < secs * 1000; ) {
      if (await page.eval(code)) return true;
      await page.run(0.1);
      await wait(50);
    }
    log('NOT REACHED: ' + code);
    return false;
  };
  // FROM=city: the map and the journey are left out
  if (process.env.FROM === 'city') {
    await page.eval(`rip.save.data.stats.wins = 3, T().go('mexico'), 0`);
    await page.play('roam', { at: 'mexico' });
  } else {
    await page.play('tour', { test: 'mexico', to: 'mexico' });
    await wait(1300);
    await say('tester');
    for (const c of ['orem', 'malibu', 'anatolia'])
      await page.eval(`void rip.screen.map.travel('${c}')`), await wait(60);
    log('a tap on a closed one:', await page.eval('rip.name + ", on the way: " + rip.screen.map.busy'));
    await shot('link-1-map');
    await page.eval(`void rip.screen.map.travel('mexico')`);
  }
  await until(
    `rip.name === 'roam' && !document.querySelector('.tarrive') && !!rip.screen?.folk?.you && !!rip.screen?.town?.state`,
    60,
  );
  await page.run(1);
  await shot('link-2-there');
  await say('arrived');
  log('people:', await page.eval(`rip.screen?.folk.people.map((p) => p.id).join() + ' marks in the corner: ' + document.querySelectorAll('.townpips svg').length`)); // prettier-ignore
  const fight = async (name) => {
    if (!(await until(`rip.name === 'battle' && !!rip.screen?.now?.session`))) return;
    await page.run(1.5);
    await shot(name);
    await page.eval(`(() => { const s = rip.screen.now.session; s.speed = 3; window.tired = () => { const q = rip.screen?.now?.session?.battle; for (const l of Object.values(q || {})) if (Array.isArray(l) && l.length === 2 && typeof l[1]?.spin === 'number') l[1].spin = Math.min(l[1].spin, 0.03); }; })()`); // prettier-ignore
    for (let i = 0; i < 60 && !(await page.eval('!!rip.screen?.now?.card')); i++) await page.run(0.5, 'tired()');
    log(name, 'over:', await page.eval('!!rip.screen?.now?.card'), await page.eval('(rip.screen?.now?.card?.root.innerText || "").replace(/\\s+/g, " ").slice(0, 160)')); // prettier-ignore
    await page.run(1);
    await page.key('Escape');
  };
  await page.eval(`void rip.screen?.folk.battle('mexico-1')`);
  await fight('link-3-battle');
  await until(`rip.name === 'roam' && !!rip.screen?.town?.state`);
  await page.run(0.8);
  await say('back');
  log('beaten:', await page.eval(`JSON.stringify(rip.save.data.tour.cities.mexico)`));
  // two more, on paper
  await page.eval(`Object.assign(rip.save.data.tour.cities.mexico.beat, { 'mexico-2': 1, 'mexico-3': 1 }), 0`);
  await page.play('roam', { at: 'mexico', result: { me: 0, won: true, winner: 0, seats: [{ person: 'p08' }, { person: 'mexico-3' }] } }); // prettier-ignore
  await until('!!rip.screen?.town?.state?.hero');
  await page.run(1);
  await shot('link-4-hero');
  await until('rip.screen?.town.state.hero.walk.s.there', 40);
  log('hero:', await page.eval(`(() => { const { who, s } = rip.screen?.town.state.hero; return who.name + ' at ' + s.x.toFixed(1) + ' ' + s.z.toFixed(1); })()`)); // prettier-ignore
  await page.eval('void rip.screen?.town.state.hero.touch.act()');
  await fight('link-5-hero-battle');
  if (await until(`rip.name === 'tour' && !!document.querySelector('.tnews')`))
    await wait(900), await shot('link-6-stamp');
  await say('stamp');
  await page.eval(`document.querySelector('.tnews button')?.click()`);
  await until(`rip.name === 'roam' && !!rip.screen?.town?.state`);
  await page.eval(`rip.place.touch.find((t) => t.id === 'tour-hide')?.act()`);
  await page.run(0.6);
  await wait(400);
  await shot('link-7-found');
  await say('found');
  await page.play('tour', { stand: 'mexico' });
  await wait(300);
  log('stand:', await page.eval(`document.querySelector('.tshelf').innerText.replace(/\\s+/g, ' ')`), 'err:', await page.eval('String(rip.err || "none")')); // prettier-ignore
  await shot('link-8-stand');
  await page.play('tour', { page: 'creatures' });
  await wait(500);
  await shot('link-9-creatures');
};
