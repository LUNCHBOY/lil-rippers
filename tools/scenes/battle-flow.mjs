// From the Battle button to a recorded result and back to the house.
// Run with tools/look.mjs. A failed screen import appears in the UI, outside page.errors.
import assert from 'node:assert/strict';

export default async ({ page, shot }) => {
  await page.play();
  const before = await page.eval(() => {
    if (!rip.save.active()) rip.save.first('p04', { core: 'cat', name: 'Pickle' });
    return rip.save.data.stats.battles || 0;
  });
  await page.play('menu');
  await page.eval(() => document.querySelector('[data-id="battle"]').click());
  await page.eval(() => document.querySelector('.sheet.ready .go button.hot').click());
  await page.until("rip.name === 'battle' && !!(rip.screen?.now || document.querySelector('.notyet'))");
  assert.equal(await page.eval(() => document.querySelector('.notyet')?.innerText || ''), '');
  await page.run(0.3);
  await shot('enter');
  // Advance the real match without drawing thousands of intervening frames.
  await page.eval(async () => {
    for (let i = 0; i < 160 * 60 && !document.querySelector('.bt-card'); i++) {
      rip.screen.update(1 / 60);
      if (i % 120 === 119) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    for (let i = 0; i < 600; i++) rip.screen.update(1 / 60);
  });
  assert.equal(await page.eval(() => rip.save.data.stats.battles), before + 1);
  await shot('result');
  await page.eval(() => document.querySelector('.bt-card .go button:last-child').click());
  await page.until("['hub','roam'].includes(rip.name) && !!rip.screen?.me");
  await page.run(0.5);
  assert.equal(await page.eval(() => rip.save.data.stats.battles), before + 1);
  assert.deepEqual(page.errors, []);
};
