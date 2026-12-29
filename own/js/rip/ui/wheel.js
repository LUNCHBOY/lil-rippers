// The result card needs only the strength wheel, even when an older tab has no strength ratings.
import { from } from '../../ui/el.js';
const n1 = (v) => Math.round(v * 10) / 10,
  /** ten teeth that lean the way it turns */
  WHEEL = (() => {
    const at = (a, r) => `${n1(50 + Math.sin(a) * r)} ${n1(50 - Math.cos(a) * r)}`,
      w = (Math.PI * 2) / 10;
    let d = '';
    for (let i = 0; i < 10; i++)
      d += `${i ? 'L' : 'M'}${at(i * w, 40)}L${at(i * w + 0.1, 49.5)}Q${at(i * w + w * 0.62, 47)} ${at((i + 1) * w, 40)}`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="t" d="${d}Z"/><circle cx="48.5" cy="47.500" r="37"/></svg>`;
  })();
export const might = (n, cls = 'mine') =>
  from(`<span class="might ${cls}" role="img" aria-label="Strength ${Math.round(n)}">${WHEEL}<b>${Math.round(n)}</b></span>`); // prettier-ignore
const runs = new WeakMap();
export function rise(node, a, b, ms = 420) {
  const n = node.querySelector('b'),
    t0 = performance.now(),
    id = {};
  runs.set(node, id);
  node.classList.remove('up');
  void node.offsetWidth;
  if (b > a) node.classList.add('up');
  node.setAttribute('aria-label', `Strength ${Math.round(b)}`);
  const go = () => {
    if (runs.get(node) !== id) return;
    const k = Math.min(1, (performance.now() - t0) / ms);
    n.textContent = Math.round(a + (b - a) * (1 - (1 - k) ** 2));
    if (k < 1) requestAnimationFrame(go);
  };
  go();
}
