// The star of a region comes quietly and leaves you at the bowl. The camera and the finished page belong to the Riplord.   PLACE=mexico   LAST=1: only the second half
export default async ({ page, shot, wait, log }) => {
  const at = process.env.PLACE || 'mexico';
  let bad = 0;
  const is = (ok, ...what) => (ok || bad++, log(ok ? 'ok  ' : 'BAD ', ...what));
  await page.play('title');
  // n of the locals are beaten, all: and everything else on the page but the star
  const begin = (n, all) =>
    page.eval(`(async () => {
      const S = rip.save, I = await import('./js/rip/tour/index.js'), X = await import('./js/rip/secrets/index.js');
      if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
      S.data.settings.learned = { house: 1, journal: 1, battle: 1, lesson: 1, door: 1, run: 1 };
      const q = await I.load('${at}'), beat = Object.fromEntries(q.locals.slice(0, ${n}).map((l) => [l.id, 1]));
      S.data.tour = { v: 1, at: '${at}', cities: { alley: { been: 1, beat: { 'alley-riplord': 1 }, found: 0, done: 1 }, '${at}': { been: 1, beat, found: ${all ? 1 : 0}, done: 0, ticket: 1 } } };
      if (${!!all}) for (const s of X.at('${at}')) S.data.finds[s.id] = 1;
      S.catchup = 0; S.news(); S.benchNews();
      window.q = q;
      const go = rip.go; if (!window.went) { window.went = []; rip.go = function (n, o) { window.went.push({ n, o }); return go.call(this, n, o); }; }
      return 1; })()`); // prettier-ignore
  const state = () =>
    page.eval(`(() => { const s = rip.screen, t = s?.town?.state, a = s?.view?.rig.asks || [], cam = rip.cam, l = s?.folk?.of?.(window.q.riplord.id), p = l?.s;
      let on = null; if (p) { const v = cam.position.clone().set(p.x, p.y + l.high * .8, p.z).project(cam); on = [+v.x.toFixed(2), +v.y.toFixed(2), v.z < 1, +Math.hypot(cam.position.x - p.x, cam.position.z - p.z).toFixed(1)]; }
      return { name: rip.name, wipe: !!document.querySelector('.roam-wipe'), star: !!t?.hero, shot: a.some((q) => q.priority === 2), card: document.querySelector('.townsay')?.textContent || '', book: !!document.querySelector('.tpass'), goon: document.querySelector('.tnews button')?.textContent || '', lord: rip.place?.riplord?.state, on }; })()`); // prettier-ignore
  // everything that is seen in so many seconds of the game
  const watch = async (secs, name) => {
    const l = [];
    for (let i = 0; i < secs / 0.2; i++) {
      await page.run(0.2);
      await wait(40);
      const s = await state();
      if (name && (s.shot || s.goon) && !l.some((q) => q.shot || q.goon)) await page.run(0.4), await shot(name);
      l.push(s);
    }
    return l;
  };
  const until = async (f, n = 100) => {
    for (let i = 0; i < n; i++) {
      const s = await state();
      if (f(s)) return s;
      await page.run(0.1);
      await wait(100);
    }
    return state();
  };
  const cards = (l) => [...new Set(l.map((s) => s.card).filter(Boolean))].join(' / ');
  let l;
  // ---- the third of them is beaten: the star comes
  if (!process.env.LAST) {
    await begin(2);
    await page.eval(`void rip.go('roam', { at: '${at}', result: { me: 0, won: true, winner: 0, seats: [{ person: 'p04' }, { person: window.q.locals[2] }] } })`); // prettier-ignore
    await until((s) => s.name === 'roam' && s.star && !s.wipe);
    l = await watch(3, 'star-shot');
    await shot('star-comes');
    is(l.at(-1).star && !l.some((s) => s.shot), `the star comes without the camera. Words: ${cards(l)}`);
  }
  // ---- the star is beaten last: back at the bowl, and the Riplord has the camera
  await begin(5, true);
  await page.eval(`void rip.go('roam', { at: '${at}' })`);
  await until((s) => s.name === 'roam' && s.star && !s.wipe && s.lord === 'early');
  await page.eval(`void rip.screen.town.state.hero.touch.act()`);
  await until((s) => s.name === 'battle');
  await page.eval(`void (window.went.filter((w) => w.n === 'battle').at(-1).o.onEnd({ me: 0, won: true, winner: 0, seats: [{ person: 'p04' }, { person: window.q.hero }] }), 1)`); // prettier-ignore
  await until((s) => s.name !== 'battle');
  l = await watch(9, 'riplord-shot');
  await shot('after');
  is(!l.some((s) => s.goon || s.book) && l.at(-1).name === 'roam', `no page and no "Go on" after the star. Button: "${l.find((s) => s.goon)?.goon || ''}"`); // prettier-ignore
  const seen = l.filter((s) => s.shot && s.on?.[2] && Math.abs(s.on[0]) < 0.5 && Math.abs(s.on[1]) < 0.6);
  is(seen.length > 8, `the camera is on the Riplord for ${(seen.length * 0.2).toFixed(1)} s, ${seen[0]?.on[3]} m away. Words: ${cards(l)}`);
  is(!l.at(-1).shot, 'and comes back to you');
  // ---- the Riplord is beaten: this page is complete
  await page.eval(`void rip.place.riplord?.battle([])`);
  await until((s) => s.name === 'battle', 40);
  await page.eval(`void (window.went.filter((w) => w.n === 'battle').at(-1).o.onEnd({ me: 0, won: true, winner: 0, seats: [{ person: 'p04' }, { person: window.q.riplord }] }), 1)`); // prettier-ignore
  const end = await until((s) => s.goon);
  await wait(500);
  await shot('riplord-page');
  is(end.goon, `the Riplord completes the page: "${end.goon}"`);
  log(page.errors?.length ? 'errors: ' + page.errors.slice(0, 4).join(' | ') : 'no errors', bad ? `${bad} BAD` : 'all good');
};
