// The ten of the Riplords: every face close by, then on their feet, still and dancing. PICK=faces or PICK=figures for one of the two,
// WHO=fox,xolo,cougar,garibaldi,kangal for five of them. Use --size 1500x1000
import { bosses } from './model-boss-lib.mjs';
export default async ({ page, shot }) => {
  await bosses(page);
  const all = ['fox', 'xolo', 'cougar', 'garibaldi', 'kangal', 'elk', 'pheasant', 'crocodile', 'rascasse', 'heron'],
    who = process.env.WHO?.split(',') || all,
    pick = process.env.PICK;
  for (let n = 0; n * 5 < who.length; n++) {
    const five = who.slice(n * 5, n * 5 + 5);
    if (pick !== 'figures') {
      await page.eval(async (five) => {
        const [cv, x] = L.sheet(1500, 1000),
          H = await import('/js/rip/model/heads.js');
        for (const [i, id] of five.entries())
          for (const [j, mood] of ['calm', 'fierce', 'happy', 'hurt', 'spent'].entries()) {
            L.clear();
            const m = L.put(new L.M.RipperMesh(rip.R, L.boss(id)), 0, 0, 0);
            m.root.rotation.y = 0.1;
            L.cam([0, 0.33, 0.4], [0, 0.15, 0], 34);
            for (let k = 0; k < 8; k++) await new Promise((ok) => setTimeout(ok)), m.pose({ angle: 0, spin: 0 }), m.mood(mood), rip.step(1 / 30); // prettier-ignore
            const d = rip.R.r.domElement,
              sh = d.height,
              sw = sh * 1.5;
            x.drawImage(d, (d.width - sw) / 2, 0, sw, sh, j * 300, i * 200, 298, 198);
          }
        rip.ui.replaceChildren(cv);
      }, five);
      await shot(`faces-${n + 1}`);
    }
    if (pick !== 'faces') {
      await page.eval(async (five) => {
        const [cv, x] = L.sheet(1500, 1000, '#d9c3a4');
        for (const [i, id] of five.entries()) {
          L.clear();
          const c = L.put(L.M.creature(rip.R, id), 0, 0, 0);
          c.root.rotation.y = 0.3;
          L.cam([0, 0.3, 1.0], [0, 0.17, 0], 34);
          const run = async (k) => {
              for (let i = 0; i < k; i++) i % 3 || (await new Promise((ok) => setTimeout(ok))), rip.step(1 / 30);
            },
            snap = (j) => {
              const d = rip.R.r.domElement,
                sh = d.height,
                sw = (sh * 214) / 200;
              x.drawImage(d, (d.width - sw) / 2, 0, sw, sh, j * 214.3, i * 200, 212, 198);
            };
          for (const [j, act] of ['idle', 'happy', 'attack'].entries()) c.act(act), await run(j === 2 ? 9 : 20), snap(j); // prettier-ignore
          c.root.rotation.y = 0;
          c.act('celebrate');
          await run(11);
          // four moments of the dance: beats 1, 3, 5.4 and 6.8
          for (const [j, k] of [15, 30, 36, 21].entries()) await run(k), snap(3 + j);
        }
        rip.ui.replaceChildren(cv);
      }, five);
      await shot(`figures-${n + 1}`);
    }
  }
};
