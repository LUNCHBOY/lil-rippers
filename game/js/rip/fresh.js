// A phone keeps a page open for days, and an open page stays the version it was opened with: what has been repaired since then never arrives.
// So now and then the game asks whether there is a newer one, and opens itself again where nothing is lost: on the way to the title, or when you
// come back to it after a while. Never in a battle, a cup, a race or a room with friends.
//
//   watch(app)       once, when everything runs. Gives app.renew(): true, the page is being opened again
//   newer(mine, there)     both as dates in milliseconds
import { afresh } from './mend.js';
const KEY = 'rip-renewed',
  AWAY = 60e3, // gone for so long: then nobody is in the middle of a step
  ASK = 5 * 60e3,
  APART = 60e3, // the computers that hand the game out put it down a few seconds apart from each other
  CALM = ['title', 'hub', 'roam', 'menu', 'box', 'shop', 'tour'];
export const newer = (mine, there) => there - mine > APART;
export function watch(app) {
  if (window.desktop?.isDesktop || !/^https?:$/.test(location.protocol)) return;
  const mine = Date.parse(document.lastModified),
    page = location.href.replace(/[?#].*/, '');
  let there = 0,
    room = null, // () => the room with friends you are in. Its file is large: only fetched when there is something newer
    asked = Date.now(),
    left = 0,
    going = false;
  const ask = async () => {
    asked = Date.now();
    try {
      const r = await fetch(page, { method: 'HEAD', cache: 'no-store' });
      if (r.ok) there = Date.parse(r.headers.get('last-modified')) || 0;
      if (newer(mine, there)) room ||= (await import('./net/screen.js')).current;
    } catch {} // no net: the next time
  };
  const done = () => {
    try {
      return +sessionStorage.getItem(KEY) || 0;
    } catch {
      return Infinity; // it could not be remembered, and the page would open itself again and again
    }
  };
  const calm = () => {
    const p = app.screen?.parts;
    return CALM.includes(app.name) && !(p && (p.hold || p.ride));
  };
  app.renew = () => {
    if (going) return true;
    if (!room || room() || !newer(mine, there) || !newer(done(), there)) return false;
    if (app.save?.flush?.() === false) return false;
    try {
      sessionStorage.setItem(KEY, there);
    } catch {
      return false;
    }
    going = true;
    const sheet = document.querySelector('#load');
    if (sheet) (sheet.querySelector('p').textContent = 'New version'), sheet.classList.remove('gone');
    const files = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith(new URL('.', page).href) && /\.js$/.test(n)); // prettier-ignore
    // what the browser has kept may be older than the page. Not longer than a few seconds, though
    Promise.race([afresh([new URL('./main.js', import.meta.url).href, ...files]), new Promise((ok) => setTimeout(ok, 6000))])
      .catch(() => {})
      .then(() => location.reload());
    return true;
  };
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return void (left = Date.now());
    if (!left || Date.now() - left < AWAY) return;
    await ask();
    if (!document.hidden && calm()) app.renew();
  });
  setInterval(() => !document.hidden && Date.now() - asked > ASK && ask(), 30e3);
}
