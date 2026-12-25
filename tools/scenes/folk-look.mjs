// The neighbours one by one, front, three quarters, side and back, in the light of the place.  WHO=n1,n2  CLOSE=1 for the faces  CAST=1 next to the cast
export default async ({ page, shot, log }) => {
  await page.play('title');
  const who = (process.env.WHO || 'n1,n2,n3,n4,n5,n6,n7,n8').split(','),
    close = !!process.env.CLOSE;
  await page.eval(async () => {
    const { THREE } = await import('/js/render.js'),
      { Person } = await import('/js/rip/folk/person.js'),
      { neighbour } = await import('/js/rip/folk/neighbours.js'),
      { sew } = await import('/js/rip/folk/wears.js'),
      { personOf } = await import('/js/cast/index.js');
    await rip.go('nothing').catch(() => {});
    rip.ui.replaceChildren();
    window.mk = (id) => {
      const n = neighbour(id) || personOf(id),
        p = new Person(n);
      sew(p.actor?.body || p.a.body, n.wears);
      rip.scene.add(p.root);
      return p;
    };
    window.all = [];
    window.tick = () => all.forEach((p) => p.update(1 / 60, 0));
    window.T3 = THREE;
  });
  for (let i = 0; i < who.length; i += close ? 4 : 2) {
    const ids = who.slice(i, i + (close ? 4 : 2));
    await page.eval(
      (ids, close) => {
        all.forEach((p) => p.dispose());
        all.length = 0;
        rip.R.setLens(close ? 24 : 30, 0);
        const D = close ? 2.3 : 3.6;
        if (close)
          ids.forEach((id, k) => {
            const p = mk(id);
            p.put((k - 1.5) * 0.52, 0, 0, 0.12 * (k % 2 ? 1 : -1));
            p.dy = 1.55 - p.tall * 0.93;
            p.put((k - 1.5) * 0.52, p.dy, 0, k % 2 ? 0.5 : -0.1);
            all.push(p);
          });
        else
          ids.forEach((id, k) =>
            [0, 0.8, 1.57, 3.14].forEach((a, j) => {
              const p = mk(id);
              p.put((k * 4 + j - 3.5) * 0.62, 0, 0, a);
              all.push(p);
            }),
          );
        rip.focus.position.set(0, 0.9, 0);
        rip.cam.position.set(0, close ? 1.62 : 1.15, D);
        rip.cam.lookAt(0, close ? 1.55 : 0.88, 0);
      },
      ids,
      close,
    );
    await page.run(0.8, 'tick()');
    await shot((close ? 'face-' : 'look-') + ids.join('-'));
  }
};
