// The end of a ranked season, as somebody sees it who was away: the sign, what they have won, the tabs Rewards and Profile. On a computer and a phone.
//   RANKED=<empty folder> node tools/look.mjs tools/scenes/ranked-seasons.mjs       it puts invented seasons there first
import { createHash } from 'node:crypto';
import { SAMPLES } from '../../game/js/rip/words.js';
const key = 'a'.repeat(48);
export { put };
/** two seasons that are over and one that has begun, as the server writes them. prizes are left out: the server works them out */
async function put(dir) {
  const fs = await import('node:fs'),
    path = await import('node:path'),
    me = createHash('sha256').update('lil-rippers ' + key).digest('base64url').slice(0, 12),
    W = 7 * 864e5,
    start = +new Date('2026-12-28T00:00:00'),
    others = ['Asher', 'Lou', 'Zoya', 'Tristan', 'Kiki', 'Wolfgang Amadeus', 'Freya'],
    seat = (i) => ({ name: others[i], person: 'p0' + (i + 1), ripper: SAMPLES[i % SAMPLES.length] }),
    rows = (p) => {
      const l = others.map((_, i) => ({ id: ('x' + i).padEnd(12, '0'), r: 1390 - i * 30, p: 660 - i * 30, best: 670 - i * 30, w: 17 - i, l: 2 + i, at: 1, ...seat(i) }));
      l.push({ id: me, r: 1000, p, best: p + 12, w: 5, l: 3, at: 1, name: 'Joice', person: 'p02', ripper: SAMPLES[0] });
      return l.sort((a, b) => b.p - a.p);
    };
  fs.mkdirSync(path.join(dir, 'seasons'), { recursive: true });
  const file = (n, leagues) => fs.writeFileSync(path.join(dir, `seasons/${n}.json`), JSON.stringify({ n, start: start - (3 - n) * W, end: start - (2 - n) * W, leagues }));
  file(1, { even: rows(245), full: [] });
  file(2, { even: rows(612), full: rows(312) });
  const now = (l) => Object.fromEntries(l.map(({ id, ...p }) => [id, p]));
  fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify({ v: 1, season: { n: 3, start, end: start + W }, leagues: { even: now(rows(240)), full: {} }, last: { n: 2, start: start - W, end: start, leagues: { even: now(rows(612)), full: now(rows(312)) } } }));
  const line = (i, how, win, d) => {
    const f = i % others.length;
    return JSON.stringify({ at: new Date(start + i * 37e5).toISOString(), m: 'b' + i, season: 3, league: 'even', players: [me, ('x' + f).padEnd(12, '0')], names: ['Joice', others[f]], who: [{ person: 'p02', ripper: SAMPLES[0] }, { person: seat(f).person, ripper: seat(f).ripper }],
      how, ...(how === 'none' ? { why: 'differs' } : { winner: win ? me : ('x' + f).padEnd(12, '0'), was: [240, 540], now: [240 + d, 540 - d] }) }); // prettier-ignore
  };
  fs.writeFileSync(path.join(dir, 'matches.log'), [...Array(11)].map((_, i) => line(i, i === 7 ? 'none' : i % 5 === 4 ? 'left' : 'won', i % 3 !== 1, i % 3 !== 1 ? 16 - i : -14)).join('\n') + '\n'); // prettier-ignore
}
export default async ({ page, shot, wait, log, size }) => {
  const phone = (on, w = 844, h = 390) =>
      page.send('Emulation.setDeviceMetricsOverride', on ? { width: w, height: h, deviceScaleFactor: 2, mobile: true } : { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false }),
    over = `JSON.stringify([...document.querySelectorAll('.at-ranked button, .at-ranked p, .at-ranked b, .at-ranked small, .at-ranked li, .rseason *')].filter((e) => { const r = e.getBoundingClientRect(); return !e.closest('.rboard') && r.width && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1); }).map((e) => e.className + ':' + e.textContent.slice(0, 30)))`,
    both = async (name) => {
      await wait(700);
      log(name, 'over the edge', await page.eval(over));
      await shot(name);
      await phone(true);
      await wait(500);
      log(name, 'phone', await page.eval(over));
      await shot(name + '-phone');
      await phone(false);
      await wait(200);
    },
    owned = `(async () => { const { save } = await import('/js/rip/ui/deps.js'); const o = save(rip).data; return JSON.stringify([o.owned.topper, o.owned.trail, o.owned.sticker, Object.keys(o.told).filter((k) => k.startsWith('ranked')), o.coins]); })()`;
  await page.until('window.rip?.ready', 60000);
  await page.eval(async (secret) => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    localStorage.setItem('lil-rippers-ranked', secret);
    save(rip).first('p02', { ...SAMPLES[0] });
    save(rip).flush?.();
    await rip.go('title');
    (await import('/js/rip/net/ranked.js')).home(rip);
  }, key);
  await page.until(`document.querySelector('.rsign')`, 15000);
  await wait(500);
  log('sign:', await page.eval(`document.querySelector('.rsign').textContent`), 'owned', await page.eval(owned));
  await both('season-sign');
  await page.eval(`document.querySelector('.rsign').click()`);
  await page.until(`document.querySelector('.rseason')`, 15000);
  await wait(900);
  log('card:', await page.eval(`document.querySelector('.rabout').innerText.replace(/\\s+/g, ' ')`));
  await both('season-over');
  await page.eval(`document.querySelector('.rseason .txt').click()`);
  await wait(400);
  log('told', await page.eval(owned));
  for (const l of ['even', 'full'])
    for (const t of ['prizes', 'me']) {
      await page.eval(`document.querySelector('[data-k=${l}]').click(); document.querySelector('[data-k=t${t}]').click()`);
      await wait(500);
      if (l === 'even' || t === 'prizes') await both('season-' + t + '-' + l);
      else log('full profile:', await page.eval(`document.querySelector('.rstand').innerText.replace(/\\s+/g, ' ')`));
    }
  await page.eval(`document.querySelector('[data-k=even]').click(); document.querySelector('[data-k=ttable]').click()`);
  await both('season-now');
  // somebody else's profile, and back to where we were
  await page.eval(`document.querySelector('.rboard li:not(.me) .ropen').click()`);
  await page.until(`document.querySelector('.at-guest .rstats')`, 15000);
  await both('season-guest');
  await page.eval(`document.querySelector('.goback').click()`);
  await page.eval(`dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true }))`);
  await wait(300);
  log('E leads to', await page.eval(`document.querySelector('.rtabs [aria-selected=true]').textContent`));
  // once more from the start: nothing is told or given twice
  await page.eval(`rip.go('title')`);
  await page.eval(`rip.go('ranked')`);
  await wait(3000);
  log('again: card', await page.eval(`!!document.querySelector('.rseason')`), await page.eval(owned));
  await page.eval(`document.querySelector('[data-k=tme]').click()`);
  await page.eval(`rip.go('bench', { slot: 'sticker' })`);
  await wait(1500);
  await shot('season-bench');
};
