// The alley with everybody in it: what a player sees, over the shoulder. Then a battle at the public bowl. ONLY=roam,touch,battle,cost
const AT = {
  spawn: [0, 17, Math.PI, 0],
  shops: [0.2, 11.6, Math.PI, 0],
  bend: [1.2, 6.2, 2.5, 0],
  yard: [4.2, 1.2, 2.5, 0],
  bath: [4.0, -12.8, Math.PI, 0],
  back: [4.0, -9.4, 0.1, 0],
  homeward: [0, 9.6, 0, 0],
  deck: [9.9, 3.6, -2.6, 2.9],
  garden: [0.7, -9.0, 0.1, 0],
}; // prettier-ignore
export default async ({ page, shot, log }) => {
  const only = (process.env.ONLY || 'roam').split(',');
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    void rip.go('roam', { at: 'alley' });
  });
  for (let i = 0; i < 60 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  log(await page.eval(() => rip.name + ' ' + rip.place?.name + ' ' + (rip.err || '')));
  await page.run(1);
  const put = async (x, z, yaw, y) => {
    await page.eval((x, z, yaw, y) => {
      rip.screen.body.put(x, y, z, yaw);
      rip.screen.view.yaw = yaw;
      rip.screen.view.snap();
    }, x, z, yaw, y); // prettier-ignore
    await page.run(0.6);
  };
  if (only.includes('roam'))
    for (const [n, p] of Object.entries(AT)) {
      await put(...p);
      await shot('live-' + n);
    }
  if (only.includes('touch')) {
    for (const id of await page.eval(() => rip.place.touch.map((t) => t.id))) {
      const t = await page.eval((id) => (({ x, y, z }) => ({ x, y, z }))(rip.place.touch.find((t) => t.id === id)), id),
        [dx, dz, yaw] = { bell: [0, 1, Math.PI], capsules: [0.35, 0.5, Math.PI + 0.61], chime: [0, -0.9, 0], cat: [-0.5, -0.7, 0.6] }[id]; // prettier-ignore
      await put(t.x + dx, t.z + dz, yaw, id === 'chime' ? 2.9 : 0);
      log(id, 'offered:', await page.eval(() => rip.screen.near?.id));
      await page.key('KeyE');
      await page.key('KeyE', false);
      await page.run(0.9);
      await shot('touch-' + id);
    }
  }
  if (only.includes('sound'))
    log('sounds:', await page.eval(async () => {
      const { MAKE } = await import('/js/rip/alley/sound.js'), S = await import('/js/rip/fx/speaker.js');
      S.open();
      for (let i = 0; i < 40 && !S.parts(); i++) await new Promise((r) => setTimeout(r, 25));
      if (!S.parts()) return 'no audio here';
      const bad = [];
      for (const [k, f] of Object.entries(MAKE)) try { f(new S.Take(S.parts(), 0.2)); } catch (e) { bad.push(k + ': ' + e.message); }
      return bad.join('; ') || Object.keys(MAKE).length + ' run';
    })); // prettier-ignore
  if (only.includes('cost')) {
    for (const n of ['spawn', 'bend', 'yard', 'back', 'deck']) {
      await put(...AT[n]);
      log(n, await page.eval(() => {
        const r = rip.R.r, q = [];
        r.info.autoReset = false;
        for (let i = 0; i < 6; i++) { r.info.reset(); rip.step(1 / 60); q.push([r.info.render.calls, r.info.render.triangles]); }
        const alone = [];
        const kids = rip.scene.children.filter((o) => o !== rip.place.group && o.visible && !o.isLight);
        kids.forEach((o) => (o.visible = false));
        for (let i = 0; i < 4; i++) { r.info.reset(); rip.R.render(1 / 60, rip.focus); alone.push([r.info.render.calls, r.info.render.triangles]); }
        kids.forEach((o) => (o.visible = true));
        const top = (L) => [0, 1].map((k) => Math.max(...L.map((a) => a[k]))).join(' draws, ');
        return `everything ${top(q)} triangles; the place alone ${top(alone)} triangles`;
      })); // prettier-ignore
    }
  }
  if (only.includes('battle')) {
    await page.eval(async () => void rip.go('battle', { at: 'alley', spot: 'yard', seats: [{ person: 'p04', ripper: rip.save.active(), name: 'a' }, { person: 'p11', ripper: rip.save.active(), name: 'b' }], me: 0 })); // prettier-ignore
    for (let i = 0; i < 5; i++) {
      await page.run(1.5);
      await shot('battle-' + i);
    }
  }
};
