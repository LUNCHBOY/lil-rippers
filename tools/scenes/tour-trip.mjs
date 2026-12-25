// From the map into a city and through it: ticket, trip, postcard, there. The alley plays the city.  Slow: it really builds the place
import { far } from './tour-map.mjs';
export default async ({ page, shot, wait, log }) => {
  await page.play('title');
  await page.eval(far(1));
  // no city stands yet: its door leads into the alley
  await page.eval(`(async () => { const { PLACES } = await import('./js/rip/screens.js'); window.was = PLACES.mexico; if (!${!!process.env.REAL}) PLACES.mexico = './alley/alley.js'; })()`); // prettier-ignore
  await page.play('tour', {});
  await page.run(0.2);
  await wait(1400);
  await page.eval(`void rip.screen.map.travel('mexico')`);
  await wait(450);
  await shot('trip-1-ticket');
  await wait(500);
  for (const k of [2, 3, 4]) {
    await page.run(0.42);
    await shot(`trip-${k}`);
  }
  await page.run(0.8);
  await wait(250);
  await shot('trip-5-grow');
  await wait(900);
  await shot('trip-6-hello');
  for (let i = 0; i < 40 && (await page.eval('rip.name')) !== 'roam'; i++) await page.run(0.05), await wait(200);
  const t0 = Date.now();
  while (Date.now() - t0 < 9000 && (await page.eval(`!!document.querySelector('.tarrive')`))) await page.run(0.1), await wait(60); // prettier-ignore
  await page.run(0.5);
  await shot('trip-7-there');
  log('screen', await page.eval('rip.name'), 'at', await page.eval('rip.save.data.tour.at'), 'place', await page.eval('rip.place.name'), 'cover left:', await page.eval(`!!document.querySelector('.tarrive')`)); // prettier-ignore
};
