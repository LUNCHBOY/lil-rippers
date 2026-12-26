// The water balloons in the alley: what is seen against what counts. The hook goes down at 200 places and moments; where the paper string crosses the
// loop of a balloon in the picture, the balloon has to hang on it.   node tools/look.mjs tools/scenes/games-seen.mjs
export default async ({ page, log }) => {
  await page.play();
  await page.eval(async () => { const S = rip.save; if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' }); await rip.go('roam', { at: 'alley' }); });
  await page.run(0.6);
  const r = await page.eval(async () => {
    const g = rip.place.secrets.list.find((q) => q.id === 'alley.yoyo'), { THREE } = await import('/js/render.js'), V = THREE.Vector3;
    const real = rip.R.r.render; rip.R.r.render = () => {};
    const K = rip.screen.parts.hands.down, out = { n: 0, seen: 0, counted: 0, seenNot: 0, notSeen: 0, rest: 0, restTouch: 0, tips: [], far: [] };
    const px = (x, y, z) => { const v = new V(x, y, z).project(rip.cam); return [v.x * 640, -v.y * 360]; };
    const rnd = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let c = 0; c < 200; c++) {
      g.begin(); const tub = rip.place.secrets.list.find((q) => q.all && q.near), strip = g.api.root.getObjectByName('paper string');
      for (let i = 0; i < 24; i++) rip.step(1 / 30);
      const kx = rnd() < 0.5 ? 'KeyA' : 'KeyD', kz = rnd() < 0.5 ? 'KeyW' : 'KeyS';
      const nx = (rnd() * 24) | 0, nz = (rnd() * 20) | 0;
      for (let i = 0; i < 24; i++) { i < nx ? K.add(kx) : K.delete(kx); i < nz ? K.add(kz) : K.delete(kz); rip.step(1 / 30); }
      K.delete(kx); K.delete(kz);
      // drawn: does the strip cross a ring of rubber or enter the water in a balloon?
      const look = () => {
        const p = strip.position, wl = [px(p.x, Math.max(p.y, 0.255), p.z), px(p.x, p.y + 0.19, p.z)];
        let hit = 0;
        for (const m of tub.all) {
          if (m.position.y > 0.3) continue;
          const mid = new V(0, 0.108, 0).applyEuler(m.rotation).add(m.position), a = px(mid.x, mid.y, mid.z), R = Math.hypot(px(mid.x, mid.y + 0.03, mid.z)[1] - a[1]);
          // the segment to the middle of the ring
          const [s, e] = wl, dx = e[0] - s[0], dy = e[1] - s[1], t = Math.max(0, Math.min(1, ((a[0] - s[0]) * dx + (a[1] - s[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(s[0] + dx * t - a[0], s[1] + dy * t - a[1]);
          const b = px(m.position.x, m.position.y, m.position.z), B = Math.abs(px(m.position.x, m.position.y + 0.068, m.position.z)[1] - b[1]) * 1.15, w = Math.hypot(s[0] - b[0], s[1] - b[1]);
          if (d < R && w < B) hit = 1; // crosses the ring, and goes into the water where the balloon is
        }
        return hit;
      };
      out.rest++; out.tips.push(+(strip.position.y - 0.255).toFixed(3));
      let seen = 0, got = 0; K.add('Space');
      for (let i = 0; i < 14; i++) { rip.step(1 / 30); if (tub.near().load >= 0) { got = 1; break; } if (i > 5) seen ||= look(); }
      if (!got) out.far.push(+tub.near().near.toFixed(3));
      K.delete('Space'); out.n++; out.seen += seen || got; out.counted += got; if (seen && !got) out.seenNot++;
      g.quit(); rip.step(1 / 30);
      if (c % 20 === 0) await new Promise((q) => setTimeout(q));
    }
    rip.R.r.render = real; out.tips = [Math.min(...out.tips), Math.max(...out.tips)]; out.far = out.far.sort((a, b) => a - b).slice(0, 5);
    return out;
  });
  // at the very edge of a loop the eye does not know either: one in fifty
  log(r.seen > 60 && r.seenNot * 50 <= r.seen ? 'ok ' : 'NOT', 'balloons', JSON.stringify(r));
};
