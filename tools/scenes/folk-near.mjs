// Faces while they do their thing, from where a player's camera is and at eye height. WHO=n7:cheer,n8:watch,..   four a picture
export default async ({ page, shot }) => {
  await page.play('title');
  await page.eval(async () => {
    const { Person } = await import('/js/rip/folk/person.js'),
      { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js'),
      { CAST } = await import('/js/cast/index.js');
    await rip.go('nothing').catch(() => {});
    rip.ui.replaceChildren();
    const { Build } = await import('/js/rip/shop/kit.js');
    rip.place.group.visible = false;
    rip.scene.add(new Build().box([8, 5, 0.1], '#efc592', [0, 1, -1.2]).mesh());
    const all = [...CAST, ...NEIGHBOURS];
    window.list = [];
    window.time = 0;
    window.put = (id, act, x) => {
      const p = new Person(
        rip.R,
        all.find((q) => q.id === id),
        rip.phys,
      );
      rip.scene.add(p.root);
      p.go(x, 1.5 - p.tall, 0, 0);
      p.act(act, { t: 0, seat: 0, left: 9 });
      list.push(p);
    };
    window.tick = (dt) => {
      time += dt;
      for (const p of list) (p.t = time), p.draw(dt, null);
    };
  });
  const l = (process.env.WHO || 'n7:cheer,n8:watch,n1:tidy,n5:water,n4:sweep,n3:fry,n6:mend,p03:lean')
    .split(',')
    .map((s) => s.split(':'));
  for (let i = 0; i < l.length; i += 4) {
    await page.eval(
      (l) => {
        list.forEach((p) => p.dispose());
        list.length = 0;
        time = 0;
        rip.R.setLens(24, 0);
        l.forEach(([id, act], k) => put(id, act, (k - 1.5) * 0.72));
        rip.focus.position.set(0, 1.2, 0);
        rip.cam.position.set(0, 1.5, 3.6);
        rip.cam.lookAt(0, 1.22, 0);
      },
      l.slice(i, i + 4),
    );
    await page.run(1.6, 'tick(1/60)');
    await shot('near-' + (i / 4 + 1));
  }
  await page.eval(() => (list.forEach((q) => q.dispose()), (list.length = 0)));
};
