// Creatures under the magnifying glass, a row for each: in the toy at rest, dealing a blow, taking one, as small as in a battle (twice), then on
// its feet idle, attacking, happy, and as a dark shape. WHO=axolotl,raptor,tortoise  (four to a sheet). Use --size 1920x1200
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  const all = await page.eval(() => L.CORES);
  const who = (process.env.WHO || all.slice(8).join()).split(',');
  for (let n = 0; n < who.length; n += 4) {
    await page.eval(
      async (who) => {
        const C = 320,
          H = 300,
          cv = document.createElement('canvas'),
          x = cv.getContext('2d'),
          at = new L.THREE.Vector3();
        cv.width = 1920;
        cv.height = 1200;
        cv.style.cssText = 'position:fixed;left:0;top:0;';
        const snap = (c, r, w = C, dx = 0, h = H, dy = 0) => {
          const d = rip.R.r.domElement;
          x.drawImage(d, (d.width - w) / 2, (d.height - h) / 2, w, h, c * C + dx, r * H + dy, w - 2, h - 2);
        };
        for (const [r, core] of who.entries()) {
          L.clear();
          const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[r % 3], core }), 0, 0, 0),
            run = (k, spin) => {
              for (let i = 0; i < k; i++) m.pose({ angle: spin ? i + 1 : 0, spin }), rip.step(1 / 60);
            };
          m.root.rotation.y = 0.12;
          L.cam([0, 0.42, 0.62], [0, 0.14, 0], 46);
          run(34, 0);
          snap(0, r);
          x.drawImage(L.M.partThumb(rip.R, 'core', core, 90, { dark: true }), 4, r * H + 4, 90, 90);
          m.react('dealt', { x: r % 2 ? -1 : 1, z: 0.6 });
          run(11, 0.8);
          snap(1, r);
          // as in a battle: 12 % of a picture 900 high
          L.cam([0, 0.98, 1.3], [0, 0.08, 0], 36);
          m.react('');
          run(40, 0.8);
          snap(2, r, 160, 0, 150);
          m.react('took', { x: 1, z: 0.4 });
          run(10, 0.8);
          snap(2, r, 160, 160, 150);
          m.react('dealt', { x: -1, z: 0.4 });
          run(10, 0.8);
          snap(2, r, 160, 0, 150, 150);
          m.react('');
          run(30, 0);
          snap(2, r, 160, 160, 150, 150);
          L.clear();
          const c = L.put(L.M.creature(rip.R, core), 0, 0, 0);
          c.root.rotation.y = 0.3;
          L.cam([0, 0.34, 1.25], [0, 0.165, 0], 76);
          for (const [i, act] of ['idle', 'attack', 'happy'].entries()) {
            c.act(act);
            for (let k = 0; k < 50; k++) rip.step(1 / 60);
            snap(3 + i, r);
          }
          await new Promise((ok) => setTimeout(ok));
        }
        rip.ui.replaceChildren(cv);
      },
      who.slice(n, n + 4),
    );
    await shot('tour-' + (process.env.NAME || n / 4 + 1));
  }
};
