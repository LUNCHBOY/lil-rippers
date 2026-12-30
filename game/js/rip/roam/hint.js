// The one hint on the screen: a key and a word or two. Small, low in the middle, gone when it has been learned.
//
//   const h = new Hint(layer, learned)       learned: an object in the save that counts what has been used
//   h.show('use', 'Shop', 'keys')            which button, what it does, what is in your hands. h.show(null) takes it away
//   h.used('use')                            it was used once more. known('use'): often enough to do without the key
import { draw } from '../../ui/glyphs.js';
import { el, esc } from '../../ui/el.js';
import { SHOW } from './hands.js';
import { currentPadKind } from '../ui/pad.js';
/** after this many times nobody needs to be told */
export const ENOUGH = { use: 6, run: 1, look: 1, jump: 2, sprint: 1, slide: 1, ripper: 2 };
/** these can be pressed on the glass */
const TAP = { use: 1, ripper: 1 };
export class Hint {
  constructor(layer, learned = {}, tap) {
    this.learned = learned;
    this.word = el('p.hint', { role: 'status' });
    this.word.onpointerdown = () => tap?.(this.what); // with fingers the hint is the button
    this.key = '';
    this.gone = 0;
    layer.append(this.word);
  }
  known(what) {
    return (this.learned['roam ' + what] || 0) >= (ENOUGH[what] ?? 3);
  }
  used(what) {
    const k = 'roam ' + what;
    if (this.known(what)) return false;
    this.learned[k] = (this.learned[k] || 0) + 1;
    return true;
  }
  /** with: what to show beside it, made by this.beside(with) only when it changes */
  show(what, text = '', device = 'keys', with_ = '', active = false) {
    const key = what ? what + text + device + (device === 'pad' ? currentPadKind() : '') + this.known(what) + with_ + active : '';
    if (key === this.key) return;
    this.key = key;
    const w = this.word;
    this.what = what;
    w.classList.toggle('active', active);
    w.classList.toggle('tap', device === 'touch' && !!TAP[what]);
    w.classList.toggle('on', !!what);
    if (!what) return;
    const pad = device === 'pad',
      cap = (!active && this.known(what) && text) || device === 'touch' ? '' : draw(`<kbd>${SHOW[what][+pad]}</kbd>`, pad ? 'pad' : 'keys'); // prettier-ignore
    w.innerHTML = cap + `<b>${esc(text)}</b>`;
    if (with_) w.append(this.beside?.(with_) || '');
  }
}
