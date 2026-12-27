// A complete page of the journal leads on: its button takes you to the next region, Back leaves you where you are.
// ONLY=0,1: some of the cases, so that two browsers can share them
export default async ({ page, log, shot, wait }) => {
  let bad = 0;
  const is = (ok, ...what) => (ok || bad++, log(ok ? 'ok  ' : 'BAD ', ...what)),
    only = (process.env.ONLY || '0,1,2,3').split(',').map(Number);
  await page.play();
  const state = () => page.eval(() => ({ name: rip.name, at: rip.place?.name, seen: rip.place?.group.visible, me: !!rip.screen?.me, tour: rip.save.data.tour.at, cities: Object.keys(rip.save.data.tour.cities).join(), ticket: Object.entries(rip.save.data.tour.cities).filter(([, c]) => c.ticket).map(([k]) => k).join() })); // prettier-ignore
  const until = async (f, secs) => {
    for (let i = 0; i < secs * 5; i++) {
      await page.run(0.1);
      const s = await state();
      if (f(s)) return s;
      await wait(100);
    }
    return state();
  };
  const cases = [
    // [page, cities that are complete already, cities that are only open, press, where you should be]
    ['alley', [], [], 'go', 'mexico'],
    ['mexico', ['mexico'], [], 'go', 'orem'],
    ['orem', ['mexico', 'orem'], ['malibu'], 'back', 'orem'],
    ['cincinnati', ['mexico', 'cincinnati'], ['orem'], 'go', 'orem'], // the last one on the map: on to what was left out
    ['leshan', ['mexico', 'leshan'], [], 'go', 'cuando'], // the longest name
  ];
  for (const k of only) {
    const [id, done, open, press, to] = cases[k];
    await page.eval((id, done, open) => {
      const S = rip.save;
      if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
      S.data.settings.learned = { house: 1, journal: 1, battle: 1, lesson: 1, door: 1, run: 1 };
      const city = (won, k) => ({ been: 1, beat: won ? { [k + '-riplord']: 1 } : {}, found: 0, done: won ? 1 : 0, ...(k !== 'alley' && { ticket: 1 }) });
      S.data.tour = { v: 1, at: id === 'alley' ? '' : id, cities: Object.fromEntries([['alley', city(true, 'alley')], ...done.map((k) => [k, city(true, k)]), ...open.map((k) => [k, city(false, k)])]) };
    }, id, done, open); // prettier-ignore
    await page.eval((at) => rip.go('roam', { at }), id);
    await until((s) => s.me, 20);
    await page.eval((id) => rip.go('tour', { page: id, crest: true, coins: 300, back: { at: id } }), id);
    let label = '';
    for (let i = 0; i < 60 && !label; i++) await page.run(0.05), await wait(100), (label = await page.eval(() => document.querySelector('.tnews button')?.textContent || '')); // prettier-ignore
    // the stroke goes with the game's clock, the page with the browser's
    await page.run(1.5);
    await wait(500);
    await shot('page-' + id);
    if (press === 'go') await page.eval(() => { const b = document.querySelector('.tnews button'); b.click(); b.click(); }); // prettier-ignore
    else await page.eval(() => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })); }); // prettier-ignore
    const s = await until((s) => s.me && s.at === to && s.seen, 40);
    await wait(700);
    await page.run(0.5);
    const over = await page.eval(() => !!document.querySelector('.tarrive'));
    is(s.at === to && s.me && s.seen && !over && s.tour === (to === 'alley' ? '' : to), `${id}, "${label}", ${press} > ${s.name} in ${s.at}. journey at ${s.tour}, tickets used: ${s.ticket}`); // prettier-ignore
    await shot('then-' + id);
  }
  log(bad ? `${bad} BAD` : 'all good');
};
