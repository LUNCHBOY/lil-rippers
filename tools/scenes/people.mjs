// All Big Rippers as they are now, nine to a row: look here after bringing new people over from Risky Business
import fs from 'node:fs';
export default async ({ page, shot, log }) => {
  await page.play();
  const n = await page.eval(async () => {
    const { reel, who } = await import('/js/rip/cup/people.js'),
      { CAST } = await import('/js/cast/index.js'),
      d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:#7a4d86;display:grid;grid-template-columns:repeat(9,1fr);z-index:9';
    rip.ui.replaceChildren(d);
    for (const p of CAST) {
      const f = reel(rip.R, who(p.id), { act: 'idle', w: 360, h: 720, n: 1 });
      await f.ready;
      f.canvas.style.cssText = `height:${Math.floor(100 / Math.ceil(CAST.length / 9))}vh;width:100%;object-fit:contain;margin:auto`;
      d.append(f.canvas);
    }
    return CAST.length;
  });
  log(n + ' people');
  await shot('people');
};
