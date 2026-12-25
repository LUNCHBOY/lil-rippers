// The map.  SHOW=new,open,full,unfold,trip   SIZES=390x844,844x390 as well, checked for anything cut off or covered
import { seed } from './ui-box.mjs';
/** how far somebody is: 0 no ticket yet, 1 a ticket, 2 in Mexico City, 3 its stamp, 4 all stamps, 5 the Riplords are ready, 6 beaten. The cities
 *  count as built */
export const far = (n) => `(async()=>{ await ${seed(3)};
  const C = await import('./js/rip/tour/cities.js'), I = await import('./js/rip/tour/index.js'), d = rip.save.data;
  const { NEIGHBOURS: N } = await import('./js/rip/folk/neighbours.js'); let q = 0; const who = (id, name, core) => ({ ...N[q++ % 6], id, name, rival: { ripper: { ...d.rippers[0], core, name: name + ' One', bond: 10 }, skill: .3, says: { hi: ['Hi'], won: ['Yes'], lost: ['Oh'] } }});
  for (const id of C.CITIES) if (!I.people(id)) I.lend(id, { locals: ['Ana','Beto','Caro','Dani','Eli'].map((q,i)=>who(id+i,q,['cat','crab','gull','moth','chili'][i])), hero: who(id+'h','Lupita','octopus'), riplord: { ...who(id+'r','Shen Yulan','cat'), early: ['Later'], ready: 'Now', beaten: 'Come again', card: { line: 'Not one drop beside the cup' } } });
  else if (!I.people(id).riplord) I.people(id).riplord = { ...who(id+'r','Marisol Reyes','cat'), early: ['Later'], ready: 'Now', beaten: 'Come again', card: { line: 'I swim out there every morning' } };
  d.finds = {}; const { at, READY } = await import('./js/rip/secrets/index.js'); if (${n} >= 5) C.CITIES.forEach((id) => READY.add(id)); await I.load('alley'); I.people('alley').riplord ||= { ...who('alleyr','Tomoe Hayashi','cat'), early: ['Later'], ready: 'Now', beaten: 'Come again', card: { line: 'I know which light you need' } };
  d.stats.wins = ${n} ? 9 : 1; d.tour = { v: 1, at: '', cities: {} };
  const all = (id, k, h) => (d.tour.cities[id] = { been: 1, found: h, done: h ? 1766500000000 : 0, beat: Object.fromEntries([...[...Array(k)].map((_, i) => [id + i, 1]), ...(h ? [[id + 'h', 1]] : [])]) });
  if (${n} === 2) all('mexico', 2, 0), d.tour.at = 'mexico';
  if (${n} >= 3) all('mexico', 5, 1), d.tour.at = 'mexico';
  if (${n} >= 2) d.tour.cities.alley = { been: 0, found: 0, done: 0, beat: { n1: 0, n2: 0, n7: 1 } }, d.finds['mexico.roof'] = d.finds['mexico.tiles'] = d.finds['alley.caps'] = 1, d.bits = { 'leshan.clouds': 5 };
  if (${n} >= 4) C.CITIES.forEach((id) => all(id, 5, 1));
  if (${n} >= 5) ['alley', ...C.CITIES].forEach((id) => { at(id).forEach((s) => (d.finds[s.id] = 1)); const c = (d.tour.cities[id] ||= { been: 0, found: 0, done: 0, beat: {} }); I.people(id).locals.forEach((l) => (c.beat[l.id] = 1)); if (${n} >= 6) c.beat[I.people(id).riplord.id] = 1; });
})()`;
export const BAD = `(() => { const out = [];
  for (const b of document.querySelectorAll('.pg button')) { const r = b.getBoundingClientRect(); if (!r.width || b.disabled || b.closest('[inert]')) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2, n = (b.getAttribute('aria-label') || b.textContent).slice(0, 18);
    if (b.closest('.tpins') && (x < 0 || x > innerWidth || y < 0 || y > innerHeight)) continue;
    if (!b.closest('.tpins') && (r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2)) out.push('off ' + n);
    else { const t = document.elementFromPoint(x, y); if (!b.contains(t)) out.push('covered ' + n + ' by ' + (t?.className?.baseVal ?? t?.className)); } }
  return out.join(', ') })()`;
export default async ({ page, shot, wait, log }) => {
  const show = (process.env.SHOW || 'new,open').split(',');
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  const see = async (n, o, name) => {
    await page.eval(far(n));
    await page.play('tour', o);
    await page.run(0.2);
    await wait(1500);
    await shot(name);
  };
  if (show.includes('new')) await see(0, {}, 'map-new');
  if (show.includes('ticket')) await see(1, {}, 'map-ticket');
  if (show.includes('open')) await see(3, { to: 'orem' }, 'map-open');
  if (show.includes('full')) await see(4, { to: 'anatolia' }, 'map-full');
  if (show.includes('unfold')) {
    await page.eval(far(1));
    await page.play('tour', {});
    // the browser's own clock, stopped where we want it
    for (const t of [160, 420, 700]) {
      await page.eval(`document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ${t}; })`);
      await wait(120);
      await shot('map-unfold-' + t);
    }
  }
  for (const s of (process.env.SIZES || '').split(',').filter(Boolean)) {
    const [width, height] = s.split('x').map(Number);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await wait(200);
    await see(2, { to: process.env.TO || 'mexico' }, 'map-' + s);
    log(s, (await page.eval(BAD)) || 'ok');
  }
};
