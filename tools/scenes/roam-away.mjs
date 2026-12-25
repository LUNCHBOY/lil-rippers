// A place that is neither the alley nor the home: AT=mexico. Run a little, open the menu, go to the box from there, and be back where you were
export default async ({ page, shot, log }) => {
  const at = process.env.AT || 'mexico',
    ms = Date.now();
  await page.play();
  await page.eval(async (at) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    const m = await import('/js/rip/screens.js');
    m.SCREENS.hub = './roam/roam.js';
    delete m.AT.hub;
    await rip.go('hub', { at });
  }, at);
  const me = () => page.eval(() => { const m = rip.screen?.me; return { name: rip.name, at: rip.place?.name, me: m && [m.x, m.y, m.z].map((v) => +v.toFixed(2)), doors: Object.keys(rip.place?.doors || {}), folk: rip.screen?.folk?.people.length, sheet: rip.ui.textContent.slice(0, 90) }; }); // prettier-ignore
  await page.run(2);
  log('there', Date.now() - ms, 'ms', JSON.stringify(await me()));
  await shot('away-0');
  await page.key('KeyW');
  await page.run(1.2);
  await page.key('KeyW', false);
  await page.run(0.6);
  const a = await me();
  await shot('away-1');
  await page.eval(() => rip.go('box'));
  await page.run(0.5);
  log('box', JSON.stringify(await me()));
  await page.eval(() => rip.go('hub', { door: 'box' }));
  await page.run(1);
  const b = await me();
  log(
    'back',
    JSON.stringify(b),
    a.me && b.me ? Math.hypot(a.me[0] - b.me[0], a.me[2] - b.me[2]).toFixed(2) + ' m off' : '',
  );
  await shot('away-2');
};
