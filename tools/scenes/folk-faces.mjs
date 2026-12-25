// Is everybody friendly? Six faces a picture. Upper row: at rest. Lower row: wanting a battle ('focus', the hardest face the engine has), or MOOD=smug
export default async ({ page, shot }) => {
  await page.play('title');
  await page.eval(async () => {
    const { Person } = await import('/js/rip/folk/person.js'),
      { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js'),
      { sew } = await import('/js/rip/folk/wears.js'),
      { CAST } = await import('/js/cast/index.js');
    await rip.go('nothing').catch(() => {});
    rip.ui.replaceChildren();
    window.who = [...CAST, ...NEIGHBOURS];
    window.all = [];
    window.mk = (n) => {
      const p = new Person(n);
      if (n.wears) sew(p.a.body, n.wears);
      rip.scene.add(p.root);
      return p;
    };
    window.tick = () => all.forEach((p) => p.update(1 / 60, 0));
  });
  const n = await page.eval(() => who.length);
  for (let i = 0; i < n; i += 6) {
    await page.eval(
      (i, mood) => {
        all.forEach((p) => p.dispose());
        all.length = 0;
        rip.R.setLens(24, 0);
        who.slice(i, i + 6).forEach((w, k) =>
          [0, 1].forEach((row) => {
            const p = mk(w);
            p.put((k - 2.5) * 0.52, 40.3 - row * 0.5 - p.tall * 0.93, row * 0.5, 0);
            p.mood = row ? mood : null;
            all.push(p);
          }),
        );
        rip.cam.position.set(0, 40, 4.4);
        rip.cam.lookAt(0, 40, 0);
      },
      i,
      process.env.MOOD || 'focus',
    );
    await page.run(0.5, 'tick()');
    await shot('friendly-' + (i / 6 + 1));
  }
};
