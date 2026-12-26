// node tools/look.mjs tools/scenes/malibu-coast.mjs --out previews/malibu-coast
import assert from 'node:assert/strict';
export default async ({ page, shot, wait }) => {
  await page.play();
  await page.until('window.rip?.ready');
  await page.eval(async () => {
    rip.hold = true;
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Tomo' });
    (await import('/js/rip/tour/cities.js')).test('malibu');
    await rip.go('roam', { at: 'malibu' });
    rip.screen?.leave?.();
    rip.screen = null;
    rip.ui.replaceChildren();
  });
  await wait(800);
  await page.run(0.75);
  for (const [name, at, to, fov] of [
    ['arrival', [13.2, 3.45, 24.6], [11.6, 2.8, 14], 59],
    ['main', [12.85, 3.55, 17.18], [10.04, 3.95, 13.25], 55],
    ['highway', [9.9, 3.9, 21.4], [8.55, 4.2, 31], 53],
    ['tower', [1.9, 1.75, -9.75], [-7.15, 2.24, -9.1], 46],
    ['westward', [3.3, 4.7, -13.6], [-37, 6.3, -65.2], 32],
    ['bluff', [-16.3, 5.04, -4.7], [-18.74, 4.27, -8.61], 64],
    ['trail', [-12.2, 1.74, 6], [-16.2, 1.35, 11.2], 49],
    ['creek', [23.77, 2.62, -5.82], [23.82, 1.35, -0.77], 62],
    ['lagoon', [20, 6.6, 8.7], [26.45, 0.25, 1], 62],
  ]) {
    await page.eval(
      ({ at, to, fov }) => {
        rip.R.setLens(fov, 0);
        rip.cam.position.set(...at);
        rip.cam.lookAt(...to);
        rip.focus.position.set(to[0], 0, to[2]);
      },
      { at, to, fov },
    );
    await page.run(0.05);
    await shot(name);
  }
  assert.deepEqual(page.errors, []);
};
