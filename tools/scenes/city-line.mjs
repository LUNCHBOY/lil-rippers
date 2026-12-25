// Somebody runs a line of kit/line.js, filmed over the shoulder.  AT=alley LINE='over the noodles'  EVERY=0.6 seconds between two pictures
export default async ({ page, shot, wait, log }) => {
  const at = process.env.AT || 'alley',
    every = +process.env.EVERY || 0.6;
  await page.play();
  await page.eval(async (at) => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    void rip.go('roam', { at });
  }, at);
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  await wait(1500);
  await page.run(3);
  for (const name of (process.env.LINE || 'over the noodles').split(',')) {
    await page.eval(async (at, name) => {
      const { Runner } = await import('/js/rip/cities/kit/line.js'),
        { LINES } = await import(at === 'alley' ? '/js/rip/alley/lines.js' : `/js/rip/cities/${at}/lines.js`),
        l = LINES[name], s = rip.screen, r = (window.run = new Runner(l)), [x, z, y = 0] = l.from,
        yaw = Math.atan2(l.go[0][0] - x, l.go[0][1] - z);
      s.body.put(x, y, z, yaw);
      s.view.yaw = yaw;
      s.view.snap();
      s.steer = (dt) => {
        if (r.done) return { b: 0, mx: 0, mz: 0 };
        const o = r.next(s.body.p, dt);
        // the eye turns as a hand turns it, the feet already go where they want to
        const d = Math.atan2(Math.sin(o.yaw - s.view.yaw), Math.cos(o.yaw - s.view.yaw));
        s.view.yaw += d * (1 - Math.exp(-dt * 7));
        const e = s.view.yaw - o.yaw;
        return { b: o.b, mx: Math.sin(e), mz: Math.cos(e) };
      };
    }, at, name); // prettier-ignore
    const n = name.split(' ').pop();
    for (let i = 0; i < 34; i++) {
      await page.run(every);
      await shot(`${n}-${String(i).padStart(2, '0')}`);
      if (await page.eval(() => run.done)) break;
    }
    log(name, '·', await page.eval(() => `${run.done ? 'all the way' : 'stopped before point ' + run.i} at ${rip.screen.me.x.toFixed(1)}, ${rip.screen.me.z.toFixed(1)}`)); // prettier-ignore
    await page.eval(() => (rip.screen.steer = null));
  }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
