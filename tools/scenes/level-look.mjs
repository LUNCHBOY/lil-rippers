// Any spot of any place, as an eye there sees it: for what tools/level.mjs finds. Nobody about.
//   PLACE=alley AT='[[x,y,z, lookx,looky,lookz, fov, "name"], ..]'
//   TWICE=1  every spot a second time from 4 cm further to the side, as -b: what flickers has changed
export default async ({ page, shot, log }) => {
  const id = process.env.PLACE || 'alley',
    AT = JSON.parse(process.env.AT || '[]');
  await page.play();
  await page.eval(async (id) => {
    if (id !== 'home') await rip.visit(id);
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: id }); // no screen: nobody else moves the camera
    console.warn = w;
    rip.ui.replaceChildren();
  }, id);
  const from = ([x, y, z, a, b, c, fov = 66], off = 0) =>
    page.eval(
      (x, y, z, a, b, c, fov, off) => {
        const l = Math.hypot(a - x, c - z) || 1, X = x + ((c - z) / l) * off, Z = z - ((a - x) / l) * off; // prettier-ignore
        rip.R.setLens(fov, 0);
        rip.cam.position.set(X, y, Z);
        rip.cam.lookAt(a, b, c);
        rip.focus.position.set(x + (a - x) * 0.5, Math.min(y, b) - 1, z + (c - z) * 0.5);
      },
      x, y, z, a, b, c, fov, off,
    ); // prettier-ignore
  let n = 0;
  for (const v of AT) {
    const name = v[7] || String(++n).padStart(2, '0');
    await from(v);
    await page.run(0.1);
    await shot(`${id}-${name}`);
    if (process.env.TWICE) {
      await from(v, 0.04);
      await page.run(0.02);
      await shot(`${id}-${name}-b`);
    }
  }
  log(AT.length, 'spots');
};
