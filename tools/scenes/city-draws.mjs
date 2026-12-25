// What a city is drawn with: every draw by the name of its thing, for the eye and for the shadow pictures, from the dearest of a few places.
// CITY=mexico FOLK=1 (with the people) AT="x z yaw y;.." (places of your own)
export default async ({ page, log }) => {
  const id = process.env.CITY || 'mexico';
  await page.play();
  await page.eval(async (id) => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    void rip.go('roam', { at: id });
  }, id);
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  const at = process.env.AT
    ? process.env.AT.split(';').map((s) => s.trim().split(/\s+/).map(Number))
    : await page.eval(() => {
        const P = rip.place, s = P.spawn, q = P.paths.points, n = Math.max(1, Math.floor(q.length / 9));
        return [[s.x, s.z, s.yaw, s.y || 0], ...q.filter((_, i) => i % n === 0).map((p) => [p[0], p[2], Math.atan2(-p[0] || 0.1, -p[2] || 0.1), p[1]])];
      }); // prettier-ignore
  const all = [];
  for (const [x, z, yaw, y = 0] of at) {
    await page.eval(
      (x, z, yaw, y) => (rip.screen.body.put(x, y, z, yaw), (rip.screen.view.yaw = yaw), rip.screen.view.snap()),
      x,
      z,
      yaw,
      y,
    );
    await page.run(0.5);
    // the shadow pictures are made every second time: the dearer of the two counts
    for (let k = 0; k < 2; k++) all.push([[x, z, yaw, y], await page.eval((folk) => {
      const r = rip.R.r, raw = r.renderBufferDirect, eye = {}, shade = {}, tri = [0, 0];
      const kids = folk ? [] : rip.scene.children.filter((o) => o !== rip.place.group && o.visible && !o.isLight);
      kids.forEach((o) => (o.visible = false));
      r.renderBufferDirect = function (cam, scene, geo, mat, o, g) {
        const S = cam.isOrthographicCamera && cam !== rip.cam;
        let n = o.name;
        for (let p = o.parent; !n && p; p = p.parent) n = p.name && '(' + p.name + ')';
        n = n || o.type;
        if (n === '(life)') n = `(life ${Math.round((geo.index || geo.attributes.position).count / 3)} at ${o.getWorldPosition(new o.position.constructor()).toArray().map((v) => v.toFixed(0))})`;
        const q = S ? shade : eye;
        q[n] = (q[n] || 0) + 1;
        const a = r.info.render.triangles;
        const back = raw.apply(this, arguments);
        const t = (tri[+S] += r.info.render.triangles - a, r.info.render.triangles - a);
        q['# ' + n] = (q['# ' + n] || 0) + t;
        return back;
      };
      r.info.autoReset = false;
      r.info.reset();
      rip.R.render(1 / 60, rip.focus);
      const n = [r.info.render.calls, r.info.render.triangles];
      if (r.renderBufferDirect !== raw) r.renderBufferDirect = raw;
      // how long the card takes: 24 pictures and then one point read back, three times, the fastest
      const gl = r.getContext(), px = new Uint8Array(4);
      let ms = 1e9;
      for (let k = 0; k < 3; k++) {
        const t0 = performance.now();
        for (let i = 0; i < 24; i++) rip.R.render(1 / 60, rip.focus);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        ms = Math.min(ms, (performance.now() - t0) / 24);
      }
      if (r.renderBufferDirect !== raw) r.renderBufferDirect = raw;
      r.info.autoReset = true;
      kids.forEach((o) => (o.visible = true));
      return { n, tri, eye, shade, ms };
    }, !!process.env.FOLK)]), k && all.splice(-2, 2, all.at(-1)[1].n[0] > all.at(-2)[1].n[0] ? all.at(-1) : all.at(-2)); // prettier-ignore
  }
  for (const [p, r] of all)
    log(p.map((v) => +v.toFixed(1)).join(' '), 'draws', r.n[0], 'triangles', r.n[1], 'ms', r.ms.toFixed(2));
  const top = all.sort((a, b) => b[1].n[0] - a[1].n[0])[0][1];
  for (const k of ['eye', 'shade'])
    log(k + ': ' + Object.entries(top[k]).filter(([n]) => n[0] !== '#').map(([n, c]) => `${n} ${c} (${(top[k]['# ' + n] / 1000).toFixed(1)}k)`).join(' · ')); // prettier-ignore
};
