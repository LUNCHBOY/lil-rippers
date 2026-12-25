// Box and bench in the house: what ui says when it is left puts you in front of them, upstairs, and E leads there again
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    const m = await import('/js/rip/screens.js');
    m.SCREENS.hub = './roam/roam.js';
    delete m.AT.hub;
  });
  for (const id of ['box', 'bench']) {
    await page.eval((door) => rip.go('hub', { door }), id);
    await page.run(1.2);
    const me = () => page.eval((id) => { const m = rip.screen.me, d = rip.place.doors[id]; return { at: rip.place.name, me: [m.x, m.y, m.z, m.yaw].map((v) => +v.toFixed(2)), far: +Math.hypot(m.x - d.x, m.z - d.z).toFixed(2), level: Math.abs(m.y - d.y) < 0.2 }; }, id); // prettier-ignore
    log(id, JSON.stringify(await me()));
    await shot(`things-${id}`);
    // round to it, a step nearer, and use it
    await page.eval((id) => {
      const d = rip.place.doors[id];
      rip.screen.body.put(d.x + Math.sin(d.yaw), d.y, d.z + Math.cos(d.yaw), d.yaw + Math.PI);
      rip.screen.view.yaw = d.yaw + Math.PI;
      rip.screen.view.snap();
    }, id);
    await page.run(0.5);
    log(id, 'hint', await page.eval(() => rip.screen.near?.id || 'none'));
    await shot(`things-${id}-1`);
    await page.key('KeyE');
    await page.key('KeyE', false);
    for (let i = 0; i < 40 && (await page.eval(() => rip.name)) !== id; i++) await page.run(0.1);
    log(id, 'opens', await page.eval(() => rip.name));
  }
};
