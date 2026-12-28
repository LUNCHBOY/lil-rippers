// The other ways through the opening: somebody new who came for friends gets the tutorial battle too and then goes on to them, and whoever only watches
// the opening again from the settings, or has played for long, ends at home, without a battle. The long way home is first-day.mjs. The game's own clock runs.
import assert from 'node:assert/strict';
export default async ({ page, wait, log }) => {
  const until = async (code, secs = 30) => {
      for (const t = Date.now(); Date.now() - t < secs * 1000; await wait(80)) if (await page.eval(`!!(${code})`)) return;
      assert.fail(`never came: ${code}, but ${await page.eval('rip.name')}\n${page.errors.join('\n')}`);
    },
    press = async (t) => {
      const b = `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '${t}' && b.getClientRects().length)`;
      await until(b);
      await wait(350);
      await page.eval(`${b}.click()`);
    },
    skip = async () => {
      await until(`rip.name === 'opening' && rip.screen?.now?.frame > 5`);
      await page.eval(`document.querySelector('.opening .skip').click()`);
    };
  await page.until('window.rip?.ready', 60000);
  for (const next of ['online', 'server']) {
    await page.eval(`localStorage.clear(), sessionStorage.clear(), rip.save.reset(), rip.save.data.settings = {}, void rip.go('start', { next: '${next}', step: 'name' })`);
    await until(`document.querySelector('.chips button')`);
    await wait(300);
    await page.eval(`document.querySelector('.chips button').click()`);
    await press('Done');
    await skip();
    await until(`rip.name === 'battle' && rip.screen?.now?.lesson && !document.querySelector('.roam-wipe')`);
    await page.eval(`window.asked = null, window.goes ||= rip.go, rip.go = (n, o) => (n === 'online' && (asked = o || {}), n === 'online' ? undefined : goes(n, o)), dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })), dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape' })), void 0`); // prettier-ignore
    await press('Leave');
    await until('window.asked');
    assert.equal(await page.eval('!!asked.shared'), next === 'server');
    await page.eval('rip.go = goes, void 0');
    log(next, 'ok: opening, tutorial battle, then to the friends');
  }
  await page.eval(`void rip.go('title')`);
  await press('Settings');
  await press('Watch');
  await skip();
  await until(`rip.name === 'hub' && rip.screen?.me`);
  log('watched again: ok, it ends at home');
  await page.eval(`rip.save.data.settings.learned = { lesson: 1, house: 1, journal: 1 }, void rip.go('title')`);
  await until(`document.querySelector('.menu .hot')`);
  await wait(300);
  await page.eval(`[...document.querySelectorAll('.menu button')].find((b) => b.textContent.trim() === 'Play offline').click()`);
  await skip();
  await until(`rip.name === 'hub' && rip.screen?.me`);
  await wait(2500);
  assert.equal(await page.eval(`!!document.querySelector('.sheet.hello')`), false, 'nothing is explained to them');
  log('played for long: ok, the opening and home');
};
