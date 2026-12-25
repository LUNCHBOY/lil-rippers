// The whole visit in pictures. PART=walk (default) buy core rare news look found, comma separated. A save made for each
export default async ({ page, shot, log }) => {
  const start = async (o = {}, opts = {}) => {
    await page.play('empty');
    await page.eval(
      (o, opts) => {
        const S = rip.save;
        if (!S.data.rippers.length) S.first('juno', { core: 'crab', name: 'Biscuit' });
        S.data.coins = o.coins ?? 700;
        S.data.achievements = {};
        for (const a of o.won || []) S.data.achievements[a] = 1;
        S.data.finds = Object.fromEntries((o.finds || []).map((f) => [f, 1]));
        S.data.settings.shop = { been: 1, seen: o.seen || [] };
        S.data.owned.crown = { trio: 1 };
        S.data.rippers[0].crown = 'trio';
        if (o.stats) Object.assign(S.data.stats, o.stats);
        document.body.classList.add('mouse');
        return rip.go('shop', opts);
      },
      o,
      opts,
    );
  };
  const want = (process.env.PART || 'walk').split(',');
  if (want.includes('walk')) {
    await start();
    await page.run(0.75);
    await shot('1-door');
    await page.run(0.7);
    await shot('2-hello');
    await page.run(3.2);
    await shot('3-crowns');
    for (const [i, n] of [
      'cores',
      'weights',
      'tips',
      'cords',
      'patterns',
      'stickers',
      'finishes',
      'trails',
      'toppers',
    ].entries()) {
      // prettier-ignore
      await page.key('KeyE', true);
      await page.key('KeyE', false);
      await page.run(2);
      await shot(`${4 + i}-${n}`);
    }
  }
  const pick = (slot, id) => page.eval((id) => document.querySelector(`.it[data-id=${id}]`).click(), id);
  if (want.includes('rare')) {
    await start({ won: ['bouncer', 'people'], seen: ['crown hammer', 'crown wing'] });
    await page.run(4);
    await pick('crown', 'hammer');
    await page.run(0.62);
    await shot('rare-gasp');
    await page.run(1.6);
    await shot('rare');
    await page.eval(() => document.querySelector('.try').click());
    await page.run(0.8);
    await shot('try');
    await pick('crown', 'bramble');
    await page.run(0.9);
    await shot('locked');
  }
  if (want.includes('buy')) {
    await start({ coins: 420 });
    await page.run(4);
    await pick('crown', 'hook');
    await page.run(0.7);
    await page.eval(() => document.querySelector('.buy').click());
    for (const [i, s] of [0.35, 0.4, 0.35, 0.35, 0.25, 0.6].entries()) {
      await page.run(s);
      await shot('buy-' + i);
    }
    await page.run(1);
    await page.eval(() => document.querySelector('.do button').click());
    await page.run(0.5);
    await shot('buy-fitted');
    await page.eval(() => document.querySelector('.do button').click());
    await page.run(1.2);
    await pick('crown', 'saw');
    await page.run(0.8);
    await page.eval(() => document.querySelector('.buy').click());
    await page.run(0.9);
    await shot('poor');
  }
  if (want.includes('core')) {
    await start({ coins: 700 }, { slot: 'core', id: 'puffer' });
    await page.run(4);
    await page.eval(() => document.querySelector('.buy').click());
    await page.run(1.3);
    await shot('core-shut');
    await page.run(1);
    await shot('core-born');
    await page.run(0.9);
    await shot('core-name');
    await page.eval(() => document.querySelector('.do button').click());
    await page.run(0.7);
    await shot('core-named');
  }
  if (want.includes('news')) {
    await start({ won: ['bouncer'] });
    await page.run(1.9);
    for (let i = 0; i < 5; i++) {
      await page.run(i === 1 ? 0.75 : 0.5);
      await shot('news-' + i);
    }
    await page.run(1.6);
    await shot('news-card');
    await page.eval(() => rip.screen.update && document.activeElement.blur());
    await page.key('Escape', true);
    await page.key('Escape', false);
    await page.run(0.9);
    await shot('bye');
  }
  // a look: seen on your own at once, bought, worn. Then one that is still hidden
  if (want.includes('look')) {
    await start({ coins: 2000 }, { slot: 'topper' });
    await page.run(4.5);
    await shot('look-1');
    await page.eval(() => document.querySelector('.buy').click());
    await page.run(1);
    await shot('look-2-shut');
    await page.run(1.6);
    await shot('look-3-worn');
    await page.eval(() => document.querySelector('.do button').click());
    await page.run(1);
    await page.eval(() => document.querySelector('.rest .dark').click());
    await page.run(1.2);
    await shot('look-4-hidden');
  }
  // three things were found since the last visit
  if (want.includes('found')) {
    await start({ coins: 2000, finds: ['home.high', 'alley.run', 'alley.shrine'] });
    await page.run(3);
    await shot('found-1');
    await page.run(1.4);
    await shot('found-2');
    await page.run(1.6);
    await shot('found-3');
  }
  log(
    await page.eval(() =>
      [rip.name, rip.err || '', rip.R.r.info.render.calls, rip.R.r.info.render.triangles].join(' '),
    ),
  );
};
