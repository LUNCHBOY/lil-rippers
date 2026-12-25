// Draw calls of the people in the yard: how many each has, with and without shadows
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(() => {
    if (!rip.save.data.rippers.length) rip.save.first('p01', { core: 'cat', name: 'Biscuit' });
    void rip.go('roam', { at: 'alley' });
  });
  for (let i = 0; i < 80 && !(await page.eval(() => !!rip.screen?.me && !!rip.screen.folk)); i++) await page.run(0.05);
  for (const [name, x, z, yaw] of [
    ['yard', 3, 0.9, 2.4],
    ['lane', 0.2, 17.4, Math.PI],
    ['spawn', 0, 22, Math.PI],
  ]) {
    await page.eval(
      (x, z, yaw) => (rip.screen.body.put(x, 0, z, yaw), (rip.screen.view.yaw = yaw), rip.screen.view.snap?.()),
      x,
      z,
      yaw,
    );
    // everybody near has their one mesh made first
    await page.run(2.2);
    log(
      name,
      await page.eval(() => {
        const f = rip.screen.folk,
          r = rip.R.r,
          auto = r.info.autoReset;
        r.info.autoReset = false;
        const count = () => (
          r.info.reset(), rip.R.render(1 / 60, rip.focus), [r.info.render.calls, (r.info.render.triangles / 1000) | 0]
        );
        const o = { all: count() };
        const cast = [];
        f.root.traverse((m) => m.isMesh && m.castShadow && (cast.push(m), (m.castShadow = false)));
        o.noShadows = count();
        cast.forEach((m) => (m.castShadow = true));
        f.root.visible = false;
        o.nobody = count();
        f.root.visible = true;
        o.who = f.people
          .filter((p) => p.seen)
          .map((p) => {
            const l = [];
            p.root.traverseVisible(
              (m) => m.isMesh && l.push((m.name || m.material?.name || m.type) + (m.castShadow ? '*' : '')),
            );
            return (
              p.id +
              ' ' +
              p.far.toFixed(0) +
              'm ' +
              l.length +
              (p.id === 'p06' || p.id === 'n7' ? ':' + l.join(',') : '')
            );
          });
        o.hid = f.people
          .filter((p) => p.hid)
          .map((p) => p.id + ' ' + p.far.toFixed(0))
          .join(', ');
        const q = [],
          parts = {},
          own = {};
        for (const k of ['peek', 'part', 'shades', 'one', 'stirred', 'pet']) {
          const g = f[k];
          f[k] = function (...a) {
            const t = performance.now(),
              v = g.apply(f, a);
            parts[k] = (parts[k] || 0) + performance.now() - t;
            return v;
          };
          own[k] = 1;
        }
        let poses = 0;
        for (let i = 0; i < 120; i++) {
          const t = performance.now();
          f.update(1 / 60, rip.screen.me);
          q.push(performance.now() - t);
          poses += f.purse.made;
        }
        o.ms = +(q.reduce((a, b) => a + b) / 120).toFixed(2);
        o.who = o.who.length;
        o.poses = +(poses / 120).toFixed(1);
        o.each = +f.purse.cost.toFixed(2);
        for (const k in own) delete f[k], (o[k] = +(parts[k] / 120 || 0).toFixed(2));
        // draws differ from picture to picture: the shadows from above come every second one
        const d = [];
        for (let i = 0; i < 12; i++) d.push(count()[0]);
        o.draws = d.join(' ');
        f.root.visible = false;
        o.without = [1, 2, 3, 4].map(() => count()[0]).join(' ');
        f.root.visible = true;
        // what each part of it costs in the dear picture: leave it out and count again
        const best = () => Math.max(count()[0], count()[0]),
          full = best(),
          cost = (l) => {
            const was = l.map((m) => m.layers.mask);
            l.forEach((m) => (m.layers.mask = 0));
            const n = full - best();
            l.forEach((m, i) => (m.layers.mask = was[i]));
            return n;
          },
          in_ = (r0, f0 = () => true) => {
            const l = [];
            r0?.traverseVisible((m) => m.isMesh && f0(m) && l.push(m));
            return l;
          };
        o.parts = {
          duel: cost(in_(f.duel?.root)),
          cat: cost(in_(f.cat?.root)),
          shade: cost([f.shade.mesh]),
          held: cost(f.people.flatMap((p) => (p.seen && p.held.now ? in_(p.held.now) : []))),
          joined: cost(f.people.flatMap((p) => (p.seen ? in_(p.root, (m) => m.name === 'joined') : []))),
          rest: cost(f.people.flatMap((p) => (p.seen ? in_(p.actor.root, (m) => m.name !== 'joined') : []))),
        };
        o.near = f.people
          .filter((p) => p.seen && p.far < 5.5)
          .map((p) => p.id + ' ' + p.far.toFixed(1))
          .join(', ');
        r.info.autoReset = auto;
        return JSON.stringify(o);
      }),
    );
    await page.run(0.1);
    await shot('draws-' + name);
  }
  // the cat from close by, sitting or running
  await page.eval(() => {
    const u = rip.screen.update;
    rip.screen.update = (dt) => {
      u.call(rip.screen, dt);
      const c = rip.screen.folk.cat.root.position;
      // from the side with the most room
      let best = -1,
        a = 0;
      for (let i = 0; i < 16; i++) {
        const w = (i / 16) * Math.PI * 2,
          d = rip.phys.ray(c.x, c.y + 0.35, c.z, Math.sin(w), 0.1, Math.cos(w), 1.6, 0, 0, 'crew');
        if (d > best) (best = d), (a = w);
      }
      const d = Math.min(1.1, best * 0.8);
      rip.cam.position.set(c.x + Math.sin(a) * d, c.y + 0.45, c.z + Math.cos(a) * d);
      rip.cam.lookAt(c.x, c.y + 0.15, c.z);
      rip.cam.updateMatrixWorld();
    };
  });
  await page.run(0.5);
  await shot('draws-cat');
};
