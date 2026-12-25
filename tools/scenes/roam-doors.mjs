// Through doors and back: out of the home, into the shop, back in front of it, home, the bench, and the pause sheet.
export default async ({ page, shot, log }) => {
  await page.play();
  const go = async (o) => {
      await page.eval((o) => void rip.go('roam', o), o);
      for (let i = 0; i < 40 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
      await page.run(0.9);
    },
    state = async (t) => log(t, JSON.stringify(await page.eval(() => ({ name: rip.name, at: rip.place?.name, me: rip.screen?.me && [rip.screen.me.x, rip.screen.me.z, rip.screen.me.yaw].map((v) => +v.toFixed(2)), near: rip.screen?.near?.id, ui: rip.ui.children.length, wipe: !!document.querySelector('.roam-wipe'), movers: rip.phys?.movers.length, kids: rip.scene.children.length, })))); // prettier-ignore
  await page.eval(async (who) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first(who, { core: 'cat', name: 'Biscuit' });
    const m = await import('/js/rip/screens.js');
    m.SCREENS.hub = './roam/roam.js';
    m.SCREENS.menu = './ui/hub.js';
    m.AT.menu = 'home';
    delete m.AT.hub;
  }, 'p04');
  const walk = async (id, name) => {
    await page.eval((id) => {
      const d = rip.screen.body, D = (rip.place.doors || {})[id] || { x: 2.5, z: 3.85, yaw: Math.PI }; // prettier-ignore
      d.put(D.x + Math.sin(D.yaw) * 1.1, 0, D.z + Math.cos(D.yaw) * 1.1, D.yaw + Math.PI);
      rip.screen.view.yaw = D.yaw + Math.PI;
      rip.screen.view.snap();
    }, id);
    await page.run(0.5);
    await shot(`${name}-0`);
    await state(id);
    await page.key('KeyE');
    await page.key('KeyE', false);
    for (let i = 1; i < 8; i++) {
      await page.run(0.1);
      await shot(`${name}-${i}`);
    }
    for (let i = 0; i < 20; i++) await page.run(0.1);
    await shot(`${name}-8`);
    await state('after');
  };
  await go({ at: 'home' });
  await state('home');
  await walk('alley', 'door-out');
  await walk('shop', 'door-shop');
  await page.eval(() => void rip.go('hub'));
  for (let i = 0; i < 20; i++) await page.run(0.1);
  await shot('door-back');
  await state('back');
  await page.key('Escape');
  await page.key('Escape', false);
  await page.run(0.6);
  await shot('door-pause');
  await state('pause');
  // home, to the bench, and back in front of it
  await go({ at: 'home' });
  await page.eval(() => {
    rip.screen.body.put(-2.4, 0, -0.9, -Math.PI / 2);
    rip.screen.view.yaw = -Math.PI / 2;
    rip.screen.view.snap();
  });
  await page.run(0.4);
  await shot('door-bench-0');
  await page.key('KeyE');
  await page.key('KeyE', false);
  for (let i = 0; i < 25; i++) await page.run(0.1);
  await shot('door-bench-1');
  await state('bench');
  await page.key('Escape');
  await page.key('Escape', false);
  for (let i = 0; i < 15; i++) await page.run(0.1);
  await shot('door-bench-2');
  await state('from bench');
};
