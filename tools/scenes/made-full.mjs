// The drawer of people made here: full, one removed, and what starting over leaves of it. Real clicks on what is on the page.
//   node tools/look.mjs tools/scenes/made-full.mjs --size 814x430 --out previews/made
// It is the same in both editions (js/rip/edition.js); without finished people the first page after starting over is the list of one's own.
import assert from 'node:assert/strict';
export default async ({ page, shot, wait, log }) => {
  const until = async (code, secs = 25) => {
      for (const t = Date.now(); Date.now() - t < secs * 1000; await wait(80)) if (await page.eval(`!!(${code})`)) return;
      await shot('stuck');
      assert.fail(`never came: ${code}\n${page.errors.join('\n')}`);
    },
    B = (t) => `[...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === '${t}' && b.getClientRects().length && !b.closest('[inert]')).at(-1)`,
    press = async (t) => (await until(B(t)), await wait(300), await page.eval(`${B(t)}.click()`)),
    made = () => page.eval(`rip.save.data.made.length`);
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async () => { const { blank } = await import('./js/rip/words.js'), M = await import('./js/cast/made.js'), { MADE } = await import('./js/rip/progress/save.js');
    localStorage.clear(), rip.save.reset(), (rip.save.data.made = []);
    for (let i = 0; i < MADE; i++) rip.save.keepMade(M.idOf(M.roll(Math.random, { name: 'Pal ' + (i + 1) })));
    rip.save.first(rip.save.data.made[0], { ...blank(), name: 'Pickle' });
    await rip.go('start', { change: true }); })()`); // prettier-ignore
  const n = await made();
  await wait(1200);
  await shot('1-list');
  await press('New character');
  await until(`document.querySelector('.sheet.ask')`);
  await wait(500);
  await shot('2-full');
  await press('Okay');
  assert.equal(await made(), n);
  await wait(900);
  await shot('3-after-okay');
  await press('Remove');
  await press('Really remove?');
  assert.equal(await made(), n - 1);
  await press('New character');
  await until(`document.querySelector('.maker')`);
  await wait(700);
  await shot('4-room-again');
  await page.eval(`void rip.go('title')`);
  await press('Settings');
  await page.eval(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Profile')?.click()`);
  await press('Erase');
  await wait(500);
  await shot('5-erase');
  await press('Erase all');
  await until(`rip.name === 'title' && !rip.save.data.rippers.length`);
  assert.equal(await made(), n - 1);
  await page.eval(`void rip.go('start')`);
  await until(`document.querySelector('.names button')`);
  await wait(1200);
  await shot('6-after');
  assert.deepEqual(page.errors, []);
  log('ok: full, one removed, room again, and', await made(), 'people still there after starting over');
};
