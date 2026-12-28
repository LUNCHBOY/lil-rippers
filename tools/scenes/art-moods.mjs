// Moods, large enough to judge: every ripper in the toy laughing and hurt (its shut eyes), twelve to a sheet. WHO=cat,crab   MOODS=happy,hurt   Use --size 1920x1080
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  const moods = (process.env.MOODS || 'happy,hurt').split(',');
  await page.play('none');
  await setup(page);
  const all = process.env.WHO ? process.env.WHO.split(',') : await page.eval(() => L.CORES),
    per = Math.floor(24 / moods.length);
  for (let p = 0; p * per < all.length; p++) {
    await page.eval(
      async (ids, moods) => {
        const cv = document.createElement('canvas'),
          x = cv.getContext('2d');
        cv.width = 1920;
        cv.height = 1080;
        cv.style.cssText = 'position:fixed;left:0;top:0;width:100%';
        x.font = '18px sans-serif';
        let i = 0;
        for (const core of ids) {
          for (const mood of moods) {
            L.clear();
            const s = L.W.SAMPLES[0],
              m = L.put(new L.M.RipperMesh(rip.R, { ...s, core }), 0, 0, 0);
            m.facing = 0.25;
            L.cam([0.1, 0.34, 0.56], [0, 0.17, 0], 27);
            for (let k = 0; k < 10; k++) m.pose({ angle: 0, spin: 0 }), m.mood(mood), rip.step(1 / 30);
            const d = rip.R.r.domElement,
              W = (d.height * 320) / 270,
              u = (i % 6) * 320,
              v = Math.floor(i / 6) * 270;
            x.drawImage(d, (d.width - W) / 2, 0, W, d.height, u, v, 318, 268);
            x.fillStyle = '#fff';
            x.fillText(core, u + 8, v + 22);
            i++;
          }
          await new Promise((ok) => setTimeout(ok));
        }
        rip.ui.replaceChildren(cv);
      },
      all.slice(p * per, p * per + per),
      moods,
    );
    await shot('moods-' + (p + 1));
  }
};
