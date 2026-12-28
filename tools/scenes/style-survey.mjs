// Every place as the player sees it, and what flickers there.
//   PLACES=mexico,orem   N=8 views per place   AT='[[x,y,z,yaw,pitch?],..]' own spots instead   FLICKER=0 skips the second look
// Pictures: <place>-<n>.jpg, and <place>-<n>-z.jpg with flickering pixels in red: the same picture drawn with another near plane. Where two
// surfaces lie in one another the winner changes, everywhere else nothing does.
export default async ({ page, shot, log, wait }) => {
  const ids = (process.env.PLACES || 'alley').split(','), N = +process.env.N || 8, own = JSON.parse(process.env.AT || 'null');
  await page.until('window.rip?.ready', 60000);
  await page.play();
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); });
  for (const id of ids) {
    const t0 = Date.now();
    await page.eval((id) => void rip.go('roam', { at: id }), id);
    for (let i = 0; i < 400 && !(await page.eval((id) => !!rip.screen?.me && rip.place?.group.visible, id)); i++) await page.run(0.05), await wait(30);
    const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
    for (let i = 0; i < 300 && (await covered()); i++) await page.run(0.1), await wait(60);
    await page.run(0.6);
    const at = own || await page.eval((N) => {
      const p = rip.place, s = p.spawn, out = [[s.x, s.y, s.z, s.yaw]], P = (p.paths?.points || []).map(([x, y, z], i) => [x, y, z, i]);
      for (const k of Object.values(p.spots)) if (out.length < 3) { const r = 3.4, a = (k.yaw || 0); P.push([k.x + Math.sin(a) * r, k.y ?? rip.square.y, k.z + Math.cos(a) * r, -1, a + Math.PI]); }
      while (out.length < N && P.length) { // the farthest from all so far
        let b = 0, bd = -1;
        P.forEach((q, i) => { const d = Math.min(...out.map((o) => Math.hypot(o[0] - q[0], (o[1] - q[1]) * 2, o[2] - q[2]))); if (d > bd) (bd = d), (b = i); });
        const [q] = P.splice(b, 1); if (bd < 2) break;
        // look along the way that leads on, or at the middle
        let yaw = q[4];
        if (yaw === undefined) { const l = p.paths.links.find(([a, c]) => a === q[3] || c === q[3]), o = l && p.paths.points[l[0] === q[3] ? l[1] : l[0]]; yaw = o ? Math.atan2(-(o[0] - q[0]), -(o[2] - q[2])) : 0; }
        out.push([q[0], q[1], q[2], yaw]);
      }
      return out;
    }, N);
    for (const [i, p] of at.entries()) {
      await page.eval((p) => { const { body, view } = rip.screen; body.put(p[0], p[1], p[2], p[3]); view.yaw = p[3]; view.pitch = p[4] ?? view.pitch; view.snap(); }, p);
      await page.run(0.5);
      await page.eval(() => rip.ui.style.visibility = 'hidden');
      await shot(`${id}-${i}`);
      if (process.env.FLICKER !== '0') {
        const z = await page.eval(() => {
          const R = rip.R, gl = R.r.getContext(), W = R.W, H = R.H, get = () => { const b = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
          const n0 = R.cam.near, pics = [], still = [], pn = performance.now, dn = Date.now, t0 = pn.call(performance), d0 = dn(); performance.now = () => t0; Date.now = () => d0; R.render(0, rip.focus);
          for (const k of [1, 1.013, 1.031, 1.057, 0.983]) { R.cam.near = n0 * k; R.render(0, rip.focus); pics.push(get()); R.cam.near = n0; R.render(0, rip.focus); still.push(get()); }
          performance.now = pn; Date.now = dn; R.cam.near = n0; R.render(0, rip.focus);
          const hot = new Uint8Array(W * H); let n = 0; const A = pics[0];
          for (let i = 0; i < W * H; i++) { let m = 0; for (let k = 1; k < 5; k++) { const B = pics[k]; m = Math.max(m, Math.abs(A[i * 4] - B[i * 4]) + Math.abs(A[i * 4 + 1] - B[i * 4 + 1]) + Math.abs(A[i * 4 + 2] - B[i * 4 + 2])); } let c = 0; if (m > 40) for (const B of still) c = Math.max(c, Math.abs(A[i * 4] - B[i * 4]) + Math.abs(A[i * 4 + 1] - B[i * 4 + 1]) + Math.abs(A[i * 4 + 2] - B[i * 4 + 2])); if (m > 40 && c < 12) { hot[i] = 1; n++; } }
          // the pixels as cells of 16, and what the two surfaces there are
          const cells = new Map(); for (let i = 0; i < W * H; i++) if (hot[i]) { const x = i % W, y = (i / W) | 0, c = (x >> 5) + ',' + (y >> 5); cells.set(c, (cells.get(c) || 0) + 1); }
          window.__hot = { hot, A, W, H };
          return { n, cells: [...cells].filter((c) => c[1] > 12).sort((a, b) => b[1] - a[1]).slice(0, 12) };
        });
        log(`${id}-${i}`, 'at', JSON.stringify(p.map((v) => +v.toFixed(2))), 'flicker px', z.n);
        if (z.n > 150) {
          await page.eval(() => { const { hot, A, W, H } = __hot, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H);
            for (let i = 0; i < W * H; i++) { const y = H - 1 - ((i / W) | 0), j = (y * W + (i % W)) * 4, g = (A[i * 4] + A[i * 4 + 1] + A[i * 4 + 2]) / 3 * .6 + 60; d.data[j] = hot[i] ? 255 : g; d.data[j + 1] = hot[i] ? 0 : g; d.data[j + 2] = hot[i] ? 0 : g; d.data[j + 3] = 255; }
            x.putImageData(d, 0, 0); c.id = 'zz'; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9999'; document.body.append(c); });
          await shot(`${id}-${i}-z`);
          await page.eval(() => document.querySelector('#zz').remove());
        }
      }
    }
    log(id, at.length, 'views,', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(page.errors.slice(0, 2)));
  }
};
