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
  if (!wears) return [];
  const b = { head: new Tailor(), chest: new Tailor() };
  wears(b);
  const sewn = [];
  for (const k in b) {
    if (!b[k].P.length) continue;
    const part = b[k].mesh({ kind: k === 'head' ? 'hair' : 'cloth', brush: 0 });
    body.bones.by[k].add(part);
    sewn.push(part);
  }
  // something on their back: no hand has a place there (roam/rest.js)
  sewn.laden = b.chest.P.some((v, i) => i % 3 === 2 && v < -0.14);
  return sewn;
}
