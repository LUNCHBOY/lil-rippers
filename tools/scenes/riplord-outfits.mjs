// node tools/look.mjs tools/scenes/riplord-outfits.mjs --size 1680x670
// ANGLES=0,180,work to check the backs and each person's working pose too.
export default async ({ page, shot }) => {
  await page.play('title');
  const places = 'alley mexico orem malibu anatolia timp leshan cuando marseille seattle met cincinnati'.split(' ');
  await page.eval(async (places) => {
    const { Person } = await import('/js/rip/folk/person.js');
    const { region } = await import('/js/rip/tour/cities.js');
    const { Build } = await import('/js/rip/shop/kit.js');
    rip.screen.leave();
    rip.screen = null;
    rip.ui.replaceChildren();
    rip.place.group.visible = false;
    rip.scene.add(new Build().box([20, 7, 0.1], '#d2c2b9', [0, 1, -1.2]).mesh());
    const cast = await Promise.all(
      places.map(async (id) => {
        const src = id === 'alley' ? 'folk/neighbours' : 'cities/' + id + '/people';
        return (await import('/js/rip/' + src + '.js')).RIPLORD;
      }),
    );
    const captions = document.createElement('div');
    captions.style.cssText =
      'position:fixed;inset:auto 0 0;display:flex;height:13%;background:#241c34;color:#fff4da;z-index:10000';
    document.body.append(captions);
    let row = [];
    window.lineup = (start, angle) => {
      row.forEach((p) => p.dispose());
      captions.replaceChildren();
      row = cast.slice(start, start + 6).map((who, i) => {
        const label = document.createElement('div');
        label.style.cssText =
          'flex:1;text-align:center;margin:auto 0;font:1.47vw Risky,sans-serif;letter-spacing:0.03em';
        label.textContent = who.name;
        const detail = document.createElement('div');
        detail.style.cssText = 'font:bold 1vw Arial,sans-serif;margin-top:0.28em;color:#ffc575';
        detail.textContent = region(places[start + i]).name + '  \u00b7  ' + who.look.body.age;
        label.append(detail);
        captions.append(label);
        const p = new Person(rip.R, who, rip.phys);
        rip.scene.add(p.root);
        p.go((i - 2.5) * 0.99, 0, 0, angle === 'work' ? 0.25 : (angle * Math.PI) / 180);
        p.act(angle === 'work' ? who.at[0][1] : 'idle', { t: 0, seat: 0, left: 9, ...who.at[0][3] });
        return p;
      });
      rip.R.setLens(14, 0);
      rip.focus.position.set(0, 0.77, 0);
      rip.cam.position.set(0, 1.06, 9.95);
      rip.cam.lookAt(0, 0.77, 0);
    };
    window.stepRow = () => {
      for (const p of row) {
        p.t += 1 / 60;
        p.draw(1 / 60, null);
      }
    };
  }, places);
  for (const angle of (process.env.ANGLES || '0').split(',')) {
    for (const start of [0, 6]) {
      await page.eval((i, a) => lineup(i, a), start, angle);
      await page.run(0.65, 'stepRow()');
      await shot('row-' + start + '-' + angle);
    }
  }
};
