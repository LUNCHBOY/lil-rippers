// Up to one of the cast, talk, off to the battle, out of it, and back to where you stood. WHO=p09
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async (who) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first(who, { core: 'cat', name: 'Biscuit' });
    S.data.who = who;
    await rip.go('roam', { at: 'alley' });
  }, process.env.WHO || 'p09'); // prettier-ignore
  await page.run(2.5);
  const tap = async (k) => {
      await page.key(k);
      await page.key(k, false);
    },
    now = async (t) => log(t, JSON.stringify(await page.eval(() => { const m = rip.screen?.me, n = rip.screen?.near; return { name: rip.name, at: rip.place?.name, me: m && [m.x, m.y, m.z, m.yaw].map((v) => +v.toFixed(2)), near: n && [n.kind, n.id, n.act, n.words], people: rip.screen?.folk?.people.length }; }))); // prettier-ignore
  await now('start');
  await page.eval(() => {
    const { folk, body, view } = rip.screen;
    // the first of the cast who is really the nearest from in front of them
    for (const p of folk.people) {
      if (p.id[0] !== 'p' || Math.abs(p.s.y || 0) > 0.3 || p.s.vx || p.s.vz) continue;
      const a = p.s.yaw || 0,
        at = { x: p.s.x + Math.sin(a) * 1.3, y: 0, z: p.s.z + Math.cos(a) * 1.3, yaw: a + Math.PI };
      if (folk.near(at)?.who !== p.id || rip.phys.ground(at.x, 1.5, at.z, 0, 'crew') > 0.1) continue;
      body.put(at.x, 0, at.z, at.yaw);
      view.yaw = at.yaw;
      view.snap();
      return;
    }
  });
  await page.run(0.4);
  await now('there');
  await shot('talk-0');
  await tap('KeyE');
  await page.run(0.6);
  await now('talking');
  await shot('talk-1');
  await tap('KeyE');
  for (let i = 0; i < 15; i++) await page.run(0.1);
  await now('battle');
  await shot('talk-2');
  await tap('Escape');
  await page.run(0.3);
  await shot('talk-3');
  log('buttons', JSON.stringify(await page.eval(() => [...rip.ui.querySelectorAll('button')].map((b) => b.textContent.trim())))); // prettier-ignore
  await page.eval(() => [...rip.ui.querySelectorAll('button')].find((b) => /leave|quit|out|stop/i.test(b.textContent))?.click()); // prettier-ignore
  for (let i = 0; i < 25; i++) await page.run(0.1);
  await now('back');
  await shot('talk-4');
};
