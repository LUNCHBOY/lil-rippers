// The way in for a friend who sits beside you: a QR code to scan, or to find again in a screenshot.
//
//   scanButton(open)            a small one, hidden until show(address). Pressing it calls open(address)
//   scan(address, { code, back })   the large one, a sheet for P.open. code: of the room it leads to, none: it only opens the game
import { el, btn, from } from './parts.js';
import { qrSvg } from './qr.js';
const plain = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');
export function scanButton(open) {
  const b = el('button.scanme', { type: 'button', hidden: true, 'aria-label': 'QR code to this room. Make it larger', data: { k: 'scan' } }); // prettier-ignore
  b.show = (url) => {
    b.replaceChildren(from(qrSvg(url)));
    b.onclick = () => open(url);
    b.hidden = false;
  };
  return b;
}
export const scan = (url, { code = '', back }) =>
  el(
    'div.sheet.scan',
    { role: 'dialog', 'aria-label': 'Scan to play' },
    el('div.card', { role: 'img', 'aria-label': `QR code: ${url}` }, from(qrSvg(url))),
    el(
      'div.say',
      {},
      el('h2', {}, 'Lil Rippers'),
      el('p', {}, 'Scan me, or take a screenshot'),
      code ? el('p.room', {}, 'Room ', el('b', {}, code)) : '',
      // it may break after a slash, and before what comes behind the ?
      el('p.addr', {}, ...plain(url).split(/(?<=\/)|(?=\?)/).flatMap((t) => [t, el('wbr')])), // prettier-ignore
      btn('Close', back, '.hot'),
    ),
  );
