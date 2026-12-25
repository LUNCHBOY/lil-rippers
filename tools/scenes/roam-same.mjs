// The same places from the same spots, for laying two versions side by side: a computer must not notice what is done for phones.
//   NAME=new node tools/look.mjs tools/scenes/roam-same.mjs --out previews/roam
export default async ({ page, wait, shot }) => {
  await page.until('!!window.rip?.ready', 150000);
  await page.eval(() => {
    rip.hold = true;
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
  });
  for (const at of ['home', 'alley']) {
    await page.eval((at) => rip.go('roam', { at }), at);
    await page.run(2);
    await wait(1500);
    // the place alone, without people, from its own spot: people move by chance
    await page.eval(() => {
      rip.R.stale = true;
      for (const o of rip.scene.children) {
        let person = false;
        o.traverse((q) => (person ||= q.isSkinnedMesh));
        if (person) o.visible = false;
      }
      const s = rip.place.spots.main;
      rip.screen = null;
      rip.ui.replaceChildren();
      document.querySelectorAll('.roam-wipe').forEach((e) => e.remove());
      rip.R.setLens(60, 0.2);
      rip.cam.position.set(
        rip.square.x - Math.sin(rip.square.yaw) * 3,
        rip.square.y + 1.7,
        rip.square.z - Math.cos(rip.square.yaw) * 3,
      );
      rip.cam.lookAt(
        rip.square.x + Math.sin(rip.square.yaw) * 6,
        rip.square.y + 1.5,
        rip.square.z + Math.cos(rip.square.yaw) * 6,
      );
      for (let i = 0; i < 90; i++) rip.R.render(1 / 60, rip.focus);
    });
    await wait(300);
    await page.eval(() => rip.R.render(0, rip.focus));
    await shot(`same-${at}-${process.env.NAME || 'new'}`);
  }
};
