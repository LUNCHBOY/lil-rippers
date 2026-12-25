// The empty shop: from the door, at the counter, each shelf. VIEW=all for more
export default async ({ page, shot }) => {
  await page.play();
  await page.eval(async () => {
    await rip.go('empty');
    const { Room, SIZE } = await import('/js/rip/shop/room.js'),
      { shopLight } = await import('/js/rip/shop/light.js'),
      { PARTS } = await import('/js/rip/shop/deps.js');
    rip.ui.replaceChildren();
    const at = [300, 0, 0],
      r = (window.room = new Room(rip.R, PARTS));
    r.root.position.set(...at);
    rip.scene.add(r.root);
    window.back = shopLight(
      rip.R,
      at,
      [
        [-SIZE.x, 0, SIZE.back],
        [SIZE.x, SIZE.h, SIZE.front],
      ],
      [0, 2.4, 0.6],
    );
    rip.focus.position.set(300, 0.9, 0);
  });
  const view = async (n, p, l, fov) => {
    await page.eval(
      (p, l, fov) => {
        rip.R.setLens(fov, 0);
        rip.cam.position.set(300 + p[0], p[1], p[2]);
        rip.cam.lookAt(300 + l[0], l[1], l[2]);
      },
      p,
      l,
      fov,
    );
    await page.run(0.2, 'room.update(1/60)');
    await shot('room-' + n);
  };
  await view('door', [0.35, 1.6, 4.1], [-0.02, 1.32, 0], 50);
  await view('counter', [0, 1.42, 3.0], [0, 1.24, 0], 34);
  await view('left', [1.6, 1.5, 3.2], [-1.6, 1.2, 1], 50);
  await view('right', [-1.6, 1.5, 3.2], [1.8, 1.2, 0.4], 50);
};
