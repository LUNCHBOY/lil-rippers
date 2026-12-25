// The real thing: you walk up to somebody, talk, battle, and come back.  WHO=p04
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(() => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p01', { core: 'cat', name: 'Biscuit' });
    S.data.settings.folk = {};
    void rip.go('roam', { at: 'alley' });
  });
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me && !!rip.screen.folk)); i++) await page.run(0.05);
  await page.run(1);
  const s = await page.eval(async (id) => {
    for (let i = 0; i < 200 && !rip.screen?.folk; i++) await new Promise((r) => setTimeout(r, 50));
    const f = (window.folk = rip.screen.folk);
    f.now = 105;
    for (let i = 0; i < 40; i++) f.update(1 / 60, rip.screen.me || { x: 0, y: 0, z: 17, yaw: 0 });
    const list = f.people.filter((p) =>
      id ? p.id === id : p.id[0] === 'p' && !p.where.walk && p.where.place.y === 0 && p.what !== 'duel',
    );
    const p = list[0];
    return {
      ids: f.people.map((p) => p.id + ':' + p.what),
      who: p?.id,
      x: p?.s.x,
      z: p?.s.z,
      yaw: p?.s.yaw,
      keys: Object.keys(rip.screen),
    };
  }, process.env.WHO || '');
  log(JSON.stringify(s));
  await page.eval((s) => {
    const b = rip.screen.body,
      d = 1.25,
      x = s.x + Math.sin(s.yaw) * d,
      z = s.z + Math.cos(s.yaw) * d;
    b.put(x, 0, z, Math.atan2(s.x - x, s.z - z));
    rip.screen.view.yaw = Math.atan2(s.x - x, s.z - z) + 0.5;
  }, s);
  await page.run(1);
  await shot('meet-1-near');
  log('offer', await page.eval(() => JSON.stringify(folk.near(rip.screen.me))));
  log('said', await page.eval((w) => JSON.stringify(folk.talk(w)), s.who));
  await page.run(0.9);
  await shot('meet-2-talk');
  log('offer', await page.eval(() => JSON.stringify(folk.near(rip.screen.me))));
  // straight to the end of a battle: the battle screen itself is somebody else's
  await page.eval(async (w) => {
    const go = rip.go;
    let o;
    rip.go = (name, opts) => ((o = opts), Promise.resolve());
    folk.battle(w);
    rip.go = go;
    window.seats = o.seats.map((q) => q.person?.id || q.person);
    await o.onEnd({ won: true });
  }, s.who);
  log('battle for', await page.eval(() => JSON.stringify(seats)));
  await page.run(2.2);
  await page.eval(() => {
    window.folk = rip.screen.folk;
  });
  await shot('meet-3-back');
  log('memory', await page.eval(() => JSON.stringify(rip.save.data.settings.folk)));
  await page.run(5);
  log('again', await page.eval((w) => JSON.stringify(folk.talk(w).lines), s.who));
  await page.run(0.8);
  await shot('meet-4-again');
};
