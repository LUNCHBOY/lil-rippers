// node tools/look.mjs tools/scenes/cincinnati-lake.mjs --out previews/cincinnati-lake
import assert from 'node:assert/strict';
export default async ({ page, shot, wait }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    (await import('/js/rip/tour/cities.js')).test('cincinnati');
    await rip.go('roam', { at: 'cincinnati' });
  });
  await wait(500);
  const walk = async (x, z, yaw, pitch) => {
    await page.eval(
      (x, z, yaw, pitch) => {
        const { body, view } = rip.screen;
        body.put(x, 0, z, yaw);
        view.yaw = yaw;
        view.pitch = pitch;
        view.snap();
      },
      x,
      z,
      yaw,
      pitch,
    );
    await page.run(0.72);
  };
  await walk(12.73, 15.85, 2.13, -0.22);
  await shot('walkway');
  await walk(12.95, 12.39, 1.73, -0.33);
  await shot('lake');
  assert.match(await page.eval('document.body.innerText'), /Watch the swans/i);
  await page.key('KeyE');
  await page.run(0.14);
  await page.key('KeyE', false);
  await page.run(0.69);
  await shot('swans');
  await page.run(2.25);
  await shot('birds');
  await page.run(2.05);
  await walk(13.05, 15.39, 2.31, -0.07);
  await page.run(0.72);
  await shot('bridge');
  assert.deepEqual(page.errors, []);
};
