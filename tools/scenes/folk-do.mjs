// Everybody doing their thing, front and side.  SET=n (neighbours) | c (cast) | b (at the bowl)
const SETS = {
  n: [
    ['n1', 'tidy'],
    ['n2', 'cane'],
    ['n3', 'fry'],
    ['n4', 'sweep'],
    ['n5', 'water'],
    ['n6', 'mend'],
    ['n7', 'cheer'],
    ['n8', 'watch'],
  ],
  c: [
    ['p01', 'draw'],
    ['p02', 'practise'],
    ['p03', 'lean'],
    ['p04', 'eat'],
    ['p05', 'stretch'],
    ['p06', 'coach'],
    ['p07', 'cat'],
    ['p08', 'doze'],
    ['p09', 'doze'],
    ['p10', 'mind'],
    ['p11', 'hide'],
    ['p12', 'nod'],
    ['p13', 'trick'],
    ['p14', 'plop'],
    ['p12', 'slurp'],
    ['p02', 'groove'],
    ['p15', 'lean'],
    ['p16', 'peer'],
    ['p15', 'floor'],
    ['p16', 'sit'],
  ],
};
const SEAT = { cane: 0.4, draw: 0.42, doze: 0.42, mind: 0.42, nod: 0.42, slurp: 0.6, sit: 0.42 };
export default async ({ page, shot }) => {
  await page.play('title');
  await page.eval(async () => {
    const { Person } = await import('/js/rip/folk/person.js'),
      { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js'),
      { CAST } = await import('/js/cast/index.js'),
      { Build } = await import('/js/rip/shop/kit.js');
    await rip.go('nothing').catch(() => {});
    rip.ui.replaceChildren();
    // a floor and a wall of its own: the home is being built
    rip.place.group.visible = false;
    rip.scene.add(
      new Build().box([16, 0.1, 9], '#b86a4a', [0, -0.05, 0]).box([16, 5, 0.1], '#efc592', [0, 2.5, -2.4]).mesh(),
    );
    const all = [...CAST, ...NEIGHBOURS];
    window.list = [];
    window.time = 0;
    window.seatBox = (x, h) => {
      const m = new Build().box([0.5, 0.05, 0.4], '#c98a5c', [x, h - 0.03, 0]).mesh();
      rip.scene.add(m);
      return m;
    };
    window.put = (id, act, x, yaw, seat) => {
      const p = new Person(
        rip.R,
        all.find((q) => q.id === id),
        rip.phys,
      );
      rip.scene.add(p.root);
      p.go(x, 0, 0, yaw);
      p.act(act, { t: 0, seat, left: 9 });
      list.push({ p, dispose: () => p.dispose() });
      if (seat) {
        const m = seatBox(x, seat);
        list.push({ dispose: () => m.removeFromParent() });
      }
    };
    window.tick = (dt) => {
      time += dt;
      for (const { p } of list) if (p) (p.t = time), p.draw(dt, null);
    };
  });
  const set = SETS[process.env.SET || 'n'];
  for (let i = 0; i < set.length; i += 4) {
    await page.eval(
      (l, SEAT) => {
        list.forEach((q) => q.dispose());
        list.length = 0;
        time = 0;
        rip.R.setLens(30, 0);
        l.forEach(([id, act], k) => {
          put(id, act, (k - 1.5) * 1.9 - 0.45, 0.15, SEAT[act] || 0);
          put(id, act, (k - 1.5) * 1.9 + 0.45, 1.45, SEAT[act] || 0);
        });
        rip.focus.position.set(0, 0.9, 0);
        rip.cam.position.set(0, 1.35, 8.9);
        rip.cam.lookAt(0, 0.9, 0);
      },
      set.slice(i, i + 4),
      SEAT,
    );
    for (const [k, secs] of [
      [0, 1.5],
      [1, 1.9],
    ]) {
      await page.run(secs, 'tick(1/60)');
      await shot(`do-${process.env.SET || 'n'}-${i / 4 + 1}-${'ab'[k]}`);
    }
  }
  await page.eval(() => (list.forEach((q) => q.dispose()), (list.length = 0)));
};
