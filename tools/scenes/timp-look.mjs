// The mountain from where one walks. AT='[[x, y, z, yaw, pitch], ..]' NAMES=a,b -> a.jpg, b.jpg.  Says how long the place took and what it draws.
// CITY: another place.
export const arrive = async (page, log, id = 'timp') => {
  await page.play();
  const t = Date.now();
  await page.eval(async (id) => {
    const { STANDS } = await import('/js/rip/tour/cities.js'),
      { READY } = await import('/js/rip/secrets/index.js');
    STANDS.add(id), READY.add(id);
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    // a ticket: without one you are there as a guest, and nothing is written down
    rip.save.data.tour = { v: 1, at: id, cities: { [id]: { been: 1, found: 0, done: 0, beat: {} } } };
    await rip.go('roam', { at: id });
  }, id);
  for (let i = 0; i < 200 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05), await new Promise((r) => setTimeout(r, 20)); // prettier-ignore
  const a = Date.now() - t,
    covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
  for (let i = 0; i < 400 && (await covered()); i++) await page.run(0.1), await new Promise((r) => setTimeout(r, 60));
  log('somebody stands there after', a, 'ms, to be seen after', Date.now() - t, 'ms');
};
export default async ({ page, shot, log }) => {
  const any = JSON.parse(process.env.AT || '[]'),
    names = (process.env.NAMES || '').split(',');
  await arrive(page, log, process.env.CITY);
  await page.run(+process.env.WAIT || 2);
  const count = `(() => { const i = rip.R.r.info; let n = 0; rip.place.group?.traverseVisible?.((o) => (n += o.isMesh ? 1 : 0)); return JSON.stringify({ draws: i.render.calls, triangles: i.render.triangles, meshes: n }); })()`;
  if (process.env.ARRIVE !== '0') await shot('arrive'), log('arrive', await page.eval(count));
  for (const [i, p] of any.entries()) {
    await page.eval((p) => {
      const { body, view } = rip.screen;
      body.put(p[0], p[1], p[2], p[3]);
      view.yaw = p[3];
      view.pitch = p[4] ?? 0;
      view.snap();
    }, p);
    await page.run(0.7);
    await shot(names[i] || 't' + i);
    log(names[i] || i, await page.eval(count));
  }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
