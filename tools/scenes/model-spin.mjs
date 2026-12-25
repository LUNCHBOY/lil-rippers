// Speed: rows are 0, 10, 40 and 100 % spin, columns six pictures in a row, 1/60 s apart
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  for (const k of (process.env.WHO || '0,1').split(',')) {
    await page.eval(async (k) => {
      L.clear();
      const cv = document.createElement('canvas');
      cv.width = 1280;
      cv.height = 720;
      cv.style.cssText = 'position:fixed;left:0;top:0;width:100%';
      const x = cv.getContext('2d'),
        IDS = L.W.IDS,
        who = [
          ...L.W.SAMPLES,
          {
            ...L.W.blank(),
            crown: 'saw',
            core: 'chili',
            paint: { a: '#ffd56b', b: '#f2552c', c: '#1e1b45', pattern: 'rays', sticker: 'flame' },
          },
          {
            ...L.W.blank(),
            crown: 'hook',
            core: 'octopus',
            paint: { a: '#8fe3cf', b: '#e8447a', c: '#ffd56b', pattern: 'plain', sticker: 'none' },
          },
          {
            ...L.W.blank(),
            crown: 'bramble',
            core: 'moth',
            paint: { a: '#2f8a63', b: '#1e1b45', c: '#e8447a', pattern: 'plain', sticker: 'none' },
          },
        ],
        m = L.put(new L.M.RipperMesh(rip.R, who[k]), 0, 0, 0);
      void IDS;
      L.cam([0, 0.62, 0.8], [0, 0.065, 0], 26);
      let a = 0;
      for (const [row, s] of [0, 0.1, 0.4, 1].entries()) {
        for (let i = 0; i < 40; i++) {
          m.pose({ angle: (a += s * 1.3), spin: s, tiltX: 0.08 * s, tiltZ: 0 });
          rip.step(1 / 60);
        }
        for (let i = 0; i < 6; i++) {
          m.pose({ angle: (a += s * 1.3), spin: s, tiltX: 0.08 * s, tiltZ: 0 });
          rip.step(1 / 60);
          const d = rip.R.r.domElement,
            h = d.height;
          x.drawImage(d, (d.width - h * 1.18) / 2, 0, h * 1.18, h, i * 213, row * 180, 212, 180);
        }
        await new Promise((r) => setTimeout(r));
      }
      rip.ui.replaceChildren(cv);
    }, +k);
    await shot('spin' + k);
  }
};
