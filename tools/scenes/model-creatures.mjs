// The eight on their own feet, four to a sheet. ACT=idle,happy,angry,attack   CLOSE=cat:attack,crab:idle (one at a time, large)
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  for (const act of (process.env.ACT ?? 'idle,attack').split(',').filter(Boolean))
    for (const half of [0, 1]) {
      await page.eval(
        (act, half) => {
          L.clear();
          L.CORES.slice(half * 4, half * 4 + 4).forEach((id, i) => {
            const c = L.put(L.M.creature(rip.R, id), (i - 1.5) * 0.41, 0, 0);
            c.root.rotation.y = 0.3 - (i - 1.5) * 0.12;
            c.act(act);
          });
          L.cam([0, 0.34, 2.4], [0, 0.16, 0], 23);
        },
        act,
        half,
      );
      await page.run(0.8);
      await shot(`creatures-${act}-${half + 1}`);
    }
  for (const w of (process.env.CLOSE || '').split(',').filter(Boolean)) {
    const [id, act = 'attack'] = w.split(':');
    await page.eval(
      (id, act) => {
        L.clear();
        const c = L.put(L.M.creature(rip.R, id), 0, 0, 0);
        c.root.rotation.y = 0.3;
        c.act(act);
        L.cam([0, 0.3, 1.1], [0, 0.17, 0], 21);
      },
      id,
      act,
    );
    await page.run(0.8);
    await shot(`close-${id}-${act}`);
  }
};
