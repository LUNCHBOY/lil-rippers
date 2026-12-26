// The three secrets of the house in the real page: the marbles are walked to, the cabinet climbed, the moon touched.
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'home', door: 'alley' });
  });
  await page.run(0.5);
  const state = () => page.eval(() => JSON.stringify({ finds: rip.save?.data?.finds, bits: rip.save?.data?.bits, bests: rip.save?.data?.bests })); // prettier-ignore
  const put = (...a) => page.eval((...a) => rip.screen.body.put(...a), ...a);
  log('before', await state());
  await put(-3.95, 0, 5.75, Math.PI);
  await page.run(0.2);
  await shot('6-marble');
  await put(-3.95, 0, 5.3, Math.PI);
  await page.run(0.25);
  await shot('7-hop');
  await page.run(1.5);
  log('one marble', await state());
  await shot('8-gone');
  await put(5.42, 4.5, 5.46, 0.9);
  await page.run(1);
  await shot('9-high');
  log('up there', await state());
  await put(-3.4, 0, 15.0, -2.4);
  await page.run(0.5);
  log('moon', await page.eval(() => { const m = rip.place.touch.find((t) => t.id === 'home.nook'); m?.act(); return !!m; })); // prettier-ignore
  await page.run(1.5);
  await shot('10-moon');
  log('all', await state());
};
