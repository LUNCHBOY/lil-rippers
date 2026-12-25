// Three things for real: draw calls with and without people, somebody stepping round you, and the battle screen itself.  WHO=p11 N=7
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval((me) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first(me, { core: 'cat', name: 'Biscuit' });
    S.data.settings.folk = {};
    void rip.go('roam', { at: 'alley' });
  }, 'p01');
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me && !!rip.screen.folk)); i++) await page.run(0.05);
  await page.run(1);
  // draws in one picture of the yard
  const draws = (on) =>
    page.eval((on) => {
      const f = rip.screen.folk,
        r = rip.R.r,
        auto = r.info.autoReset;
      f.root.visible = on;
      r.info.autoReset = false;
      r.info.reset();
      rip.R.render(1 / 60, rip.focus);
      const n = [r.info.render.calls, r.info.render.triangles];
      r.info.autoReset = auto;
      f.root.visible = true;
      return n;
    }, on);
  await page.eval(() => {
    rip.screen.body.put(3, 0, 0.9, 2.4);
    rip.screen.view.yaw = 2.4;
    rip.screen.view.snap?.();
  });
  await page.run(1);
  try {
    log('draws', 'with', await draws(true), 'without', await draws(false));
  } catch (e) {
    log('draws not measured', String(e).slice(0, 200));
  }
  // in the way of whoever walks: how near do they come?
  await page.eval(() => {
    window.done = {};
    window.block = () => {
      const f = rip.screen.folk;
      for (let k = 0; k < 900; k++) {
        const p = f.people.find(
          (p) => !done[p.id] && p.where?.walk && p.s.y < 0.1 && Math.hypot(p.s.vx, p.s.vz) > 0.5 && p.id !== 'p14',
        );
        if (p) {
          done[p.id] = 1;
          window.walker = p;
          window.least = 9;
          const o = f.day.where(p.id, f.now + 2.6, {}),
            free = rip.phys.near(o.x, o.y + 0.7, o.z, 0, 'crew').d;
          // in a seat or a wall you cannot stand yourself
          if ((!o.walk && o.place.seat) || free < 0.24) continue;
          rip.screen.body.put(o.x, o.y, o.z, Math.atan2(p.s.x - o.x, p.s.z - o.z));
          return { id: p.id, still: !o.walk, to: o.walk ? o.to.id : o.place.id };
        }
        f.now += 0.5;
        f.update(1 / 60, rip.screen.me);
      }
      return null;
    };
  });
  for (let n = 0; n < +(process.env.N || 7); n++) {
    const s = await page.eval(() => block());
    if (!s) break;
    for (let i = 0; i < 3; i++) {
      await page.run(
        1.1,
        'least = Math.min(least, Math.hypot(walker.s.x - rip.screen.me.x, walker.s.z - rip.screen.me.z))',
      );
      if (n < 2) await shot(`aside-${n + 1}-${i + 1}`);
    }
    log(s.id, s.still ? '(arrives there)' : '', 'to ' + s.to + ', nearest', await page.eval(() => least.toFixed(2)));
  }
  // the battle screen, not a stand-in
  await page.eval((w) => void rip.screen.folk.battle(w), process.env.WHO || 'p11');
  await page.run(3);
  await shot('battle-real');
  log(
    'screen',
    await page.eval(() =>
      JSON.stringify({
        folk: !!rip.screen?.folk,
        keys: Object.keys(rip.screen || {}).slice(0, 14),
        text: rip.ui.innerText.slice(0, 160),
      }),
    ),
  );
};
