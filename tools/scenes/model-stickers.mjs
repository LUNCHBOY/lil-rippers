// Where the sticker sits on each crown, in plain paint
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  await page.eval(() => {
    L.clear();
    L.W.IDS.crown.forEach((crown, i) => {
      const paint = { a: '#fff1d6', b: '#8fd0ee', c: '#f2552c', pattern: 'plain', sticker: L.W.STICKERS[1 + (i % 8)] },
        r = { ...L.W.blank(), crown, core: L.W.IDS.core[i], weight: 'washer', tip: 'marble', paint },
        m = L.put(new L.M.RipperMesh(rip.R, r), ((i % 4) - 1.5) * 0.35, 0, Math.floor(i / 4) * 0.36);
      m.pose({ angle: 0, spin: 0 });
    });
    L.cam([0, 1.75, 1.9], [0, 0.05, 0.18], 23);
  });
  await page.run(0.1);
  await shot('stickers');
};
