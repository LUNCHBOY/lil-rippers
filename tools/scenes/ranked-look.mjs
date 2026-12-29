// The ranked page with a lot of people on it, at the size of a computer and of a telephone, and when the server is off.
//   RANKED=<empty folder> node tools/look.mjs tools/scenes/ranked-look.mjs       it puts invented standings there first
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const key = 'a'.repeat(48);
export default async ({ page, shot, wait, log, size }) => {
  const dir = process.env.RANKED;
  if (!dir) throw new Error('RANKED is needed');
  const phone = (on, w = 844, h = 390) =>
      page.send('Emulation.setDeviceMetricsOverride', on ? { width: w, height: h, deviceScaleFactor: 2, mobile: true } : { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false });
  await page.until('window.rip?.ready', 60000);
  await page.eval(async (secret) => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    localStorage.setItem('lil-rippers-ranked', secret);
    rip.save = null;
    save().first('p02', { ...SAMPLES[0] });
    window.SAMPLES = SAMPLES;
    await rip.go('title');
  }, key);
  await wait(1500);
  await shot('title');
  await phone(true);
  await wait(500);
  await shot('title-phone');
  await phone(false);
  await page.eval(`rip.go('hub', { at: 'home', menu: true })`);
  await page.until(`rip.name === 'hub'`);
  await wait(1200);
  await page.eval(`dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }))`);
  await wait(700);
  await shot('menu');
  const go = async () => {
      await page.eval(`rip.go('ranked')`);
      await page.until(`document.querySelector('.rboard li')`, 15000);
      await wait(900);
    };
  await go();
  log('focus', await page.eval(`document.activeElement?.dataset?.k`));
  await shot('full');
  // whatever goes over the edge of the window, and text that is cut
  const over = `JSON.stringify([...document.querySelectorAll('.at-ranked button, .at-ranked p, .at-ranked b, .at-ranked small, .at-ranked span')].filter((e) => { const r = e.getBoundingClientRect(); return !e.closest('.rboard') && r.width && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1); }).map((e) => e.className + ':' + e.textContent.slice(0, 30)))`;
  log('over the edge', await page.eval(over));
  for (const [w, h] of [[844, 390], [667, 375]]) {
    await phone(true, w, h);
    await wait(500);
    log(w, 'over the edge', await page.eval(over), 'smallest button', await page.eval(`Math.min(...[...document.querySelectorAll('.at-ranked button')].map((e) => e.getBoundingClientRect().height))`));
    await shot('full-' + w);
  }
  await phone(false);
  await page.eval(`document.querySelector('[data-k=wlast]').click()`);
  await wait(400);
  log("last, date and strength apart:", await page.eval(`document.querySelector(".rweeks span").getBoundingClientRect().right < document.querySelector(".rpower").getBoundingClientRect().left`));
  await shot('last');
  await page.eval(`document.querySelector('[data-k=go]').click()`);
  await wait(1200);
  log('looking, over the edge', await page.eval(over));
  await shot('looking');
  // the server goes off
  await page.eval(async () => {
    (await import('/js/rip/net/ladder.js')).stop();
    const f = window.fetch;
    window.fetch = (u, o) => (String(u?.url || u).includes('/net/') ? Promise.reject(new TypeError('off')) : f(u, o));
    await rip.go('hub', { at: 'home' });
    await rip.go('ranked');
  });
  await wait(4000);
  await shot('closed');
};
