// The ground of an arena at the bowl in the yard: from the battle's camera and at the height of somebody who walks up to it, with a Lil Ripper in
// every kind of place, two of them right at the edge on our side. For pictures before and after a number of SHAPES (arena/shape.js) changes.
//   ONLY=hill,deep   TAG=before   node tools/look.mjs tools/scenes/sim-ground.mjs --out previews/sim/ground
export default async ({ page, shot }) => {
  const only = (process.env.ONLY || 'hill,deep').split(','),
    tag = process.env.TAG || 'now';
  await page.play();
  await page.eval(async () => {
    await rip.visit('alley');
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: 'alley' }); // no screen: nobody else moves the camera
    console.warn = w;
    const load = ['/js/rip/arena/bowl.js', '/js/rip/model/ripper.js', '/js/rip/words.js', '/js/rip/alley/plan.js', '/js/render.js'].map((u) => import(u)), // prettier-ignore
      [{ Bowl }, { RipperMesh }, { blank }, { BOWL_AT }, { THREE }] = await Promise.all(load);
    // the bowl that stands there goes, ours comes to the same place
    rip.place.group.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    rip.place.group.traverse((o) => {
      o.getWorldPosition(v);
      if (o !== rip.place.group && Math.hypot(v.x - BOWL_AT.x, v.z - BOWL_AT.z) < 1e-3) o.visible = false;
    });
    const toys = [['#f2552c', '#ff7a59'], ['#3f4bd1', '#8fd0ee'], ['#fff1d6', '#ffd56b'], ['#3f8f5a', '#8fe3cf'], ['#ff7a59', '#fff1d6'], ['#8fd0ee', '#3f4bd1']] // prettier-ignore
      .map(([a, b], i) => new RipperMesh(rip.R, { ...blank(), core: ['cat', 'gull', 'crab', 'puffer', 'moth', 'cat'][i], paint: { a, b, c: a, pattern: 'plain', sticker: 'none' } })); // prettier-ignore
    window.G = { Bowl, THREE, BOWL_AT, toys };
  });
  for (const id of only) {
    await page.eval((id) => {
      G.now?.root.removeFromParent();
      const b = (G.now = new G.Bowl({ arena: id })),
        // the middle, half way, at the painted ring, at the far wall, and two at the wall on our side (-x)
        at = [[0.02, 0.05], [0.4, -0.45], [0.2, 0.62], [0.82, 0.1], [-0.84, 0.16], [-0.72, -0.44]]; // prettier-ignore
      b.root.position.set(G.BOWL_AT.x, 0, G.BOWL_AT.z);
      b.root.rotation.y = G.BOWL_AT.yaw;
      rip.scene.add(b.root);
      G.toys.forEach((m, i) => {
        const [x, z] = at[i];
        b.inside.add(m.root);
        m.root.position.set(x, b.shape.y(x, z), z);
      });
      b.root.updateMatrixWorld(true);
    }, id);
    for (const [name, p, l, fov] of [
      ['battle', [-2.78, 1.24, 0.34], [0.1, 0.2, 0], 35],
      ['walk', [-2.3, 1.6, 0.9], [0, 0.25, 0], 50],
      ['over', [-1.1, 1.75, 0.3], [0, 0.1, 0], 60],
    ]) {
      const view = () =>
        page.eval((p, l, fov) => {
          rip.ui.replaceChildren();
          const w = (q) => G.now.root.localToWorld(new G.THREE.Vector3(...q));
          rip.R.setLens(fov, 0);
          rip.cam.position.copy(w(p));
          rip.cam.lookAt(w(l));
          rip.focus.position.copy(w([0, 0.3, 0]));
        }, p, l, fov); // prettier-ignore
      await view();
      await page.run(0.05);
      await view();
      await shot(`${tag}-${id}-${name}`);
    }
  }
};
