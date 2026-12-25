// Twelve random Lil Rippers standing in the room, from above and from low down. SEED=n   DARK=1: only the darkest paints
import { setup } from './model-lib.mjs';
const tag = process.env.DARK ? '-dark' : '';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  await page.eval(
    (seed, dark) => {
      let s = seed;
      const rnd = (n) => ((s = (s * 48271) % 2147483647), s % n),
        I = L.W.IDS,
        night = ['#1e1b45', '#4a2747', '#000000', '#2f3a4a', '#123a2c', '#3a1020', '#3f4bd1'],
        day = [
          '#f2552c',
          '#ff7a59',
          '#e8447a',
          '#ffd56b',
          '#fff1d6',
          '#b9a5e8',
          '#3f4bd1',
          '#1e1b45',
          '#4a2747',
          '#8fd0ee',
          '#8fe3cf',
          '#2f8a63',
        ],
        col = dark ? night : day;
      L.clear();
      L.set = [];
      for (let i = 0; i < 12; i++) {
        const pick = (a) => a[rnd(a.length)],
          r = {
            ...L.W.blank(),
            id: 'x' + i,
            core: I.core[i % 8],
            crown: I.crown[(i * 3 + 1) % 8],
            weight: pick(I.weight),
            tip: pick(I.tip),
            paint: {
              a: pick(col),
              b: pick(col),
              c: pick(col),
              pattern: L.W.PATTERNS[i % 8],
              sticker: L.W.STICKERS[1 + (i % 8)],
            },
          };
        L.set.push(r);
        const m = L.put(new L.M.RipperMesh(rip.R, r), ((i % 4) - 1.5) * 0.35, 0, Math.floor(i / 4) * 0.36);
        m.t = 1;
        m.pose({ angle: 0, spin: 0 });
      }
      L.cam([0, 1.75, 2.3], [0, 0.05, 0.36], 25);
    },
    +(process.env.SEED || 77),
    !!process.env.DARK,
  );
  await page.run(0.1);
  await shot('mix' + tag);
  await page.eval(() => L.cam([0.1, 0.42, 1.75], [0, 0.06, 0.6], 24));
  await page.run(0.05);
  await shot('mix-low' + tag);
};
