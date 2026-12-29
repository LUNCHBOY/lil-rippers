// Somebody new comes home: the welcome, then the journal that explains itself, and back. Presses only what a player can press.
//   HOLD=0 lets the game's own clock run, so that it has to come by itself as it does for a player
import assert from 'node:assert/strict';
export default async ({ page, shot, wait, log }) => {
  const free = process.env.HOLD === '0',
    go = (s) => (free ? wait(s * 1000) : page.run(s)),
    has = (q) => page.eval(`!!document.querySelector('${q}')`),
    until = async (q, on = true) => {
      for (let i = 0; i < 80; i++) {
        if ((await has(q)) === on) return go(0.4);
        await go(0.25);
        await wait(40);
      }
      assert.fail(`${on ? 'never came' : 'never went'}: ${q}`);
    },
    press = (q) => page.eval(`document.querySelector('${q}').click()`),
    fits = async (q) => assert.ok(await page.eval(`(() => { const r = document.querySelector('${q}').getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })()`), `off the picture: ${q}`), // prettier-ignore
    learned = () => page.eval('JSON.stringify(rip.save.data.settings.learned || {})').then(JSON.parse);
  await page.play('title');
  await page.eval(`(async()=>{ rip.save.reset(); const { blank } = await import('./js/rip/words.js'); rip.save.first('p02', { ...blank(), name: 'Pickle' }); delete rip.save.data.settings.learned; })()`); // prettier-ignore
  if (free) await page.eval('rip.hold = false');
  await page.eval(`void rip.go('hub', { at: 'home', ${free ? '' : 'welcome: true'} })`);
  await until('.sheet.hello');
  for (let i = 1; i <= 3; i++) {
    await fits('.hello .go');
    await fits('.hello .art');
    // the panel leans: a heading may fill nine tenths of it at most
    assert.ok(await page.eval(`(() => { const h = document.querySelector('.hello h2'), r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().right < 0.9 * parseFloat(getComputedStyle(h.parentNode, '::before').width); })()`), 'the heading runs off the panel');
    await shot(`welcome-${i}`);
    await press('.hello .go .hot');
    await go(0.4);
  }
  await until('.tguide');
  await wait(1500);
  await go(1);
  for (let i = 1; i <= 4; i++) {
    await wait(400);
    await fits('.gnote');
    assert.ok(await page.eval(`(() => { const n = document.querySelector('.gnote'); return n.scrollWidth <= n.clientWidth; })()`), 'words run out of the note');
    await shot(`guide-${i}`);
    log(i, await page.eval(`document.querySelector('.gnote').textContent`));
    await press('.gnote .go .hot');
  }
  await until('.tguide', false);
  assert.ok(await has('.tbk'), 'the journal stays open');
  await shot('journal');
  await press('.goback');
  await until('.roam');
  if (free) {
    // back from the journal: the journey begins at the front door
    await until('.sheet.hello');
    assert.match(await page.eval(`document.querySelector('.sheet.hello').textContent`), /front door/);
    await press('.hello .go .hot');
    await until('.sheet.hello', false);
  }
  await go(3);
  assert.equal(await has('.sheet.hello'), false, 'told only once');
  assert.equal(await page.eval('rip.place.name'), 'home');
  const l = await learned();
  assert.ok(l.house && l.journal, 'both are written down');
  await shot('home-again');
  if (free) {
    // somebody who skips it with Esc: the house is told once, and the journal explains itself when it is first opened from the menu
    await page.eval(`void (delete rip.save.data.settings.learned, rip.go('title'))`);
    await until('.pg.title');
    await page.eval(`void rip.go('hub', { at: 'home' })`);
    await until('.sheet.hello');
    await page.key('Escape');
    await until('.sheet.hello', false);
    assert.equal(await has('.pg.hub.over'), false, 'Esc must not open the menu as well');
    await page.key('Escape', false);
    await until('.sheet.hello'); // and the front door
    await page.key('Escape');
    await until('.sheet.hello', false);
    assert.deepEqual([(await learned()).house, (await learned()).journal], [1, undefined]);
    await page.key('Escape', false);
    await page.key('Escape');
    await until('.pg.hub.over');
    await press('[data-id="journal"]');
    await until('.tguide');
    await page.key('Escape');
    await until('.tguide', false);
    assert.ok(await has('.tbk'), 'Esc ends the explaining, not the journal');
    assert.equal((await learned()).journal, 1);
  }
  log('ok', l);
};
