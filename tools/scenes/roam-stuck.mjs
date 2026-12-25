// Does the paint between two places always go away? Off to the title while the walk is still getting ready: at once, a little later, and out of a hub that
// nobody has been to since the page was loaded. Then the ways where the stroke has to stay until somebody opens it: through a door.
//   node tools/look.mjs tools/scenes/roam-stuck.mjs --out previews/roam
export default async ({ page, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const begin = async () => {
      await page.goto('/');
      await page.until('!!window.rip?.ready', 150000);
      await page.eval(async () => {
        const { save } = await import('/js/rip/ui/deps.js'),
          { SAMPLES } = await import('/js/rip/words.js');
        if (!save().data.rippers.length) save().first('p02', { ...SAMPLES[0] });
      });
    },
    on = () => page.eval(`!!document.querySelector('.roam-wipe')`),
    /** the longest a stroke may take to go: it opens in 0.4 s and is taken away after four at the latest */
    clear = async (what) => {
      const was = await on(),
        t = Date.now();
      while ((await on()) && Date.now() - t < 6000) await wait(100);
      const name = await page.eval('rip.name');
      log(`${(await on()) ? 'BAD ' : 'ok  '} ${what}: ${name}, the stroke was ${was ? 'there' : 'not there'}, ${(await on()) ? 'and stays' : 'gone after ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'}`); // prettier-ignore
      if (await on()) await page.eval(`document.querySelectorAll('.roam-wipe').forEach((e) => e.remove())`);
    };
  for (const ms of [50, 300, 1000, 2000, 3000]) {
    await begin();
    await page.eval(`void rip.go('hub', { at: 'alley' })`);
    await wait(ms);
    await page.eval(`void rip.go('title')`);
    await clear(`fresh hub, left after ${ms} ms`);
  }
  for (const ms of [50, 400, 1200]) {
    await page.eval(`void rip.go('hub', { at: 'alley' })`);
    await wait(ms);
    await page.eval(`void rip.go('title')`);
    await clear(`hub again, left after ${ms} ms`);
  }
  await page.eval(`void rip.go('hub', { at: 'alley' })`);
  await page.until(`!!rip.screen?.parts && !document.querySelector('.roam-wipe')`, 20000);
  log('ok   the hub is there');
  // into the shop through its door: a stroke has to lie over the change, and go
  await page.eval(() => {
    const [, d] = rip.screen.doors.find(([k]) => k === 'shop');
    rip.screen.body.put(d.x + Math.sin(d.yaw) * 0.6, rip.phys.ground(d.x, 1.5, d.z, 0, 'crew'), d.z + Math.cos(d.yaw) * 0.6, d.yaw + Math.PI);
    rip.screen.view.yaw = d.yaw + Math.PI;
  }); // prettier-ignore
  await wait(500);
  await page.key('KeyE', true);
  await page.key('KeyE', false);
  let seen = false;
  for (let i = 0; i < 60 && (await page.eval('rip.name')) !== 'shop'; i++) (seen ||= await on()), await wait(50);
  log(
    `${seen ? 'ok  ' : 'BAD '} through the door of the shop: the stroke ${seen ? 'covers the change' : 'was never there'}`,
  );
  await clear('in the shop');
};
