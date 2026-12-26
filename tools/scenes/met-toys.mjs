// The three of the museum and what they wear, on two sheets: the toy and the creature on its feet, near and at 64 px, then its faces and dances;
// the three parts, the crown of the Riplord, the crest, the looks. WHO=faience,unicorn,griffin  --size 1440x960
import { bosses } from './model-boss-lib.mjs';
export default async ({ page, shot }) => {
  await bosses(page);
  const who = (process.env.WHO || 'faience,unicorn,griffin').split(',');
  await page.eval(async (who) => {
    const [cv, x] = L.sheet(1440, 960);
    L.WEAR.griffin = ['drum', 'rubber'];
    const snap = (X, Y, w, h, k = 1) => {
      const d = rip.R.r.domElement,
        sh = d.height * k,
        sw = (sh * w) / h;
      x.drawImage(d, (d.width - sw) / 2, (d.height - sh) / 2, sw, sh, X, Y, w - 2, h - 2);
    };
    const wait = async (f) => {
      for (let k = 0; k < 14; k++) await new Promise((ok) => setTimeout(ok)), f(k), rip.step(1 / 30);
    };
    for (const [i, id] of who.entries()) {
      const X = i * 480,
        r = L.BOSSES.includes(id) ? { ...L.boss(id), weight: 'drum', tip: 'rubber' } : { ...L.W.blank(), core: id, crown: 'rose', weight: 'drum', tip: 'crayon' };
      if (!L.BOSSES.includes(id)) r.paint = { ...(await import('/js/rip/parts/catalogue.js')).part('core', id).paint };
      L.clear();
      const m = L.put(new L.M.RipperMesh(rip.R, r), 0, 0, 0);
      m.root.rotation.y = 0.12;
      L.cam([0, 0.4, 0.62], [0, 0.125, 0], 37);
      await wait(() => m.pose({ angle: 0, spin: 0 }));
      snap(X, 0, 480, 440);
      L.cam([0, 0.72, 0.18], [0, 0.1, 0], 34);
      await wait(() => m.pose({ angle: 0, spin: 0 }));
      snap(X, 440, 240, 220);
      x.drawImage(L.M.thumb(rip.R, r, 128), X + 250, 450, 96, 96);
      x.drawImage(L.M.thumb(rip.R, r, 64), X + 360, 450, 64, 64);
      // on its feet
      for (const [q, [pos, eye]] of [[[0.3, 0.34, 1.1], [0, 0.17, 0]], [[-0.7, 0.34, 0.9], [0, 0.17, 0]]].entries()) {
        L.clear();
        const c = L.put(L.M.creature(rip.R, id), 0, 0, 0);
        c.act(q ? 'happy' : 'idle');
        L.cam(pos, eye, 30);
        await wait(() => c.update(1 / 30));
        snap(X + q * 240, 660, 240, 300);
      }
    }
    rip.ui.replaceChildren(cv);
  }, who);
  await shot('toys');
};
