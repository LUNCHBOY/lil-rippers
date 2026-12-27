// Coins and the active Lil Ripper, shown only when they are not what they were the last time you walked about. A few seconds, then gone.
//   new Note(layer, save)
import { el, pic, purse } from '../ui/parts.js';
import { thumb } from '../ui/deps.js';
let coins = null,
  active = null;
const LONG = 3.4;
export class Note {
  constructor(app, layer, save) {
    const d = save.data,
      mine = save.active(),
      more = coins !== null && d.coins !== coins,
      other = active !== null && mine && mine.id !== active,
      was = coins;
    coins = d.coins;
    active = mine?.id ?? null;
    this.t = LONG;
    if (!more && !other) return;
    this.box = el('div.news', { role: 'status' });
    if (other) {
      this.box.append(el('span.who', {}, el('b', {}, mine.name)));
      try {
        this.box.firstChild.prepend(pic(thumb(app.R, mine, 128)));
      } catch (e) {
        console.warn('no picture:', e.message);
      }
    }
    if (more) {
      const p = purse(d.coins),
        n = p.querySelector('b');
      this.box.append(p);
      // the number runs from what it was
      this.count = (k) => (n.textContent = Math.round(was + (d.coins - was) * k));
      this.count(0);
    }
    layer.append(this.box);
  }
  update(dt) {
    if (!this.box) return;
    this.t -= dt;
    const s = LONG - this.t;
    if (this.count && s < 1.4) this.count(1 - (1 - Math.min(1, Math.max(0, (s - 0.5) / 0.7))) ** 3);
    this.box.classList.toggle('on', s > 0.25 && this.t > 0.3);
    if (this.t > 0) return;
    this.box.remove();
    this.box = null;
  }
}
