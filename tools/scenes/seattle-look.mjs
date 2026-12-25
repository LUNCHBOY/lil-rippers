// The trail at Seattle as somebody sees it who walks along it, nobody else there. ONLY=top,walk,cost or names of views
//   AT='[[x,y,z, lookx,looky,lookz, fov], ..]'     any places
const H = 1.6,
  WALK = [
    ['arrive', [28.6, 1.2, 24.6], [12, 1.6, 17]], ['bridge', [19.0, 0.9, 22.2], [4, 1.9, 17.5]], ['wood', [6.8, 0.9, 20.2], [-14, 3.4, 16]], ['cedar', [-8.4, 1.9, 16.6], [-17.6, 6.2, 18.4]],
    ['down', [-13.2, 1.6, 11.4], [-2, 0.6, -6]], ['bowl', [-1.6, 0, 5.6], [0.6, 1.4, -10]], ['lookout', [0.4, 0, 3.2], [3, 3.2, -30]], ['edge', [-6.0, 0, -4.2], [-20, 0.8, -10]],
    ['head', [-20.6, -1.8, -7.4], [-29, -5.4, -14]], ['landing', [-31.2, -7.2, -11.6], [-10, -12, -20]], ['beach', [-19.0, -13.3, -18.4], [10, -11.4, -21]], ['sea', [0, -13.6, -18.6], [6, -9, -60]],
    ['bluff', [8, -14, -22], [-6, -6, -8]], ['ravine', [22.6, -11.5, -15.4], [20, -3, 2]], ['climb', [27.6, -3.2, 3.4], [23, 1.5, 22]], ['giant', [21.2, 0.9, 14.4], [6, 1.2, 8.6]], ['back', [2.6, 0, -4.4], [-1, 2, 14]],
  ], // prettier-ignore
  TOP = [['top', [0, 62, 6], [0, 0, 5], 56], ['over', [30, 26, -44], [-2, -4, 0], 50], ['out', [0, 9, 14], [6, 3, -60], 60]]; // prettier-ignore
export default async ({ page, shot, log }) => {
  const only = (process.env.ONLY || 'top,walk').split(','),
    t0 = Date.now();
  await page.play();
  const took = await page.eval(async () => {
    const t = performance.now();
    await rip.visit('seattle');
    const took = performance.now() - t;
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: 'seattle' });
    console.warn = w;
    rip.ui.replaceChildren();
    return took;
  });
  log('place built in', Math.round(took), 'ms,', Date.now() - t0, 'ms with the first pictures');
  const view = async (n, p, l, fov = 66) => {
    await page.eval((p, l, fov) => {
      rip.R.setLens(fov, 0);
      rip.cam.position.set(...p);
      rip.cam.lookAt(...l);
      rip.focus.position.set(p[0] + (l[0] - p[0]) * 0.4, p[1] - 1.3, p[2] + (l[2] - p[2]) * 0.4);
    }, p, l, fov); // prettier-ignore
    await page.run(0.15);
    await shot(n);
  };
  const e = ([x, y, z]) => [x, y + H, z];
  for (const v of TOP) if (only.includes('top') || only.includes(v[0])) await view(...v);
  for (const [n, p, l] of WALK) if (only.includes('walk') || only.includes(n)) await view(n, e(p), l);
  if (process.env.AT) for (const [i, q] of JSON.parse(process.env.AT).entries()) await view('at-' + i, q.slice(0, 3), q.slice(3, 6), q[6] || 60); // prettier-ignore
  if (only.includes('cost'))
    log(await page.eval((W, H) => {
      const r = rip.R.r, L = [];
      r.info.autoReset = false;
      for (const [n, p, l] of W) {
        rip.R.setLens(66, 0);
        rip.cam.position.set(p[0], p[1] + H, p[2]); rip.cam.lookAt(...l);
        rip.focus.position.set(p[0] + (l[0] - p[0]) * 0.4, p[1] + 0.3, p[2] + (l[2] - p[2]) * 0.4);
        const q = [];
        for (let i = 0; i < 5; i++) { r.info.reset(); rip.step(1 / 60); q.push([r.info.render.calls, r.info.render.triangles]); }
        L.push(n + ' ' + Math.max(...q.map((a) => a[0])) + ' draws, ' + Math.max(...q.map((a) => a[1])) + ' triangles');
      }
      const M = [];
      rip.place.group.traverse((m) => m.isMesh && M.push([((m.geometry.index || m.geometry.attributes.position).count / 3) * (m.isInstancedMesh ? m.count : m.geometry.instanceCount < 1e9 ? m.geometry.instanceCount || 1 : 1) | 0, m.name || m.parent?.name || m.type, m.castShadow ? 'shadow' : '']));
      M.sort((a, b) => b[0] - a[0]);
      return L.concat(M.slice(0, 24).map((m) => m.join(' ')), M.length + ' meshes, ' + M.reduce((s, m) => s + m[0], 0) + ' triangles').join('\n');
    }, WALK, H)); // prettier-ignore
  if (only.includes('meshes'))
    log(await page.eval(() => {
      const L = [];
      rip.place.group.traverse((m) => m.isMesh && m.visible && L.push([(m.castShadow ? 'S ' : '  ') + (m.name || m.parent.name || m.type) + ' < ' + (m.parent.name || m.parent.type), (((m.geometry.index || m.geometry.attributes.position).count / 3) * (m.count || 1)) | 0, m.frustumCulled ? '' : 'always']));
      return L.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((l) => l.join(' ')).join('\n');
    })); // prettier-ignore
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
