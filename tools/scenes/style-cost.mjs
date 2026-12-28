// What a place costs to draw: triangles, draw calls and milliseconds per picture, looking round from three spots.   PLACES=mexico,met
// WHO=12 also lists the dearest things: which pass drew them (view, near, far or over: the shadow pictures), triangles and calls per picture
export default async ({ page, log, wait }) => {
  await page.until('window.rip?.ready', 60000);
  await page.play();
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); });
  for (const id of (process.env.PLACES || 'mexico').split(',')) {
    await page.eval((id) => void rip.go('roam', { at: id }), id);
    for (let i = 0; i < 400 && !(await page.eval((id) => !!rip.screen?.me && rip.place?.group.visible, id)); i++) await page.run(0.05), await wait(30);
    await page.run(1.5);
    const r = await page.eval(() => {
      const { view, body } = rip.screen, R = rip.R, gl = R.r.getContext(), px = new Uint8Array(4), s = rip.place.spawn, P = [[s.x, s.y, s.z], ...[0.35, 0.7].map((k) => rip.place.paths.points[Math.floor(rip.place.paths.points.length * k)])];
      const out = [], who = {}, sum = [0, 0], auto = R.r.info.autoReset, draw = R.r.renderBufferDirect; R.r.info.autoReset = false;
      const note = (cam, scene, geo, mat, o, group) => {
        const w = cam.isOrthographicCamera ? cam.right - cam.left : 0, pass = !w ? 'view' : mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial || scene === null ? (cam.far > 300 ? 'far' : cam.far > 100 ? 'near' : 'over') : 'post';
        let n = o.name || '', q = o; while (!n && (q = q.parent)) n = q.name && '^' + q.name;
        const t = [R.r.info.render.triangles, R.r.info.render.calls]; draw.call(R.r, cam, scene, geo, mat, o, group);
        const T = R.r.info.render.triangles - t[0], K = R.r.info.render.calls - t[1]; sum[0] += T; sum[1] += K; const k = pass + ' ' + (o.isSkinnedMesh ? 'people' : (n || '?').slice(0, 46)), e = (who[k] ||= [0, 0]); e[0] += T; e[1] += K;
      };
      for (const p of P) for (let a = 0; a < 6; a++) {
        body.put(p[0], p[1], p[2], a); view.yaw = a * 1.047; view.snap(); rip.step?.(1 / 60);
        R.render(0, rip.focus); R.render(0, rip.focus); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        R.r.renderBufferDirect = note; sum[0] = sum[1] = 0; for (let i = 0; i < 4; i++) R.render(0, rip.focus); const n = [sum[1] / 4, sum[0] / 4]; // four: the shadow from above is taken every fourth
        R.r.renderBufferDirect = draw; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const t = performance.now(); for (let i = 0; i < 12; i++) R.render(0, rip.focus); const c = performance.now() - t; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.push([...n, (performance.now() - t) / 12, c / 12]);
      }
      R.r.info.autoReset = auto; const d = gl.getExtension('WEBGL_debug_renderer_info');
      return { out, gpu: d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL), who: Object.entries(who).map(([k, v]) => [k, v[0] / 72, v[1] / 72]).sort((a, b) => b[1] - a[1]) };
    });
    const m = (k, f) => f(r.out.map((q) => q[k])), mean = (l) => l.reduce((a, b) => a + b) / l.length, top = (l) => Math.max(...l), mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
    log(id.padEnd(11), 'calls', m(0, mean).toFixed(0), 'max', m(0, top).toFixed(0), ' ktri', (m(1, mean) / 1000).toFixed(0), 'max', (m(1, top) / 1000).toFixed(0), ' ms', m(2, mid).toFixed(1), 'max', m(2, top).toFixed(1), 'of it script', m(3, mid).toFixed(1), JSON.stringify(page.errors.slice(0, 1)));
    if (+process.env.WHO) { log('  ' + r.gpu); const by = {}; for (const [k, t, c] of r.who) { const e = (by[k.split(' ')[0]] ||= [0, 0]); e[0] += t; e[1] += c; } log('  passes ' + Object.entries(by).map(([k, v]) => `${k} ${(v[0] / 1000).toFixed(0)}k/${v[1].toFixed(0)}`).join('  ')); for (const [k, t, c] of r.who.slice(0, +process.env.WHO)) log('   ', (t / 1000).toFixed(1).padStart(6) + 'k', c.toFixed(1).padStart(5), k); }
  }
};
