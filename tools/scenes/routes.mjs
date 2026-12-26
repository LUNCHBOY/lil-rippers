// Run the foot races with their authored movement lines, and check the
// actual checkpoint and results UI. ONLY=alley,orem selects specific courses.
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(() => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
  });
  const failed = [];
  for (const at of (process.env.ONLY || 'alley,orem,malibu,mexico,marseille,leshan,anatolia,seattle,met').split(',')) {
    await page.eval(async (at) => { await rip.go('roam', { at }); }, at);
    await page.run(0.7);
    await page.eval(async (at) => {
      const { Runner } = await import('/js/rip/cities/kit/line.js'),
        c = rip.place.secrets.list.find((q) => q.id === at + '.run'),
        [x, y, z] = c.o.from,
        lines = at === 'alley' ? null : await import('/js/rip/cities/' + at + '/lines.js'),
        line = at === 'alley' ? c.o.line : at === 'orem' ? lines.LINES['from one end to the other'] :
          at === 'mexico' ? lines.ROUND : at === 'leshan' ? lines.LINES['nine turns down'] :
          at === 'met' ? lines.LINES['over all five wings'] : lines.SECRETS[c.id].line;
      c.begin();
      const runner = new Runner({ ...line, from: [x, z, y] }), down = new Set(),
        key = (code, value) => {
          if (down.has(code) === !!value) return;
          if (value) down.add(code);
          else down.delete(code);
          dispatchEvent(new KeyboardEvent(value ? 'keydown' : 'keyup', { code, bubbles: true }));
        };
      window.route = {
        c,
        async run(gates) {
          for (let i = 0; i < c.o.secs * 60 + 30 && c.state !== 'over' && c.i < gates; i++) {
            const h = runner.next(rip.screen.body.p, 1 / 60);
            rip.screen.view.yaw = h.yaw;
            key('KeyW', true), key('ShiftLeft', true), key('Space', h.b & 1), key('KeyQ', h.b & 2);
            rip.step(1 / 60);
            if (i % 30 === 29) await new Promise((r) => setTimeout(r));
          }
          for (const k of down) key(k, false);
          return [c.i, c.gates.length, +c.t.toFixed(2), c.o.secs, runner.i];
        },
      };
    }, at);
    await page.run(0.65);
    const ready = await page.eval(() => route.c.state === 'set' && document.querySelector('.route-pin')?.textContent === '1');
    await shot(at + '-start');
    await page.eval(() => route.run(2));
    await shot(at + '-gates');
    if (at === 'met') {
      const rescued = await page.eval(() => {
        const { c } = route, before = c.t;
        // Drop to the floor beneath the upper course. No gate or time may be gained.
        rip.screen.body.put(-26.35, 0, 7.3, 0);
        for (let i = 0; i < 4; i++) rip.step(1 / 60);
        return c.i === 2 && rip.screen.body.p.y > 4 && c.t - before >= 3 && c.t - before < 3.2;
      });
      if (!rescued) failed.push('Met fall recovery');
      await shot('met-recovery');
    }
    const r = await page.eval(() => route.run(route.c.gates.length));
    await page.run(0.1);
    const won = await page.eval(() => !!document.querySelector('.round.won') && !document.querySelector('.route-pin'));
    log(at, ready, won, r);
    if (!ready || !won) failed.push(at);
    await shot(at + '-result');
    await page.key('KeyE'), await page.key('KeyE', false), await page.run(0.16);
    if (!(await page.eval(() => route.c.state === 'set' && route.c.i === 0))) failed.push(at + ' retry');
    if (at === 'alley' || at === 'met') {
      await page.key('KeyW'), await page.run(0.2), await page.key('KeyW', false), await page.run(0.64);
      const played = await page.eval(() => {
        const c = route.c, a = c.record?.[c.frame], b = c.record?.[c.frame + 1];
        if (!c.ghost?.visible || !a || !b || c.state !== 'run') return false;
        const t = (c.t - a[0]) / (b[0] - a[0]);
        return Math.hypot(c.ghost.position.x - a[1] - (b[1] - a[1]) * t,
          c.ghost.position.z - a[3] - (b[3] - a[3]) * t) < 0.01;
      });
      if (!played) failed.push(at + ' ghost');
      await shot(at + '-ghost');
    }
    await page.key('Escape'), await page.key('Escape', false), await page.run(0.16);
    if (await page.eval(() => !!rip.screen.parts.hold || !!document.querySelector('.route-pin,.round'))) failed.push(at + ' exit');
  }
  if (failed.length) throw new Error('Check ' + failed.join(', '));
};
