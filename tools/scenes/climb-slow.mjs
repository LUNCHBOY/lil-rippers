// The first climb of somebody on a slow computer: 30 pictures a second (page.run always makes 60, and that hid it once). Are they still there?
//   node tools/look.mjs tools/scenes/climb-slow.mjs --out previews/climb
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    S.data.settings.learned = { 'roam run': 9, 'roam look': 9, 'roam jump': 9, 'roam sprint': 9, 'roam ripper': 9 };
    await rip.go('roam', { at: 'alley' });
  });
  await page.run(1);
  await page.eval(() => {
    const s = rip.screen;
    s.body.put(-1.2, 0, 10.2, -Math.PI / 2);
    s.view.yaw = -Math.PI / 2;
    s.view.snap();
  });
  await page.run(0.2);
  const step = (n) => page.eval((n) => { for (let i = 0; i < n; i++) rip.step(1 / 30); return [rip.screen.me.move, +rip.screen.me.y.toFixed(2), [...rip.screen.body.a.an.rig.wp].flatMap((v) => [...v]).every(Number.isFinite)]; }, n); // prettier-ignore
  await page.key('KeyW', true);
  const seen = [];
  for (let i = 0; i < 8; i++) {
    await page.key('Space', i % 2 === 1);
    seen.push(await step(8));
    if (i % 2) await shot(`slow-${i}`);
  }
  await page.key('KeyW', false);
  await page.key('Space', false);
  await step(60);
  await shot('slow-after');
  log(JSON.stringify(seen));
};
