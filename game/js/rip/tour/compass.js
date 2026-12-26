import { ball, path, poly, put, svg } from './draw.js';
/** a compass with a Lil Ripper's crown round it */
export function compass(x, y, k) {
  const s = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 360,
      l = i % 2 ? 40 : 66;
    s.push(put(0, 0, a, 1, poly(i % 2 ? '#fff1d6' : '#f2552c', 0, -l, -11, -13, 0, 0), poly(i % 2 ? '#e9c9b4' : '#c22a4a', 0, -l, 11, -13, 0, 0))); // prettier-ignore
  }
  return put(x, y, 8, k, ball('#7cc3cb', 0, 4, 58), ball('#fff1d6', 0, 0, 52), ball('#8fd3d6', 0, 0, 45), s, ball('#ffd56b', 0, 0, 12), path('#f7a63f', 'M8.500 -8.500A12 12 0 0 1 -8.500 8.500Z')); // prettier-ignore
}
export const compassRose = () => svg(140, 140, compass(70, 70, 1));
