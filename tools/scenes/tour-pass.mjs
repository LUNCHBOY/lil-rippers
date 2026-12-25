// The passport.  SHOW=me,city,done,dark,zoo,alley,ready,beaten,stamp,crest,all,stand   SIZES=390x844,..: the pages at that size
import { BAD, far } from './tour-map.mjs';
export default async ({ page, shot, wait, log }) => {
  const show = (process.env.SHOW || 'me,city,zoo,stamp').split(',');
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  const see = async (n, o, name) => {
    await page.eval(far(n));
    await page.play('tour', o);
    for (let i = 0; i < 10; i++) await page.run(0.06);
    await wait(500);
    await shot(name);
    log(name, (await page.eval(BAD)) || 'ok');
  };
  const all = async (s = '') => {
    if (show.includes('me')) await see(3, { page: 'me' }, 'pass-me' + s);
    if (show.includes('city')) await see(2, { page: 'mexico' }, 'pass-city' + s);
    if (show.includes('done')) await see(4, { page: 'anatolia' }, 'pass-done' + s);
    if (show.includes('dark')) await see(1, { page: 'orem' }, 'pass-dark' + s);
    if (show.includes('alley')) await see(2, { page: 'alley' }, 'pass-alley' + s);
    if (show.includes('ready')) await see(5, { page: 'leshan' }, 'pass-ready' + s);
    if (show.includes('beaten')) await see(6, { page: 'leshan' }, 'pass-beaten' + s);
    if (show.includes('zoo')) await see(3, { page: 'creatures' }, 'pass-zoo' + s);
    // two parts that exist play the ones of the city
    if (show.includes('stand')) {
      const goods = await page.eval(
        `(async () => { const { PARTS } = await import('./js/rip/parts/catalogue.js'); return ['crown', 'tip'].map((slot) => ({ ...PARTS[slot].at(-1), slot })); })()`,
      );
      await page.eval(far(3));
      await page.eval(`rip.save.data.owned.tip[${JSON.stringify(goods[1].id)}] = 0, 0`);
      await page.play('tour', { stand: 'mexico', goods });
      await page.run(0.4);
      await wait(400);
      await shot('stand' + s);
      const had = await page.eval('rip.save.data.coins');
      await page.eval(`document.querySelectorAll('.tware')[1].click()`);
      log('stand' + s, (await page.eval(BAD)) || 'ok', 'bought:', goods[1].price, had, await page.eval('rip.save.data.coins + " " + document.querySelectorAll(".tware")[1].innerText')); // prettier-ignore
    }
  };
  if (!process.env.SIZES) await all();
  for (const w of ['stamp', 'crest', 'all'])
    if (show.includes(w)) {
      await page.eval(far(w === 'all' ? 4 : w === 'crest' ? 6 : 3));
      await page.play(
        'tour',
        w === 'crest' ? { page: 'seattle', crest: true, back: {} } : { stamp: w === 'all' ? 'seattle' : 'mexico' },
      );
      await page.run(0.3);
      // the browser's own clock runs on: pictures at roughly these moments
      for (const k of [1, 2, 3, 4]) await shot(`${w}-${k}`), await wait(110);
      await wait(w === 'all' ? 3600 : 1400);
      await shot(`${w}-5`);
    }
  for (const s of (process.env.SIZES || '').split(',').filter(Boolean)) {
    const [width, height] = s.split('x').map(Number);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await wait(200);
    await all('-' + s);
  }
};
