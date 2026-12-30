// The Riplords up close: whole body from the front, three-quarter, side and back, and the face.
//   WHO=mexico,malibu node tools/look.mjs tools/scenes/lords.mjs --size 1500x700 --out previews/lords
export default async ({ page, shot }) => {
  await page.play('title');
  const places = (process.env.WHO || 'mexico').split(',');
  await page.eval(async (places) => {
    const { Person } = await import('/js/rip/folk/person.js');
    const { Build } = await import('/js/rip/shop/kit.js');
    rip.screen.leave();
    rip.screen = null;
    rip.ui.replaceChildren();
    rip.place.group.visible = false;
    rip.scene.add(new Build().box([20, 9, 0.1], '#d2c2b9', [0, 1, -1.6]).mesh());
    let row = [];
    window.turnaround = async (id) => {
      row.forEach((p) => p.dispose());
      const src = id === 'alley' ? 'folk/neighbours' : 'cities/' + id + '/people',
        who = (await import('/js/rip/' + src + '.js')).RIPLORD;
      row = [0, 0.7, 1.57, Math.PI].map((a, i) => {
        const p = new Person(rip.R, who, rip.phys);
        rip.scene.add(p.root);
        p.go((i - 1.5) * 1.35 - 0.75, 0, 0, a);
        p.act('idle', { t: 0, seat: 0, left: 9 });
        return p;
      });
      const f = new Person(rip.R, who, rip.phys);
      rip.scene.add(f.root);
      const k = 1.9;
      f.root.scale.multiplyScalar(k);
      f.go(2.65, 1.0 - who.look.body.height * 0.86 * k, 0.6, -0.25);
      f.act('idle', { t: 0, seat: 0, left: 9 });
      f.big = k;
      row.push(f);
      rip.R.setLens(15, 0);
      rip.cam.position.set(0, 1.1, 11);
      rip.cam.lookAt(0, 1.0, 0);
    };
    window.stepRow = () => {
      for (const p of row) {
        p.t += 1 / 60;
        p.draw(1 / 60, null);
        if (p.big) p.root.scale.setScalar(p.big);
      }
    };
  }, places);
  for (const id of places) {
    await page.eval((id) => turnaround(id), id);
    await page.run(0.5, 'stepRow()');
    await shot(id);
  }
};
