// A city with somebody in it: over the shoulder, every thing to touch, a battle at the bowl. CITY=mexico, ONLY=roam,touch,hide,battle,cost,sound,leave,doors
export default async ({ page, shot, wait, log }) => {
  const id = process.env.CITY || 'mexico',
    only = (process.env.ONLY || 'roam').split(',');
  await page.play();
  await page.eval(async (id) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    void rip.go('roam', { at: id });
  }, id);
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  log(await page.eval(() => rip.name + ' ' + rip.place?.name + ' ' + (rip.err || '')));
  if ((await page.eval(() => rip.place?.name)) !== id)
    return log('did not get there:', JSON.stringify(page.errors.slice(0, 6)));
  // the curtain lifts by the clock on the wall
  await wait(2500);
  await page.run(1);
  const put = async (x, z, yaw, y = 0) => {
      await page.eval((x, z, yaw, y) => {
        rip.screen.body.put(x, y, z, yaw);
        rip.screen.view.yaw = yaw;
        rip.screen.view.snap();
      }, x, z, yaw, y); // prettier-ignore
      await page.run(0.6);
    },
    AT = await page.eval(() => {
      const P = rip.place, s = P.spawn, q = P.paths.points;
      return [[s.x, s.z, s.yaw, s.y || 0], ...[4, 15, 18, 21, 25, 33].filter((i) => q[i]).map((i) => [q[i][0], q[i][2], Math.atan2(-q[i][0] || 0.1, -q[i][2] || 0.1), q[i][1]])];
    }); // prettier-ignore
  if (only.includes('roam')) for (const [i, p] of AT.entries()) await put(...p), await shot('live-' + i);
  if (only.includes('touch'))
    for (const t of (await page.eval(() => rip.place.touch.map(({ id, x, y, z, r }) => ({ id, x, y, z, r })))).filter(
      (t) => !process.env.ID || process.env.ID.split(',').includes(t.id),
    )) {
      // prettier-ignore
      // stand where there is room, as near as it needs, and look at it
      const p = await page.eval((t) => {
        const f = rip.place.map.place, P = rip.screen.sim?.phys || rip.screen.phys;
        let best = null;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * 6.283, x = t.x + Math.sin(a) * t.r * 0.72, z = t.z + Math.cos(a) * t.r * 0.72;
          const g = P ? P.ground(x, t.y + 0.6, z, 0, 'crew') : t.y > 2 ? t.y - 0.6 : 0,
            d = P ? Math.min(...[0.5, 1, 1.6].map((h) => P.near(x, g + h, z, 0, 'crew').d)) : 1;
          if (d > 0.3 && (!best || d > best.d) && f) best = { x, z, y: g, yaw: a + Math.PI, d };
        }
        return best;
      }, t); // prettier-ignore
      if (!p) {
        log(t.id, 'NO ROOM');
        continue;
      }
      await put(p.x, p.z, p.yaw, p.y);
      const got = await page.eval(() => rip.screen.near?.id);
      log(t.id, 'offered:', got);
      if (got !== t.id) {
        await shot('touch-' + t.id);
        continue;
      }
      await page.key('KeyE');
      await page.key('KeyE', false);
      await page.run(0.8);
      await shot('touch-' + t.id);
    }
  if (only.includes('hide')) {
    const h = await page.eval(() => (({ x, y, z }) => ({ x, y, z }))(rip.place.hide));
    await page.eval(
      (h) => (
        rip.screen.body.put(
          h.x + 0.9,
          rip.screen.sim?.phys?.ground(h.x + 0.9, h.y + 1, h.z + 1.5, 0, 'crew') ?? (h.y < -1 ? h.y - 0.4 : 0),
          h.z + 1.5,
          -2.9,
        ),
        (rip.screen.view.yaw = -2.6),
        rip.screen.view.snap()
      ),
      h,
    );
    await page.run(0.5);
    await page.eval(() => rip.place.hide.act());
    await page.run(1.2);
    await shot('hide');
  }
  if (only.includes('sound'))
    log('sounds:', await page.eval(async (id) => {
      const { SOUNDS } = await import('/js/rip/cities/kit/sound.js'), S = await import('/js/rip/fx/speaker.js'), own = (await import(`/js/rip/cities/${id}/life.js`)).MAKE || {};
      S.open();
      for (let i = 0; i < 40 && !S.parts(); i++) await new Promise((r) => setTimeout(r, 25));
      if (!S.parts()) return 'no audio here';
      const bad = [], all = { ...SOUNDS, ...own };
      for (const [k, f] of Object.entries(all)) try { f.play(new S.Take(S.parts(), 0.1)); } catch (e) { bad.push(k + ': ' + e.message); }
      return bad.join('; ') || Object.keys(all).length + ' run';
    }, id)); // prettier-ignore
  if (only.includes('cost'))
    for (const p of AT) {
      await put(...p);
      log(await page.eval(() => {
        const r = rip.R.r, top = (L) => [0, 1].map((k) => Math.max(...L.map((a) => a[k]))).join(' draws, '), alone = [];
        r.info.autoReset = false;
        const kids = rip.scene.children.filter((o) => o !== rip.place.group && o.visible && !o.isLight);
        kids.forEach((o) => (o.visible = false));
        for (let i = 0; i < 4; i++) { r.info.reset(); rip.R.render(1 / 60, rip.focus); alone.push([r.info.render.calls, r.info.render.triangles]); }
        kids.forEach((o) => (o.visible = true));
        return `the place alone ${top(alone)} triangles`;
      })); // prettier-ignore
    }
  if (only.includes('battle')) {
    await page.eval(async (id) => void rip.go('battle', { at: id, spot: 'main', seats: [{ person: 'p04', ripper: rip.save.active(), name: 'a' }, { person: 'p11', ripper: rip.save.active(), name: 'b' }], me: 0 }), id); // prettier-ignore
    for (let i = 0; i < 8; i++) {
      await page.run(1.4);
      await shot('battle-' + i);
    }
    log(await page.eval(() => 'after: ' + rip.name + ' ' + (rip.err || '')));
  }
  if (only.includes('leave')) {
    // travel on: the memory comes back, nobody complains
    const n = () =>
      page.eval(
        () => [rip.R.r.info.memory.geometries, rip.R.r.info.memory.textures].join(' geometries, ') + ' textures',
      );
    log('here:', await n());
    await page.eval(async () => void (await rip.visit('alley')));
    await page.run(0.5);
    log('in the alley:', await n());
    await page.eval(async (id) => void (await rip.visit(id)), id);
    await page.run(0.5);
    log('back:', await n());
  }
  if (only.includes('doors'))
    for (const k of await page.eval(() => Object.keys(rip.place.doors))) {
      if ((await page.eval(() => rip.name)) !== 'roam') {
        await page.eval((id) => void rip.go('roam', { at: id }), id);
        for (let i = 0; i < 40 && !(await page.eval(() => rip.name === 'roam' && !!rip.screen?.me)); i++) await page.run(0.1), await wait(100); // prettier-ignore
        await page.run(1);
      }
      const d = await page.eval((k) => (({ x, y, z, yaw }) => ({ x, y, z, yaw }))(rip.place.doors[k]), k);
      await put(d.x + Math.sin(d.yaw) * 0.9, d.z + Math.cos(d.yaw) * 0.9, d.yaw + Math.PI, d.y || 0);
      const hint = await page.eval(() => (rip.screen.near?.kind || 'nothing') + ' ' + (rip.screen.near?.words || ''));
      await page.key('KeyE');
      await page.key('KeyE', false);
      for (let i = 0; i < 40 && (await page.eval(() => rip.name)) === 'roam'; i++) await page.run(0.1), await wait(100);
      await wait(600);
      await page.run(1.5);
      log('door', k, '· hint:', hint, '· leads to:', await page.eval(() => rip.name + ' ' + (rip.err || '')));
      await shot('door-' + k);
    }
  log('errors:', JSON.stringify(page.errors.slice(0, 8)));
};
