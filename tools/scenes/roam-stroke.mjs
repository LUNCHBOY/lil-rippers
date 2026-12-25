// The stroke between two places with your Lil Ripper on it: before its pictures are there (it rocks) and with them (it turns)
export default async ({ page, shot, log, wait }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'home' });
  });
  await page.run(1.2);
  await page.eval(async () => {
    window.wipe = (await import('/js/rip/roam/wipe.js')).wipe;
    window.T = (await import('/js/rip/roam/mine.js')).Turning.of(rip, rip.save.active());
    wipe.cover('#ffd56b');
  });
  await wait(300);
  await shot('stroke-0-plain');
  await wait(1100);
  await shot('stroke-1-rocks');
  const ms = await page.eval(() => {
    wipe.gone();
    const l = [];
    for (let t = performance.now(); T.more(); t = performance.now()) l.push(Math.round(performance.now() - t));
    wipe.cover('#f2552c');
    return l;
  });
  log('milliseconds for each picture', ms.join(' '));
  await wait(1100);
  for (let i = 0; i < 4; i++) await shot(`stroke-${2 + i}-turns`), await wait(130);
  await page.eval(() => wipe.open(rip));
  await page.run(0.12);
  await shot('stroke-6-off');
  await page.run(0.6);
  log('gone again:', await page.eval('!document.querySelector(".roam-wipe")'));
};
