// Run with tools/look.mjs on a fresh save. Check the home hints and the numbers the battle actually uses.
import assert from 'node:assert/strict';

export default async ({ page, log }) => {
  await page.play();
  await page.eval(() => {
    rip.save.first('p04', { core: 'cat', name: 'Pickle' });
  });
  await page.play('roam', { at: 'home' });
  const previews = await page.eval(() => {
    const { folk, parts } = rip.screen,
      { save } = rip,
      mine = save.active(),
      family = folk.people.filter((p) => folk.town.duelists.includes(p.id)),
      read = () => family.map((p) => {
        const hint = parts.hint.beside(p.id);
        return [...hint.querySelectorAll('.might b')].map((b) => Number(b.textContent));
      }),
      first = read();
    save.gift('crown', 'rose');
    if (!save.fit(mine.id, 'crown', 'rose').ok) throw Error('Could not fit the new crown');
    mine.bond = 9; // one point from Friendly
    const upgraded = read();
    save.use(save.gift('core', 'crab').ripper.id);
    const fresh = read();
    save.use(mine.id);
    return { who: family[0].id, first, upgraded, fresh };
  });
  assert.equal(previews.first.length, 4);
  for (const group of [previews.first, previews.upgraded, previews.fresh]) {
    const mine = group[0][1];
    assert(mine > 0);
    for (const pair of group) assert.deepEqual(pair, [mine, mine]);
  }
  const target = previews.upgraded[0][1];
  assert(target > previews.first[0][1]);
  assert.deepEqual(previews.first, previews.fresh);
  const strengths = () =>
    page.eval(() => rip.screen.now.session.battle.specs.map((s) => s.power + s.stamina + s.speed + s.weight));
  await page.eval((id) => rip.screen.folk.battle(id), previews.who);
  await page.until("rip.name === 'battle' && !!rip.screen?.now");
  assert.deepEqual(await strengths(), [target, target]);
  await page.eval(async () => {
    for (let i = 0; i < 160 * 60 && !document.querySelector('.bt-card'); i++) {
      rip.screen.update(1 / 60);
      if (i % 120 === 119) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    for (let i = 0; i < 600; i++) rip.screen.update(1 / 60);
    document.querySelector('.bt-card .go button.hot').click();
  });
  await page.until('rip.screen?.now?.o.seen');
  const again = await strengths();
  assert(again[0] > target, 'Expected a bond level from the first battle');
  assert.equal(again[1], again[0]);
  log(JSON.stringify({ previews, battle: [target, target], again }));
  assert.deepEqual(page.errors, []);
};
