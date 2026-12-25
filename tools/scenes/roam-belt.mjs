// The Lil Ripper on everybody's belt: all fourteen from behind, standing and in the middle of a run
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'alley' });
    const { Walker } = await import('/js/rip/roam/walker.js'),
      { Buddy } = await import('/js/rip/roam/buddy.js'),
      { CAST } = await import('/js/cast/index.js');
    rip.screen.leave();
    rip.screen = null;
    window.row = CAST.map((c, i) => {
      const w = new Walker(c.id, rip.phys),
        s = { x: ((i % 5) - 2) * 0.95, y: 0, z: 14, yaw: Math.PI, vx: 0, vz: 0, move: 0, person: c.id },
        b = new Buddy(rip, { a: w.actor, me: s, p: s }, null, rip.save.active());
      rip.scene.add(w.actor.root);
      return { w, s, b, i };
    });
    window.show = (k, dt) => {
      const c = rip.cam;
      const z = row[k * 5].s.z + (row[k * 5].s.vz ? -4.2 * dt : 0);
      c.position.set(0.55, 1.35, z + 3.1);
      c.lookAt(0, 0.95, z);
      rip.R.setLens(46, 0);
      for (const q of row) {
        const on = Math.floor(q.i / 5) === k;
        q.w.actor.root.visible = q.b.toy.root.visible = on;
        if (!on) continue;
        q.s.z += q.s.vz * dt;
        q.w.update(dt, q.s, c);
        q.b.update(dt);
      }
    };
    rip.ui.replaceChildren();
  });
  log('who', await page.eval(() => row.map((q) => q.s.person + ':' + q.b.far.toFixed(3)).join(' ')));
  for (const [name, v] of [['stand', 0], ['run', 1]]) // prettier-ignore
    for (let k = 0; k < 3; k++) {
      await page.eval((v) => row.forEach((q) => ((q.s.vz = v ? -4.2 : 0), (q.s.z = 14))), v);
      await page.run(v ? 0.9 : 1.2, `show(${k}, 1/60)`);
      await shot(`belt-${name}-${k}`);
    }
};
