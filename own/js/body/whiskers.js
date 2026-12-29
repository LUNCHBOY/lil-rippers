// Beard, goatee and moustache. They grow around a mouth that never holds still, so they are a small mesh of their own that is bent anew each
// time the mouth is drawn (face.js, mouth): the moustache rides on the upper lip and spreads with a smile, the gap a beard leaves for the
// lips is always as wide and as high as the mouth is right now, and what grows on the chin gives way when it opens.
// No three.js here, like assemble.js.
import { rgb } from './face.js';
import { shape } from './rig.js';
import { settle } from '../anim/skeleton.js';

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v)),
  mix = (a, b, k) => a + (b - a) * k;
/** the gap each piece was sculpted with (tools/body/parts/beards.js in Risky Business): half width, height of its middle, half height */
const GAPS = {
    jaw: { w: 0.03, y: 1.3915, h: 0.0098, spread: 1 },
    goatee: { w: 0.03, y: 1.3915, h: 0.0098, top: 1.3745, spread: 0.35 },
    stache: { w: 0.034, y: 1.387, h: 0.0135, lip: 1, spread: 1 },
    'stache-up': { w: 0.034, y: 1.3995, h: 0, lip: 1, spread: 1 },
  },
  OVER = 0.0026, // hair above the line of the mouth, and under the lower lip
  UNDER = 0.0024;

/** the sculpted piece of a beard, or nothing for one that is only a shade on the skin */
export const beardOf = (b) =>
  b && !['stubble', 'shadow'].includes(b.style) ? (b.style === 'goatee' ? 'goatee' : 'beard-' + b.style) : null;
/** sideburns are nowhere near a mouth: they stay with the hair of the head */
export const still = (name) => name === 'beard-sideburns';

/**
 * The goatee was sculpted as a block with a ledge right under the lip. Here it narrows towards the lip and lies down on the skin there,
 * and is round at the bottom. The other beards are as they were sculpted
 */
const shaped = new WeakMap();
function pieceOf(S, name) {
  const p = S.pieces[name];
  if (!p || name !== 'goatee') return p;
  let q = shaped.get(p);
  if (q) return q;
  const P = p.P.slice();
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]],
      up = clamp((y - 1.35) / 0.024),
      low = clamp((1.35 - y) / 0.024),
      X = x * (1 - 0.5 * up * up * (3 - 2 * up)) * (1 - 0.12 * low * low);
    P[i] = X;
    if (z > 0.075 && y > 1.345) P[i + 2] = S.relief.z(X, y) + (z - S.relief.z(x, y)) * (1 - 0.45 * up);
  }
  shaped.set(p, (q = { ...p, P }));
  return q;
}

/** what grows around the mouth of this look, or null. relief: the front of that face. warp(p): the change of shape the head got */
export function makeWhiskers(S, look, relief, warp) {
  const { beard, stache } = look.face,
    list = [],
    name = beardOf(beard);
  if (name && !still(name)) list.push([pieceOf(S, name), beard, GAPS[name] || GAPS.jaw]);
  if (stache) {
    const n = stache.up ? 'stache-up' : 'stache';
    list.push([pieceOf(S, n), stache, GAPS[n]]);
  }
  const all = list.filter(([p]) => p);
  return all.length ? new Whiskers(all, look, relief, warp) : null;
}

class Whiskers {
  constructor(list, look, relief, warp) {
    this.look = look;
    this.relief = relief;
    this.warp = warp;
    let n = 0,
      t = 0;
    for (const [p] of list) (n += p.n), (t += p.F.length);
    this.count = n;
    this.P = new Float32Array(n * 3);
    this.N = new Float32Array(n * 3);
    this.C = new Float32Array(n * 3);
    this.AO = new Float32Array(n);
    this.F = new Uint16Array(t);
    this.rest = new Float32Array(n * 3); // as sculpted, on the drawing board
    this.parts = [];
    let v = 0,
      f = 0;
    for (const [p, o, gap] of list) {
      const c = rgb(o.color || look.hair.color);
      this.rest.set(p.P, v * 3);
      this.N.set(p.N, v * 3);
      for (let i = 0; i < p.n; i++) {
        for (let k = 0; k < 3; k++) this.C[(v + i) * 3 + k] = c[k] * (1 - (p.T[i] / 255) * 0.3);
        this.AO[v + i] = p.AO[i] / 255;
      }
      for (let i = 0; i < p.F.length; i++) this.F[f + i] = v + p.F[i];
      this.parts.push({ from: v, to: v + p.n, gap });
      v += p.n;
      f += p.F.length;
    }
  }
  /**
   * Bend it around the mouth as it is now. half: its half width, mid: where its middle is, round: 0..1, up(v), low(v): its upper line and the under edge
   * of its lower lip, v -1..1 from corner to corner, rise(v): how far the line has moved from that of a straight shut mouth
   */
  fit({ half, mid, round, up, low, rise }) {
    const { rest, P, relief, look } = this,
      // a round mouth ends steeply, and from one corner of the hair to the next is a straight line: look a little towards the middle too
      inn = mix(0.76, 0.68, round);
    for (const { from, to, gap } of this.parts) {
      const wide = Math.max(half + 0.0022, gap.w * 0.84),
        more = (wide - gap.w) * gap.spread;
      for (let i = from * 3; i < to * 3; i += 3) {
        const x = rest[i],
          y = rest[i + 1],
          z = rest[i + 2],
          X = Math.abs(x),
          // only the front of the face takes part
          near = smooth(0.03, 0.07, z);
        let a = x,
          b = y,
          c = z;
        if (near > 0) {
          const out = X < gap.w ? X / gap.w : 1 - smooth(gap.w, 0.085, X),
            tall = smooth(1.345, 1.378, y) * (1 - smooth(1.415, 1.45, y));
          a += near * tall * (Math.sign(x) * more * out + mid * (1 - smooth(gap.w, 0.085, X)));
          const v = Math.max(-1, Math.min(1, (a - mid) / half)),
            q = X < gap.w ? gap.h * Math.sqrt(1 - (X / gap.w) ** 2) : 0,
            lift = rise(v),
            // past the corners of the mouth above and below are one again, close beside a small round one too
            open = (1 - smooth(gap.w, gap.w + 0.009, X)) * (1 - smooth(0.0025, 0.0105, Math.abs(a - mid) - half)),
            far = 1 - smooth(gap.w, 0.08, X),
            mean = gap.y + lift;
          let by;
          if (gap.lip || y > gap.y) {
            const was = gap.y + q,
              now = mix(gap.lip ? was + lift : mean, Math.max(was + lift, up(v) + OVER, up(v * inn) + OVER * 0.4), open),
              end = mix(1.424, 1.46, smooth(0.012, 0.04, X));
            by = (now - was) * (1 - smooth(was, end, y));
          } else {
            const was = Math.min(gap.top || 9, gap.y - q),
              now = mix(gap.top ? was : mean, Math.min(was + (gap.top ? 0 : lift), low(v) - UNDER, low(v * inn) - UNDER * 0.4), open),
              d = now - was;
            by = d * smooth(1.33, was, y) * (d < 0 ? 0.9 : 1) + (d < 0 ? d * 0.1 : 0);
          }
          b += by * far * near;
          // it stays as thick as it was, on the skin of the place it has come to
          // Not under the chin and not round on the cheeks: seen from the front the skin falls away there, and it pulled out spikes
          const lay = smooth(1.352, 1.37, Math.min(y, b)) * (1 - smooth(0.036, 0.056, Math.max(X, Math.abs(a)))) * near;
          if (lay > 0) c += Math.max(-0.007, Math.min(0.007, relief.z(a, b) - relief.z(x, y))) * lay;
        }
        P[i] = a;
        P[i + 1] = b;
        P[i + 2] = c;
        this.warp(P, i);
        shape(P, i, look);
        settle(P, i, 1);
      }
    }
  }
}
