// Rocks, aspens, firs and the flowers of the meadow. Pure, runs in node. y is where a thing stands; leave it out and it stands on the ground.
import { tone, mix, dice } from '../../../map/shape.js';
import { flat } from '../kit/draw.js';
import { C } from './look.js';
import { ground, onLine, SCRAMBLE } from './beds.js';
import { MOUTHS } from './cave.js';
import { TRAIL, STANDS, HERO_AT } from './plan.js';
const { sin, cos, PI, max, min, hypot } = Math,
  TAU = PI * 2;
/** the lowest ground under the rim of something w by d, a step uphill from there, and how far it hangs over a brink (on an even slope: 0) */
const under = (x, z, w, d) => {
  let lo = 1e9, hi = -1e9, gx = 0, gz = 0; // prettier-ignore
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, y = ground(x + cos(a) * w * 0.54, z + sin(a) * d * 0.54); (lo = min(lo, y)), (hi = max(hi, y)), (gx += cos(a) * y), (gz += sin(a) * y); } // prettier-ignore
  const l = hypot(gx, gz) || 1, c = ground(x, z); // prettier-ignore
  return [lo, gx / l, gz / l, 2 * c - lo - max(hi, c)];
};
/** A place where a block w by d can lie: back from the brink, until none of it hangs in the air, and off the trail */
function lie(x, z, w, d) {
  for (let n = 0; n < 12; n++) {
    const [, u, v, hang] = under(x, z, w, d);
    if (hang < 0.26) break;
    (x += u * 0.16), (z += v * 0.16);
  }
  return aside(x, z, max(w, d) * 0.55);
}
/**
 * A block that has come down from the wall: a few large planes, its bed lines still in it. w h d: its size. o: seed, y, yaw, c, moss: 1 a green
 * back, snow: 1 a white one, n: how many sides, s: null only drawn, flatTop: 1 something to stand on
 */
/** how steep it is there, metres up for a metre along, looked at e metres to all sides */
export const steep = (x, z, e = 0.45) => max(Math.abs(ground(x + e, z) - ground(x - e, z)), Math.abs(ground(x, z + e) - ground(x, z - e))) / (2 * e);
/** the ways nobody may block: the trail, the short one up to the caves, and before both mouths of them */
const FREE = [TRAIL, SCRAMBLE, ...MOUTHS.map((m) => [[m.x - m.out[0], m.z - m.out[1]], [m.x + m.out[0] * 3.4, m.z + m.out[1] * 3.4]])]; // prettier-ignore
/** a place for something round of radius r near x, z: never on the trail, nor where somebody stands */
export function aside(x, z, r) {
  for (let n = 0; n < 4; n++) {
    const away = (px, pz, l, want) => {
        if (l >= want) return;
        const k = (want - l + 0.02) / (l || 1);
        x += (x - px) * k;
        z += (z - pz) * k;
      };
    for (const L of FREE) {
      const [d, i, u] = onLine(L, x, z), a = L[i], b = L[i + 1]; // prettier-ignore
      away(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, d, r + (L === TRAIL ? 1.1 : 0.55));
    }
    for (const s of [...STANDS, HERO_AT]) away(s.x, s.z, hypot(s.x - x, s.z - z), r + 0.42);
  }
  return [x, z];
}
export function rock(out, x, z, w, h, d, o = {}) {
  if (o.s !== null && !o.flatTop)
    for (let n = 0; n < 5; n++) {
      const [a, b] = lie(x, z, w, d);
      if (n === 4 || under(a, b, w, d)[3] < 0.3) { (x = a), (z = b); break; } // prettier-ignore
      (w *= 0.8), (h *= 0.8), (d *= 0.8); // no room between the brink and the trail: a smaller one
    }
  const r = dice((o.seed || 1) * 3.7 + x * 1.3 + z * 2.1),
    y = o.y ?? min(ground(x, z), max(under(x, z, w, d)[0] + 0.1 * h, ground(x, z) - 0.5 * h)),
    n = o.n || 7,
    c = o.c || r.of([C.rock.low, C.rock.mid, C.rock.warm, C.rock.top]),
    k = Array.from({ length: n }, (_, i) => [(i / n) * TAU + r.in(-0.25, 0.25), r.in(0.84, 1.1)]),
    lean = [r.in(-0.12, 0.12) * w, r.in(-0.12, 0.12) * d],
    top = o.flatTop ? 0.86 : r.in(0.52, 0.7),
    R = [[-0.12, 1.0, 0], [0.42, 1.04, 0.2], [0.5, 0.97, 0.3], [o.flatTop ? 0.9 : 0.8, o.flatTop ? 0.93 : 0.86, 0.8], [1, top, 1]]; // prettier-ignore
  out.in(x, y, z, o.yaw ?? r() * 6, (q) => {
    const P = R.map(([v, s, l], j) => k.map(([a, e]) => [cos(a) * w * 0.5 * s * e + lean[0] * l, h * v * (j === 4 && !o.flatTop ? 1 - 0.14 * cos(a * 1 + x) : 1), sin(a) * d * 0.5 * s * e + lean[1] * l])), // prettier-ignore
      cs = [tone(c, -0.16), mix(c, C.rock.line, 0.5), c, tone(c, 0.14)];
    for (let j = 0; j < R.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const e = (i + 1) % n;
        if (j === 1 && i % 3 === 2) continue; // the bed line is not all the way round
        q.poly([P[j][e], P[j][i], P[j + 1][i], P[j + 1][e]], { m: 'wall', c: tone(cs[j], (r() - 0.5) * 0.12), s: null });
      }
    for (let i = 2; i < n; i += 3) {
      const e = (i + 1) % n;
      q.poly([P[1][e], P[1][i], P[2][i], P[2][e]], { m: 'wall', c: cs[2], s: null });
    }
    q.poly([...P[4]].reverse(), { m: 'wall', c: o.snow ? C.snow[0] : o.moss ? '#93a350' : tone(c, 0.3), s: null });
    if (o.s === null) return;
    const v = [...P[0], ...P[1], ...P[3], ...P[4]],
      ix = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) ix.push(j * n + ((i + 1) % n), j * n + i, (j + 1) * n + i, j * n + ((i + 1) % n), (j + 1) * n + i, (j + 1) * n + ((i + 1) % n)); // prettier-ignore
    for (let i = 1; i < n - 1; i++) ix.push(3 * n, 3 * n + i + 1, 3 * n + i);
    q.skin(v, ix, { s: o.s || 'rock' });
  });
  return y + h;
}
/** a handful of small stones, only drawn */
export function pebbles(out, x, z, r, n, o = {}) {
  const q = dice(x * 5 + z * 3 + n);
  for (let i = 0; i < n * 0.4; i++) {
    const a = q() * TAU, l = r * Math.sqrt(q()), s = q.in(0.12, 0.27) * (o.k || 1), X = x + cos(a) * l, Z = z + sin(a) * l; // prettier-ignore
    out.lathe([X, (o.y ?? ground(X, Z)) - 0.02, Z], [[s, 0], [s * 0.9, s * 0.55], [0, s * 0.75]], { m: 'thin', c: q.of([C.rock.low, C.rock.top, C.rock.warm, C.rock.talus]), s: null, seg: 5, flat: 1, turn: q() * 6 }); // prettier-ignore
  }
}
/** stones on stones, so that nobody misses the way in fog */
export function cairn(out, x, z, h = 0.9, o = {}) {
  const y = o.y ?? ground(x, z),
    q = dice(x * 3 + z);
  let v = 0,
    r = h * 0.36;
  while (v < h && r > 0.05) {
    const t = r * q.in(0.42, 0.62);
    out.lathe([x + (q() - 0.5) * r * 0.25, y + v, z + (q() - 0.5) * r * 0.25], [[r * 0.8, 0], [r, t * 0.4], [r * 0.86, t], [0, t]], { m: 'wall', c: q.of([C.rock.mid, C.rock.low, C.rock.warm, C.rock.top]), s: null, seg: 7, flat: 1, turn: q() * 6 }); // prettier-ignore
    v += t;
    r *= 0.82;
  }
  out.hard({ t: 'cyl', c: out.P(x, y + h * 0.45, z), r: h * 0.3, h: h * 0.45 }, { s: 'rock' });
  return y + v;
}
/** the white trunks of the aspens with their dark eyes. The crown is an item of its own: see trees() */
const bark = (out, x, y, z, h, r, seed) => {
  const q = dice(seed + 3);
  // the shade side of a white trunk is lilac, and where a branch has fallen off there is an eye
  for (let i = 0; i < 6; i++) {
    const a = q() * TAU, v = 0.35 + (i + q()) * (h / 6.4), w = q.in(0.3, 0.75), t = q.in(0.03, 0.07), k = r * (1.52 - 0.5 * (v / h)) + 0.006; // prettier-ignore
    const p = (b, e) => [x + sin(a + b * w) * k, y + v + e * t, z + cos(a + b * w) * k];
    out.poly([p(-1, 0), p(-0.3, -0.8), p(0.5, -0.7), p(1, 0.1), p(0.3, 0.9), p(-0.5, 0.7)], { m: 'mark', c: '#4d3f55', s: null }); // prettier-ignore
  }
};
/**
 * Gold and green, as it is at the end of August. list: [[x, z, kind, height, seed], ..], kind: a aspen, f fir, F a broad old one. Gives items for
 * the map: each tree one of its own, so that it fades when it comes between you and the camera
 */
const LEAF = [['#a9b84a', '#d3c456'], ['#c2b94a', '#e6c14c'], ['#8fae4c', '#b5c258'], ['#dcae3e', '#efcf62']], NEEDLE = ['#3f7060', '#35615a', '#4a7a5c']; // prettier-ignore
export const trees = (id, list) =>
  list.map(([a, b, k, h, s = 1], i) => {
    const [x, z] = aside(a, b, 0.25),
      y = ground(x, z) - 0.05,
      n = s + i,
      w = h * { a: 0.4, f: 0.34, F: 0.42 }[k],
      look = k === 'a' ? { kind: 'tree', trunk: '#f1e8dc', color: LEAF[n % 4][0], color2: LEAF[n % 4][1], share: 0.34, dab: 0.3 + 0.05 * w } : { kind: 'pine', trunk: '#5a3d3e', color: NEEDLE[n % 3], color2: '#6f9a62', share: 0.25 }; // prettier-ignore
    return {
      id: `${id} ${i}`,
      kind: 'c.piece',
      at: [x, y, z],
      surf: 'palm',
      loose: 1,
      draw(out) {
        out.plant({ ...look, size: [w, h, w], seed: n, far: 1 });
        if (k === 'a') bark(out, 0, 0, 0, h * 0.42, max(0.07, h * 0.026), n);
      },
    };
  });
// ---------- flowers. Few corners each, because there are many: a blade, and a head that is the right colour from far and the right shape from near
const S = (c, o) => ({ m: 'thin', c, s: null, ...o });
const blade = (out, a, b, w, c) => {
  const d = [b[0] - a[0], b[2] - a[2]],
    l = hypot(...d) || 1,
    n = l < 0.01 ? [w, 0] : [(-d[1] / l) * w, (d[0] / l) * w];
  out.poly([[a[0] - n[0], a[1], a[2] - n[1]], [a[0] + n[0], a[1], a[2] + n[1]], b], S(c, { two: 1 })); // prettier-ignore
};
export const KINDS = {
  /** red brushes, dipped in paint */
  paintbrush(out, x, y, z, h, q, k = 1) {
    blade(out, [x, y, z], [x, y + h, z], 0.012 * k, '#6d7f3f');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + q() * 2;
      blade(out, [x + cos(a) * 0.012 * k, y + h * 0.55, z + sin(a) * 0.012 * k], [x + cos(a) * 0.055 * k, y + h * (1.02 - 0.09 * (i % 3)), z + sin(a) * 0.055 * k], 0.026 * k, ['#f0472e', '#ff7a3a', '#d92f3c', '#ff9a4a'][i]); // prettier-ignore
    }
  },
  /** tall and violet, white at the tip */
  lupine(out, x, y, z, h, q, k = 1) {
    out.lathe([x, y + h * 0.36, z], [[0.012, 0], [0.05 * k, h * 0.08], [0.036 * k, h * 0.42, '#9a7be6'], [0, h * 0.7]], S('#6a4fcf', { seg: 5, flat: 1, turn: q() * 6 })); // prettier-ignore
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + q(); blade(out, [x, y + 0.02, z], [x + cos(a) * 0.13 * k, y + h * 0.34, z + sin(a) * 0.13 * k], 0.022 * k, '#6f9a5c'); } // prettier-ignore
  },
  /** five white petals over five blue spurs */
  columbine(out, x, y, z, h, q, k = 1) {
    const t = q() * 6,
      e = [x + cos(t) * 0.05, y + h, z + sin(t) * 0.05];
    blade(out, [x, y, z], e, 0.01 * k, '#7f9a55');
    for (let i = 0; i < 5; i++) {
      const a = t + (i / 5) * TAU,
        p = (b, l, v) => [e[0] + cos(b) * l * k, e[1] + v * k, e[2] + sin(b) * l * k];
      out.poly([p(a, 0.0, 0), p(a + 0.5, 0.05, 0.02), p(a, 0.1, 0.03), p(a - 0.5, 0.05, 0.02)], S(i % 2 ? '#dfe4ff' : '#fffaf2', { two: 1, back: '#8a9cf0' })); // prettier-ignore
      out.poly([p(a + 0.63, 0.02, 0.006), p(a + 0.95, 0.07, 0.0), p(a + 0.63, 0.115, -0.01), p(a + 0.31, 0.07, 0.0)], S('#7f8df0', { two: 1 })); // prettier-ignore
    }
    out.ball([e[0], e[1] + 0.022 * k, e[2]], 0.02 * k, S('#ffd24a', { seg: 5, rings: 3 }));
  },
  /** a bow with bells hanging from it */
  bluebell(out, x, y, z, h, q, k = 1) {
    const t = q() * 6,
      c = cos(t),
      s = sin(t),
      p = (l, v) => [x + c * l * k, y + v, z + s * l * k];
    blade(out, p(0, 0), p(0.05, h), 0.014 * k, '#6f9a6a');
    for (const [l, v] of [[0.06, 1.0], [0.11, 0.9], [0.04, 0.82]]) out.lathe([x + c * l * k, y + h * v - 0.07 * k, z + s * l * k], [[0.034 * k, 0], [0.018 * k, 0.045 * k, '#6f9cf0'], [0, 0.06 * k]], S('#4a78e8', { seg: 5, flat: 1 })); // prettier-ignore
  },
  /** yellow suns: they fill the slopes here */
  sunflower(out, x, y, z, h, q, k = 1) {
    const t = q() * 6,
      e = [x + cos(t) * 0.04, y + h, z + sin(t) * 0.04],
      n = 7;
    blade(out, [x, y, z], e, 0.012 * k, '#7f9348');
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, p = (b, l, v) => [e[0] + cos(b) * l * k, e[1] + v * k, e[2] + sin(b) * l * k]; out.poly([p(a, 0, 0), p(a + 0.36, 0.06, 0.012), p(a, 0.095, 0.0), p(a - 0.36, 0.06, 0.012)], S(i % 2 ? '#ffd23e' : '#ffbe2e', { two: 1 })); } // prettier-ignore
    out.ball([e[0], e[1] + 0.01 * k, e[2]], 0.03 * k, S('#8a4a2c', { seg: 6, rings: 3 }));
  },
};
/** a drift of one kind, thick in the middle, a few outside. keep(x, z): false leaves one out */
export function drift(out, kind, x, z, a, b, n, o = {}) {
  const q = dice(x * 7 + z * 3 + n),
    [lo, hi] = o.h || { paintbrush: [0.26, 0.42], lupine: [0.4, 0.66], columbine: [0.3, 0.46], bluebell: [0.3, 0.44], sunflower: [0.34, 0.56] }[kind]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const t = q() * TAU,
      l = q() ** 0.72,
      X = x + cos(t) * a * l,
      Z = z + sin(t) * b * l;
    if ((o.keep && !o.keep(X, Z)) || steep(X, Z) > 0.75 || onLine(TRAIL, X, Z)[0] < 1.3) continue;
    KINDS[kind](out, X, ground(X, Z), Z, q.in(lo, hi), q, o.k || 1);
  }
}
/** grass that stands in tufts, painted leaves */
export const grass = (out, x, z, w, d, n, o = {}) =>
  // only drawn: nobody trips over grass
  void (o.y === undefined && steep(x, z) > 0.6 ? 0 : out.plants.push({ kind: 'grass', at: out.P(x, o.y ?? ground(x, z), z), size: [w, o.h || 0.34, d], n, color: o.c || '#8fa94a', color2: o.c2 || '#d3bd62', share: 0.35, seed: o.seed || Math.round(x * 3 + z * 7) })); // prettier-ignore
/** a trunk that lies there. a, b: its ends [x, z], r. o: y at a, y2 at b, c, s, seat: 1 sawn flat on top to sit on */
export function log(out, a, b, r, o = {}) {
  const y = (o.y ?? ground(...a)) + r * 0.86,
    y2 = (o.y2 ?? o.y ?? ground(...b)) + r * 0.86,
    c = o.c || '#9a6a4c',
    L = hypot(b[0] - a[0], b[1] - a[1]);
  out.in(a[0], 0, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), (q) => {
    q.rod([0, y, 0], [L, y2, 0], r, { m: 'wall', c, s: o.s === undefined ? 'log' : o.s, seg: 9, r2: r * 0.88, open: 1 });
    for (const [x, v, e, k] of [[-0.004, y, -PI / 2, r], [L + 0.004, y2, PI / 2, r * 0.88]])
      q.in(x, v, 0, e, (p) => {
        flat(p, Array.from({ length: 9 }, (_, i) => [cos((i / 9) * TAU) * k, sin((i / 9) * TAU) * k]), 0, '#e9bd85', { m: 'wall' }); // prettier-ignore
        flat(p, Array.from({ length: 9 }, (_, i) => [cos((i / 9) * TAU) * k * 0.6, sin((i / 9) * TAU) * k * 0.6]), 0.006, '#d59f68'); // prettier-ignore
        flat(p, Array.from({ length: 7 }, (_, i) => [cos((i / 7) * TAU) * k * 0.28, sin((i / 7) * TAU) * k * 0.28]), 0.01, '#b97f50'); // prettier-ignore
      });
    if (o.seat) q.box([L / 2, y + r * 0.84, 0], [L * 0.94, r * 0.16, r * 1.25], { m: 'wall', c: '#dba873', s: null });
    // strips of bark, darker
    for (let i = 0; i < L * 1.6; i++) { const u = ((i * 0.618) % 1) * (L - 0.6) + 0.1, t = (i * 2.4) % TAU, l = 0.3 + ((i * 0.37) % 0.4), p = (e, w) => [e, y + (y2 - y) * (e / L) + cos(t + w) * (r * 1.008 - (r * 0.12 * e) / L), sin(t + w) * (r * 1.008 - (r * 0.12 * e) / L)]; if (cos(t) > 0.82 && o.seat) continue; q.poly([p(u, -0.2), p(u, 0.12), p(u + l, 0.2), p(u + l, -0.1)], { m: 'mark', c: tone(c, i % 2 ? -0.24 : 0.14), s: null, two: 1 }); } // prettier-ignore
  });
}
export { min };
/** something cut out of a board: P its outline, whichever way round, from depth a to depth b. Only drawn */
export const cutout = (out, P, a, b, c) => {
  const A = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); // prettier-ignore
  out.prism(A > 0 ? P : [...P].reverse(), a, b, { m: 'wall', c, s: null });
};
