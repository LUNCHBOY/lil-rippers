// A phone comes back to the game with another shape and says nothing about it. The picture has to have every point of the screen, and the shape of its canvas.
//   node tools/look.mjs tools/scenes/roam-glass.mjs --out previews/glass --size 844x390        AT=http://… another version of the game
export default async ({ page, log, wait, shot }) => {
  const glass = (width, height, deviceScaleFactor = 3) =>
      page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: true }),
    state = () =>
      page.eval(() => {
        const { R } = rip,
          c = document.querySelector('#c'),
          k = c.width / c.height / (c.clientWidth / c.clientHeight);
        return `page ${innerWidth}x${innerHeight} at ${devicePixelRatio}, picture ${c.width}x${c.height}, painted ${R.rt.width}x${R.rt.height} x${R.rt.samples}: ${Math.round((R.rt.width / innerWidth / devicePixelRatio) * 100)}% as sharp as the screen, stretched ${Math.round(Math.abs(k - 1) * 100)}%`;
      });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `addEventListener('resize', (e) => window.QUIET && e.isTrusted && e.stopImmediatePropagation(), true)`,
  });
  await glass(844, 390);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (process.env.AT) await page.send('Page.navigate', { url: process.env.AT }), await wait(1500);
  else await page.goto('/');
  await page.until('!!window.rip?.ready', 90000);
  log('opened:   ' + (await state()));
  await page.eval('window.QUIET = true, 0');
  await glass(390, 844);
  await wait(1200);
  log('upright:  ' + (await state()));
  await glass(844, 390);
  await wait(1200);
  log('and back: ' + (await state()));
  await shot('back');
  await glass(844, 340);
  await wait(1200);
  log('with bars:' + (await state()));
  await shot('bars');
  log('page errors ' + JSON.stringify(page.errors.slice(0, 4)));
};
