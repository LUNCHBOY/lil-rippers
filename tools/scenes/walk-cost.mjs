// What it costs to work out where everything is, in real pictures (the game goes on): all of it, and each thing in the scene.   PLACES=orem,cincinnati
export default async ({ page, log, wait }) => {
  await page.until('window.rip?.ready', 60000);
  await page.play();
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); });
  for (const id of (process.env.PLACES || 'cincinnati').split(',')) {
    await page.eval((id) => void rip.go('roam', { at: id }), id);
    for (let i = 0; i < 400 && !(await page.eval((id) => !!rip.screen?.me && rip.place?.group.visible, id)); i++) await page.run(0.05), await wait(30);
    await page.run(1.5);
    const r = await page.eval(() => {
      const S = rip.R.scene, P = Object.getPrototypeOf(S).updateMatrixWorld, T = new Map(), all = [], step = [];
      for (const c of S.children) { const own = Object.hasOwn(c, 'updateMatrixWorld') && c.updateMatrixWorld, f = c.updateMatrixWorld, l = []; T.set(c, [l, own]); c.updateMatrixWorld = function (q) { const t = performance.now(); f.call(this, q); l.push(performance.now() - t); }; }
      S.updateMatrixWorld = function (q) { const t = performance.now(); P.call(this, q); all.push(performance.now() - t); };
      for (let i = 0; i < 240; i++) { const t = performance.now(); rip.step(1 / 60); step.push(performance.now() - t); }
      delete S.updateMatrixWorld; for (const [c, [, own]] of T) own ? (c.updateMatrixWorld = own) : delete c.updateMatrixWorld;
      const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0;
      return [mid(step), mid(all), [...T].map(([c, [l]]) => [(c.name || c.type) + (c.visible ? '' : ' (hidden)'), mid(l)]).filter((q) => q[1] > 0.03).map((q) => q[0] + ' ' + q[1].toFixed(2)).join(', ')];
    });
    log(id.padEnd(11), 'a picture', r[0].toFixed(1), 'ms, of it places', r[1].toFixed(2), '|', r[2]);
  }
};
