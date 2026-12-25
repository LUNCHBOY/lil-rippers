// Clothes from behind and from the side, in every way of moving, with real keys and the game's own light.
//
//   WHO=p07,p01 AT=malibu node tools/look.mjs tools/scenes/back-ways.mjs --out previews/back/after --size 640x720
//
// One picture each: run-a run-b sprint turn jump stop from behind, side-a side-b from the side while running
export default async ({ page, log, shot }) => {
  const WHO = (process.env.WHO || 'p07').split(','),
    AT = process.env.AT || 'malibu',
    key = (code, on) => page.eval(([c, t]) => dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })), [code, on ? 'keydown' : 'keyup']); // prettier-ignore
  await page.play('empty');
  await page.eval(() => {
    const R = rip.R,
      was = R.render.bind(R);
    window.eye = null; // degrees round the person, 180 behind
    R.render = (dt, b) => {
      const m = rip.screen?.me,
        c = R.cam;
      if (m && window.eye !== null) {
        const a = m.yaw + (window.eye * Math.PI) / 180;
        R.lens.fov = 26;
        R.lens.fish = 0;
        c.position.set(m.x + Math.sin(a) * 3.1, m.y + 1.25, m.z + Math.cos(a) * 3.1);
        c.lookAt(m.x, m.y + 0.86, m.z);
        c.updateMatrixWorld();
      }
      was(dt, b);
    };
  });
  for (const w of WHO) {
    await page.eval(
      async ([w, AT]) => {
        window.eye = null;
        if (!rip.save.data.rippers.length) rip.save.first(w, { core: 'cat', name: 'Biscuit' });
        rip.save.data.who = w;
        if (rip.screen?.me) await rip.go('empty'); // from the start again, not from where the last one stood
        await rip.go('roam', { at: AT });
      },
      [w, AT],
    );
    await page.run(1.5);
    const see = async (eye, name) => {
      await page.eval((e) => { window.eye = e; }, eye); // prettier-ignore
      await page.run(0.02);
      await shot(`${w}-${name}`);
    };
    await key('KeyW', 1);
    await page.run(0.7);
    await see(180, 'run-a');
    await page.run(0.24);
    await see(180, 'run-b');
    await page.run(0.1);
    await see(100, 'side-a');
    await page.run(0.2);
    await see(100, 'side-b');
    await key('ShiftLeft', 1);
    await page.run(0.5);
    await see(180, 'sprint');
    await key('ShiftLeft', 0);
    await key('KeyW', 0);
    await key('KeyS', 1);
    await page.run(0.22);
    await see(180, 'turn');
    await page.run(0.5);
    await key('Space', 1);
    await page.run(0.05);
    await key('Space', 0);
    await page.run(0.2);
    await see(180, 'jump');
    await page.run(0.6);
    await key('KeyS', 0);
    await page.run(0.12);
    await see(180, 'stop');
    await page.run(0.4);
  }
  log(JSON.stringify(page.errors.slice(0, 3)));
};
