// node tools/look.mjs tools/scenes/cincinnati-look.mjs --out previews/cincinnati
const views = [
  ['arrival', 0.3, 14.3, Math.PI],
  ['bowl', -1.5, 4.5, 2.85],
  ['hippos', -10.65, -2.38, -1.93],
  ['deck', 11.5, -6.53, 1.36, 2.91],
  ['shop', -8, 8.33, -1.35],
  ['train', 0.65, -4.3, 0.12],
  ['panda', 6.44, 11.35, 1.34],
  ['dome', -2, -8, 2.83],
];
export default async ({ page, shot, log, wait }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    (await import('/js/rip/tour/cities.js')).test('cincinnati');
    await rip.go('roam', { at: 'cincinnati' });
  });
  await wait(500);
  await page.run(1.5);
  log(await page.eval(() => [rip.place.name, rip.screen.me?.x, document.body.innerText.slice(-170)]));
  for (const [name, x, z, yaw, y = 0] of views) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
    await page.eval(
      (x, z, yaw, y) => {
        const { body, view } = rip.screen;
        body.put(x, y, z, yaw);
        view.yaw = yaw;
        view.snap();
      },
      x,
      z,
      yaw,
      y,
    );
    await page.run(0.65);
    await shot(name);
  }
  log(page.errors);
  if (page.errors.length) throw Error('Zoo console errors');
};
