// Check the instructions and a round in progress, with a key or a thumb.
// TOUCH=1 node tools/look.mjs tools/scenes/precision.mjs --size 844x390 --out previews/rounds/precision
export default async ({ page, shot, log, size: [width, height] }) => {
  const games = {
      home: 0.91, alley: 0.22, mexico: 0.41, orem: 0.48, seattle: 1.1, marseille: 1.46,
      anatolia: 1.8, leshan: 1.2, malibu: 1.3, cuando: 1.5, met: 1.3,
    },
    touch = !!process.env.TOUCH;
  if (touch) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await page.play();
  await page.eval(() => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
  });
  for (const at of (process.env.ONLY || Object.keys(games).join(',')).split(',')) {
    await page.eval(async (at) => { await rip.go('roam', { at }); }, at);
    await page.run(0.56);
    await page.eval((touch) => {
      const game = rip.place.secrets.list.find((q) => q.name === 'game'),
        [x, y, z] = game.o.at;
      rip.screen.body.put(x, rip.phys.ground(x, y + 0.55, z, 0, 'crew'), z, Math.PI);
      if (touch) rip.screen.parts.hands.device = 'touch';
    }, touch);
    await page.run(0.42);
    await page.eval(() => rip.place.secrets.list.find((q) => q.name === 'game').begin());
    await page.run(1);
    await shot(at + '-ready');
    if (touch) {
      const p = await page.eval(() => {
        const r = document.querySelector('.hint').getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
    } else await page.key('KeyE');
    await page.run(games[at]);
    const [held, text] = await page.eval(() => [rip.screen.parts.hands.act.held, document.querySelector('.round')?.innerText]);
    log(at, held, text);
    if (!held || !text) throw new Error(at + ' did not show the goal or receive the press');
    await shot(at + '-hold');
    if (touch) await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.key('KeyE', false);
    await page.run(1.2);
    await shot(at + '-release');
    await page.key('KeyQ');
    await page.key('KeyQ', false);
    await page.run(0.1);
    if (await page.eval(() => !!rip.screen.parts.hold || !!document.querySelector('.round'))) throw new Error(at + ' did not let go');
  }
};
