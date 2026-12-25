// All parts in the room's light. node tools/look.mjs tools/scenes/model-parts.mjs --out previews/model
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  const row = async (slot, n, dx, dz, cam, at, fov) => {
    await page.eval(
      (slot, n, dx, dz, cam, at, fov) => {
        L.clear();
        L.W.IDS[slot].forEach((id, i) => {
          const g = L.M.part(rip.R, slot, id),
            h = g.children[0].geometry.boundingBox;
          L.put(g, ((i % n) - (n - 1) / 2) * dx, (h.max.y - h.min.y) / 2 + 0.002, Math.floor(i / n) * dz);
        });
        L.cam(cam, at, fov);
      },
      slot, n, dx, dz, cam, at, fov,
    ); // prettier-ignore
    await page.run(0.1);
    await shot('part-' + slot);
  };
  const only = process.env.ONLY || 'crown,core,weight,tip';
  if (only.includes('crown')) await row('crown', 4, 0.33, 0.36, [0, 1.6, 1.75], [0, 0, 0.18], 21);
  if (only.includes('core')) await row('core', 4, 0.175, 0.19, [0, 0.62, 1.05], [0, 0.035, 0.09], 20);
  if (only.includes('weight')) await row('weight', 3, 0.3, 0.29, [0, 1.3, 1.45], [0, 0, 0.13], 19);
  if (only.includes('tip')) await row('tip', 7, 0.105, 0.1, [0, 0.12, 0.8], [0, 0.02, 0], 29);
};
