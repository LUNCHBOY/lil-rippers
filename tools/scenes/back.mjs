// Somebody runs, seen through a long lens from behind. WHO=p07 AT=alley FOV=18 UP=aim height
export default async ({ page, log, shot }) => {
  const WHO = (process.env.WHO || 'p07').split(','), AT = process.env.AT || 'alley', FOV = +(process.env.FOV || 17), N = +(process.env.N || 6);
  await page.play('empty');
  for (const w of WHO) {
    await page.eval(async ([w, AT, FOV, UP]) => {
      if (!rip.save.data.rippers.length) rip.save.first(w, { core: 'cat', name: 'Biscuit' });
      rip.save.data.who = w; await rip.go('roam', { at: AT });
      if (!window.lensed) { window.lensed = 1; const R = rip.R, was = R.render.bind(R); R.render = (dt, b) => { const m = rip.screen?.me; if (m && window.FOV) { R.lens.fov = window.FOV; R.lens.fish = 0; const c = R.cam; c.lookAt(m.x, m.y + window.UP, m.z); c.updateMatrixWorld(); } was(dt, b); }; }
      window.FOV = 0; window.UP = +UP;
    }, [w, AT, FOV, process.env.UP || '0.95']);
    await page.run(2);
    await page.eval((f) => { window.FOV = f; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true })); }, FOV);
    for (let i = 0; i < N; i++) { await page.run(i ? 0.12 : 0.6); await shot(w + '-' + i); }
    await page.eval(() => dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true })));
  }
  log(JSON.stringify(page.errors.slice(0, 2)));
};
