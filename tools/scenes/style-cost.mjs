// What a place costs to draw: triangles, draw calls and milliseconds per picture, looking round from three spots.   PLACES=mexico,met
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
      const out = [], auto = R.r.info.autoReset; R.r.info.autoReset = false;
      for (const p of P) for (let a = 0; a < 6; a++) {
        body.put(p[0], p[1], p[2], a); view.yaw = a * 1.047; view.snap(); rip.step?.(1 / 60);
        R.render(0, rip.focus); R.render(0, rip.focus); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        R.r.info.reset(); const t = performance.now(); R.render(0, rip.focus); const n = [R.r.info.render.calls, R.r.info.render.triangles];
        for (let i = 0; i < 5; i++) R.render(0, rip.focus); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.push([...n, (performance.now() - t) / 6]);
      }
      R.r.info.autoReset = auto; return out;
    });
    const m = (k, f) => f(r.map((q) => q[k])), mean = (l) => l.reduce((a, b) => a + b) / l.length, top = (l) => Math.max(...l), mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
    log(id.padEnd(11), 'calls', m(0, mean).toFixed(0), 'max', m(0, top), ' ktri', (m(1, mean) / 1000).toFixed(0), 'max', (m(1, top) / 1000).toFixed(0), ' ms', m(2, mid).toFixed(1), JSON.stringify(page.errors.slice(0, 1)));
  }
};
