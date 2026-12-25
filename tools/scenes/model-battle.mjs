// What a fight looks like on them, at the size it has there: a ripper 12, 18 and 25 % of the picture height.
//   faces: columns calm, dealt, took, lock, spent. wear: whole 1, .75, .55, .4, .2, 0 standing and at speed. boom: explode over 1.4 s
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  const only = (process.env.ONLY || 'faces,wear,boom').split(',');
  await page.eval(() => {
    // a grid of pictures: at(column, row) copies what the camera sees, the middle of it, in true size
    L.grid = (cols, rows, w, h) => {
      const cv = document.createElement('canvas'),
        x = cv.getContext('2d');
      cv.width = cols * w;
      cv.height = rows * h;
      cv.style.cssText = 'position:fixed;left:0;top:0;';
      return {
        cv,
        at(c, r, dy = 0) {
          const d = rip.R.r.domElement;
          x.drawImage(d, (d.width - w) / 2, (d.height - h) / 2 + dy, w, h, c * w, r * h, w - 2, h - 2);
        },
      };
    };
    // how far away one is as tall as this share of the picture
    L.near = (share, fov = 30) => {
      const d = 0.2 / share / (2 * Math.tan((fov * Math.PI) / 360));
      L.cam([0, 0.06 + d * 0.6, d * 0.8], [0, 0.08, 0], fov);
    };
  });
  if (only.includes('faces')) {
    await page.eval(async () => {
      const g = L.grid(8, 5, 200, 180),
        who = ['cat', 'gull', 'chili', 'bulldog', 'crab', 'puffer', 'moth', 'octopus'];
      for (const [c, core] of who.entries()) {
        L.clear();
        const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[c % 3], core }), 0, 0, 0);
        L.near(0.14);
        let a = 0;
        const run = (n, spin) => {
          for (let i = 0; i < n; i++) m.pose({ angle: (a += 1), spin }), rip.step(1 / 60);
        };
        for (const [r, [act, spin]] of [
          ['', 0.8],
          ['dealt', 0.8],
          ['took', 0.8],
          ['lock', 0.8],
          ['', 0.12],
        ].entries()) {
          m.react('');
          run(30, spin);
          if (act) m.react(act, { x: c % 2 ? -1 : 1, z: 0.2 });
          run(9, spin);
          g.at(c, r);
        }
        await new Promise((ok) => setTimeout(ok));
      }
      rip.ui.replaceChildren(g.cv);
    });
    await shot('battle-faces');
  }
  if (only.includes('wear')) {
    await page.eval(() => {
      const g = L.grid(6, 4, 266, 225);
      let a = 0;
      for (const [r, [n, spin, near]] of [
        [0, 0, 0.16],
        [0, 0.9, 0.16],
        [1, 0, 0.16],
        [1, 0.9, 0.12],
      ].entries()) {
        L.clear();
        const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[n], crown: n ? 'ring' : 'trio' }), 0, 0, 0);
        L.near(near);
        for (const [c, whole] of [1, 0.75, 0.55, 0.4, 0.2, 0].entries()) {
          for (let i = 0; i < 30; i++) m.pose({ angle: spin ? (a += 1) : 0.4, spin, whole }), rip.step(1 / 60);
          g.at(c, r);
        }
      }
      rip.ui.replaceChildren(g.cv);
    });
    await shot('battle-wear');
  }
  if (only.includes('boom')) {
    await page.eval(() => {
      const g = L.grid(6, 2, 266, 440);
      L.clear();
      const m = L.put(new L.M.RipperMesh(rip.R, L.W.SAMPLES[1]), 0, 0, 0);
      L.cam([0, 0.75, 1.9], [0, 0.33, 0], 36);
      for (let i = 0; i < 30; i++) m.pose({ angle: i, spin: 0.8 }), rip.step(1 / 60);
      m.explode({ x: 0.8, z: 0.3 });
      for (let k = 0; k < 12; k++) {
        for (let i = 0; i < 7; i++) rip.step(1 / 60);
        const d = rip.R.r.domElement,
          x = g.cv.getContext('2d'),
          h = d.height,
          w = (h * 266) / 220;
        x.drawImage(d, (d.width - w) / 2, 0, w, h, (k % 6) * 266, Math.floor(k / 6) * 222, 264, 220);
      }
      rip.ui.replaceChildren(g.cv);
    });
    await shot('battle-boom');
  }
};
