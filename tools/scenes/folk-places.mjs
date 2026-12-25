// What the people cost in each place: making them on arrival, then draws and script time.  AT=alley,home,mexico
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p01', { core: 'cat', name: 'Biscuit' });
    S.data.settings.folk = {};
    const { Folk } = await import('/js/rip/folk/folk.js'),
      { Person } = await import('/js/rip/folk/person.js'),
      { wipe } = await import('/js/rip/roam/wipe.js'),
      A = (window.A = { made: [], sewn: [], slow: [], late: [], n: 0 }),
      timed = (o, k, l) => {
        const f = o[k];
        o[k] = function (...a) {
          const t = performance.now(),
            had = this.one,
            r = f.apply(this, a);
          if (k !== 'dress' || (!had && this.one))
            l.push([A.n, +(performance.now() - t).toFixed(1), wipe.on ? 'covered' : 'SEEN']);
          return r;
        };
      };
    timed(Folk.prototype, 'join', A.made);
    timed(Person.prototype, 'dress', A.sewn);
    const step = rip.step;
    rip.step = (dt) => {
      const t = performance.now(),
        n = rip.R.r.info.programs.length;
      A.n++;
      step(dt);
      const all = rip.R.r.info.programs;
      if (all.length > n && !wipe.on)
        rip.scene.traverse((o) => {
          for (const m of [o.material].flat())
            for (const g of (m && rip.R.r.properties.get(m).programs?.values()) || [])
              if (all.indexOf(g) >= n)
                A.late.push(`${A.n}: ${o.parent?.parent?.name}/${o.parent?.name}/${o.name || o.type} ${m.type}`);
        });
      A.slow.push([
        A.n,
        Math.round(performance.now() - t),
        (wipe.on ? 'covered' : 'SEEN') + ' +' + (rip.R.r.info.programs.length - n),
      ]);
    };
  });
  for (const at of (process.env.AT || 'alley,home,mexico').split(',')) {
    await page.eval((at) => {
      A.made.length = A.sewn.length = A.slow.length = A.late.length = A.n = 0;
      void rip.go('roam', { at });
    }, at);
    for (let i = 0; i < 200 && !(await page.eval((at) => rip.place?.name === at && !!rip.screen?.me, at)); i++) await page.run(0.05); // prettier-ignore
    // the first time the place is made ready under the stroke, by the real clock
    for (let i = 0; i < 400 && (await page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on)); i++)
      await page.run(0.05);
    // once round and a few steps: everybody comes into the picture
    await page.run(1.5);
    await page.run(4, 'rip.screen.view.yaw += 0.027');
    log(
      at,
      await page.eval(() => {
        const sum = (l) => `${l.length} in ${l.reduce((s, x) => s + x[1], 0).toFixed(0)} ms, seen: ${l.filter((x) => x[2] === 'SEEN').map((x) => x[0] + ':' + x[1]).join(' ') || 'none'}`; // prettier-ignore
        return `bodies ${sum(A.made)} | joined ${sum(A.sewn)} | longest pictures ${[...A.slow].sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x.join(' ')).join(', ')} | paints made in view: ${[...new Set(A.late)].slice(0, 8).join('; ') || 'none'}`; // prettier-ignore
      }),
    );
    log(
      at,
      await page.eval(() => {
        const f = rip.screen.folk;
        if (!f) return 'nobody';
        const r = rip.R.r,
          auto = r.info.autoReset,
          count = () => (r.info.reset(), rip.R.render(1 / 60, rip.focus), r.info.render.calls),
          ms = [];
        r.info.autoReset = false;
        const on = [count(), count(), count(), count()];
        f.root.visible = false;
        const off = [count(), count(), count(), count()];
        f.root.visible = true;
        r.info.autoReset = auto;
        for (let i = 0; i < 120; i++) {
          const t = performance.now();
          f.update(1 / 60, rip.screen.me);
          ms.push(performance.now() - t);
        }
        ms.sort((a, b) => a - b);
        return `${f.people.length} people, draws ${on.slice(2)} without ${off.slice(2)}, script ms middle ${ms[60].toFixed(1)} worst of 120 ${ms[119].toFixed(1)}, one pose ${f.purse.cost.toFixed(2)}`;
      }),
    );
    await shot('place-' + at);
  }
};
