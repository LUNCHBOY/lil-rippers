// Smoke test the zoo's travel, course, saved reward and stand in a fresh browser.
import assert from 'node:assert/strict';
import { BAD } from './tour-map.mjs';
export default async ({ page, shot, wait, log }) => {
  await page.play('title');
  const shapes = await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    (await import('/js/rip/tour/cities.js')).TEST.all = true;
    return (await import('/js/rip/fx/shapes.js')).SHAPES.length;
  });
  log('FX shapes', shapes);
  await page.play('tour', { to: 'cincinnati' });
  await wait(1400);
  await shot('zoo-map');
  log('map', await page.eval(BAD));
  await page.eval("document.querySelector('.tcard[data-id=cincinnati]').click()");
  for (let i = 0; i < 50 && (await page.eval("rip.name!=='roam'||!!document.querySelector('.tarrive')")); i++) {
    await page.run(0.16);
    await wait(175);
    if (i === 9) await shot('trip');
  }
  await page.run(0.5);
  await shot('in');
  assert.equal(await page.eval('rip.save.data.tour.at'), 'cincinnati');
  await page.eval(() => {
    const race = rip.place.secrets.list.find((q) => q.id === 'cincinnati.run');
    race.begin();
  });
  await page.run(0.36);
  await shot('race');
  // Physical routes are tested in city-cincinnati. Check all ten triggers and the save here.
  const gates = await page.eval("rip.place.secrets.list.find(q=>q.id==='cincinnati.run').o.gates");
  for (const [x, y, z, r, yaw] of gates) {
    await page.eval((x, y, z, yaw) => rip.screen.body.put(x, y, z, yaw), x, y, z, yaw);
    await page.run(0.15);
  }
  await page.run(0.4);
  await shot('finish');
  assert.ok(await page.eval("rip.save.data.finds['cincinnati.run']"));
  await page.play('tour', { stand: 'cincinnati' });
  await wait(750);
  await shot('stand');
  log('stand', await page.eval('document.body.innerText.slice(-240)'));
  assert.deepEqual(page.errors, []);
};
