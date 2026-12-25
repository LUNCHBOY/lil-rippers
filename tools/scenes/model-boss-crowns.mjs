// The ten crowns of the Riplords: from above at an angle, from the front and low, at 64 px, dark at 64 px, and at speed. --size 1900x1000
// WHO=xolo,elk for some of them, OLD=1 in the paint of boss-coats.js instead of the one in the rules
import { bosses } from './model-boss-lib.mjs';
export default async ({ page, shot }) => {
  await bosses(page);
  const who = process.env.WHO?.split(',') || (await page.eval(() => L.BOSSES));
  for (let n = 0; n < who.length; n += 5) {
    await page.eval(
      async (who, old) => {
        const [cv, x] = L.sheet(1900, 1000);
        for (const [i, id] of who.entries()) {
          const X = i * 380,
            t = (px, o) => L.M.partThumb(rip.R, 'crown', L.CROWN[id], px, { paint: L.boss(id, old).paint, ...o });
          x.drawImage(t(380), X, 0);
          x.drawImage(t(64), X + 20, 384);
          x.drawImage(t(64, { dark: true }), X + 100, 384);
          for (const [j, spin] of [0, 0.9].entries()) {
            L.clear();
            const m = L.put(new L.M.RipperMesh(rip.R, L.boss(id, old)), 0, 0, 0);
            L.cam(j ? [0, 0.5, 0.6] : [0, 0.22, 0.75], [0, 0.09, 0], 30);
            for (let k = 0; k < 20; k++) k % 5 || (await new Promise((ok) => setTimeout(ok))), m.pose({ angle: spin ? k + 1 : 0, spin }), rip.step(1 / 30); // prettier-ignore
            const d = rip.R.r.domElement;
            x.drawImage(d, (d.width - 620) / 2, (d.height - 440) / 2, 620, 440, X, 455 + j * 272, 378, 268);
          }
          await new Promise((ok) => setTimeout(ok));
        }
        rip.ui.replaceChildren(cv);
      },
      who.slice(n, n + 5),
      !!process.env.OLD,
    );
    await shot('crowns-' + (n / 5 + 1));
  }
};
