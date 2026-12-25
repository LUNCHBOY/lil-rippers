// Every creature on its own feet in every face it has, close. Four sheets: rows idle smug happy, then angry attack wide
import { setup } from './model-lib.mjs';
// PAGE=2,3 only these four and those (counted from 0)
const pages = (n) => (process.env.PAGE ? process.env.PAGE.split(',').map(Number) : [...Array(Math.ceil(n / 4)).keys()]);
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  for (const [n, faces] of [
    ['idle', 'smug', 'happy'],
    ['angry', 'attack', 'wide'],
  ].entries())
    for (const half of pages(await page.eval(() => L.CORES.length))) {
      await page.eval(
        async (faces, half) => {
          const cv = document.createElement('canvas'),
            x = cv.getContext('2d'),
            at = new L.THREE.Vector3();
          cv.width = 1600;
          cv.height = 900;
          cv.style.cssText = 'position:fixed;left:0;top:0;';
          for (const [i, id] of L.CORES.slice(half * 4, half * 4 + 4).entries()) {
            L.clear();
            const c = L.put(L.M.creature(rip.R, id), 0, 0, 0);
            c.root.rotation.y = 0.12;
            for (const [r, face] of faces.entries()) {
              c.act(['happy', 'angry', 'attack'].includes(face) ? face : 'idle').face(face);
              // past the blink, and at rest
              for (let k = 0; k < 55; k++) rip.step(1 / 60);
              for (let k = 0; k < 20 && c.skin.u.uEye2.value.z < 0; k++) rip.step(1 / 60);
              c.head.getWorldPosition(at).sub(L.S);
              const far = id === 'crab' || id === 'puffer' || id === 'octopus' ? 1.02 : 0.86;
              L.cam([at.x, at.y + 0.16, at.z + far], [at.x, at.y + 0.015, at.z], 42);
              rip.step(0);
              const d = rip.R.r.domElement;
              x.drawImage(d, (d.width - 400) / 2, (d.height - 300) / 2, 400, 300, i * 400, r * 300, 398, 298);
            }
            await new Promise((ok) => setTimeout(ok));
          }
          rip.ui.replaceChildren(cv);
        },
        faces,
        half,
      );
      await shot(`looks-${half * 2 + n + 1}`);
    }
};
