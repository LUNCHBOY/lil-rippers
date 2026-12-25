// The whole way round, with roam under the name hub: title, Play, the home, every door there and back, talk and a battle at the bowl
// and back to the same spot, the menu. DEV=keys|pad, PART=doors|bowl, or both. Every line says ok or NOT
export default async ({ page, shot, log, wait }) => {
  const PAD = process.env.DEV === 'pad';
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    const m = await import('/js/rip/screens.js');
    m.SCREENS.hub = './roam/roam.js';
    delete m.AT.hub;
    window.padNow = { axes: [0, 0, 0, 0], down: [] };
    // whose shape is broken, if one is
    const { THREE } = await import('/js/render.js'),
      ball = THREE.BufferGeometry.prototype.computeBoundingSphere;
    window.broken = [];
    THREE.BufferGeometry.prototype.computeBoundingSphere = function () {
      ball.call(this);
      if (!Number.isNaN(this.boundingSphere.radius)) return;
      const users = [];
      rip.scene.traverse((o) => o.geometry === this && users.push([o, o.parent, o.parent?.parent].map((q) => q?.name || q?.type).join(' < '))); // prettier-ignore
      const p = this.attributes.position.array;
      broken.push(`${rip.name}/${rip.place?.name} ${p.length} numbers, ${p.filter((v) => v !== v).length} broken, ${this.name} ${JSON.stringify(this.userData).slice(0, 80)} used by ${users} ${new Error().stack.split('\n').slice(2, 9).join(' ')}`); // prettier-ignore
    };
  });
  if (PAD)
    await page.eval(() => {
      rip.pads = () => [{ index: 0, id: 'made up', connected: true, mapping: 'standard', axes: padNow.axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: padNow.down.includes(i), touched: false, value: +padNow.down.includes(i) })) }]; // prettier-ignore
    });
  const run = async (t) => {
      for (let i = 0; i < t * 10; i++) await page.run(0.1);
    },
    BUTTON = { Enter: 0, KeyE: 2, Escape: 1, Start: 9, ArrowDown: 13 },
    CODE = { Enter: 13, KeyE: 69, Escape: 27, ArrowDown: 40 },
    /** one press: a key, or its button */
    press = async (k) => {
      if (PAD) {
        await page.eval((b) => void (padNow.down = [b]), BUTTON[k]);
        await page.run(0.1);
        await page.eval(() => void (padNow.down = []));
      } else {
        const key = k === 'Start' ? 'Escape' : k;
        // a real key, through the browser: Enter presses the button that has the focus
        const o = { code: key, key: key === 'KeyE' ? 'e' : key, windowsVirtualKeyCode: CODE[key] };
        await page.send('Input.dispatchKeyEvent', {
          type: 'keyDown',
          ...o,
          ...(key === 'Enter' ? { text: '\r' } : {}),
        });
        await page.run(0.05);
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...o });
      }
      await page.run(0.1);
    },
    where = () => page.eval(() => { const m = rip.screen?.me, n = rip.screen?.near; return { name: rip.name, at: rip.place?.name, me: m ? [m.x, m.y, m.z, m.yaw].map((v) => +v.toFixed(2)) : null, near: n ? [n.kind, n.id, n.act || ''].join(' ') : '', sheet: document.querySelector('.sheet h1, .sheet h2')?.textContent || '' }; }), // prettier-ignore
    /** wait for a screen to be the one that is on, with somebody walking if it is roam */
    until = async (name) => {
      const t0 = Date.now();
      let ms = 0;
      // loading takes real time, the rest the game's
      for (let i = 0; i < 150; i++) {
        const w = await where(),
          shut = await page.eval(() => !!document.querySelector('.roam-wipe'));
        if (w.name === name && !shut && (name !== 'hub' || w.me)) break;
        await wait(40);
        await page.run(0.05);
        ms = Date.now() - t0;
      }
      if (ms > 1500) log(`    ${name}: ${ms} ms until it could be seen`);
      await run(2.5);
      return where();
    },
    say = (t, ok, w) => log(ok ? 'ok ' : 'NOT', t, JSON.stringify(w));
  await run(1.5);
  log('title:', await page.eval(() => `${document.hasFocus()} ${document.activeElement?.tagName} ${document.activeElement?.textContent.trim().slice(0, 20)}, ${rip.ui.querySelectorAll('button').length} buttons`)); // prettier-ignore
  await press('Enter');
  let w = await until('hub');
  say('title, Play, at home', w.at === 'home' && !!w.me, w);
  await shot(`tour-${PAD ? 'pad' : 'keys'}-start`);
  const TO = { shop: 'shop', cup: 'cup', online: 'online', home: 'hub', alley: 'hub' };
  for (const id of process.env.PART === 'bowl' ? ['alley'] : ['alley', 'shop', 'cup', 'online', 'home', 'alley']) {
    const has = await page.eval((id) => {
      const D = rip.screen.doors?.find(([k]) => k === id)?.[1];
      if (!D) return false;
      const { body, view } = rip.screen,
        far = 0.9;
      body.put(D.x + Math.sin(D.yaw) * far, D.y || 0, D.z + Math.cos(D.yaw) * far, D.yaw + Math.PI);
      view.yaw = D.yaw + Math.PI;
      view.snap();
      return true;
    }, id);
    if (!has) {
      say(`${id}: no such door here`, false, await where());
      continue;
    }
    await run(0.4);
    const before = await where();
    await press('KeyE');
    // inside or outside: the same name, so the place tells
    if (TO[id] === 'hub') {
      for (let i = 0; i < 80 && (await where()).at === before.at; i++) await page.run(0.1);
      w = await until((await where()).name);
      say(`${id}: through the door`, !!w.me && w.at === (id === 'home' ? 'home' : 'alley'), w);
      continue;
    }
    w = await until(TO[id]);
    say(`${id}: there (${before.near})`, w.name === TO[id], w);
    await shot(`tour-${PAD ? 'pad' : 'keys'}-${id}`);
    await press('Escape');
    w = await until('hub');
    const d = await page.eval((id) => {
      const D = rip.place.doors?.[id],
        m = rip.screen?.me;
      if (!D || !m) return null;
      const a = Math.atan2(m.x - D.x, m.z - D.z);
      return { far: +Math.hypot(m.x - D.x, m.z - D.z).toFixed(2), out: +Math.cos(m.yaw - a).toFixed(2) };
    }, id);
    say(`${id}: back in front of it, looking out`, !!d && d.far < 2.4 && d.out > 0.7, { ...w, ...d });
  }
  log('broken shapes', JSON.stringify(await page.eval(() => broken)));
  if (process.env.PART === 'doors') return;
  // somebody at the bowl
  await page.eval(() => {
    const { folk, body, view } = rip.screen,
      { x, z } = rip.place.spots.main;
    const near = folk.people.filter((p) => p.id[0] === 'p' && !p.s.vx && !p.s.vz && Math.abs(p.s.y || 0) < 0.3).sort((a, b) => Math.hypot(a.s.x - x, a.s.z - z) - Math.hypot(b.s.x - x, b.s.z - z)); // prettier-ignore
    for (const p of near)
      for (const t of [0, 0.8, -0.8, 1.6, -1.6, 3]) {
        const a = (p.s.yaw || 0) + t,
          at = { x: p.s.x + Math.sin(a) * 1.25, y: 0, z: p.s.z + Math.cos(a) * 1.25, yaw: a + Math.PI };
        if (folk.near(at)?.who !== p.id || rip.phys.ground(at.x, 1.5, at.z, 0, 'crew') > 0.1) continue;
        body.put(at.x, 0, at.z, at.yaw);
        view.yaw = at.yaw;
        view.snap();
        return;
      }
  });
  await run(0.4);
  const from = await where();
  await press('KeyE');
  await run(0.6);
  w = await where();
  say('talk', /battle/.test(w.near), w);
  await press('KeyE');
  w = await until('battle');
  say('battle', w.name === 'battle', w);
  await run(1);
  await shot(`tour-${PAD ? 'pad' : 'keys'}-battle`);
  await press('Start');
  await run(0.4);
  await shot(`tour-${PAD ? 'pad' : 'keys'}-pause`);
  await press('ArrowDown');
  log('focus', await page.eval(() => document.activeElement.textContent));
  await press('Enter');
  for (let i = 0; i < 80 && (await where()).name === 'battle'; i++) await page.run(0.1);
  await run(1.5);
  w = await where();
  const off = w.me && from.me ? Math.hypot(w.me[0] - from.me[0], w.me[2] - from.me[2]) : 99;
  say('back at the same spot', off < 0.3, { ...w, off: +off.toFixed(2) });
  await press('Start');
  await run(0.5);
  await shot(`tour-${PAD ? 'pad' : 'keys'}-menu`);
  say('menu', await page.eval(() => document.querySelectorAll('.pg').length > 0), await where());
  await press('Escape');
  await run(0.5);
  say('menu closed', await page.eval(() => document.querySelectorAll('.pg').length === 0), await where());
};
