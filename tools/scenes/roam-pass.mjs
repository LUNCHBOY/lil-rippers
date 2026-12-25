// Somebody walks through between you and the camera: they turn see-through, and are all there again afterwards
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p07', { core: 'cat', name: 'Biscuit' });
    S.data.who = 'p07';
    await rip.go('roam', { at: 'alley' });
  });
  // folk arrive one after the other
  for (let i = 0; i < 60 && !(await page.eval(() => !!rip.screen.folk?.of('p02'))); i++) await page.run(0.25);
  await page.eval(() => {
    const { folk, body, view } = rip.screen;
    body.put(0.2, 0, 15, Math.PI);
    view.yaw = Math.PI;
    view.snap();
    window.one = folk.of('p02');
    // held by the hand, after folk has had its say
    window.at = 25;
    const was = folk.update.bind(folk);
    folk.update = (dt, me) => {
      was(dt, me);
      Object.assign(one.s, { x: 0.25, y: 0, z: at, yaw: Math.PI, vx: 0, vz: 0 });
      one.fresh = true;
      one.due = true;
      one.update(dt, one.s, rip.cam);
    };
  });
  await page.run(0.5);
  for (const [i, z] of [18.2, 17.2, 16.6, 16, 14, 13].entries()) {
    await page.run(0.3, `at = ${z}`);
    await shot(`pass-${i}`);
    log(z, await page.eval(() => +(one.gone || 0).toFixed(2)));
  }
  await page.eval(() => rip.go('shop'));
  await page.run(0.5);
  log('left', await page.eval(() => rip.name));
};
