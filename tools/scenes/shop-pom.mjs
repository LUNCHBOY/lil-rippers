// Pom alone behind the counter: her poses held still (POSES=1) or an act as a strip of moments (ACT=gasp)
export default async ({ page, shot }) => {
  await page.play();
  await page.eval(async () => {
    await rip.go('empty');
    const { Room, SIZE } = await import('/js/rip/shop/room.js'),
      { shopLight } = await import('/js/rip/shop/light.js'),
      { Pom } = await import('/js/rip/shop/pom.js'),
      { PARTS } = await import('/js/rip/shop/deps.js');
    rip.ui.replaceChildren();
    window.room = new Room(rip.R, PARTS);
    room.root.position.set(300, 0, 0);
    rip.scene.add(room.root);
    shopLight(
      rip.R,
      [300, 0, 0],
      [
        [-SIZE.x, 0, SIZE.back],
        [SIZE.x, SIZE.h, SIZE.front],
      ],
      [0, 2.4, 0.6],
    );
    window.pom = new Pom(rip.R);
    pom.root.position.set(300.5, 0, -0.56);
    rip.scene.add(pom.root);
    rip.focus.position.set(300, 0.9, 0);
    rip.R.setLens(26, 0);
    rip.cam.position.set(300.4, 1.45, 2.6);
    rip.cam.lookAt(300.45, 1.28, -0.5);
    window.tick = () => (room.update(1 / 60), pom.update(1 / 60));
    window.grab = [];
  });
  const poses = (process.env.POSES || '').split(',').filter(Boolean),
    acts = (process.env.ACT || '').split(',').filter(Boolean);
  for (const p of poses) {
    await page.eval((p) => {
      const A = pom;
      A.act0 = null;
      A.quiet = -99;
      import('/js/rip/shop/poses.js').then((m) => {
        m.ACTS.one = [[0, p, { f: 4, z: 1 }]];
        A.act('one');
      });
    }, p);
    await page.run(1, 'tick()');
    await shot('pose-' + p);
  }
  for (const a of acts) {
    await page.eval((a) => {
      pom.act(a, 'Ooh, that one!');
    }, a);
    const step = +(process.env.STEP || 0.15);
    for (let i = 0; i < +(process.env.N || 6); i++) {
      await page.run(step, 'tick()');
      await shot(`act-${a}-${i}`);
    }
  }
};
