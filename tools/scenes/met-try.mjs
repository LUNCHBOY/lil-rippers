// a question put to the page, for whoever builds the museum: JS=<file> is run in it after the place is there
import { readFile } from 'node:fs/promises';
export default async ({ page, shot, log, wait }) => {
  await page.play();
  await page.eval(async () => {
    (await import('/js/rip/screens.js')).PLACES.met ||= './cities/met/city.js';
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    window.T0 = performance.now();
    void rip.go('roam', { at: 'met' });
  });
  for (let i = 0; i < 200 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05), await wait(20);
  log('there after', await page.eval(() => ((performance.now() - T0) / 1000).toFixed(1)), 's');
  await wait(1500);
  await page.run(2);
  await (await import('data:text/javascript,' + encodeURIComponent(await readFile(process.env.JS, 'utf8')))).default({ page, shot, log, wait });
};
