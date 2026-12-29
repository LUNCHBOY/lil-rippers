// From a look (plain JSON) to four finished meshes: skin, cloth, hair, face. No three.js here: the picture tools share it.
import { Face, blendHex, rgb } from './face.js';
import { arm, weigh, shape, mould, calm, figure, boardOf, hangs, build } from './rig.js';
import { settle } from '../anim/skeleton.js';
import { HAIR, find, skinOf, fill } from './wardrobe.js';
import { PRINTS, uvOf } from './prints.js';
import { fabricOf, panels, cutFabric, fabricUV } from './fabrics.js';
import { ease, mend } from './layers.js';
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v),
  DIVE = 0.005;
/** skinning for a piece, worked out once and kept */
function follow(p) {
  if (p.J) return p;
  p.J = new Uint8Array(p.n * 4);
  p.K = new Float32Array(p.n * 4);
  for (let i = 0; i < p.n; i++) weigh(p.P[i * 3], p.P[i * 3 + 1], p.P[i * 3 + 2], p.bind, p.J, p.K, i * 4);
  return p;
}
/** which corners lie under something, one byte each. Skin: a lone corner that slipped through among covered ones is covered too */
function covered(p, cut) {
  if (!cut.length) return null;
  const on = Uint8Array.from({ length: p.n }, (_, i) => (cut.some((b) => b[i >> 3] & (1 << (i & 7))) ? 1 : 0)),
    all = new Uint16Array(p.n),
    dark = new Uint16Array(p.n);
  if (p.bind.kind !== 'skin') return on;
  for (let i = 0; i < p.F.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = p.F[i + k];
      all[a] += 2;
      dark[a] += on[p.F[i + ((k + 1) % 3)]] + on[p.F[i + ((k + 2) % 3)]];
    }
  for (let i = 0; i < p.n; i++) if (dark[i] > all[i] * 0.82) on[i] = 1;
  return on;
}
class Heap {
  constructor(uv) {
    this.list = [];
    this.n = this.t = 0;
    this.uv = uv;
  }
  /** colour: (area, warmth 0..1, piece, corner, out) => void. fix(P, i): last word on where a corner goes */
  add(p, colour, o = {}) {
    if (!p) return;
    follow(p);
    const cut = (o.under || []).map((n) => p.hidden[n]).filter(Boolean);
    this.list.push({ p, colour, cut, ...o });
    this.n += p.n;
    this.t += p.F.length;
  }
  build(look) {
    const { n, t, uv } = this,
      m = {
        P: new Float32Array(n * 3),
        N: new Float32Array(n * 3),
        C: new Float32Array(n * 3),
        AO: new Float32Array(n),
        J: new Uint8Array(n * 4),
        K: new Float32Array(n * 4),
      },
      F = n > 65535 ? new Uint32Array(t) : new Uint16Array(t),
      c = [0, 0, 0],
      own = build(look);
    if (uv) m.UV = new Float32Array(n * 2);
    let v = 0,
      f = 0;
    for (const { p, colour, cut, fix, drop } of this.list) {
      m.P.set(p.P, v * 3);
      m.N.set(p.N, v * 3);
      m.J.set(p.J, v * 4);
      m.K.set(p.K, v * 4);
      const dark = covered(p, cut),
        over = (i) => dark?.[i],
        gone = (i) => over(i) || drop?.(p, i),
        dive = p.bind.kind === 'skin';
      for (let i = 0; i < p.n; i++) {
        const k = v + i;
        // skin that goes on for one more triangle under a sleeve or a hem dives away from it, so that no bend can bring it out
        if (dive && over(i)) for (let q = 0; q < 3; q++) m.P[k * 3 + q] -= m.N[k * 3 + q] * DIVE;
        colour(p.parts[p.A[i]], p.T[i] / 255, p, i, c, m, k);
        m.C[k * 3] = c[0];
        m.C[k * 3 + 1] = c[1];
        m.C[k * 3 + 2] = c[2];
        m.AO[k] = p.AO[i] / 255;
        const long = p.bind.long ? hangs(m.P[k * 3 + 1]) : 0,
          at = long > 0 && boardOf(m.P.subarray(k * 3, k * 3 + 3));
        fix?.(m.P, k * 3, m, k);
        if (p.bind.kind !== 'head') shape(m.P, k * 3, look);
        settle(
          m.P,
          k * 3,
          p.bind.kind === 'head' ? 1 : p.name === 'head' || p.name === 'head~' || p.name.startsWith('nose-') ? 2 : 0,
        );
        if (at) {
          // wide shoulders push the hair lying on them out as well
          const was = [...at];
          shape(at, 0, look);
          for (let q = 0; q < 3; q++) m.P[k * 3 + q] += (at[q] - was[q]) * long;
        }
        own?.warp(m, k, p.bind.kind === 'skin');
      }
      const bad = cut.length || drop ? Uint8Array.from({ length: p.n }, (_, i) => (gone(i) ? 1 : 0)) : null;
      for (let i = 0; i < p.F.length; i += 3) {
        const a = p.F[i],
          b = p.F[i + 1],
          d = p.F[i + 2];
        if (bad && bad[a] && bad[b] && bad[d]) continue;
        F[f++] = v + a;
        F[f++] = v + b;
        F[f++] = v + d;
      }
      v += p.n;
    }
    m.F = F.slice(0, f);
    return m;
  }
}
/** what the hat does to the hair: everything above its band is pressed to the skull, below it the hair eases back out */
const press = (h) =>
  h &&
  ((P, i) => {
    const y = P[i + 1] - h.y - (P[i + 2] - h.z) * (h.tilt || 0),
      k = clamp((y + h.ease) / h.ease) * (h.band ? clamp((h.band - y) / h.ease) : 1);
    if (k <= 0) return;
    const x = P[i] / h.r[0],
      Y = (P[i + 1] - h.y) / h.r[1],
      z = (P[i + 2] - h.z) / h.r[2],
      l = Math.sqrt(x * x + (y > 0 ? Y * Y : 0) + z * z);
    if (l <= 1) return;
    const s = 1 + (1 / l - 1) * k * k * (3 - 2 * k);
    P[i] *= s;
    P[i + 2] = h.z + (P[i + 2] - h.z) * s;
    if (y > 0) P[i + 1] = h.y + (P[i + 1] - h.y) * s;
  });
/** The ends of soft curls are crumpled into each other, and light tore them into flakes: towards the ends they all face outwards, as one shape */
const ends = ({ P, N }, k) => {
  k *= 3;
  const w = clamp((1.44 - P[k + 1]) / 0.07) * clamp((0.05 - P[k + 2]) / 0.05);
  if (w <= 0) return;
  const l = Math.hypot(P[k], P[k + 2]) || 1,
    x = N[k] + (P[k] / l - N[k]) * w,
    y = N[k + 1] * (1 - w),
    z = N[k + 2] + (P[k + 2] / l - N[k + 2]) * w,
    n = Math.hypot(x, y, z) || 1;
  N[k] = x / n;
  N[k + 1] = y / n;
  N[k + 2] = z / n;
  // and a centimetre further out, clear of the collar
  P[k] += (P[k] / l) * 0.012 * w;
  P[k + 2] += (P[k + 2] / l) * 0.012 * w;
};
/** S: what store.open() returned */
export function assemble(S, given) {
  const look = fill(given),
    get = (n) => S.pieces[n],
    part = (n) => (look.light && get(n + '~')) || get(n),
    tone = skinOf(look.skin),
    top = find('top', look.top.id),
    bottom = find('bottom', look.bottom.id),
    shoes = find('shoes', look.shoes.id),
    hat = look.hat && find('hat', look.hat.id),
    hair = find('hair', look.hair.style),
    extra = look.extra.map((e) => ({ ...find('extra', e.id), use: e })).filter((e) => e.pieces);
  const worn = extra.flatMap((e) => e.pieces),
    over = [top.piece, bottom.piece, shoes.piece, ...worn],
    print = look.top.print ?? top.print,
    art = !!(PRINTS[print]?.front && get(top.piece)?.print);
  // ---- skin
  const skin = new Heap(),
    base = rgb(tone.base),
    red = rgb(tone.blush),
    nail = rgb(tone.nail),
    warm = look.face.blush ?? 1,
    paintNail = look.nails && rgb(look.nails),
    beard = look.face.beard,
    // a shaved beard is one flat shape a step darker than the skin
    shadow =
      beard &&
      beard.style !== 'sideburns' &&
      rgb(
        blendHex(tone.base, beard.color || look.hair.color, beard.amount ?? (beard.style === 'shadow' ? 0.16 : 0.34)),
      );
  const flesh = (a, t, p, i, c) => {
    const b = a === 'nail' ? paintNail || nail : shadow && (a === 'jawshade' || a === 'lipshade') ? shadow : base,
      k =
        a === 'nail' && paintNail
          ? 0
          : a === 'ear'
            ? 0.22
            : a === 'earin'
              ? 0.62
              : a === 'side'
                ? 0.17
                : a === 'under'
                  ? 0.42
                  : clamp(t * warm);
    for (let q = 0; q < 3; q++) c[q] = b[q] + (red[q] - b[q]) * k;
  };
  const face = look.face,
    g = figure(face),
    form = (P, i) => mould(P, i, g);
  // under hair that falls over the ears they lie flat
  const flat = HAIR[look.hair.style]?.ear === 'under';
  skin.add(part('head'), flesh, {
    under: over,
    fix: flat
      ? (P, i, m) => {
          if (g.babe) calm(P, m.N, i);
          if (P[i + 2] < 0.03 && P[i + 1] > 1.38 && P[i + 1] < 1.52)
            P[i] = Math.sign(P[i]) * Math.min(Math.abs(P[i]), 0.1);
          form(P, i);
        }
      : (P, i, m) => {
          if (g.babe) calm(P, m.N, i);
          form(P, i);
        },
  });
  skin.add(get('nose-' + face.nose) || get('nose-button'), flesh, { fix: form });
  skin.add(part('body'), flesh, { under: over });
  skin.add(part('hand'), flesh, { under: over });
  // ---- cloth: colours by area, drawings by panel
  const cloth = new Heap(true),
    fabric = fabricOf(look.top.fabric);
  const dress = (item, use) => {
    const col = {};
    for (const k in item.colors) {
      const c = use.colors?.[k] || item.colors[k];
      if (c) col[k] = rgb(c);
    }
    // a long sleeve without stripes is one colour
    if (!col.stripe && col.under) col.stripe = col.under;
    const first = Object.values(col)[0];
    return (a, t, p, i, c, m, k) => {
      const pr = p.print?.[a];
      let q = col[item.areas?.[a] || a] || first;
      m.UV[k * 2] = m.UV[k * 2 + 1] = 0.004;
      if (fabric && (p.name === top.piece || (fabric.skirt && p.name === bottom.piece)) && (!fabric.covers || fabric.covers(item.areas?.[a] || a))) {
        fabricUV(fabric, m.UV, k, p, i, p.name === bottom.piece);
        q = WHITE;
      } else if (fabric?.inner && p.name.endsWith('-in') && a === 'front') {
        fabricUV(fabric, m.UV, k, p, i, false, true);
        q = WHITE;
      } else if (pr) {
        // without a drawing a panel is the cloth it lies on, pocket and strings too
        q = col[a] || (p.name.endsWith('-in') && col.tee) || col.main;
        if (art) {
          const back = a === 'back',
            u = (p.P[i * 3] - pr[0]) / (pr[1] - pr[0]),
            uv = uvOf(back, back ? 1 - u : u, (pr[3] - p.P[i * 3 + 1]) / (pr[3] - pr[2]));
          m.UV[k * 2] = uv[0];
          m.UV[k * 2 + 1] = uv[1];
          q = WHITE;
        }
      }
      // the painted foot of a fold: darker and a step cooler, never grey
      c[0] = q[0] * (1 - t * 0.36);
      c[1] = q[1] * (1 - t * 0.46);
      c[2] = q[2] * (1 - t * 0.28);
    };
  };
  mend(get(top.piece), (P, i) => arm(P[i * 3], P[i * 3 + 1])[0]);
  // the shirt hangs outside the trousers, whichever two were put together
  const apart = ease([top.piece, ...(top.more || [])].map(get).filter(Boolean), get(bottom.piece)),
    off = apart?.top;
  cloth.add(get(bottom.piece), dress(bottom, look.bottom), {
    under: [top.piece],
    fix: cutFabric(fabric?.skirt, apart?.bottom),
    drop: apart?.under,
  });
  cloth.add(get(shoes.piece), dress(shoes, look.shoes), { under: [bottom.piece] });
  const shirt = get(top.piece);
  cloth.add(fabric?.back ? panels(shirt) : shirt, dress(top, look.top), { fix: cutFabric(fabric?.sleeves, off) });
  // a jacket: its collar, its buttons, the shirt in it
  for (const n of top.more || []) cloth.add(get(n), dress(top, look.top), { fix: off });
  if (hat) cloth.add(get(hat.piece), dress(hat, look.hat), { fix: form });
  if (face.glasses) {
    const own = face.glasses,
      item = find('glasses', own.shape);
    cloth.add(get(item.piece), dress(item, { colors: { ...(own.color && { main: own.color }), ...own.colors } }), {
      // thin: metres off the frame on every side, for a wire one
      fix: own.thin ? (P, i, m) => (wire(P, m.N, i, own.thin), form(P, i)) : form,
    });
  }
  for (const e of extra)
    if (!e.hair)
      for (const n of e.pieces) {
        const p = get(n),
          slack = p?.meta?.slack && (top.slack ?? 0);
        // a strap lies closer on a thin shirt than on a thick jacket
        cloth.add(p, dress(e, e.use), {
          under: [top.piece, bottom.piece, shoes.piece],
          fix: p?.bind.kind === 'head' ? form : slack ? (P, i) => (off?.(P, i), tuck(P, i, slack)) : off,
        });
      }
  // ---- hair
  const tress = new Heap(),
    h1 = rgb(look.hair.color),
    h2 = rgb(look.hair.tip || look.hair.color),
    dyed = look.hair.ends && {
      ends: rgb(look.hair.ends),
      endplum: rgb(blendHex(look.hair.ends, look.hair.color, 0.55)),
      endtip: rgb(blendHex(look.hair.ends, '#e6b8ff', 0.3)),
    },
    half = rgb(blendHex(look.hair.color, look.hair.tip || look.hair.color, 0.5)),
    shine = look.hair.color2 ? rgb(look.hair.color2) : h1.map((v, i) => Math.min(1, v * 1.45 + [0.1, 0.035, 0.09][i]));
  // where hair thins out it ends in skin
  const strand = (a, t, p, i, c) => {
    const b =
        a === 'shine' && !(p.name === 'tot' && p.P[i * 3 + 2] < -0.1) // one light strand alone on the back of a head looks like a slit
          ? shine
          : a === 'tie'
            ? rgb(look.hair.tie || '#f2552c')
            : a === 'tip'
              ? h2
              : a === 'mid'
                ? half
                : a === 'root' || a === 'crownroot'
                  ? rgb(look.hair.root || look.hair.color)
                  : (dyed && dyed[a]) || h1,
      k = a === 'tie' ? 0 : t;
    const to = p.meta?.bare ? base : h2;
    for (let q = 0; q < 3; q++) c[q] = b[q] + (to[q] - b[q]) * k;
  };
  const squash = hat && press(get(hat.piece)?.meta?.press);
  // beard and moustache are hair too, in their own colour
  // They lie on the skin of the jaw, so whatever a broad neck does to it is done to them as well: a chin came out through its beard
  const onSkin = (P, i) => (form(P, i), shape(P, i, look)),
    cut = (n, o, p = get(n)) => p && tress.add(p, solid(rgb(o.color || look.hair.color)), { fix: onSkin });
  if (beardOf(beard)) cut(beardOf(beard), beard, beardPiece(S, beardOf(beard)));
  if (face.stache) cut(face.stache.up ? 'stache-up' : 'stache', face.stache);
  if (hair.piece)
    tress.add(get(hair.piece), strand, {
      fix: (P, i, m, k) => {
        if (hair.piece === 'tot') ends(m, k);
        squash?.(P, i);
        form(P, i);
      },
      drop: hat && get(hat.piece)?.meta?.press?.crown !== false && ((p, i) => p.parts[p.A[i]].startsWith('crown')),
    });
  for (const e of extra) if (e.hair) for (const n of e.pieces) tress.add(get(n), strand);
  return {
    boxes: get(top.piece)?.print,
    look,
    skin: skin.build(look),
    cloth: cloth.build(look),
    hair: tress.n ? tress.build(look) : null,
    print: { top, look },
  };
}
const wire = (P, N, i, by) => {
  for (let k = i; k < i + 3; k++) P[k] -= N[k] * by;
};
const WHITE = [1, 1, 1],
  solid = (q) => (a, t, p, i, c) => {
    for (let k = 0; k < 3; k++) c[k] = q[k] * (1 - t * 0.3);
  };
function tuck(P, i, by) {
  const x = P[i],
    z = P[i + 2],
    l = Math.sqrt(x * x + z * z) || 1,
    k = by * clamp((1.4 - P[i + 1]) / 0.08);
  P[i] -= (x / l) * k;
  P[i + 2] -= (z / l) * k;
  P[i + 1] -= by * (1 - clamp((1.4 - P[i + 1]) / 0.08));
}
/** the sculpted piece of a beard, or nothing for one that is only a shade on the skin */
const beardOf = (b) =>
  b && !['stubble', 'shadow'].includes(b.style) ? (b.style === 'goatee' ? 'goatee' : 'beard-' + b.style) : null;
/**
 * The goatee was sculpted as a block with a ledge right under the lip. Here it narrows towards the lip and lies down on the skin there,
 * and is round at the bottom. The other beards are as they were sculpted
 */
const shaped = new WeakMap();
function beardPiece(S, name) {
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
/**
 * How far a beard stands out in front of the face around the mouth: (x, y) -> z, in the shape everybody shares. The mouth is drawn on the
 * skin and opens wider than the gap a beard leaves for it, so face.js asks here how far forward it has to be.
 * One small table for each beard, a little wider and softer than the beard so that no edge of it shows through
 */
const X0 = -0.045,
  Y0 = 1.345,
  STEP = 0.0015,
  NX = 61,
  NY = 51,
  fronts = new WeakMap();
function front(p) {
  let f = fronts.get(p);
  if (f) return f;
  let Z = new Float32Array(NX * NY);
  const { P, F } = p;
  for (let t = 0; t < F.length; t += 3) {
    const [a, b, c] = [F[t] * 3, F[t + 1] * 3, F[t + 2] * 3],
      i = (k) => (P[k] - X0) / STEP,
      j = (k) => (P[k + 1] - Y0) / STEP,
      d = (j(b) - j(c)) * (i(a) - i(c)) + (i(c) - i(b)) * (j(a) - j(c));
    if (Math.abs(d) < 1e-9) continue;
    const lo = (g, n) => Math.max(0, Math.ceil(Math.min(g(a), g(b), g(c), n))),
      hi = (g, n) => Math.min(n - 1, Math.floor(Math.max(g(a), g(b), g(c), 0)));
    for (let y = lo(j, NY); y <= hi(j, NY); y++)
      for (let x = lo(i, NX); x <= hi(i, NX); x++) {
        const u = ((j(b) - j(c)) * (x - i(c)) + (i(c) - i(b)) * (y - j(c))) / d,
          v = ((j(c) - j(a)) * (x - i(c)) + (i(a) - i(c)) * (y - j(c))) / d;
        if (u < -0.01 || v < -0.01 || u + v > 1.01) continue;
        const z = u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2];
        if (z > Z[y * NX + x]) Z[y * NX + x] = z;
      }
  }
  // the highest within two steps
  Z = Z.map((_, k) => {
    let z = 0;
    for (let y = Math.max(0, ((k / NX) | 0) - 2); y <= Math.min(NY - 1, ((k / NX) | 0) + 2); y++)
      for (let x = Math.max(0, (k % NX) - 2); x <= Math.min(NX - 1, (k % NX) + 2); x++) z = Math.max(z, Z[y * NX + x]);
    return z;
  });
  f = (x, y) => {
    const i = Math.round((Math.abs(x) - X0) / STEP),
      j = Math.round((y - Y0) / STEP);
    return i < 0 || j < 0 || i >= NX || j >= NY ? 0 : Math.max(Z[j * NX + i], Z[j * NX + NX - 1 - i]);
  };
  fronts.set(p, f);
  return f;
}
export function makeFace(S, look) {
  const f = look.face,
    g = figure(f),
    t = skinOf(look.skin),
    relief = S.relief.wearing(f.nose);
  const face = new Face(
    relief,
    relief.normal.bind(relief),
    { lash: t.lash, ...f, brow: f.brow || look.hair.color },
    t,
    (p) => mould(p, 0, g),
  );
  const piece = beardOf(f.beard) && beardPiece(S, beardOf(f.beard));
  if (piece) face.over = front(piece);
  return face;
}
