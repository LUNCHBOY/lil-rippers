// Eight faces, close, one sheet for each state. ACT=rest,speed,dealt,took,lock,spent  EIGHT=1 the second eight
import { setup } from './model-lib.mjs';
const eight = +(process.env.EIGHT || 0);
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  for (const act of (process.env.ACT || 'rest,speed,dealt,took').split(',')) {
    await page.eval(
      async ([act, eight]) => {
        const cv = document.createElement('canvas'),
          x = cv.getContext('2d'),
          who = L.CORES.slice(eight * 8, eight * 8 + 8),
          spin = act === 'rest' ? 0 : act === 'spent' ? 0.12 : 0.8;
        cv.width = 1600;
        cv.height = 900;
        cv.style.cssText = 'position:fixed;left:0;top:0;';
        for (const [i, core] of who.entries()) {
          L.clear();
          const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[i % 3], core }), 0, 0, 0);
          m.root.rotation.y = spin ? 0 : 0.12;
          L.cam([0, 0.42, 0.62], [0, 0.125, 0], 32);
          const run = (n) => {
            for (let k = 0; k < n; k++) m.pose({ angle: spin ? k + 1 : 0, spin }), rip.step(1 / 60);
          };
          run(34);
          if (['dealt', 'took', 'lock'].includes(act)) m.react(act, { x: i % 2 ? -1 : 1, z: 0.5 }), run(act === 'lock' ? 16 : 11); // prettier-ignore
          const d = rip.R.r.domElement;
          x.drawImage(d, (d.width - 400) / 2, (d.height - 450) / 2, 400, 450, (i % 4) * 400, i > 3 ? 450 : 0, 398, 448);
          await new Promise((ok) => setTimeout(ok));
        }
        rip.ui.replaceChildren(cv);
      },
      [act, eight],
    );
    await shot((eight ? `faces-${eight + 1}-` : 'faces-') + act);
  }
};
