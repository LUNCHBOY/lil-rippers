import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  await page.eval(() => {
    L.clear();
    L.W.SAMPLES.forEach((r, i) => {
      const m = L.put(new L.M.RipperMesh(rip.R, r), (i - 1) * 0.37, 0, 0);
      m.pose({ angle: 0.35, spin: 0 });
    });
    L.cam([0, 0.75, 1.25], [0, 0.06, 0], 34);
  });
  await page.run(0.4);
  await shot('first');
};
