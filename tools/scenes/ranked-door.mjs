// Ranked on the Online page: there, inside the sheet, and Back leads to where you came from
export default async ({ page, shot, wait, log, size }) => {
  await page.until('window.rip?.ready', 90000);
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    save().first('p02', { ...SAMPLES[0] });
    sessionStorage.clear();
    await rip.go('online', { why: 'lost' });
  });
  const fits = `(() => { const d = document.querySelector('.ndoor'), k = [...d.children].map((e) => e.getBoundingClientRect()); return { top: Math.round(k[0].top), bottom: Math.round(k.at(-1).bottom), window: innerHeight, inside: k[0].top >= 0 && k.at(-1).bottom <= innerHeight, choices: [...document.querySelectorAll('.nchoice b')].map((e) => e.textContent) }; })()`;
  await wait(700);
  log(size.join('x'), 'with a message', JSON.stringify(await page.eval(fits)));
  await shot('door');
  await page.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await wait(500);
  log('844x390', JSON.stringify(await page.eval(fits)));
  await shot('door-phone');
  await page.eval(`document.querySelector('[data-k=ranked]').click()`);
  await page.until(`rip.name === 'ranked' && document.querySelector('.rdoor')`);
  await page.eval(`dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }))`);
  await page.until(`rip.name === 'online' && document.querySelector('.nchoices')`);
  log('Back leads to the Online page');
};
