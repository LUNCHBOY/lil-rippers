// Does every press arrive in a small game? The words with a thumb, as a phone does it; a key let go and pressed again between two pictures.
//   AT=orem node tools/look.mjs tools/scenes/games-input.mjs --size 844x390 --out previews/games
export default async ({ page, log, shot, size: [W, H] }) => {
  const at = process.env.AT || 'orem',
    say = (what, yes, more = '') => log(`${yes ? 'ok ' : 'NOT'} ${what} ${more}`),
    touch = (type, ...p) => page.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y]) => ({ id: 1, x, y })) }),
    one = () => page.eval('const o = rip.screen.parts.hands.act; [o.held, o.hit, o.let].map(Number).join("")'.replace('const o', 'var o')); // prettier-ignore
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const m = matchMedia.bind(window); window.matchMedia = (q) => (/hover:none/.test(q) && !window.own++ ? { matches: false } : m(q)); window.own = 0; }` }); // prettier-ignore
  await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.goto('/');
  await page.until('!!window.rip?.ready', 60000);
  await page.eval(`rip.hold = true, rip.save.data.rippers.length || rip.save.first('p04', { core: 'cat', name: 'Biscuit' }), 0`); // prettier-ignore
  await page.eval((at) => rip.go('roam', { at }).then(() => 0), at);
  await page.run(1);
  await page.eval(() => {
    const g = rip.place.secrets.list.find((q) => q.name === 'game'),
      [x, y, z] = g.o.at;
    rip.screen.body.put(x + 0.4, rip.phys.ground(x + 0.4, y + 1, z + 0.4, 0, 'crew'), z + 0.4, 0);
    rip.screen.parts.hands.device = 'touch';
    g.begin();
  });
  await page.run(1.2);
  const [x, y, text] = await page.eval(() => { const r = document.querySelector('.hint').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, document.querySelector('.hint').textContent]; }); // prettier-ignore
  await shot('thumb-' + at);
  // the left end of the words lies in the half where the stick is
  for (const [where, dx] of [['on the words', 0], ['on their left end', -70]]) { // prettier-ignore
    await touch('touchStart', [x + dx, y]);
    await page.run(0.02);
    const a = await one();
    await page.run(0.8);
    const b = await one();
    await touch('touchEnd');
    await page.run(0.02);
    const c = await one();
    say(`${at}, "${text}", a thumb ${where}`, a === '110' && b === '100' && c === '001', [a, b, c].join(' '));
    await page.run(5);
  }
  // keys: held, then let go and pressed again before the next picture
  await page.key('KeyE');
  await page.run(0.3);
  await page.key('KeyE', false);
  await page.key('KeyE');
  const got = [];
  for (let i = 0; i < 3; i++) await page.run(0.017), got.push(await one());
  await page.key('KeyE', false);
  await page.run(0.017);
  got.push(await one());
  say('let go and pressed again between two pictures', got.join(' ') === '001 110 100 001', got.join(' '));
  // and one that comes and goes between two
  await page.run(0.2);
  await page.key('Space');
  await page.key('Space', false);
  await page.run(0.017);
  const a = await one();
  await page.run(0.017);
  say('a tap between two pictures', a === '110' && (await one()) === '001', a);
};
