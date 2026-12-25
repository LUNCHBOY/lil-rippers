// The camera stays behind the player: along a wall, while talking, with the Lil Ripper out. SIDE=0.35 tries another place over the shoulder.
// It says how far the picture turned or slid by itself, which should be nothing
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async (side) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    const { T } = await import('/js/tuning.js'), { SMALL } = await import('/js/rip/roam/indoor.js'); // prettier-ignore
    if (side !== null) (T.camera.side = side), (SMALL.side = Math.min(side, SMALL.side));
    await rip.go('roam', { at: 'alley' });
    // beside the body as the camera sees it: metres to the right. And how far the picture has turned against the player's own yaw
    window.seen = () => {
      const c = rip.cam, m = rip.screen.me, v = rip.screen.view, f = c.getWorldDirection(c.position.clone()); // prettier-ignore
      const y = Math.atan2(f.x, f.z), dx = m.x - c.position.x, dz = m.z - c.position.z; // prettier-ignore
      return { side: +(dx * Math.cos(y) - dz * Math.sin(y)).toFixed(2), back: +Math.hypot(dx, dz).toFixed(2), turned: +(((y - v.yaw + 9.4248) % 6.2832) - 3.1416).toFixed(2) }; // prettier-ignore
    };
  }, process.env.SIDE ? +process.env.SIDE : null); // prettier-ignore
  await page.run(2.5);
  const say = async (t) => log(t, JSON.stringify(await page.eval('seen()')));
  await say('start');
  await shot('root-0');
  await page.key('KeyW');
  const all = [];
  for (let i = 0; i < 24; i++) await page.run(0.2), all.push(await page.eval('seen()'));
  await page.key('KeyW', false);
  const w = (k) => [Math.min(...all.map((a) => a[k])), Math.max(...all.map((a) => a[k]))].join(' .. ');
  log('running: side', w('side'), '· back', w('back'), '· turned', w('turned'));
  await shot('root-1');
  await page.run(0.8);
  await page.key('KeyF');
  await page.key('KeyF', false);
  await page.run(1.8);
  await say('Lil Ripper out');
  await shot('root-2');
  await page.key('KeyF');
  await page.key('KeyF', false);
  await page.run(1);
  await page.eval(() => {
    const { folk, body, view } = rip.screen;
    for (const p of folk.people) {
      if (p.id[0] !== 'p' || Math.abs(p.s.y || 0) > 0.3 || p.s.vx || p.s.vz) continue;
      const a = p.s.yaw || 0, at = { x: p.s.x + Math.sin(a) * 1.3, y: 0, z: p.s.z + Math.cos(a) * 1.3, yaw: a + Math.PI }; // prettier-ignore
      if (folk.near(at)?.who !== p.id || rip.phys.ground(at.x, 1.5, at.z, 0, 'crew') > 0.1) continue;
      body.put(at.x, 0, at.z, at.yaw), (view.yaw = at.yaw), view.snap();
      return;
    }
  });
  await page.run(0.4);
  await page.eval(() => { const s = rip.screen; if (s.near?.id) s.folk.talk(s.near.id); }); // prettier-ignore
  await page.run(1);
  await say('talking');
  await shot('root-3');
  // back against a wall, three walls and a corner: over the head, never into it
  for (const [i, back] of [0, 1.57, 3.14, 4.4].entries()) {
    await page.eval((back) => {
      const s = rip.screen, m = s.me, d = rip.phys.ray(0, 1, 6, Math.sin(back), 0, Math.cos(back), 12, 0, 0.3, 'crew'), k = Math.max(0, d - 0.05); // prettier-ignore
      s.body.put(Math.sin(back) * k, rip.phys.ground(Math.sin(back) * k, 1.5, 6 + Math.cos(back) * k, 0, 'crew'), 6 + Math.cos(back) * k, back + Math.PI);
      s.view.yaw = back + Math.PI;
      s.view.snap();
    }, back); // prettier-ignore
    await page.run(0.8);
    await say('back to the wall ' + i);
    await shot('root-wall-' + i);
  }
};
