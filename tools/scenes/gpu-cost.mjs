// What a place costs the graphics card, by its own clock, looking round from three spots, and what other orders of drawing would change.   PLACES=cincinnati,orem
export default async ({ page, log, wait }) => {
  await page.until('window.rip?.ready', 60000);
  await page.play();
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); });
  for (const id of (process.env.PLACES || 'cincinnati').split(',')) {
    await page.eval((id) => void rip.go('roam', { at: id }), id);
    for (let i = 0; i < 400 && !(await page.eval((id) => !!rip.screen?.me && rip.place?.group.visible, id)); i++) await page.run(0.05), await wait(30);
    await page.run(1.5);
    const r = await page.eval(async () => {
      const R = rip.R, gl = R.r.getContext(), X = gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!X) return null;
      const { view, body } = rip.screen, s = rip.place.spawn, P = [[s.x, s.y, s.z], ...[0.35, 0.7].map((k) => rip.place.paths.points[Math.floor(rip.place.paths.points.length * k)] || [s.x, s.y, s.z])];
      const hide = (f) => () => { const l = []; R.scene.traverse((o) => f(o) && o.visible && l.push(o)); l.forEach((o) => (o.visible = false)); return () => l.forEach((o) => (o.visible = true)); };
      const sort = (f) => () => { R.r.setOpaqueSort(f); return () => R.r.setOpaqueSort(null); }, by = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder;
      const V = {
        'as it is': () => () => {},
        'near things first': sort((a, b) => by(a, b) || a.z - b.z || a.id - b.id),
        'without shadow pictures': () => { const u = R.shadows.update; R.shadows.update = () => []; return () => (R.shadows.update = u); },
        'without the last touches': () => ((R.skipPost = true), () => (R.skipPost = false)),
        'without boughs and leaves': hide((o) => /^(boughs|leaves)$/.test(o.name)),
        'without walls': hide((o) => o.name.startsWith('near|wall')),
        'without ground': hide((o) => o.name.startsWith('near|ground')),
        'without sky': hide((o) => o.name === 'sky'),
        'without people': hide((o) => o.isSkinnedMesh),
        'without glass': hide((o) => /pane|glass/.test(o.name)),
      };
      const T = Object.fromEntries(Object.keys(V).map((k) => [k, []])), ask = [];
      for (const p of P) for (let a = 0; a < 4; a++) {
        body.put(p[0], p[1], p[2], a * 1.57); view.yaw = a * 1.57; view.snap(); rip.step(1 / 60);
        for (const k in V) { const back = V[k](); R.render(0, rip.focus); const q = gl.createQuery(); gl.beginQuery(X.TIME_ELAPSED_EXT, q); for (let i = 0; i < 4; i++) R.render(0, rip.focus); gl.endQuery(X.TIME_ELAPSED_EXT); back(); ask.push([k, q]); }
        gl.flush(); await new Promise((f) => setTimeout(f, 60));
        while (ask.length) { const [k, q] = ask[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { await new Promise((f) => setTimeout(f, 10)); continue; } T[k].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 4e6); gl.deleteQuery(q); ask.shift(); }
      }
      const mean = (l) => l.reduce((a, b) => a + b) / l.length; return { T: Object.entries(T).map(([k, l]) => [k, mean(l), Math.max(...l)]), size: [R.W, R.H, R.rt.samples] };
    });
    if (!r) { log('this graphics card has no clock'); return; }
    log(`== ${id} ${r.size}  ` + r.T.map(([k, m, t]) => `${k} ${m.toFixed(2)} (max ${t.toFixed(1)})`).join('\n     '));
  }
};
