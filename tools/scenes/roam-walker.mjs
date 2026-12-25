// Walker next to the player, fed with nothing but app.screen.me: both have to move alike. Then the controller and thumbs.
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    S.data.who = 'p04';
    S.data.settings.learned = { 'roam run': 9, 'roam look': 9, 'roam jump': 9, 'roam sprint': 9, 'roam ripper': 9 };
    await rip.go('roam', { at: 'alley' });
    const { Walker } = await import('/js/rip/roam/walker.js');
    const w = (window.w = new Walker('p04', rip.phys));
    rip.scene.add(w.root);
    const s = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, move: 0 };
    rip.each((dt) => {
      // through text and back, as it would come over the net
      Object.assign(s, JSON.parse(JSON.stringify(rip.screen.me)));
      s.x += 0.9;
      w.update(dt, s, rip.cam);
    });
    rip.screen.body.put(-0.6, 0, 15.6, Math.PI);
    rip.screen.view.yaw = Math.PI;
  });
  await page.run(0.6);
  await page.key('KeyW');
  for (let i = 0; i < 8; i++) {
    if (i === 4) await page.key('Space');
    await page.run(0.1);
    await shot(`walker-${i}`);
  }
  await page.key('Space', false);
  await page.key('KeyW', false);
  await page.eval(() => w.dispose());
  // ---- a controller
  const pad = (axes, down = []) =>
    page.eval((axes, down) => {
      const g = { axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: +down.includes(i) })) }; // prettier-ignore
      rip.pads = () => [g];
    }, axes, down); // prettier-ignore
  const me = () => page.eval(() => ({ x: +rip.screen.me.x.toFixed(2), z: +rip.screen.me.z.toFixed(2), y: +rip.screen.me.y.toFixed(2), yaw: +rip.screen.view.yaw.toFixed(2), dev: rip.screen.hands?.device })); // prettier-ignore
  await page.run(0.8);
  log('pad 0', JSON.stringify(await me()));
  await pad([0, 1, 0, 0]);
  await page.run(0.5);
  log('pad stick back', JSON.stringify(await me()));
  await pad([0, 0, 1, 0]);
  await page.run(0.4);
  log('pad look right', JSON.stringify(await me()));
  await pad([0, 0, 0, 0], [0]);
  await page.run(0.2);
  log('pad A', JSON.stringify(await me()));
  await pad([0, 0, 0, 0]);
  await page.run(0.8);
  await pad([0, 0, 0, 0], [9]);
  await page.run(0.4);
  await shot('pad-menu');
  // B closes the menu and must not make the body slide, or open anything
  await pad([0, 0, 0, 0]);
  await page.run(0.2);
  await pad([0, 0, 0, 0], [1]);
  await page.run(0.3);
  log('pad menu closed', JSON.stringify(await page.eval(() => ({ sheets: document.querySelectorAll('.pg').length, low: rip.screen.body.p.low })))); // prettier-ignore
  await pad([0, 0, 0, 0]);
  await page.run(0.3);
  await page.eval(() => (rip.pads = () => []));
  // ---- thumbs
  await page.eval(() => {
    const ev = (t, x, y, id) => dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })); // prettier-ignore
    ev('pointerdown', 200, 500, 5);
    ev('pointermove', 200, 440, 5);
  });
  await page.run(0.5);
  await shot('thumbs');
  log('thumbs', JSON.stringify(await me()));
  // the texture that stays when places change: the same without this screen
  log('visit', JSON.stringify(await page.eval(async () => {
    await rip.go('title');
    const l = [];
    for (let i = 0; i < 6; i++) { await rip.visit(i % 2 ? 'alley' : 'home'); rip.R.render ? 0 : 0; rip.step(1 / 60); l.push(rip.R.r.info.memory.textures); }
    return l;
  }))); // prettier-ignore
};
