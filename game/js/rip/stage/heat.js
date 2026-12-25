// Heat, as two chunks side by side: the first is the small special, both are the full one. The same picture everywhere: over the button for a thumb,
// in the list of keys, under the health of the other one.
//   const h = new Heat(bond level);  h.root;  h.update(heat 0..1)
// A chunk that gets full pops once and stays bright. One the bond has not opened yet is hollow, with a lock.
import { el } from '../../ui/el.js';
export const LOCK = '<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M5.5 10V7a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M2.6 9.6H17.4V20.4H2.6Z" fill="currentColor"/></svg>'; // prettier-ignore
/** from this bond on there is a special, and from this one on a full one */
export const SMALL = 1,
  FULL = 3;
export class Heat {
  constructor(bond) {
    this.all = [SMALL, FULL].map((opens) => {
      const shut = bond < opens,
        fill = el('span.f'),
        node = el('span.c' + (shut ? '.shut' : ''), shut ? { html: LOCK } : {}, !shut && fill);
      return { shut, fill, node, k: -1, full: false };
    });
    this.root = el('div.heat2', { 'aria-hidden': 'true' }, this.all.map((c) => c.node)); // prettier-ignore
    this.was = 0;
  }
  update(heat) {
    // more was saved than the chunks can say: used, and there again at once
    const again = heat < this.was - 0.3;
    this.was = heat;
    for (let i = 0; i < 2; i++) {
      const c = this.all[i];
      if (c.shut) continue;
      const k = Math.floor(Math.max(0, Math.min(1, heat * 2 - i)) * 24) / 24,
        full = k >= 1;
      if (k !== c.k) c.fill.style.transform = `scaleX(${(c.k = k)})`;
      if (full !== c.full) c.node.classList.toggle('full', (c.full = full));
      else if (again && full) c.fill.animate?.([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 260);
    }
  }
}
