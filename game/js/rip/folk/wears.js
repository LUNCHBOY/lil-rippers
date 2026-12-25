// Sews what a neighbour wears besides the wardrobe onto their bones: hats, a towel, bunches. One small mesh a bone.
import { THREE } from '../../render.js';
import { Build } from '../shop/kit.js';
class Tailor extends Build {
  /** a skin through points [x, y, z], with its own soft light */
  sheet(P, I, c) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return this.add(g, c);
  }
}
export function sew(body, wears) {
  if (!wears) return;
  const b = { head: new Tailor(), chest: new Tailor() };
  wears(b);
  for (const k in b)
    if (b[k].P.length) body.bones.by[k].add(b[k].mesh({ kind: k === 'head' ? 'hair' : 'cloth', brush: 0 }));
}
