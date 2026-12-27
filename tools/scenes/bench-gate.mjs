// The bench upgrades to a rarity once 1, 3, 5 and 9 regions are finished: with real clicks, the save read again from where it is kept, and pictures.
//   node tools/look.mjs tools/scenes/bench-gate.mjs --out previews/gate     SIZES='1280x720 844x390 390x844'
export default async ({ page, shot, log, wait }) => {
  const size = async (s) => {
    const [width, height] = s.split('x').map(Number);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await wait(200);
  };
  const ok = (what, good, more = '') => log(`${good ? 'ok' : 'FAIL'}: ${what} ${more}`);
  const click = async (sel) => {
    const at = await page.eval((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }, sel); // prettier-ignore
    if (!at) return false;
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 }); // prettier-ignore
    await wait(150);
    return true;
  };
  const now = () => page.eval(() => {
    const r = S.active(), up = document.querySelector('.pg.bench .go .up'), cost = document.querySelector('.pg.bench .go .cost');
    const text = (e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); };
    const box = [cost, ...document.querySelectorAll('.pg.bench .go button')].filter(Boolean).map(text), info = document.querySelector('.pg.bench .info').getBoundingClientRect();
    const apart = (a, b) => a.right <= b.x + 1 || b.right <= a.x + 1 || a.bottom <= b.y + 1 || b.bottom <= a.y + 1;
    return { up: up?.textContent, poor: up?.classList.contains('poor'), says: cost?.textContent, coins: S.data.coins, level: S.step('crown', r.crown).level,
      fits: box.every((q, i) => q.x >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && q.height < 40 && apart(q, info) && box.slice(i + 1).every((o) => apart(q, o))) }; // prettier-ignore
  });
  const load = `(async () => { rip.save = null; const { save } = await import('/js/rip/ui/deps.js'); window.S = save(rip); })()`;
  const bench = async () => (await page.eval(`rip.go('bench', { id: S.active().id, slot: 'crown' })`), await page.run(0.8), wait(300));
  await page.goto('/');
  await page.play();
  for (const s of (process.env.SIZES || '1280x720 844x390 390x844').split(' ')) {
    await size(s);
    log('---- ' + s);
    await page.eval(load);
    await page.eval(`S.first('p04', { core: 'cat', name: 'Biscuit' }); S.data.coins = 20000; S.data.tour.cities = {}; S.data.prized = {}; S.data.told = {}; S.data.steps = { crown: {}, weight: {}, tip: {} }; S.touch('coins');`); // prettier-ignore
    await bench();
    let q = await now();
    ok('new player: shut, and it says what to do', q.poor && q.says === 'Beat 3 people in the alley (0 of 3)', JSON.stringify(q));
    ok('everything has its place', q.fits);
    await shot('gate-shut-' + s);
    await click('.pg.bench .go .up');
    q = await now();
    ok('a click takes nothing', q.level === 0 && q.coins === 20000, JSON.stringify(q));
    // three of the alley are beaten, then out into the alley: the card
    await page.eval(`Object.assign(S.data.prized, { 'alley.n1': 1, 'alley.n2': 1, 'alley.n7': 1 }); rip.go('roam', { at: 'alley' })`);
    let card = '';
    const seen = [];
    for (let i = 0; i < 60 && !/bench/.test(card); i++) {
      await page.run(0.2);
      await wait(200);
      card = (await page.eval(`document.querySelector('.found p')?.innerText || ''`)).replace(/\n+/g, ' / ');
      if (card && seen.at(-1) !== card) seen.push(card);
    }
    ok('the card says that it is open', /now at the bench \/ uncommon upgrades/i.test(card), seen.join(' | '));
    await shot('gate-card-' + s);
    await bench();
    q = await now();
    ok('open now', !q.poor && /Uncommon/.test(q.up), JSON.stringify(q));
    await click('.pg.bench .go .up');
    q = await now();
    ok('one click upgrades it, once', q.level === 1 && q.coins === 19850, JSON.stringify(q));
    ok('and the next one waits', q.poor && q.says === 'Finish 3 regions (1 of 3)' && /Rare/.test(q.up));
    await wait(500);
    await page.run(0.5);
    await shot('gate-next-' + s);
    await click('.pg.bench .go .up');
    q = await now();
    ok('a click takes nothing', q.level === 1 && q.coins === 19850);
    // somebody who had upgraded everything before: it stays, also when it is read again
    await page.eval(`S.data.steps.crown[S.active().crown] = 3; S.touch('coins');`);
    await page.eval(`(async () => {
      const { open, VERSION } = await import('/js/rip/progress/save.js');
      const d = JSON.stringify({ v: VERSION, data: S.data });
      window.S = rip.save = open({ getItem: () => d, setItem() {}, removeItem() {} });
    })()`);
    await bench();
    q = await now();
    ok('what was upgraded before stays', q.level === 3 && q.says === 'Finish 9 regions (1 of 9)', JSON.stringify(q));
  }
};
