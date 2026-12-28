// From drawings to meshes. Every part is modelled once, the first time somebody asks, and then shared by everyone who wears it.
import { THREE } from '../../render.js';
import { Soup, T, FLAG } from './geo.js';
import { GEAR } from './gear.js';
import { HEADS, SEAT } from './heads.js';
import { BODIES } from './bodies.js';
import { S } from './colours.js';
import { RIPPER } from '../words.js';
import { TOPS, crownOf } from './toppers.js';
const kept = new Map(),
  once = (k, f) => kept.get(k) || (kept.set(k, f()), kept.get(k));
const SWAP = { [S.a]: S.b, [S.b]: S.a, [S.aD]: S.bD, [S.bD]: S.aD, [S.aL]: S.bL, [S.bL]: S.aL };
export function toGeometry({ position, normal, look }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('look', new THREE.BufferAttribute(look, 4));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}
/** whoever already has something on its head takes that off first (its draw() looks at s.hat) */
export const CAPPED = new Set(['bat', 'sealion']);
/** a head with something on it: one shape, so it costs no draw of its own. turn: how the head stands in `base`. Only the last ones are kept */
const worn = new Map();
export function withTop(base, core, topper, turn, key) {
  if (!TOPS[topper]) return base;
  key += core + topper;
  let g = worn.get(key);
  if (!g) {
    const s = new Soup();
    s.push(turn);
    crownOf(s, core, topper);
    s.pop();
    const t = s.finish(50),
      o = {};
    for (const k of ['position', 'normal', 'look']) {
      const a = base.attributes[k].array;
      o[k] = new Float32Array(a.length + t[k].length);
      o[k].set(a);
      o[k].set(t[k], a.length);
    }
    g = toGeometry(o);
  }
  worn.delete(key);
  worn.set(key, g);
  if (worn.size > 24) {
    // if somebody still wears it, it comes back to the graphics card by itself
    const [k, old] = worn.entries().next().value;
    worn.delete(k);
    old.dispose();
  }
  return g;
}
const onSeat = (id) => {
  const [k, y, back] = SEAT[id] || SEAT.cat;
  return T().move(0, y, 0).turn('x', -back).scale(k); // prettier-ignore
};
export const coreGeometry = (id, topper) => withTop(partGeometry('core', id, !!TOPS[topper] && CAPPED.has(id)), id, topper, onSeat(id), 'core'); // prettier-ignore
/** things for a shelf and a small picture. A topper alone, a disc for a pattern or a sticker, and a fat button that shows a finish */
export const topperGeometry = (id) =>
  once('top' + id, () => {
    const s = new Soup();
    s.push(T().scale(0.07));
    (TOPS[id] || TOPS.party).draw(s);
    s.pop();
    return toGeometry(s.finish(50));
  });
export const discGeometry = (flag) =>
  once('disc' + flag, () => {
    const s = new Soup();
    s.lathe([[0, -0.012, S.bD], [0.142, -0.012, S.bD], [0.15, -0.006, S.b], [0.15, 0.006, S.bL], [0.144, 0.012, S.a, flag], [0, 0.012, S.a]], 64); // prettier-ignore
    return toGeometry(s.finish());
  });
export const buttonGeometry = () =>
  once('button', () => {
    const s = new Soup();
    s.lathe([[0, -0.03, S.aD], [0.118, -0.03, S.aD], [0.14, -0.018, S.a], [0.146, 0.0, S.a], [0.138, 0.018, S.a], [0.112, 0.032, S.aL], [0.106, 0.034, S.b], [0.066, 0.042, S.bL], [0.062, 0.048, S.c], [0.05, 0.058, S.c], [0.026, 0.064, S.c], [0, 0.066, S.c]], 64); // prettier-ignore
    return toGeometry(s.finish(40));
  });
/** the seat a creature looks out of */
const seat = (s) =>
  s.lathe([[0, 0.066, S.ink], [0.05, 0.066, S.ink], [0.054, 0.072, S.ink], [0.054, 0.1, S.cL], [0.05, 0.1045, S.c], [0.03, 0.1, S.cD], [0, 0.1, S.cD]], 32); // prettier-ignore
export const seatGeometry = () =>
  once('seat', () => {
    const s = new Soup();
    seat(s);
    return toGeometry(s.finish(50));
  });
/** its mouth, open. { geometry, at }: the point it opens round */
export const mouthGeometry = (id) =>
  once('mouth' + id, () => {
    const [k, y, back] = SEAT[id] || SEAT.cat,
      B = BODIES[id] || BODIES.cat,
      s = new Soup(),
      t = T().move(0, y, 0).turn('x', -back).scale(k),
      at = t.at(B.mouthAt);
    s.push(T().move(-at[0], -at[1], -at[2]));
    s.push(T().move(0, y, 0).turn('x', -back).scale(k).move(...B.mouthAt)); // prettier-ignore
    s.tag = FLAG.mouth;
    B.mouth(s, 0.13);
    s.pop();
    s.pop();
    return { geometry: toGeometry(s.finish(45)), at, jaw: B.jaw === true ? 0.62 : B.jaw || 0 };
  });
/** one of the two arms that fly out when it loses its balance: hanging down from the shoulder at 0,0,0. e: 1 or -1, which side */
export const armGeometry = (id, e) =>
  once('arm' + id + e, () => {
    const B = BODIES[id] || BODIES.cat,
      s = new Soup(),
      put = (f, at) => (s.push(T().move(...at)), f(s, 0.15), s.pop());
    s.push(T().scale(e * B.size, B.size, B.size));
    put(B.arm, [0, 0, 0]);
    if (B.fore) put(B.fore, B.foreAt);
    s.pop();
    // whoever has claws or flippers: all of them reach equally far, over the crown and not much further
    const g = toGeometry(s.finish(45)),
      k = 0.098 / -g.boundingBox.min.y;
    g.scale(k, k, k);
    return g;
  });
/** the geometry of a part, standing where it belongs in a Lil Ripper */
export const partGeometry = (slot, id, hat = false) =>
  once(slot + id + (hat ? ' hat' : ''), () => {
    const s = new Soup();
    s.hat = hat;
    if (slot === 'core') {
      const [k, y, back] = SEAT[id] || SEAT.cat;
      seat(s);
      s.push(T().move(0, y, 0).turn('x', -back).scale(k));
      (HEADS[id] || HEADS.cat).draw(s, 0.16, false, true);
      s.pop();
      return toGeometry(s.finish(50));
    }
    const all = GEAR[slot],
      draw = all[id] || Object.values(all)[0];
    // the first arm of a crown points at you
    s.push(T().turn('y', slot === 'cord' ? 0 : -Math.PI / 2));
    draw(s);
    s.pop();
    const g = s.finish();
    // the weight wears the second colour first, so that it never melts into the crown above it
    if (slot === 'weight') for (let i = 0; i < g.look.length; i += 4) g.look[i] = SWAP[g.look[i]] ?? g.look[i];
    return toGeometry(g);
  });
/** the shape a crown fills when it spins: its outline from the side, turned round */
export const sweepGeometry = (id) =>
  once('sweep' + id, () => {
    const p = partGeometry('crown', id).attributes.position,
      r0 = 0.0685,
      R = RIPPER.r,
      N = 9,
      hi = new Float32Array(N).fill(0),
      v = new THREE.Vector3(),
      w = new THREE.Vector3();
    let lo = 1;
    // along every edge, not only at its ends
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      w.fromBufferAttribute(p, i % 3 === 2 ? i - 2 : i + 1);
      for (let q = 0; q <= 4; q++) {
        const x = v.x + ((w.x - v.x) * q) / 4,
          y = v.y + ((w.y - v.y) * q) / 4,
          z = v.z + ((w.z - v.z) * q) / 4,
          k = Math.round(((Math.hypot(x, z) - r0) / (R - r0)) * (N - 1));
        if (k >= 0) {
          hi[Math.min(N - 1, k)] = Math.max(hi[Math.min(N - 1, k)], y);
          lo = Math.min(lo, y);
        }
      }
    }
    // one calm line over all of it
    const s = new Soup(),
      at = (k) => Math.max(hi[Math.max(0, k - 1)], hi[k], hi[Math.min(N - 1, k + 1)], lo + 0.02) + 0.0012,
      line = [];
    line.push([r0, lo + 0.004, 0], [R - 0.012, lo - 0.001, 0], [R + 0.0006, lo + 0.007, 0]);
    line.push([R + 0.0006, Math.min(at(N - 1), at(N - 2)) - 0.005, 0]);
    for (let k = N - 2; k >= 0; k--) line.push([r0 + ((R - r0) * k) / (N - 1), at(k), 0]);
    // the collar turns with it
    line.push([0.0685, 0.105, 0], [0.058, 0.105, 0], [0.053, 0.093, 0], [0.053, 0.07, 0]);
    s.lathe(line, 84);
    const g = s.finish(24);
    for (let i = 0; i < g.look.length / 4; i++) {
      const r = Math.hypot(g.position[i * 3], g.position[i * 3 + 2]),
        tri = Math.floor(i / 3) * 9,
        flat = g.normal[tri + 1] + g.normal[tri + 4] + g.normal[tri + 7] > 0.9;
      g.look[i * 4 + 2] = r < 0.0695 ? -0.1 : flat ? (r - r0) / (R - r0) : 0.999;
    }
    return toGeometry(g);
  });
