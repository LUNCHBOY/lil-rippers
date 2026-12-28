// Where a picture's time goes: each part of a place is left out in turn, and what that saves is its price.   PLACES=cincinnati,orem
// All variants take turns, six rounds, and the middle value counts, so that other programs disturb all of them alike
export default async ({ page, log, wait }) => {
  await page.until('window.rip?.ready', 60000);
  await page.play();
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); });
  for (const id of (process.env.PLACES || 'cincinnati').split(',')) {
    await page.eval((id) => void rip.go('roam', { at: id }), id);
    for (let i = 0; i < 400 && !(await page.eval((id) => !!rip.screen?.me && rip.place?.group.visible, id)); i++) await page.run(0.05), await wait(30);
    await page.run(1.5);
    const r = await page.eval(() => {
      const R = rip.R, gl = R.r.getContext(), px = new Uint8Array(4), scene = R.scene, place = rip.place.group, kids = place.children, by = (f) => kids.filter(f), life = by((c) => c.name === 'life');
      const green = []; place.traverse((o) => /boughs|leaves|plant shadows/.test(o.name) && green.push(o));
      const rest = scene.children.filter((c) => c !== place && !c.isLight && !c.isCamera), people = rest.filter((c) => { let s = 0; c.traverse((o) => (s ||= o.isSkinnedMesh)); return s; });
      const hide = (l) => () => { const v = l.map((o) => o.visible); l.forEach((o) => (o.visible = false)); return () => l.forEach((o, i) => (o.visible = v[i])); };
      const V = { all: () => () => {}, people: hide(people), 'other things in the scene': hide(rest.filter((c) => !people.includes(c))), life: hide(life), plants: hide(green), 'near walls': hide(by((c) => c.name.startsWith('near|wall'))), 'the rest of the place': hide(by((c) => !c.name.startsWith('near|wall') && !life.includes(c) && !green.includes(c) && !green.some((g) => g.parent === c))),
        shadows: () => { const e = R.r.shadowMap.enabled, a = R.r.shadowMap.autoUpdate; R.r.shadowMap.autoUpdate = false; return () => ((R.r.shadowMap.enabled = e), (R.r.shadowMap.autoUpdate = a)); },
        'everything': hide(scene.children.filter((c) => !c.isLight && !c.isCamera)) };
      const T = Object.fromEntries(Object.keys(V).map((k) => [k, [[], []]])), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let n = 0; n < 6; n++) for (const k in V) { const back = V[k](); R.render(0, rip.focus); done(); const t = performance.now(); for (let i = 0; i < 8; i++) R.render(0, rip.focus); const js = performance.now() - t; done(); T[k][0].push(js / 8); T[k][1].push((performance.now() - t) / 8); back(); }
      const t = performance.now(); for (let i = 0; i < 30; i++) scene.updateMatrixWorld(); const m = (performance.now() - t) / 30;
      const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1]; return { T: Object.entries(T).map(([k, [a, b]]) => [k, mid(a), mid(b)]), m, own: Object.getOwnPropertyNames(R), others: rest.map((c) => (c.name || c.type) + (people.includes(c) ? '*' : '')).join(' ').slice(0, 300) };
    });
    const [, a, b] = r.T[0]; log(`== ${id}  script ${a.toFixed(1)} ms, finished ${b.toFixed(1)} ms, places of all things ${r.m.toFixed(1)} ms   ${r.others}`);
    for (const [k, x, y] of r.T.slice(1)) log('  without', k.padEnd(28), 'script', (x - a).toFixed(1).padStart(6), ' finished', (y - b).toFixed(1).padStart(6));
  }
};
