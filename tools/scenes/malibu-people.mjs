// The people of Malibu at their places, with the real folk and the real day: the car park, the lesson, somebody with a board on the steps.
//   ONLY=lot,lesson,carry node tools/look.mjs tools/scenes/malibu-people.mjs      The time of the day is searched, nobody is put anywhere
export default async ({ page, shot, log, wait }) => {
  const only = (process.env.ONLY || 'lot,lesson,carry').split(',');
  await page.play();
  await wait(600);
  await page.until('window.rip?.ready');
  await page.eval(async () => { rip.hold = true; rip.save.data.rippers.length || rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); await rip.go('roam', { at: 'malibu' }); return 0; }); // prettier-ignore
  await page.run(1.5);
  await page.eval(() => {
    const f = rip.screen.folk;
    window.at = (t) => Object.fromEntries(Object.keys(f.day.who || f.by).map((id) => { const o = f.day.where(id, t, {}); return [id, o && { x: o.x, y: o.y, z: o.z, walk: !!o.walk, act: o.act, id: o.place?.id }]; })); // prettier-ignore
    // the best moment of the next forty minutes
    window.best = (fn) => { let b = [-1, 0]; for (let t = f.now + 5; t < f.now + 2400; t += 1) { let v = 0; try { v = fn(at(t)); } catch (e) { window.why = String(e); } if (v > b[0]) b = [v, t]; } f.now = b[1] - 3; return b[0]; }; // prettier-ignore
    window.lens = (from, to, fov) => { window.shotcam?.release?.(); const p = (v) => ({ x: v[0], y: v[1], z: v[2] }); window.shotcam = rip.screen.view.rig.request({ from: () => p(from), look: () => p(to), fov: () => fov, blend: { in: 0.001, out: 0.001 }, maxTime: 1e6, priority: 9 }); }; // prettier-ignore
  });
  const go = async (name, me, views, secs = 5) => {
    await page.eval((me) => rip.screen.body.put(me[0], rip.phys.ground(me[0], 4, me[1], 0, 'crew') ?? 0, me[1], 0), me);
    await page.run(secs);
    for (const [n, from, to, fov] of views) {
      await page.eval(([a, b, c]) => lens(a, b, c), [from, to, fov]);
      await page.run(0.35);
      await shot(`${name}-${n}`);
    }
    log(name, JSON.stringify(await page.eval(() => Object.entries(rip.screen.folk.by).filter(([, p]) => p.s).map(([id, p]) => `${id.replace('malibu-', '')} ${p.what || '-'} ${p.s.x.toFixed(1)},${p.s.z.toFixed(1)}${p.where?.walk ? ' walks' : ''}`).join(' | ')))); // prettier-ignore
  };
  if (only.includes('lot')) {
    log('in the lot:', await page.eval(() => best((w) => Object.values(w).filter((p) => p && p.z > 14.9 && !p.walk).length)));
    await go('lot', [2.5, 21.5], [['arrive', [13.6, 3.7, 25.2], [12.9, 2.1, 10], 62], ['side', [19.6, 4.0, 25.4], [12.0, 2.3, 18], 60], ['wall', [9.2, 3.6, 14.9], [14.6, 2.4, 21.5], 66], ['above', [19.4, 6.6, 27.4], [11.2, 1.7, 17], 62]]); // prettier-ignore
  }
  if (only.includes('lesson')) {
    log('at the lesson:', await page.eval(() => best((w) => Object.values(w).filter((p) => p && /lesson/.test(p.id || '') && !p.walk).length)));
    await go('lesson', [4.0, 1.5], [['near', [6.2, 1.6, 2.2], [9.4, 0.8, -2.6], 50], ['sea', [11.4, 1.7, 3.6], [8.6, 1.1, -5], 55]]);
  }
  if (only.includes('carry')) {
    log('on the steps:', await page.eval(() => best((w) => { const s = (p) => (p?.walk && p.z > 9.6 && p.z < 13.8 && p.x > 10.5 && p.x < 15.5 ? 1 : 0); return s(w['malibu-wren']) + s(w['malibu-dev']); }))); // prettier-ignore
    await go('carry', [16.0, 8.4], [['steps', [10.2, 1.7, 7.4], [12.9, 1.5, 12.2], 50], ['behind', [14.4, 3.3, 16.6], [12.6, 1.0, 8], 52]], 3); // prettier-ignore
  }
};
