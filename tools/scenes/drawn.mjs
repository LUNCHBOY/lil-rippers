// What a picture is made of: draw calls and triangles, split into the place itself, its people and everything else, each with its shadows.
//   PLACE=marseille N=6 node tools/look.mjs tools/scenes/drawn.mjs --out previews/drawn     run it in two folders to compare two versions
export default async ({ page, log, wait }) => {
  const id = process.env.PLACE || 'marseille',
    N = +process.env.N || 6;
  await page.until('window.rip?.ready', 60000);
  await page.play();
  await page.eval(() => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
  });
  await page.eval((id) => void rip.go('roam', { at: id }), id);
  for (let i = 0; i < 400 && !(await page.eval(() => !!rip.screen?.me && rip.place?.group.visible)); i++) await page.run(0.05), await wait(30);
  await page.run(2);
  const all = await page.eval((N) => {
    const r = rip.R.r,
      P = rip.place.paths.points,
      real = r.renderBufferDirect.bind(r),
      kind = (o) => {
        let skin = o.isSkinnedMesh, place = false;
        for (let q = o; q; q = q.parent) {
          if (q.isBone) skin = true;
          if (q === rip.place.group) place = true;
        }
        return skin ? 'people' : place ? 'place' : 'other';
      };
    let sum = {};
    r.renderBufferDirect = (cam, scene, geo, mat, o, group) => {
      const k = `${kind(o)}${cam.isOrthographicCamera ? ' shadow' : ''}`,
        n = Math.min(geo.index?.count ?? geo.attributes.position?.count ?? 0, group?.count ?? Infinity, geo.drawRange.count) / 3;
      (sum[k] ||= [0, 0])[0]++;
      sum[k][1] += n * (o.isInstancedMesh ? o.count : 1);
      return real(cam, scene, geo, mat, o, group);
    };
    const out = [];
    for (let i = 0; i < N; i++) {
      const p = P[Math.floor((i * P.length) / N)];
      for (const yaw of [0, 2.1, 4.2]) {
        const { body, view } = rip.screen;
        body.put(p[0], p[1], p[2], yaw);
        view.yaw = yaw;
        view.snap();
        for (let k = 0; k < 20; k++) rip.step(1 / 60);
        sum = {};
        for (let k = 0; k < 4; k++) rip.step(1 / 60);
        out.push(Object.fromEntries(Object.entries(sum).map(([k, [c, t]]) => [k, [c / 4, t / 4]])));
      }
    }
    return out;
  }, N);
  const keys = [...new Set(all.flatMap(Object.keys))].sort(),
    mean = (k, j) => all.reduce((a, v) => a + (v[k]?.[j] || 0), 0) / all.length;
  for (const k of keys) log(k.padEnd(15), mean(k, 0).toFixed(1).padStart(6), 'calls', (mean(k, 1) / 1000).toFixed(0).padStart(6), 'k triangles');
  log('all'.padEnd(15), keys.reduce((a, k) => a + mean(k, 0), 0).toFixed(1).padStart(6), 'calls', (keys.reduce((a, k) => a + mean(k, 1), 0) / 1000).toFixed(0).padStart(6), 'k triangles, mean of', all.length, 'views');
};
