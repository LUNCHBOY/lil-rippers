// node tools/look.mjs tools/check-finals.mjs --size 1280x720
// Use the runner's disposable profile. Never replace progress on a real save.
import assert from 'node:assert/strict';

export default async ({ page, shot }) => {
  await page.play();
  const size = await page.eval(async () => {
    const { REGIONS } = await import('/js/rip/tour/cities.js');
    if (rip.save.active()) throw Error('Use a fresh test profile');
    rip.save.first('p04', { core: 'cat' });
    const tour = rip.save.data.tour;
    for (const id of REGIONS) tour.cities[id] = { beat: { [id + '-riplord']: 1 }, been: 1 };
    tour.at = 'sailport';
    tour.cities.sailport = { beat: {}, been: 1 };
    return REGIONS.length + 1;
  });
  for (let i = 0; i < size; i++) {
    const expected = await page.eval(async (i) => {
      const { championship } = await import('/js/rip/tour/championship.js');
      const { NAMES } = await import('/js/rip/arena/names.js');
      const t = rip.save.data.tour;
      t.finals = i;
      await rip.go('finals', { at: 'sailport' });
      return NAMES[championship(t).arena].name;
    }, i);
    await page.run(0.6);
    const card = await page.eval(() => {
      const e = document.querySelector('.hbill'),
        info = e.querySelector('.hinfo');
      return {
        venue: e.querySelector('header .nm').textContent,
        player: info.querySelector('h2').textContent,
        style: info.querySelector('.hkit').textContent,
        arena: e.querySelector('.harena b').textContent,
        image: !!e.querySelector('.harena canvas'),
        fits: info.scrollWidth <= info.clientWidth + 2,
        extra: e.querySelectorAll('p, .hnote, .hmatch').length,
        crests: e.querySelectorAll('.htrack li').length,
        actions: [...e.querySelectorAll('footer button')].map((b) => b.textContent),
      };
    });
    assert.equal(card.venue, 'Sailport / Hall of Rippers');
    assert.equal(card.arena, expected);
    assert.equal(card.crests, size);
    assert.ok(card.image && card.fits && !card.extra, card.player);
    assert.match(card.style, /^.+ - \S+( \S+)?$/);
    if (card.player === 'Otto Baumgartner') {
      assert.equal(card.arena, 'Big Bump');
      assert.equal(card.style, 'Sundown - Heavy hits');
      await shot('Otto');
    }
    if (i === size - 1) {
      assert.equal(card.player, 'Lord Ripper');
      assert.deepEqual(card.actions, ['Back to Sailport', 'Play the finals']);
      await shot('Lord Ripper');
    }
  }
};
