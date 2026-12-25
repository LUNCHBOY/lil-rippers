// Two sheets for a look from far away: everybody there is, side by side in the toy, and everybody as a dark shape. Under each, itself as small as
// in a battle. Use --size 1920x1080
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  for (const dark of [false, true]) {
    await page.eval(async (dark) => {
      const cols = 8,
        rows = Math.ceil(L.CORES.length / cols),
        w = 1920 / cols,
        h = 1080 / rows,
        cv = document.createElement('canvas'),
        x = cv.getContext('2d');
      cv.width = 1920;
      cv.height = 1080;
      cv.style.cssText = 'position:fixed;left:0;top:0;';
      x.fillStyle = '#e9d3b4';
      x.fillRect(0, 0, 1920, 1080);
      for (const [i, core] of L.CORES.entries()) {
        const X = (i % cols) * w,
          Y = Math.floor(i / cols) * h;
        if (dark) {
          const t = L.M.partThumb(rip.R, 'core', core, w, { dark: true });
          x.drawImage(t, X, Y + (h - w) / 2 - Math.min(40, (h - w) / 3), w, w);
          x.drawImage(t, X + w / 2 - 28, Y + h - 62, 56, 56);
          continue;
        }
        L.clear();
        const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.blank(), core, crown: 'ring', weight: 'washer', tip: 'marble' }), 0, 0, 0); // prettier-ignore
        m.root.rotation.y = 0.12;
        const shoot = (from, to, fov, W, H, dx, dy) => {
          L.cam(from, to, fov);
          for (let k = 0; k < 30; k++) m.pose({ angle: 0, spin: 0 }), rip.step(1 / 60);
          const d = rip.R.r.domElement,
            sh = Math.min(d.height, (d.width * H) / W),
            sw = (sh * W) / H;
          x.drawImage(d, (d.width - sw) / 2, (d.height - sh) / 2, sw, sh, dx, dy, W - 2, H - 2);
        };
        shoot([0, 0.42, 0.62], [0, 0.12, 0], rows > 2 ? 32 : 37, w, h, X, Y);
        await new Promise((ok) => setTimeout(ok));
      }
      rip.ui.replaceChildren(cv);
    }, dark);
    await shot(dark ? 'all-dark' : 'all-toys');
  }
};
