// How a Lil Ripper stands, seen as from the battle camera and as large as there: before a hit you must see who is ready and who is not.
// Left to right: firm, leaning, off balance (three moments), dazed (three moments), and its health: whole, under 2/3, under 1/3, nearly gone.
// WHO=cat,crab,...   BIG=1: twice as near.   Use --size 1920x1080
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  await page.eval(
    async ({ who, big }) => {
      const N = 12,
        w = 1920 / N,
        h = 1080 / who.length,
        cv = document.createElement('canvas'),
        x = cv.getContext('2d');
      cv.width = 1920;
      cv.height = 1080;
      cv.style.cssText = 'position:fixed;left:0;top:0;';
      x.font = 'bold 13px sans-serif';
      for (const [r, core] of who.entries()) {
        L.clear();
        const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[r % L.W.SAMPLES.length], core }), 0, 0, 0);
        let a = 0;
        const go = (n, spin, k, dazed, lean, whole = 1) => {
          for (let i = 0; i < n; i++) {
            m.pose({ angle: (a += 0.6), spin, tiltX: lean, tiltZ: 0, whole });
            m.stand(k, 1, 0.35, dazed);
            rip.step(1 / 60);
          }
        };
        const snap = (c, text) => {
          L.cam([0, big ? 0.75 : 0.98, big ? 0.85 : 1.3], [0, 0.08, 0], 36);
          rip.R.render?.();
          const d = rip.R.r.domElement;
          const H = d.height * (big ? 0.62 : 0.5), // as much as makes it 12 to 13 % of a picture 900 high
            W = (H * w) / h;
          x.drawImage(d, (d.width - W) / 2, d.height * 0.47 - H / 2, W, H, c * w, r * h, w - 2, h - 2);
          x.fillStyle = '#fff';
          if (!r) x.fillText(text, c * w + 4, 14);
        };
        L.cam([0, big ? 0.75 : 0.98, big ? 0.85 : 1.3], [0, 0.08, 0], 36);
        for (const [c, text, n, ...o] of [
          [0, 'firm', 40, 0.8, 0.8, false, 0.02],
          [1, 'leaning', 30, 0.8, 0.8, false, 0.16],
          [2, 'off balance', 40, 0.6, 0.05, false, 0.02],
          [3, '+ 0.2 s', 12, 0.6, 0.05, false, 0.02],
          [4, '+ 0.4 s', 12, 0.6, 0.05, false, 0.02],
          [5, 'dazed, 0.1 s', 6, 0.6, 0.05, true, 0.02],
          [6, '0.27 s', 10, 0.6, 0.05, true, 0.02],
          [7, '0.43 s', 10, 0.6, 0.05, true, 0.02],
          [8, 'health 1', 50, 0.8, 0.4, false, 0.02, 1],
          [9, '0.6', 40, 0.8, 0.4, false, 0.02, 0.6],
          [10, '0.3', 40, 0.8, 0.4, false, 0.02, 0.3],
          [11, '0.1', 40, 0.8, 0.4, false, 0.02, 0.1],
        ])
          go(n, ...o), snap(c, text);
        await new Promise((ok) => setTimeout(ok));
      }
      rip.ui.replaceChildren(cv);
    },
    { who: (process.env.WHO || 'cat,crab,gull,puffer,moth,raptor').split(','), big: !!process.env.BIG },
  );
  await shot(process.env.BIG ? 'stand-big' : 'stand');
};
