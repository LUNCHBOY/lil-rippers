// What of the secrets is written down: a thin coat over the save (progress/save.js: find, bit, best). While you are a guest, and for ids that are in no
// list (scenes that try something out), it lasts as long as the page.
import { save } from '../../ui/deps.js';
import { secret } from '../../secrets/index.js';
const kept = { finds: {}, bits: {}, bests: {} };
const count = (m) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};
export class Store {
  constructor(kit) {
    this.kit = kit;
    this.away = { finds: {}, bits: {}, bests: {} }; // as a guest
  }
  get save() {
    return save(this.kit.app);
  }
  real(id) {
    return !this.kit.sleep && !!secret(id);
  }
  data(id) {
    return this.real(id) ? this.save.data : this.kit.sleep ? this.away : kept;
  }
  has(id) {
    return !!this.data(id).finds[id];
  }
  /** { first, item }. A guest finds things too, but nothing opens for them */
  find(id) {
    if (this.real(id)) return this.save.find(id);
    const d = this.data(id),
      first = !d.finds[id];
    d.finds[id] ||= Date.now();
    return { first, item: null };
  }
  /** which of a gather are found, as bits of a number */
  bits(id) {
    return this.has(id) ? 31 : this.data(id).bits[id] || 0;
  }
  /** { have, n, first: that was the last one, item } */
  bit(id, i, n = 5) {
    if (this.real(id)) return this.save.bit(id, i);
    const d = this.data(id),
      have = count((d.bits[id] = (d.bits[id] || 0) | (1 << i)));
    return { have, n, ...(have >= n ? this.find(id) : { first: false, item: null }) };
  }
  /** the best so far, a number or null. With v: that is one more try. low: less is better */
  best(id, v, low) {
    if (this.real(id)) return this.save.best(id, v).best || null;
    const d = this.data(id).bests;
    if (v !== undefined && (d[id] === undefined || (low ? v < d[id] : v > d[id]))) d[id] = v;
    return d[id] ?? null;
  }
}
