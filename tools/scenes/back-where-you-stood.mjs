// Every page, opened from where you stand and left with its own Back: you must stand there again, and see what you saw. PLACES=home,alley,sailport
// And a page that was opened from another page goes back to that one.
export default async ({ page, log }) => {
  const places = (process.env.PLACES || 'home,alley').split(',');
  let bad = 0;
  const is = (ok, ...what) => (ok || bad++, log(ok ? 'ok  ' : 'BAD ', ...what));
  await page.play();
  await page.eval(() => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    S.data.settings.learned = { house: 1, journal: 1, battle: 1, lesson: 1, door: 1, run: 1 };
  });
  const now = () => page.eval(() => { const m = rip.screen?.me, v = rip.screen?.view; return { name: rip.name, at: rip.place?.name, p: m && [m.x, m.y, m.z], look: v && [v.yaw, v.pitch] }; }); // prettier-ignore
  const until = async (names, secs = 14) => {
    for (let i = 0; i < secs * 4; i++) {
      await page.run(0.25);
      const q = await now();
      if (names.includes(q.name) && (q.p || !/hub|roam/.test(q.name))) return q;
    }
    return now();
  };
  const esc = () => page.eval(() => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })); }); // prettier-ignore
  const leave = async (names) => {
    for (let i = 0; i < 6; i++) {
      await esc();
      const q = await until(names, 3);
      if (names.includes(q.name)) return q;
    }
    return now();
  };
  const walk = ['hub', 'roam'];
  for (const at of places) {
    await page.eval((at) => rip.go('hub', { at }), at);
    await until(walk);
    await page.eval(() => rip.screen.view.spin(0.9, 0.12));
    await page.key('KeyW');
    await page.run(0.8);
    await page.key('KeyW', false);
    await page.run(0.8);
    for (const to of ['shop', 'box', 'bench', 'cup', 'online', 'tour']) {
      const a = await now();
      await page.eval((to) => rip.go(to), to);
      await until([to]);
      await page.run(2);
      const b = await leave(walk),
        off = b.p ? Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]) : 99,
        turned = b.look ? Math.abs(b.look[0] - a.look[0]) + Math.abs(b.look[1] - a.look[1]) : 99;
      is(walk.includes(b.name) && b.at === a.at && off < 0.15 && turned < 0.02, `${at} > ${to} > back: ${b.name} in ${b.at}, ${off.toFixed(2)} m off, turned ${turned.toFixed(3)}`); // prettier-ignore
    }
  }
  // in the middle of a cup: parts, from there the shop, and back again step by step
  const at = places[places.length - 1];
  await page.eval(() => rip.go('cup', { cup: 'alley' }));
  await until(['cup']);
  await page.run(2);
  const press = (text) => page.eval((text) => { const b = [...rip.ui.querySelectorAll('button')].find((b) => b.textContent.trim() === text); b?.click(); return !!b; }, text); // prettier-ignore
  is(await press('Parts'), 'cup: Parts');
  await until(['bench']);
  await page.run(1.5);
  is(await press('Shop'), 'bench: Shop');
  await until(['shop']);
  await page.run(2);
  const c = await leave(['bench', ...walk]);
  is(c.name === 'bench', 'shop > back:', c.name);
  await page.run(1);
  const d = await leave(['cup', ...walk]);
  is(d.name === 'cup' && d.at === at, 'bench > back:', d.name, 'in', d.at);
  log(bad ? `${bad} BAD` : 'all good');
};
