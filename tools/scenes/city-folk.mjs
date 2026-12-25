// The people of a city.  CITY=mexico  SHOW=look,face,town,hero   look: from all sides, face: near, town: at their places, hero: the best one comes
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait, log }) => {
  const id = process.env.CITY || 'mexico',
    show = (process.env.SHOW || 'look,face,town,hero').split(',');
  await page.play('title');
  if (show.includes('look') || show.includes('face')) {
    const ids = await page.eval(async (id) => {
      const { Person } = await import('/js/rip/folk/person.js'),
        M = await import(`/js/rip/cities/${id}/people.js`);
      await rip.go('nothing').catch(() => {});
      rip.ui.replaceChildren();
      const them = [...M.LOCALS, M.HERO, ...(M.OTHERS || [])];
      window.all = [];
      window.mk = (id, x, y, yaw) => {
        const p = new Person(
          rip.R,
          them.find((q) => q.id === id),
          rip.phys,
        );
        rip.scene.add(p.root);
        p.go(x, y, 0, yaw);
        p.act('idle', { t: 0, seat: 0, left: 9 });
        all.push(p);
        return p;
      };
      window.time = 0;
      window.tick = (dt) => {
        time += dt;
        for (const p of all) (p.t = time), p.draw(dt, null);
      };
      return them.map((p) => p.id);
    }, id);
    for (const kind of ['look', 'face'].filter((k) => show.includes(k)))
      for (let i = 0; i < ids.length; i += 5) {
        await page.eval(
          (l, face) => {
            all.forEach((p) => p.dispose());
            all.length = 0;
            rip.R.setLens(face ? 26 : 32, 0);
            l.forEach((id, k) => {
              const x = (k - 2) * (face ? 0.48 : 0.8),
                p = mk(id, x, 0, face ? [-0.05, 0.45][k % 2] : [0, 0.6, 0, -0.6, 0][k]);
              if (face) p.go(x, 1.55 - p.tall * 0.93, 0, k % 2 ? 0.45 : -0.05);
            });
            rip.focus.position.set(0, 0.9, 0);
            rip.cam.position.set(0, face ? 1.62 : 1.1, face ? 2.6 : 4.2);
            rip.cam.lookAt(0, face ? 1.55 : 0.88, 0);
          },
          ids.slice(i, i + 5),
          kind === 'face',
        );
        await page.run(0.8, 'tick(1/60)');
        await shot(`${kind}-${i / 5}`);
      }
  }
  await page.eval(() => window.all?.splice(0).forEach((p) => p.dispose()));
  if (!show.includes('town') && !show.includes('hero')) return log('errors:', JSON.stringify(page.errors.slice(0, 6)));
  // the real thing: the tour with this city's own people, two of them beaten
  await page.eval(`(async () => { await ${seed(3)}; const { STANDS } = await import('./js/rip/tour/cities.js'); STANDS.add('${id}'); const d = rip.save.data; d.stats.wins = 9; d.tour = { v: 1, at: '${id}', cities: { ${id}: { been: 1, found: 0, done: 0, beat: { '${id}-1': 1, '${id}-2': 1 } } } }; })()`); // prettier-ignore
  await page.play('roam', { at: id });
  await page.run(1.5);
  await wait(500);
  log('here:', await page.eval(() => [rip.name, rip.place.name, rip.screen.folk?.people.length + ' people', document.querySelectorAll('.townpips > *').length + ' to win', rip.err || ''].join(', '))); // prettier-ignore
  if (show.includes('town')) {
    await shot('town-arrive');
    const L = await page.eval(async (id) => (await import(`/js/rip/cities/${id}/people.js`)).FOLK.people.map((p) => p.id), id); // prettier-ignore
    for (const who of L.filter((q) => !process.env.WHO || process.env.WHO.split(',').includes(q))) {
      await page.eval((who) => {
        const p = rip.screen.folk.of(who).s, { body, view } = rip.screen, P = rip.phys;
        let best = null;
        for (let k = 0; k < 12; k++) {
          const a = (p.yaw || 0) + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 6, x = p.x + Math.sin(a) * 1.9, z = p.z + Math.cos(a) * 1.9;
          const d = Math.min(...[0.5, 1, 1.6].map((h) => P.near(x, p.y + h, z, 0, 'crew').d));
          if (d > 0.3) { best = { x, z, a: a + Math.PI, y: P.ground(x, p.y + 0.6, z, 0, 'crew') }; break; }
        }
        best ||= { x: p.x + 1.5, z: p.z, a: -1.57, y: p.y };
        body.put(best.x, best.y, best.z, best.a); view.yaw = best.a + 0.25; view.snap();
      }, who); // prettier-ignore
      await page.run(0.9);
      log(
        who,
        'hint:',
        await page.eval(() => (rip.screen.near?.kind || 'nothing') + ' ' + (rip.screen.near?.id || '')),
      );
      await shot('town-' + who);
    }
  }
  if (show.includes('hero')) {
    // back from the third battle won
    await page.play('roam', { at: id, stand: { x: 2.6, z: 3.4, yaw: -2.6 }, result: { me: 0, won: true, winner: 0, seats: [{ person: 'p08' }, { person: id + '-3' }] } }); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      await page.run(i ? 2 : 1);
      await wait(200);
      await shot('hero-' + i);
    }
    await page.run(8);
    const o = await page.eval(() => {
      const h = rip.screen.town?.state?.hero?.s, { body, view } = rip.screen;
      if (!h) return 'NO HERO';
      const a = Math.atan2(h.x, h.z);
      body.put(h.x + Math.sin(a) * 1.8, h.y || 0, h.z + Math.cos(a) * 1.8, a + Math.PI); view.yaw = a + Math.PI + 0.2; view.snap();
      return `the hero stands at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}`;
    }); // prettier-ignore
    await page.run(1.2);
    log(o, '· hint:', await page.eval(() => document.querySelector('.hint')?.textContent));
    await shot('hero-here');
    // battle, and what comes after it
    await page.eval(() => void rip.screen.town?.state?.hero?.touch?.act());
    for (let i = 0; i < 14 && (await page.eval(() => rip.name)) !== 'battle'; i++) await page.run(0.2), await wait(200);
    await wait(1000);
    await page.run(1.5);
    await shot('hero-battle');
    log('screen:', await page.eval(() => rip.name + ' at ' + rip.place.name));
  }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
