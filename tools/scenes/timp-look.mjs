// The mountain from where one walks. AT='[[x, y, z, yaw, pitch], ..]' -> t0.jpg ..  CITY: another place, NAMES: names of the pictures. Says how long the
// place took, what it draws, and at which step it went wrong
export default async ({ page, shot, log, wait }) => {
  const id = process.env.CITY || 'timp',
    any = JSON.parse(process.env.AT || '[]'),
    names = (process.env.NAMES || '').split(',');
  await page.play();
  await page.eval(() => {
    document.querySelector('#c').addEventListener('webglcontextlost', () => console.error('the graphics card gave up'));
  });
  const t = Date.now();
  await page.eval(async (id) => {
    const { STANDS } = await import('/js/rip/tour/cities.js');
    STANDS.add(id);
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    void rip.go('roam', { at: id });
  }, id);
  for (let i = 0; i < 200 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05), await wait(20);
  log('somebody stands there after', Date.now() - t, 'ms');
  const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
  for (let i = 0; i < 400 && (await covered()); i++) await page.run(0.1), await wait(100);
  log('to be seen after', Date.now() - t, 'ms');
  await page.run(+process.env.WAIT || 2);
  for (const [i, p] of any.entries()) {
    await page.eval((p) => {
      const { body, view } = rip.screen;
      body.put(p[0], p[1], p[2], p[3]);
      view.yaw = p[3];
      if (p[4] !== undefined) view.pitch = p[4];
      view.snap();
    }, p);
    await page.run(0.7);
    await shot(names[i] || 't' + i);
    log(JSON.stringify(await page.eval(() => { const r = rip.R?.r || rip.app?.R?.r; return r ? { draws: r.info.render.calls, triangles: r.info.render.triangles } : Object.keys(rip).slice(0, 40); }))); // prettier-ignore
  }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
