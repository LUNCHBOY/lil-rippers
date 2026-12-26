// The alley's own six secrets, looked at and tried with real keys.   node tools/look.mjs tools/scenes/alley-secrets.mjs --out previews/alley-secrets
//   ONLY=game,run     only these: finds caps roof run game shop bowl
export default async ({ page, shot, log }) => {
  const only = (process.env.ONLY || '').split(',').filter(Boolean),
    want = (k) => !only.length || only.includes(k);
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'alley' });
    window.T = {
      H: (await import('/js/rip/alley/plan.js')).HIDDEN,
      at: (x, y, z, yaw, pitch = -0.05) => (rip.screen.body.put(x, y, z, yaw), (rip.screen.view.yaw = yaw), (rip.screen.view.pitch = pitch), rip.screen.view.snap()), // prettier-ignore
      has: (id) => rip.place.secrets.store.has(id),
    };
  });
  await page.run(0.8);
  const ok = (what, yes, more = '') => log(yes ? 'ok ' : 'NOT', what, more),
    at = (...a) => page.eval((a) => T.at(...a), a),
    has = (id) => page.eval((id) => T.has(id), id),
    tap = async (k) => (await page.key(k), await page.run(0.1), await page.key(k, false), await page.run(0.05)),
    PI = Math.PI;
  if (want('finds'))
    for (const [id, x, z, yaw] of [
      ['alley.fish', -0.5, -7.3, PI + 0.45],
      ['alley.shrine', 1.05, -18.9, -PI / 2 - 0.25],
    ]) {
      // prettier-ignore
      await at(x, 0, z, yaw);
      await page.run(0.5);
      await shot(id.slice(6));
      await tap('KeyE');
      await page.run(0.7);
      await shot(id.slice(6) + '-found');
      ok(id, await has(id));
      await page.run(3);
    }
  if (want('loft')) {
    await at(-13.5, 0, -9.1, 0, -0.23);
    await page.run(0.4);
    await shot('loft-crates');
    const land = async (target) => page.eval((target) => {
      const p = rip.screen.body.p;
      const key = (code, b) => dispatchEvent(new KeyboardEvent(b ? 'keydown' : 'keyup', { code, bubbles: true }));
      key('KeyW', true);
      key('ShiftLeft', target > 0);
      let jumped = false;
      for (let i = 0; i < 320 && p.z < target; i++) {
        if (target > 0) {
          if (!jumped && p.z > -2.05) key('Space', true), jumped = true;
        } else {
          if (i % 30 === 0) key('Space', true);
          if (i % 30 === 6) key('Space', false);
        }
        rip.step(1 / 60);
      }
      key('KeyW', false);
      key('ShiftLeft', false);
      key('Space', false);
      return [p.x, p.y, p.z].map(n => n.toFixed(2));
    }, target);
    log('first loft', await land(-3.5));
    await page.run(0.32);
    await shot('loft-jump');
    log('second loft', await land(2.85));
    await page.run(0.35);
    await shot('loft-taken');
    const found = await page.eval(() => !!(rip.place.secrets.store.bits('alley.caps') & 2));
    if (!found) throw Error('Could not get the capsule across the drying lofts');
  }
  if (want('caps')) {
    const L = await page.eval(() => T.H['alley.caps'].at);
    const from = [[-0.6, 15.8, 0], [-13.5, -1.8, 2.7], [12.0, -0.6, 0], [9.8, 3.6, 2.9], [6.9, -17.2, 0]]; // prettier-ignore
    for (const [i, [x, y, z]] of L.entries()) {
      const [a, b, h] = from[i];
      await at(a, h, b, Math.atan2(x - a, z - b));
      await page.run(0.3);
      await shot('cap' + i);
      await at(x + 0.3, y, z + 0.1, 0);
      await page.run(0.3);
      if (i === 1) await shot('cap-got');
    }
    ok('alley.caps', await has('alley.caps'));
    await page.run(3);
  }
  if (want('roof')) {
    await at(0, 0, 16.5, PI - 0.55, 0.22);
    await page.run(0.3);
    await shot('roof-far');
    await at(6.2, 0, 0.6, PI + 3.0, 0.2);
    await page.run(0.3);
    await shot('roof-yard');
    await at(4.4, 6.3, 11.6, PI);
    await page.key('KeyW');
    await page.run(0.35);
    await page.key('KeyW', false);
    await page.run(0.5);
    await shot('roof');
    ok('alley.roof', await has('alley.roof'));
    await page.run(3);
  }
  if (want('run')) {
    const G = await page.eval(() => [T.H['alley.run'].from, ...T.H['alley.run'].gates]);
    await at(...G[0]);
    await page.run(0.3);
    await tap('KeyE');
    await page.run(0.4);
    await shot('run0');
    for (let i = 1; i < G.length; i++) {
      const [x, y, z] = G[i],
        [a, b, c] = G[i - 1],
        yaw = Math.atan2(x - a, z - c);
      // two metres before it, then through it
      const l = Math.hypot(x - a, z - c),
        k = Math.max(0, 1 - 3.2 / l);
      if (i > 1) (await at(a + (x - a) * k, b + (y - b) * k + 0.1, c + (z - c) * k, yaw)), await page.run(0.1), await shot('run' + i); // prettier-ignore
      await at(x, y + 0.05, z, yaw);
      await page.run(0.12);
    }
    await page.run(0.5);
    await shot('run-won');
    ok('alley.run', await has('alley.run'));
    await page.run(6);
  }
  if (want('game')) {
    await at(2.75, 0, -11.6, PI);
    await page.run(0.4);
    await shot('tub');
    await tap('KeyE');
    await page.run(0.9);
    await shot('game0');
    let down = false,
      n = 0,
      shots = 0;
    for (let i = 0; i < 520; i++) {
      const s = await page.eval(() => {
        const g = rip.place.secrets.list.find((q) => q.id === 'alley.yoyo');
        if (!g.on) return null;
        const n = rip.place.secrets.list.find((q) => q.near && q.all).near(),
          K = rip.screen.parts.hands.down,
          go = (a, b, v) => (K[v > 0.012 ? 'add' : 'delete'](a), K[v < -0.012 ? 'add' : 'delete'](b)),
          far = !n.to || n.load >= 0 || n.near > 0.25;
        // the way a hand goes after the nearest one
        go('KeyD', 'KeyA', far ? 0 : n.to[0]);
        go('KeyW', 'KeyS', far ? 0 : n.to[1]);
        return { ...n, p: g.api.points, over: !!g.api.over, t: g.api.t };
      });
      if (!s || s.over) break;
      const need = s.load >= 0 ? false : s.near < 0.029;
      if (need !== down) await page.key('Space', (down = need));
      await page.run(0.05);
      if (s.load >= 0 && shots < 2 && ++n % 7 === 6) await shot('game' + ++shots);
    }
    if (down) await page.key('Space', false);
    await page.run(0.6);
    await shot('game-won');
    ok(
      'alley.yoyo',
      await has('alley.yoyo'),
      await page.eval(() => String(rip.place.secrets.store.best('alley.yoyo'))),
    );
    await page.run(2);
    ok('it lets go', await page.eval(() => !rip.screen.parts.hold));
  }
  if (want('shop')) {
    for (const [i, a] of [[3.4, 0, -16.4, PI / 2], [4.4, 0, -13.6, 0.35 + PI / 2 + 0.9], [4.7, 0, -15.6, PI / 2 + 0.75]].entries()) await at(...a), await page.run(0.6), await shot('shop' + i); // prettier-ignore
  }
  for (const e of page.errors.slice(0, 8)) log('error', e);
};
