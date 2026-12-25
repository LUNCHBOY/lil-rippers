// Are the people still there, and in the right place, now that whoever is out of the picture rests? Looks round once, and compares where every
// visible joint is drawn with where it should be.   AT=alley
export default async ({ page, shot, log, wait }) => {
  const at = process.env.AT || 'alley';
  await page.play('title');
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); }); // prettier-ignore
  await page.play('roam', { at });
  for (let i = 0; i < 200 && !(await page.eval('!!rip.screen?.folk?.you')); i++) await page.run(0.1), await wait(50);
  await page.run(1);
  await shot(`lean-${at}-0`);
  const look = () =>
    page.eval(() => {
      const F = rip.screen.folk, l = F.people, V = l[0].root.matrixWorld.clone(); // prettier-ignore
      let off = 0, joints = 0, seen = 0; // prettier-ignore
      for (const p of l) {
        if (!p.root.visible) continue;
        seen++;
        p.root.traverse((o) => {
          const was = V.copy(o.matrixWorld).elements.slice();
          o.updateWorldMatrix(true, false);
          joints++;
          if (o.matrixWorld.elements.some((x, i) => Math.abs(x - was[i]) > 1e-3)) off++;
        });
      }
      return `people ${l.length}, seen ${seen}, joints ${joints}, in the wrong place ${off}, you at ${['x', 'y', 'z'].map((k) => F.you[k].toFixed(1))}`;
    });
  log(at, await look());
  for (let k = 1; k <= 3; k++) {
    await page.eval(() => { rip.keys.clear(); rip.keys.add('KeyW'); }); // prettier-ignore
    await page.run(2.2);
    await page.eval(() => rip.keys.clear());
    log(at, await look());
    await shot(`lean-${at}-${k}`);
  }
};
