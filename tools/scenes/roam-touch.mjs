// Two thumbs, through the browser itself: how far the view turns, whether it turns when a finger lands, running and looking at once, jumping with the
// thumb that looks, and what stays pressed when a finger is taken away.
//   node tools/look.mjs tools/scenes/roam-touch.mjs --out previews/roam --size 844x390
export default async ({ page, log, shot, size: [W, H] }) => {
  const down = new Map(),
    say = (what, yes, more = '') => log(`${yes ? 'ok  ' : 'BAD '} ${what} ${more}`),
    touch = (type) => page.send('Input.dispatchTouchEvent', { type, touchPoints: [...down].map(([id, [x, y]]) => ({ id, x, y })) }), // prettier-ignore
    put = (id, x, y) => (down.set(id, [x, y]), touch('touchStart')),
    move = (id, x, y) => (down.set(id, [x, y]), touch('touchMove')),
    lift = (id) => {
      const [x, y] = down.get(id);
      down.delete(id);
      return page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] });
    },
    yaw = () => page.eval('rip.screen.parts.view.yaw'),
    at = () => page.eval('[rip.screen.parts.body.a.pos.x, rip.screen.parts.body.a.pos.z]'),
    deg = (a) => Math.round((a * 180) / Math.PI);
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const m = matchMedia.bind(window); window.matchMedia = (q) => (/hover:none/.test(q) && !window.own++ ? { matches: false } : m(q)); window.own = 0; }` }); // prettier-ignore
  await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.goto('/');
  await page.until('!!window.rip?.ready', 150000);
  await page.eval(
    `rip.hold = true, rip.save.data.rippers.length || rip.save.first('p04', { core: 'cat', name: 'Biscuit' }), 0`,
  );
  await page.eval(`rip.go('roam', { at: 'alley' }).then(() => 0)`);
  await page.run(2);
  await shot('touch-rest');
  let y = await yaw();
  await put(1, 700, 150);
  await page.run(0.1);
  say('landing turns nothing', Math.abs((await yaw()) - y) < 0.002);
  await move(1, 685, 150); // what a phone hands over all at once
  say('nor does the first bit', Math.abs((await yaw()) - y) < 0.002, deg((await yaw()) - y) + ' degrees');
  y = await yaw();
  for (let i = 1; i <= 26; i++) await move(1, 685 - i * 10, 150);
  const d = deg((await yaw()) - y);
  say('260 px are about half a turn', Math.abs(Math.abs(d) - 180) < 12, d + ' degrees');
  await lift(1);
  y = await yaw();
  const p = await at();
  await put(2, 120, 280);
  await move(2, 120, 222);
  await put(3, 640, 150);
  await move(3, 636, 150);
  for (let i = 1; i <= 20; i++) await move(3, 636 + i * 5, 150), await page.run(0.05);
  const q = await at();
  say('running and looking at once', Math.hypot(q[0] - p[0], q[1] - p[1]) > 1.5 && Math.abs((await yaw()) - y) > 0.8, `${Math.hypot(q[0] - p[0], q[1] - p[1]).toFixed(1)} m, ${deg((await yaw()) - y)} degrees`); // prettier-ignore
  await shot('touch-run');
  await lift(3);
  const [jx, jy] = await page.eval(`(() => { const r = document.querySelector('.thumbs .jump').getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; })()`); // prettier-ignore
  y = await yaw();
  await put(4, jx, jy);
  await page.run(0.15);
  const up = await page.eval('rip.screen.parts.body.p.vy');
  await move(4, jx - 21, jy);
  for (let i = 1; i <= 8; i++) await move(4, jx - 21 - i * 8, jy);
  say('jumps, and the same thumb turns the view', up > 0.5 && Math.abs((await yaw()) - y) > 0.4, `${up.toFixed(1)} m/s, ${deg((await yaw()) - y)} degrees`); // prettier-ignore
  await lift(4);
  await lift(2);
  await page.run(0.1);
  say(
    'nothing stays pressed',
    await page.eval('(({ hands: h }) => !h.down.size && !h.run.x && !h.run.z)(rip.screen.parts)'),
  );
  await page.run(1);
  await shot('touch-hint');
};
