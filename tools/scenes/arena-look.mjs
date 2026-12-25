// The six arenas with five Lil Rippers of different colours on them, from the battle's home camera, and their thumbnails.
//   ONLY=hill,twin   CAM='[-2.78,1.2,0.34]'   node tools/look.mjs tools/scenes/arena-look.mjs --out previews/arena
export default async ({ page, shot, log }) => {
  await page.play('none');
  const only = (process.env.ONLY || 'round,deep,hill,gaps,track,twin').split(','),
    cam = JSON.parse(process.env.CAM || '[-2.78,1.24,0.34]');
  await page.eval(async () => {
    const [{ Bowl, thumb }, { RipperMesh }, { blank }, { shapeOf }, { THREE }] = await Promise.all(['/js/rip/arena/bowl.js', '/js/rip/model/ripper.js', '/js/rip/words.js', '/js/rip/arena/shape.js', '/js/render.js'].map((u) => import(u))); // prettier-ignore
    window.A = { Bowl, thumb, shapeOf, THREE };
    A.toys = [['#f2552c', '#ff7a59'], ['#3f4bd1', '#8fd0ee'], ['#fff1d6', '#ffd56b'], ['#3f8f5a', '#8fe3cf'], ['#1e1b45', '#4a2747']].map(([a, b], i) => { const m = new RipperMesh(rip.R, { ...blank(), core: ['cat', 'gull', 'crab', 'puffer', 'moth'][i], paint: { a, b, c: a, pattern: 'plain', sticker: 'none' } }); return m; }); // prettier-ignore
  });
  for (const id of only) {
    const ms = await page.eval(
      (id, cam) => {
        A.now?.dispose();
        rip.ui.replaceChildren();
        const t0 = performance.now(),
          b = (A.now = new A.Bowl({ arena: id })),
          t = performance.now() - t0,
          S = b.shape;
        rip.bowl.add(b.root);
        // one in every kind of place
        const spots = [[0.05, 0.02], [-0.42, -0.52], [0.35, 0.62], [0.75, -0.42], [-0.62, 0.5]]; // prettier-ignore
        A.toys.forEach((m, i) => {
          const [x, z] = spots[i];
          b.inside.add(m.root);
          m.root.position.set(x, S.y(x, z), z);
        });
        const g = rip.bowl;
        g.updateMatrixWorld(true);
        A.view = () => {
          const p = g.localToWorld(new A.THREE.Vector3(...cam)),
            q = g.localToWorld(new A.THREE.Vector3(0.1, 0.2, 0));
          rip.R.setLens(35, 0);
          rip.cam.position.copy(p);
          rip.cam.lookAt(q);
        };
        A.view();
        return [Math.round(t), b.mesh.geometry.index.count / 3];
      },
      id,
      cam,
    );
    log(`${id}: ${ms[0]} ms to build, ${ms[1]} triangles`);
    await page.run(0.05);
    await page.eval(() => (rip.ui.replaceChildren(), A.view(), rip.R.render?.(rip.scene, rip.cam), 0));
    await shot('look-' + id);
  }
  await page.eval((only) => {
    A.now.dispose();
    const d = document.createElement('div');
    d.id = 'thumbs';
    d.style.cssText =
      'position:fixed;inset:0;background:#f3dcb4;display:grid;grid-template-columns:repeat(3,300px);place-content:center;gap:20px;z-index:99';
    for (const id of only) {
      const c = document.createElement('canvas');
      c.width = c.height = 200;
      c.getContext('2d').drawImage(A.thumb(rip.R, id, 200), 0, 0);
      d.append(c);
    }
    document.body.append(d);
  }, only);
  await shot('thumbs');
};
