// Unpacks game/data/body/people.bin (written by tools/body/pack.js). No three.js here, so the picture tools can use it too.
import { Relief } from './face.js';
export async function unzip(buf) {
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
/** raw: the unzipped file. Returns { pieces: { name: piece }, relief } */
export function open(raw) {
  const dv = new DataView(raw.buffer, raw.byteOffset),
    hl = dv.getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))),
    o = 4 + hl,
    pieces = {};
  const u16 = (at, n) => {
      const a = new Uint16Array(n);
      for (let i = 0; i < n; i++) a[i] = raw[o + at + i] | (raw[o + at + n + i] << 8);
      return a;
    },
    zag = (v) => (v >>> 1) ^ -(v & 1);
  for (const h of head.pieces) {
    const { n, t, at } = h,
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      q = u16(at[0], n * 3);
    for (let k = 0; k < 3; k++)
      for (let i = 0, v = 0; i < n; i++) P[i * 3 + k] = h.lo[k] + ((v += zag(q[k * n + i])) / h.Q) * h.size;
    for (let i = 0, a = 0, b = 0; i < n; i++) {
      a = (a + raw[o + at[1] + i]) & 255;
      b = (b + raw[o + at[1] + n + i]) & 255;
      let x = (a / 255) * 2 - 1,
        y = (b / 255) * 2 - 1;
      const z = 1 - Math.abs(x) - Math.abs(y),
        e = Math.max(-z, 0);
      x += x >= 0 ? -e : e;
      y += y >= 0 ? -e : e;
      const l = Math.sqrt(x * x + y * y + z * z);
      N[i * 3] = x / l;
      N[i * 3 + 1] = y / l;
      N[i * 3 + 2] = z / l;
    }
    const ix = u16(at[5], t * 3),
      F = new Uint16Array(t * 3);
    for (let i = 0, top = 0; i < F.length; i++) {
      F[i] = top - ix[i];
      if (ix[i] === 0) top++;
    }
    const bytes = (i) => raw.slice(o + at[i], o + at[i] + n);
    pieces[h.name] = { ...h, P, N, F, AO: bytes(2), T: bytes(3), A: bytes(4), hidden: {} };
  }
  for (const c of head.covers)
    pieces[c.of].hidden[c.by] = raw.slice(o + c.at, o + c.at + Math.ceil(pieces[c.of].n / 8));
  const table = (r) => ({
    ...r,
    data: new Int16Array(raw.slice(o + r.at, o + r.at + r.nx * r.ny * 2).buffer),
    noses: r.noses && Object.fromEntries(Object.entries(r.noses).map(([k, t]) => [k, table(t)])),
  });
  for (const n of ['hand', 'hand~']) if (pieces[n]) twin(pieces[n]);
  const skin = [pieces.body, pieces['body~']];
  if (pieces.shorts) {
    pieces.midshorts = shorten(pieces.shorts, 'midshorts', skin);
    pieces.hotpants = shorten(pieces.shorts, 'hotpants', skin, 0.8, 0.27);
  }
  if (pieces.kneeskirt) {
    pieces.miniskirt = shorten(pieces.kneeskirt, 'miniskirt', skin, 0.8, 0.5);
    // not 'longskirt': that one was drawn for the townsfolk (town.js), and half of them would wear this instead
    pieces.maxiskirt = shorten(pieces.kneeskirt, 'maxiskirt', skin, 0.8, 1.9);
  }
  // the vests are jackets without their sleeves
  for (const [name, of] of [['vest', 'chore'], ['quilted', 'shell']]) {
    if (!pieces[of]) continue;
    pieces[name] = sleeveless(pieces[of], name, skin);
    if (pieces[of + '-in']) pieces[name + '-in'] = sleeveless(pieces[of + '-in'], name + '-in', skin);
  }
  return { pieces, relief: new Relief(table(head.relief)) };
}
/** knee shorts or a skirt, cut off higher up or let down: what is below `from` keeps this much of its length. bodies: where the skin under them must know it, too */
function shorten(p, name, bodies, from = 0.8, by = 0.36) {
  const P = p.P.slice(),
    cut = (y) => (y < from ? from - (from - y) * by : y);
  let hem = 9;
  for (let i = 1; i < P.length; i += 3) hem = Math.min(hem, (P[i] = cut(P[i])));
  for (const b of bodies) {
    if (!b?.hidden[p.name]) continue;
    const on = (b.hidden[name] = b.hidden[p.name].slice());
    for (let i = 0; i < b.n; i++) if (b.P[i * 3 + 1] < hem + 0.035) on[i >> 3] &= ~(1 << (i & 7));
  }
  return { ...p, name, P, J: null, K: null };
}

// where an armhole is, seen from the front: down over the shoulder, round the armpit, away between arm and side
const HOLE = [[0.152, 1.6], [0.152, 1.22], [0.16, 1.12], [0.19, 1.02], [0.34, 0.72]]; // prettier-ignore
/** a jacket cut off round the shoulders. bodies: the arms come out of it, so their skin has to be there again */
function sleeveless(p, name, bodies) {
  const P = p.P.slice(),
    edge = (y) => {
      const k = HOLE.findIndex(([, h]) => h <= y),
        [[ax, ay], [bx, by]] = k < 1 ? HOLE.slice(k ? -2 : 0) : HOLE.slice(k - 1, k + 1);
      return ax + ((bx - ax) * (ay - y)) / (ay - by);
    },
    out = (P, i) => Math.abs(P[i * 3]) - edge(P[i * 3 + 1]),
    F = [];
  for (let i = 0; i < p.F.length; i += 3) if ([0, 1, 2].some((k) => out(p.P, p.F[i + k]) <= 0)) F.push(p.F[i], p.F[i + 1], p.F[i + 2]);
  // the last row of it lies on the cut
  for (let i = 0; i < p.n; i++) if (out(p.P, i) > 0) P[i * 3] = Math.sign(P[i * 3]) * edge(P[i * 3 + 1]);
  for (const b of bodies) {
    if (!b?.hidden[p.name]) continue;
    const on = (b.hidden[name] = b.hidden[p.name].slice());
    for (let i = 0; i < b.n; i++) if (out(b.P, i) > -0.035) on[i >> 3] &= ~(1 << (i & 7));
  }
  // what shows between the hole and the arm is the shirt (its colour is that of the lining, town.js): a lid from the rim to where the arm comes out
  const tee = name.endsWith('-in') ? -1 : p.parts.indexOf('lining'),
    rim = [[], []],
    seen = new Map(),
    at = (i) => [0, 1, 2].map((k) => Math.round(P[i * 3 + k] * 4e3)).join(),
    lid = { P: [], N: [], F: [] };
  if (tee >= 0) {
    for (let i = 0; i < F.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const a = F[i + k],
          b = F[i + ((k + 1) % 3)],
          u = at(a),
          w = at(b);
        if (u === w) continue;
        if (!seen.delete(w + ' ' + u)) seen.set(u + ' ' + w, [a, b]);
      }
    for (const [a, b] of seen.values()) if (out(P, a) > -1e-4 && out(P, b) > -1e-4) rim[P[a * 3] > 0 ? 1 : 0].push([a, b]);
    for (const [side, l] of rim.entries()) {
      if (!l.length) continue;
      const s = side ? 1 : -1,
        box = [1, 2].map((k) => l.map(([a]) => P[a * 3 + k])).map((v) => (Math.min(...v) + Math.max(...v)) / 2),
        mid = [s * (edge(box[0]) - 0.006), ...box];
      // seen from both sides, each with its outline behind it: the rim is not flat
      for (const [a, b] of l)
        for (const [i, j] of [[a, b], [b, a]]) {
          const n = p.n + lid.P.length / 3,
            [A, B] = [i, j].map((v) => [P[v * 3] - s * 0.003, P[v * 3 + 1], P[v * 3 + 2]]),
            face = (A[1] - mid[1]) * (B[2] - mid[2]) - (A[2] - mid[2]) * (B[1] - mid[1]) > 0 ? 1 : -1;
          lid.P.push(...A, ...B, ...mid);
          lid.F.push(n, n + 1, n + 2);
          for (let k = 0; k < 3; k++) lid.N.push(face * 0.94, face * s * -0.2, face * s * 0.28);
        }
    }
  }
  const more = lid.P.length / 3,
    longer = (a, l) => {
      const b = new a.constructor(a.length + l.length);
      b.set(a);
      b.set(l, a.length);
      return b;
    };
  return {
    ...p,
    name,
    n: p.n + more,
    P: longer(P, lid.P),
    N: longer(p.N, lid.N),
    F: Uint16Array.from([...F, ...lid.F]),
    AO: longer(p.AO, Array(more).fill(120)),
    T: longer(p.T, Array(more).fill(0)),
    A: longer(p.A, Array(more).fill(tee)),
    J: null,
    K: null,
  };
}

/** a piece sculpted for one side: add its mirror image */
export function twin(p) {
  const n = p.n,
    two = (a, w, neg) => {
      const b = new a.constructor(a.length * 2);
      b.set(a);
      b.set(a, a.length);
      if (neg) for (let i = 0; i < n; i++) b[(n + i) * w] *= -1;
      return b;
    };
  for (const [k, w, neg] of [
    ['P', 3, 1],
    ['N', 3, 1],
    ['AO', 1],
    ['T', 1],
    ['A', 1],
  ])
    p[k] = two(p[k], w, neg);
  const F = two(p.F, 1);
  for (let i = p.F.length; i < F.length; i += 3) {
    const a = F[i] + n;
    F[i] = F[i + 1] + n;
    F[i + 1] = a;
    F[i + 2] += n;
  }
  p.F = F;
  for (const k in p.hidden) {
    const h = p.hidden[k],
      b = new Uint8Array(Math.ceil((2 * n) / 8));
    for (let i = 0; i < 2 * n; i++) if (h[i % n >> 3] & (1 << (i % n & 7))) b[i >> 3] |= 1 << (i & 7);
    p.hidden[k] = b;
  }
  p.n = 2 * n;
}
