// On an iPhone, once: how the game gets onto the home screen, where it has no bars around it. phone.js knows when
import { el, btn, from } from './parts.js';
import { homeScreen } from './phone.js';
import { save } from './deps.js';
/** Safari's sign for Share */
const SHARE = `<svg class="share" viewBox="0 0 24 24" role="img" aria-label="Share"><path d="M8 9H5v12h14V9h-3M12 15V3M8 6.5 12 2.5l4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>`; // prettier-ignore
export function homeSheet(P) {
  if (!homeScreen()) return;
  let code = '';
  try {
    code = sessionStorage.getItem('rip-asked') || '';
  } catch {}
  const has = save().data.rippers.length,
    ok = btn('Got it', () => P.back(), '.hot');
  P.open(
    el(
      'div.sheet.home',
      { role: 'dialog', 'aria-label': 'Put it on your home screen' },
      el('h2', {}, 'Make it an app'),
      el('p', {}, 'In Safari, press ', from(SHARE), ' Share, then ', el('b', {}, 'Add to Home Screen'), '.'),
      el('p', {}, has ? 'Its box is empty at first. What you have stays here.' : 'Do it first: what you win here stays here.'), // prettier-ignore
      code ? el('p', {}, 'Your room: ', el('b', {}, code)) : '',
      el('div.go', {}, ok),
    ),
    { focus: ok },
  );
}
