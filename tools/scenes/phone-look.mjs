// A finger turns the view on a telephone: does the browser take it away? HOLD: swipes up, down and sideways on the right half, and a pinch
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.until('window.rip?.ready', 90000);
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    save().first('p02', { ...SAMPLES[0] });
    window.took = { cancel: 0, move: 0, scroll: 0 };
    addEventListener('pointercancel', () => took.cancel++, true);
    addEventListener('pointermove', () => took.move++, true);
    addEventListener('scroll', () => took.scroll++, true);
    await rip.go('hub');
  });
  await wait(2500);
  const touch = (type, ...p) => page.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  for (const [name, x, y, dx, dy] of [['down', 600, 80, 0, 220], ['up', 600, 320, 0, -220], ['left', 780, 200, -260, 0], ['right', 520, 200, 260, 0]]) {
    await page.eval('Object.assign(took, { cancel: 0, move: 0, scroll: 0 }), 0');
    await touch('touchStart', [x, y]);
    for (let i = 1; i <= 20; i++) await touch('touchMove', [x + (dx * i) / 20, y + (dy * i) / 20]), await wait(16);
    await touch('touchEnd');
    log(name, await page.eval('JSON.stringify(took)'));
  }
  await page.eval('Object.assign(took, { cancel: 0 }), 0');
  await touch('touchStart', [560, 200], [640, 200]);
  for (let i = 1; i <= 12; i++) await touch('touchMove', [560 - i * 8, 200], [640 + i * 8, 200]), await wait(16);
  await touch('touchEnd');
  log('pinch: zoom', await page.eval('visualViewport.scale'), 'taken away', await page.eval('took.cancel'));
  await shot('phone-look');
};
