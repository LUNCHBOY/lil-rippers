// node tools/look.mjs tools/scenes/mexico-market.mjs --out previews/rounds/market
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'mexico' });
  });
  await page.run(0.55);
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      { LINES } = await import('/js/rip/cities/mexico/lines.js'),
      route = new Runner(LINES['through the market to the mural tile']),
      s = rip.screen;
    s.body.put(-8.6, 0, 0, -Math.PI / 2);
    s.view.yaw = -Math.PI / 2;
    s.view.snap();
    window.marketRun = async (stop) => {
      for (let i = 0; i < 720 && route.i < stop && !route.done; i++) {
        const h = route.next(s.body.p, 1 / 60);
        s.view.yaw = h.yaw;
        rip.step(1 / 60);
        if (i % 30 === 29) await new Promise((resolve) => setTimeout(resolve));
      }
      return [route.i, route.done, rip.place.secrets.store.bits('mexico.tiles')];
    };
  });
  await page.run(0.35);
  await page.key('KeyW');
  await page.key('ShiftLeft');
  let result;
  for (const [n, label] of [[1, 'arch'], [2, 'market'], [4, 'aisle'], [7, 'terrace'], [8, 'tile'], [16, 'return']]) {
    result = await page.eval((i) => marketRun(i), n);
    log(label, result);
    await shot(label);
  }
  await page.key('KeyW', false);
  await page.key('ShiftLeft', false);
  if (!result[1] || !(result[2] & 4)) throw new Error('Market route did not collect the tile and return');
};
