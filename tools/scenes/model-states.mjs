// What can happen to one, six pictures each: flash, landing, swelling, parts hopping off, whole again, leaning over
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  await page.eval(async () => {
    L.clear();
    const cv = document.createElement('canvas');
    cv.width = 1590;
    cv.height = 1350;
    cv.style.cssText = 'position:fixed;left:0;top:0;height:100%';
    const x = cv.getContext('2d'),
      m = L.put(new L.M.RipperMesh(rip.R, L.W.SAMPLES[0]), 0, 0, 0);
    L.cam([0, 0.55, 1.25], [0, 0.14, 0], 28);
    let a = 0;
    const run = (n, f = {}) => {
        for (let i = 0; i < n; i++)
          m.pose({ angle: (a += 1.1), spin: 0.8, tiltX: 0, tiltZ: 0, ...f }), rip.step(1 / 60);
      },
      rows = [
        [() => m.flash(1), 1, {}],
        [() => m.land(1), 2, {}],
        [() => m.puff(1), 3, {}],
        [() => (m.puff(0), run(40), m.explode({ x: 0.7, z: 0.3 })), 9, {}],
        [() => m.whole(), 3, { spin: 0 }],
        [() => run(30, { spin: 0.12 }), 6, { spin: 0.12, tiltX: 0.42, tiltZ: 0.1 }],
      ];
    run(40);
    rows.forEach(([go, step, f], y) => {
      go();
      for (let i = 0; i < 6; i++) {
        run(step, f);
        const d = rip.R.r.domElement,
          h = d.height;
        x.drawImage(d, (d.width - h * 1.18) / 2, 0, h * 1.18, h, i * 265, y * 225, 264, 224);
      }
    });
    rip.ui.replaceChildren(cv);
  });
  await shot('states');
};
