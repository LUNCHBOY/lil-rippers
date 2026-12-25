// The tour while you walk about, with the alley playing Mexico City: marks, the hero coming, the battle, the creature that hides.
// SHOW=walk,hero,battle,hide    HERO=n: how many pictures of the way
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait, log }) => {
  const show = (process.env.SHOW || 'walk,hero,battle,hide').split(',');
  await page.play('title');
  await page.eval(`(async()=>{ await ${seed(3)};
    const I = await import('./js/rip/tour/index.js'), { NEIGHBOURS } = await import('./js/rip/folk/neighbours.js'), d = rip.save.data;
    const own = (n, k) => ({ ...n, rival: n.rival || { ripper: { ...d.rippers[0], id: 'x' + k, core: ['cat','crab','gull','moth','chili','octopus'][k % 6], name: 'Nº ' + k, bond: 10 }, cord: 'string', skill: .2, says: { hi: ['¡Hola!'], won: ['Yes!'], lost: ['Oh!'] } } });
    const six = NEIGHBOURS.slice(0, 6).map(own); I.lend('mexico', { locals: six.slice(0, 5), hero: { ...six[5], id: 'mexico-hero', name: 'Lupita' } });
    d.stats.wins = 9; d.tour = { v: 1, at: 'mexico', cities: { mexico: { been: 1, found: 0, done: 0, beat: { [six[0].id]: 1, [six[1].id]: 1 } } } };
    window.six = six.map((p) => p.id); window.town = async () => (await import('./js/rip/tour/town.js')).attach(rip, { city: 'mexico', result: window.res }); })()`); // prettier-ignore
  await page.play('roam', { at: 'alley' });
  // the far end of a path plays the corner the hero comes round
  await page.eval(`(() => { const p = rip.place, b = p.spots.yard, l = p.paths.points.map(([x, y, z]) => ({ x, y, z, yaw: 0, d: Math.hypot(x - b.x, z - b.z) })); p.heroAt = l.filter((q) => q.d > 8 && q.d < 15)[0] || l[0]; const s = rip.screen.me; p.hide = { x: s.x + Math.sin(s.yaw) * 1, y: s.y + .5, z: s.z + Math.cos(s.yaw) * 1, r: 1.6, words: 'Look', act() { window.found = 1; } }; })()`); // prettier-ignore
  await page.eval('town().then((t) => (window.T = t, 1))');
  await page.run(1.2);
  await wait(400);
  if (show.includes('walk')) {
    await shot('town-walk');
    // in front of somebody who has not been beaten yet, a little way off
    await page.eval(`(() => { const p = rip.screen.folk.of(six[2])?.s || rip.screen.folk.people.map((q) => q.s)[0]; const { body, view } = rip.screen; const a = p.yaw || 0; body.put(p.x + Math.sin(a) * 5, p.y || 0, p.z + Math.cos(a) * 5, a + Math.PI); view.yaw = a + Math.PI; })()`); // prettier-ignore
    await page.run(1);
    await shot('town-mark');
    log('marks:', await page.eval(`document.querySelectorAll('.townmarks .on').length`));
  }
  if (show.includes('hide')) {
    log('what can be touched:', await page.eval(`rip.place.touch.map((t) => t.id).join()`));
    await page.eval(`rip.place.touch.find((t) => t.id === 'tour-hide').act()`);
    await page.run(0.6);
    await wait(500);
    await shot('town-found');
    log(
      'found',
      await page.eval(`window.found + ' left in the list: ' + rip.place.touch.some((t) => t.id === 'tour-hide')`),
    );
  }
  if (show.includes('hero')) {
    await page.eval(`(() => { const b = rip.place.spots.yard; window.back = { x: b.x + 2.6, z: b.z + 1, yaw: -2 }; window.res = { me: 0, won: true, winner: 0, seats: [{ person: 'p08' }, { person: six[2] }] }; })()`); // prettier-ignore
    await page.play('roam', { at: 'alley', stand: await page.eval('window.back') });
    await page.eval('town().then((t) => (window.T = t, window.res = null, 1))');
    for (let i = 1; i <= (+process.env.HERO || 4); i++) {
      await page.run(i === 1 ? 0.9 : 1.6);
      await wait(150);
      await shot('town-hero-' + i);
    }
    await page.run(9);
    await page.eval(`(() => { const h = T.state.hero.s, { body, view } = rip.screen; body.put(h.x + 1.2, h.y, h.z + 1.2, Math.atan2(-1.2, -1.2)); view.yaw = Math.atan2(-1.2, -1.2); })()`); // prettier-ignore
    await page.run(1.2);
    await shot('town-hero-here');
    log('hint:', await page.eval(`document.querySelector('.hint')?.textContent`), 'arrived:', await page.eval('T.state.hero.walk.s.there')); // prettier-ignore
  }
  if (show.includes('battle')) {
    await page.eval(`void T.state.hero.touch.act()`);
    for (let i = 0; i < 12 && (await page.eval('rip.name')) !== 'battle'; i++) await page.run(0.2), await wait(200);
    await wait(1500);
    await page.run(1.5);
    await shot('town-battle');
    log('screen:', await page.eval('rip.name'), 'people left behind:', await page.eval(`rip.place.touch.filter((t) => /^tour/.test(t.id)).length`)); // prettier-ignore
  }
};
