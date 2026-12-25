// All of them celebrating: three pictures of the jump out of the toy, then nine through the loop of 4 s. A row for each
import { setup } from './model-lib.mjs';
// PAGE=2,3 only these four and those (counted from 0)
const pages = (n) => (process.env.PAGE ? process.env.PAGE.split(',').map(Number) : [...Array(Math.ceil(n / 4)).keys()]);
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  for (const half of pages(await page.eval(() => L.CORES.length))) {
    await page.eval(async (half) => {
      const cols = 12,
        w = 200,
        h = 270,
        cv = document.createElement('canvas'),
        x = cv.getContext('2d');
      cv.width = cols * w;
      cv.height = 4 * h;
      cv.style.cssText = 'position:fixed;left:0;top:0;width:100%';
      for (const [row, id] of L.CORES.slice(half * 4, half * 4 + 4).entries()) {
        L.clear();
        const c = L.put(L.M.creature(rip.R, id), 0.08, 0, 0),
          toy = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[row % 3], core: id }), -0.27, 0, 0);
        toy.pose({ angle: 0.3, spin: 0 });
        toy.empty(true);
        L.cam([0, 0.34, 1.9], [0, 0.2, 0], 22);
        c.pop(toy.root.position);
        const snap = (i) => {
            const d = rip.R.r.domElement,
              H = d.height,
              W = (H * w) / h;
            x.drawImage(d, (d.width - W) / 2, 0, W, H, i * w, row * h, w - 2, h - 2);
          },
          run = (s) => {
            for (let i = 0; i < Math.round(s * 60); i++) rip.step(1 / 60);
          };
        for (let i = 0; i < 3; i++) run(0.25), snap(i);
        run(0.03 + 0.25 + 0.35);
        for (let i = 0; i < 9; i++) snap(3 + i), run(0.45);
        await new Promise((ok) => setTimeout(ok));
      }
      rip.ui.replaceChildren(cv);
    }, half);
    await shot('party-' + (half + 1));
  }
};
