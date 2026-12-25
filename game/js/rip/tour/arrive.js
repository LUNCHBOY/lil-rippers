// From the map into a city. The postcard grows until it is all there is, says hello, and stays while the place is being built behind it.
// Then you fall into the picture. It stands beside #ui, over the wipe, because app.go() empties #ui. While it waits only transform and
// opacity move: the browser does that by itself, also when building a city keeps the script busy.
//
//   const a = arrive(app, id, from)     id: a city or 'home'. from: the rectangle on the screen it grows out of, or null
//   await a.shut                        nothing else is to be seen any more
//   a.open()                            in you go
import { from as html, el } from '../../ui/el.js';
import { shout } from '../../ui/shout.js';
import { calm } from '../ui/shell.js';
import { save, thumb } from '../ui/deps.js';
import { card } from './cards.js';
import { PLACE } from './cities.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** your own Lil Ripper, spinning: the picture of it sways, the wind of it goes round */
export function spinner(app, px = 160) {
  const me = save(app).active?.(),
    n = html(`<span class="tspin" aria-hidden="true"><svg viewBox="0 0 100 40"><path d="M6 22C10 8 40 3 62 6M94 18C90 33 58 38 36 35" fill="none" stroke="#fffaf0" stroke-width="4.500" stroke-linecap="round"/></svg></span>`); // prettier-ignore
  if (me) {
    const c = thumb(app.R, me, px);
    n.prepend(c);
  }
  return n;
}
let now = null;
export function arrive(app, id, rect = null) {
  now?.remove();
  const P = PLACE[id],
    pic = html(card(id)),
    box = (now = el('div.tarrive', { role: 'status', 'aria-label': P ? P.name : 'Home' }));
  pic.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  box.append(el('div.pic', {}, pic), html(`<div class="hello">${shout(P ? P.hello : 'Home', 'good')}</div>`)); // prettier-ignore
  if (P) box.append(el('p.nm.slab', {}, P.name));
  box.append(spinner(app, 256));
  if (rect && !calm()) {
    const k = Math.max(rect.width / innerWidth, rect.height / innerHeight);
    box.firstChild.style.setProperty('--from', `translate(${rect.left + rect.width / 2 - innerWidth / 2}px,${rect.top + rect.height / 2 - innerHeight / 2}px) scale(${k})`); // prettier-ignore
  } else box.classList.add('fade');
  document.body.append(box);
  const t0 = performance.now();
  return {
    shut: wait(calm() ? 260 : 520),
    async open() {
      // long enough to read it, however quick the computer is
      await wait(Math.max(0, 1500 - (performance.now() - t0)));
      box.classList.add('in');
      await wait(560);
      box.remove();
      if (now === box) now = null;
    },
    drop: () => box.remove(),
  };
}
