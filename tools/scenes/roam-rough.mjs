// A first look: somebody runs through a place. AT=home|alley WHO=p04
export default async ({ page, shot, log }) => {
  await page.play();
  const at = process.env.AT || 'home',
    who = process.env.WHO || 'p04';
  await page.eval(
    async (at, who) => {
      const S = rip.save;
      if (!S.data.rippers.length) S.first(who, { core: 'cat', name: 'Biscuit' });
      S.data.who = who;
      await rip.go('roam', { at });
    },
    at,
    who,
  );
  await page.run(1);
  log(JSON.stringify(await page.eval(() => ({ me: rip.screen.me, err: rip.err, near: rip.screen.near?.id }))));
  await shot(`rough-${at}-0`);
  await page.key('KeyW');
  for (const i of [1, 2, 3]) {
    await page.run(0.35);
    await shot(`rough-${at}-${i}`);
  }
  await page.key('KeyD');
  await page.run(0.4);
  await page.key('Space');
  await page.run(0.25);
  await shot(`rough-${at}-4`);
  await page.key('Space', false);
  await page.key('KeyW', false);
  await page.key('KeyD', false);
  await page.run(0.8);
  await shot(`rough-${at}-5`);
  log(JSON.stringify(await page.eval(() => ({ me: rip.screen.me, err: rip.err, info: rip.R.r.info.render }))));
};
