// One creature shouting, large: from its right, from the front, from its left. Above on its feet (attack), below in the toy (dealt).
// WHO=raptor. Use --size 1920x1280
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  for (const id of (process.env.WHO || 'raptor').split(',')) {
    await page.eval(async (id) => {
      const cv = document.createElement('canvas'),
        x = cv.getContext('2d'),
        at = new L.THREE.Vector3();
      cv.width = 1920;
      cv.height = 1280;
      cv.style.cssText = 'position:fixed;left:0;top:0;';
      const snap = (c, r) => {
        const d = rip.R.r.domElement,
          k = Math.min(d.width, d.height);
        x.drawImage(d, (d.width - k) / 2, (d.height - k) / 2, k, k, c * 640, r * 640, 638, 638);
      };
      for (const [i, a] of [0.95, 0, -0.95].entries()) {
        L.clear();
        const c = L.put(L.M.creature(rip.R, id), 0, 0, 0);
        c.act('attack');
        for (let k = 0; k < 60; k++) rip.step(1 / 60);
        c.head.getWorldPosition(at).sub(L.S);
        const w = new L.THREE.Vector3(0, 0, 1).transformDirection(c.head.matrixWorld),
          y = Math.atan2(w.x, w.z) - a;
        L.cam([at.x + Math.sin(y) * 0.9, at.y + 0.1, at.z + Math.cos(y) * 0.9], [at.x, at.y, at.z], 22);
        rip.step(0);
        snap(i, 0);
        L.clear();
        const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.blank(), core: id }), 0, 0, 0);
        m.facing = false;
        m.root.rotation.y = a;
        L.cam([0, 0.44, 0.7], [0, 0.13, 0], 18);
        for (let k = 0; k < 30; k++) m.pose({ angle: 0, spin: 0 }), rip.step(1 / 60);
        m.react('dealt');
        for (let k = 0; k < 11; k++) m.pose({ angle: 0, spin: 0 }), rip.step(1 / 60);
        snap(i, 1);
        await new Promise((ok) => setTimeout(ok));
      }
      rip.ui.replaceChildren(cv);
    }, id);
    await shot('mouth-' + id);
  }
};
