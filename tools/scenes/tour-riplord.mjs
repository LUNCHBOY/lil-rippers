// The Riplord of the alley from the first word to the crest, in the real place.  SHOW=early,ready,battle,crest   PLACE=mexico: another region
import { far } from './tour-map.mjs';
export default async ({ page, shot, wait, log }) => {
  const show = (process.env.LORD || process.env.SHOW || 'early,ready,battle,crest').split(','),
    at = process.env.PLACE || 'alley',
    id = `${at}-riplord`,
    // to them, a step away, and the view behind you
    go = `(() => { const q = rip.screen.folk.of('${id}'), p = q?.s; if (!p) return 'nobody'; const { body, view } = rip.screen, a = p.yaw || 0, x = p.x + Math.sin(a) * 1.3, z = p.z + Math.cos(a) * 1.3; body.put(x, rip.phys.ground(x, (p.y || 0) + 1, z, 0, 'crew') || p.y || 0, z, a + Math.PI); view.yaw = a + Math.PI; return [p.x, p.y, p.z].map((v) => +v.toFixed(2)).join() + ' ' + rip.place.riplord?.state; })()`,
    until = async (name) => {
      for (let i = 0; i < 30 && (await page.eval('rip.name')) !== name; i++) await page.run(0.2), await wait(150);
      return page.eval('rip.name');
    };
  await page.play('title');
  // what has been done: nothing much, or everything but the Riplord
  const begin = async (n) => {
    await page.eval(far(n));
    await page.eval(`(async () => { const I = await import('./js/rip/tour/index.js'), m = await import('./js/rip/${at === 'alley' ? 'folk/neighbours' : `cities/${at}/people`}.js'); const q = I.people('${at}'); q.riplord = m.RIPLORD; if (m.LOCALS) Object.assign(q, { locals: m.LOCALS, hero: m.HERO }); if (${n} >= 5) { const c = rip.save.data.tour.cities['${at}']; q.locals.forEach((l) => (c.beat[l.id] = 1)); if (q.hero) c.beat[q.hero.id] = 1; } return 1; })()`); // prettier-ignore
    await page.play('roam', { at });
    await page.run(1);
    await wait(600);
    await page.run(1);
  };
  if (show.includes('early')) {
    await begin(2);
    log('early at', await page.eval(go));
    await page.run(0.8);
    await shot('lord-early');
    log('they say', await page.eval(`JSON.stringify(rip.screen.folk.talk('${id}'))`));
    await page.run(1);
    await shot('lord-early-says');
    log('then', await until('tour'));
    await page.run(0.5);
    await wait(700);
    await shot('lord-early-page');
  }
  if (show.some((s) => s !== 'early')) {
    await begin(5);
    log('ready at', await page.eval(go));
    await shot('lord-ready');
    await page.eval(`(() => { const b = rip.place.spots.yard || rip.place.spots.main, { body, view } = rip.screen, a = b.yaw, x = b.x + Math.sin(a) * 5.5, z = b.z + Math.cos(a) * 5.5; body.put(x, rip.phys.ground(x, 2, z, 0, 'crew') || 0, z, a + Math.PI); view.yaw = a + Math.PI; })()`); // prettier-ignore
    await page.run(0.8);
    await shot('lord-bowl');
  }
  if (show.includes('battle')) {
    await page.eval(go);
    await page.run(0.4);
    log('they say', await page.eval(`JSON.stringify(rip.screen.folk.talk('${id}'))`));
    await page.run(0.8);
    await shot('lord-ready-says');
    await page.eval(`void rip.place.riplord.battle([])`);
    log('then', await until('battle'));
    for (let i = 1; i <= 4; i++) {
      await page.run(0.7);
      await wait(200);
      await shot('lord-battle-' + i);
    }
  }
  if (show.includes('crest')) {
    await page.play('tour', { page: at, crest: true, back: { at } });
    await page.run(0.4);
    await wait(2600);
    await shot('lord-crest');
  }
};
