// The five looks at the bench, the box, the card and the clock at the edge, the menu, the friends: in the running game, in one load.
//   node tools/look.mjs tools/scenes/ui-looks.mjs --url none --out previews/ui      ONLY=bench|box|edge|menu|friends  SIZES='1280x720 844x390'
const ONLY = process.env.ONLY || 'bench box edge menu friends';
export default async ({ page, shot, log, wait }) => {
  const size = async (s) => {
    const [width, height] = s.split('x').map(Number);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await wait(150);
  };
  const sizes = (process.env.SIZES || '1280x720 844x390').split(' ');
  await size(sizes[0]);
  await page.goto('/');
  await page.play();
  await page.eval(`(async () => {
    rip.save = null;
    const { save } = await import('/js/rip/ui/deps.js'), { LOOK_IDS } = await import('/js/rip/words.js');
    window.S = save(rip);
    S.first('p04', { core: 'cat', name: 'Biscuit' });
    S.data.coins = 400;
    // every second topper is yours, and a few of the others
    LOOK_IDS.topper.forEach((id, i) => i % 2 && (S.data.owned.topper[id] = 1));
    for (const [s, l] of Object.entries({ pattern: ['stars', 'waves', 'kilim'], sticker: ['sun', 'moon', 'crest_alley'], finish: ['wood', 'jade'], trail: ['petals'] })) for (const id of l) S.data.owned[s][id] = 1;
  })()`); // prettier-ignore
  /** is every button on the screen, and is nothing over it */
  const seen = async (what) => {
    const bad = await page.eval(() =>
      [
        ...document.querySelectorAll(
          '.panel>.go button,.panel .slot,.panel .btabs button,.sheet .go button,.menu button,.chum-list button',
        ),
      ]
        .filter((b) => b.offsetParent && !b.closest('[inert]'))
        .flatMap((b) => {
          const q = b.getBoundingClientRect(), e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); // prettier-ignore
          return q.top < 0 || q.bottom > innerHeight + 1 || q.right > innerWidth + 1 || q.x < -1 || !(b.contains(e) || b === e) ? [`${b.textContent} ${[q.x, q.y, q.right, q.bottom].map(Math.round)}`] : []; // prettier-ignore
        }),
    );
    log(bad.length ? 'NOT' : 'ok ', what, bad.join(' | '));
  };
  for (const s of sizes) {
    const T = '-' + s;
    await size(s);
    log('---- ' + s);
    if (/bench/.test(ONLY)) {
      await page.eval(`rip.go('bench', { id: S.active().id, slot: 'topper' })`);
      await page.run(0.8);
      // [which head, which card: a word its class has]
      for (const [k, c] of [
        ['topper', 'sale'],
        ['topper', 'dark'],
        ['pattern', 'mine'],
        ['sticker', 'sale'],
        ['finish', 'mine'],
        ['trail', 'mine'],
        ['colour'],
      ]) {
        await page.eval((k) => [...document.querySelectorAll('.six .slot')].find((b) => b.textContent.toLowerCase() === k).click(), k); // prettier-ignore
        await wait(300);
        if (c) await page.eval((c) => { const l = [...document.querySelectorAll('.looks .part.' + c)]; const b = l[l.length - 1]; b?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); b?.click(); }, c); // prettier-ignore
        await page.run(0.9);
        await seen(`bench ${k} ${c || ''}`);
        await shot(`bench-${k}-${c || 'all'}${T}`);
      }
    }
    if (/box/.test(ONLY) && s === sizes[0]) {
      // all 33 there are, with a different look each, and three crests in the lid
      await page.eval(`(async () => { const { PARTS } = await import('/js/rip/ui/deps.js'), { LOOK_IDS } = await import('/js/rip/words.js'), r = S.active();
        window.was = S.data.rippers;
        S.data.rippers = PARTS.core.map((p, i) => ({ ...r, id: 'x' + i, name: p.name, core: p.id, paint: { ...r.paint, ...Object.fromEntries(Object.entries(LOOK_IDS).map(([k, l]) => [k, l[(i * 3) % l.length]])) } }));
        for (const c of ['crest_mexico', 'crest_seattle']) S.data.owned.sticker[c] = 1;
        S.data.active = 'x0'; await rip.go('box'); })()`); // prettier-ignore
      log(
        'in the box:',
        await page.eval(`S.data.rippers.length + ', trays ' + document.querySelector('.trays b').textContent`),
      );
      for (let i = 1; i <= 5; i++) {
        await page.run(0.5);
        if (i === 1 || i === 5) await shot('box' + i + T);
        if (i < 5) await page.eval(`(() => { document.querySelector('.trays button:last-child').click(); })()`);
      }
      await page.eval(`(() => { S.data.rippers = was; S.data.active = was[0].id; })()`);
    }
    if (/edge|menu|friends/.test(ONLY)) await page.eval(`rip.go('roam', { at: 'alley' })`), await page.run(0.8);
    const card = () => page.eval(`[document.querySelectorAll('.found').length, document.querySelector('.found b')?.textContent, document.querySelectorAll('.tally').length].join()`); // prettier-ignore
    if (/petals/.test(ONLY) && s === sizes[0]) {
      // the first trail there is, with nothing of it loaded yet: is there paint on the card as soon as it comes
      await page.eval(`rip.go('roam', { at: 'alley' })`);
      await page.run(0.5);
      log('petals:', await page.eval(`(async () => {
        const loaded = performance.getEntriesByType('resource').some((r) => r.name.includes('fx/trails.js')), m = await import('/js/rip/ui/found.js'), t0 = performance.now();
        m.foundCard(rip, ['trail', 'petals']);
        while (!document.querySelector('.found') && performance.now() - t0 < 9000) await new Promise((r) => setTimeout(r, 20));
        const c = document.querySelector('.found canvas'), n = c ? c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v > 40).length : 0;
        return 'loaded before: ' + loaded + ', card after ' + Math.round(performance.now() - t0) + ' ms, painted points at once: ' + n; })()`)); // prettier-ignore
      await wait(400);
      await shot('petals' + T);
    }
    if (/edge/.test(ONLY)) {
      await page.eval(`(async () => { const m = await import('/js/rip/ui/found.js'); window.F = m; window.k = m.tally(rip, { n: 5, have: 1 }); k.count(3); m.foundCard(rip, ['topper', 'nightcap']); })()`); // prettier-ignore
      await wait(900);
      await page.run(0.1);
      await shot('edge-card' + T);
      log('card:', await card());
      await wait(3000);
      log('three seconds later:', await card());
      await page.eval(`(() => { k = F.tally(rip, { secs: 20, best: 14.23 }); k.time(4.2, true); k.score(7); })()`);
      await wait(400);
      await shot('edge-clock' + T);
      await page.eval(`k.end(true)`);
      await wait(2300);
      log('at the end:', await card());
    }
    if (/menu/.test(ONLY)) {
      await page.eval(`(async () => { const m = await import('/js/rip/ui/menu.js'); window.M = m.openMenu(rip); })()`);
      await page.run(0.3);
      await seen('menu');
      await shot('menu' + T);
      await page.eval(`M.close()`);
    }
    if (/friends/.test(ONLY)) {
      const paint = { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1' },
        made = [
          { id: 'a', name: 'Pepper', person: 'p02', ripper: { core: 'crab', crown: 'ring', paint }, place: 'malibu', doing: 'walk' },
          { id: 'b', name: 'Big Lunch', person: 'p05', ripper: { core: 'gull', crown: 'wing', paint: { ...paint, a: '#8fe3cf' } }, place: 'mexico', doing: 'battle', with: 'Mar', watch: true },
          { id: 'c', name: 'Se\u00f1or Rebote', person: 'p07', ripper: { core: 'chili', crown: 'saw', paint: { ...paint, a: '#ffd56b' } }, place: 'alley', here: true, doing: 'shop' },
        ]; // prettier-ignore
      await page.eval(`(async () => { const f = await import('/js/rip/ui/friends.js'); window.M = f.openFriends(rip); })()`); // prettier-ignore
      await page.run(0.2);
      await seen('friends, no room');
      await shot('friends-none' + T);
      await page.eval(`M.close()`);
      await page.eval(`(async (made) => {
        const f = await import('/js/rip/ui/friends.js'), { blank } = await import('/js/rip/words.js');
        made.forEach((q) => (q.ripper = { ...blank(), ...q.ripper, paint: { ...blank().paint, ...q.ripper.paint } }));
        window.M = f.openFriends(rip, { net: { friends: () => made, asked: (id) => (id === 'a' ? Infinity : 0), wants: (id) => id === 'c', current: () => ({ code: 'BDKW' }), ask() {}, goTo: () => false } });
      })(${JSON.stringify(made)})`); // prettier-ignore
      await page.run(0.8);
      await seen('friends');
      await shot('friends' + T);
      await page.eval(`M.close()`);
    }
  }
};
