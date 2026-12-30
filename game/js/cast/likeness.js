// From a photo to somebody in our style, the way the cast was made: measure what makes this face theirs, and say it with the pieces we have.
// Plain numbers in, plain numbers out: no page, no three.js, so node can try it. The looking itself is js/rip/maker/see.js.
//
//   measure(seen)      seen: { w, h, px (RGBA or RGB bytes), n (bytes per pixel), mask, lm, bs, pose }     -> what is there, in shares of a face
//   likeness(seen)     -> { recipe, sure }     a recipe for cast/made.js. sure: 0..1 for the parts that are a guess
//
// The rules are those the cast was drawn by (docs of Risky Business: CHARACTERS, eyes): flattering, never a caricature. Four points say what
// an eye is like, the brow is the other half, hair is one big shape and two tones. Skin is drawn lighter and warmer than a photo in bad light
// has it, never darker. Nothing here guesses whether somebody is a man or a woman, or how old they are: hair is hair and a beard is a beard.
import { EYES } from '../body/face.js';
import { CLOTH as CLOTHES } from './mine.js';
import { COATS, FIELDS, OPEN, clean, NONE } from './made.js';
import { judge, ours, pieceOf, young } from './garments.js';
import { ask, askHead } from './garment-ask.js';
import { garb } from './garb.js';
import { askHair } from './hair-ask.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  mix = (a, b, k) => a + (b - a) * k,
  ramp = (a, b, v) => clamp((v - a) / (b - a)),
  hyp = Math.hypot,
  hex = (a) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''), // prettier-ignore
  num = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11,
  mid = (l, k = 0.5) => (l.length ? [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * k))] : 0);
const EYE_RING = [
    [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7],
    [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249],
  ],
  MOUTH_RING = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
export const HAIR = 1,
  BODY = 2,
  FACE = 3,
  CLOTH = 4,
  OTHER = 5;
/** hue 0..1, saturation, lightness: people talk about colours like this */
export function hsl([r, g, b]) {
  (r /= 255), (g /= 255), (b /= 255);
  const M = Math.max(r, g, b),
    m = Math.min(r, g, b),
    l = (M + m) / 2,
    d = M - m;
  if (!d) return [0, 0, l];
  const h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, d / (1 - Math.abs(2 * l - 1)), l];
}
export function rgbOf([h, s, l]) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}
/** the big colours in a heap of pixels: [[r, g, b, share]], the largest first. Always the same answer for the same pixels */
export function colours(list, k = 4) {
  if (!list.length) return [];
  const by = [...list].sort((a, b) => lum(a) - lum(b));
  let c = Array.from({ length: k }, (_, i) => by[Math.floor(((i + 0.5) / k) * by.length)].slice(0, 3));
  let n = [];
  for (let t = 0; t < 12; t++) {
    const s = c.map(() => [0, 0, 0, 0]);
    for (const p of list) {
      let b = 0,
        d = 1e9;
      c.forEach((q, i) => {
        const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
        if (e < d) (d = e), (b = i);
      });
      for (let i = 0; i < 3; i++) s[b][i] += p[i];
      s[b][3]++;
    }
    n = s.map((q) => q[3]);
    c = s.map((q, i) => (q[3] ? q.slice(0, 3).map((v) => v / q[3]) : c[i]));
  }
  // two that nobody could tell apart are one
  const out = [];
  for (const [i, q] of [...c.entries()].sort((a, b) => n[b[0]] - n[a[0]])) {
    const near = out.find((o) => hyp(o[0] - q[0], o[1] - q[1], o[2] - q[2]) < 38);
    if (near) near[3] += n[i] / list.length;
    else if (n[i]) out.push([...q, n[i] / list.length]);
  }
  return out.sort((a, b) => b[3] - a[3]);
}

export function measure(seen) {
  const { w, h, px, mask, lm } = seen,
    n = seen.n || 4,
    P = lm.map(([x, y, z]) => [x * w, y * h, z * w]);
  // ---- the face's own directions, so that a turned or tilted head measures like a straight one
  const sub = (a, b) => a.map((v, i) => v - b[i]),
    dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
    unit = (a) => {
      const l = hyp(...a) || 1;
      return a.map((v) => v / l);
    },
    X = unit(sub(P[454], P[234])),
    down = sub(P[152], P[10]),
    Y = unit(down.map((v, i) => v - X[i] * dot(down, X))),
    C = P[168],
    F = P.map((p) => {
      const d = sub(p, C);
      return [dot(d, X), dot(d, Y)];
    }),
    W = F[454][0] - F[234][0],
    H = F[152][1] - F[10][1],
    gap = (a, b) => hyp(F[a][0] - F[b][0], F[a][1] - F[b][1]) / W,
    wide = (a, b) => Math.abs(F[a][0] - F[b][0]) / W;
  // ---- and in the picture: from shares of a face (0,0 between the eyes, y down) to a pixel. Turned heads: the picture has the near half wide
  const roll = Math.atan2(P[263][1] - P[33][1], P[263][0] - P[33][0]),
    cs = Math.cos(roll),
    sn = Math.sin(roll),
    flat = hyp(P[454][0] - P[234][0], P[454][1] - P[234][1]),
    S = Math.max(W, flat),
    turned = clamp((P[1][0] - P[168][0]) * cs + (P[1][1] - P[168][1]) * sn, -S, S) / S,
    // the middle of the head, not of the face: a head that looks aside has its face at one edge
    M = [(P[234][0] + P[454][0]) / 2, (P[234][1] + P[454][1]) / 2],
    at = (x, y) => [M[0] + (x * cs - y * sn) * S, M[1] + (x * sn + y * cs) * S],
    pix = (x, y) => {
      const i = Math.round(x),
        j = Math.round(y);
      if (i < 0 || j < 0 || i >= w || j >= h) return -1;
      return j * w + i;
    },
    col = (i) => [px[i * n], px[i * n + 1], px[i * n + 2]],
    // everything above, beside and below, once, on a grid of 1/60 of a face
    G = [],
    A = 60,
    Y0 = -1.5,
    Y1 = 3.6;
  for (let y = Y0; y < Y1; y += 1 / A) {
    const row = [];
    for (let x = -1.8; x <= 1.8; x += 1 / A) {
      const i = pix(...at(x, y));
      row.push(i < 0 ? -1 : mask[i]);
    }
    G.push(row);
  }
  const rowAt = (y) => G[clamp(Math.round((y - Y0) * A), 0, G.length - 1)],
    cell = (x, y) => rowAt(y)[clamp(Math.round((x + 1.8) * A), 0, 216)],
    share = (x0, x1, y0, y1, k) => {
      let a = 0,
        t = 0;
      for (let y = y0; y <= y1; y += 1 / A)
        for (let x = x0; x <= x1; x += 1 / A) {
          const v = cell(x, y);
          if (v < 0) continue;
          t++;
          if (v === k) a++;
        }
      return t ? a / t : 0;
    },
    inFrame = (x0, x1, y) => {
      let a = 0,
        t = 0;
      for (let x = x0; x <= x1; x += 1 / A, t++) if (cell(x, y) >= 0) a++;
      return a / t;
    };
  // where things are on that grid
  const own = (k) => {
      const d = [P[k][0] - M[0], P[k][1] - M[1]];
      return [(d[0] * cs + d[1] * sn) / S, (-d[0] * sn + d[1] * cs) / S];
    },
    chin = own(152)[1],
    top = own(10)[1],
    brow = (own(105)[1] + own(334)[1]) / 2,
    eye = (own(159)[1] + own(386)[1]) / 2,
    nose = own(2),
    lip = own(0);
  // ---- skin: the lit half of cheeks, forehead and nose. A photo has shadows, a drawing has its own
  const skinAt = [];
  for (const k of [50, 280, 205, 425, 151, 9, 5, 117, 346, 101, 330, 108, 337])
    for (let a = -3; a <= 3; a++)
      for (let b = -3; b <= 3; b++) {
        const i = pix(P[k][0] + (a * S) / 110, P[k][1] + (b * S) / 110);
        if (i >= 0 && mask[i] === FACE) skinAt.push(col(i));
      }
  skinAt.sort((a, b) => lum(a) - lum(b));
  const lit = skinAt.slice(Math.floor(skinAt.length * 0.5), Math.floor(skinAt.length * 0.9)),
    skin = [0, 1, 2].map((i) => mid(lit.map((c) => c[i]))),
    all = [0, 1, 2].map((i) => mid(skinAt.map((c) => c[i])));
  // ---- how bright is white in this light: teeth in a smile, or else the whites of the eyes and the brightest of the picture
  const inside = (ring) => {
      const p = ring.map((k) => P[k]),
        l = [],
        ys = p.map((q) => q[1]),
        xs = p.map((q) => q[0]);
      for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++)
        for (let x = Math.ceil(Math.min(...xs)); x < Math.max(...xs); x++) {
          let c = false;
          for (let i = 0, j = p.length - 1; i < p.length; j = i++)
            if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
          const i = c ? pix(x, y) : -1;
          if (i >= 0) l.push(col(i));
        }
      return l.sort((a, b) => lum(a) - lum(b));
    },
    mean = (l, a, b) => {
      const q = l.slice(Math.floor(l.length * a), Math.max(Math.floor(l.length * b), Math.floor(l.length * a) + 1));
      return [0, 1, 2].map((i) => q.reduce((t, c) => t + c[i], 0) / (q.length || 1));
    },
    whites = mean(EYE_RING.flatMap(inside).sort((a, b) => lum(a) - lum(b)), 0.8, 0.95),
    teeth = mean(inside(MOUTH_RING), 0.7, 0.92),
    any = [];
  for (let i = 0; i < w * h; i += 7) any.push(col(i));
  any.sort((a, b) => lum(a) - lum(b));
  const scene = mean(any, 0.97, 0.995),
    // the coloured ring of the eye: neither the dark middle nor the glint
    irisPx = lm.length > 477 ? [[468, 469, 471], [473, 474, 476]].flatMap(([c, a, b]) => {
      const r = hyp(P[a][0] - P[b][0], P[a][1] - P[b][1]) / 2,
        l = [];
      for (let y = -r * 0.2; y <= r * 0.8; y++) for (let x = -r; x <= r; x++) {
        const d = hyp(x, y) / r,
          i = d > 0.5 && d < 0.85 ? pix(P[c][0] + x, P[c][1] + y) : -1;
        if (i >= 0) l.push(col(i));
      }
      return l;
    }) : [];
  irisPx.sort((a, b) => lum(a) - lum(b));
  // ---- hair
  const hairPx = { top: [], low: [], all: [] };
  let low = -9,
    rows = 0;
  for (let y = Y0; y < Y1; y += 1 / A) {
    let c = 0;
    for (let x = -1.05; x <= 1.05; x += 1 / A)
      if (cell(x, y) === HAIR) {
        c++;
        const i = pix(...at(x, y));
        if (i >= 0) {
          const q = col(i);
          hairPx.all.push(q);
          if (y < brow) hairPx.top.push(q);
          else if (y > chin - 0.1) hairPx.low.push(q);
        }
      }
    // a few loose strands are not the length of a haircut
    if (c > A * 0.12) (low = y), rows++;
  }
  let crown = brow;
  for (let y = brow; y > Y0; y -= 1 / A) {
    let c = 0;
    for (let x = -0.35; x <= 0.35; x += 1 / A) if (cell(x, y) === HAIR) c++;
    if (c > A * 0.12) crown = y;
  }
  const cut = low > Y0 && inFrame(-0.8, 0.8, low + 0.08) < 0.6, // it goes on where the picture ends
    side = (y) => {
      const l = rowAt(y);
      let a = 0,
        b = 0;
      for (let x = 0; x <= 216; x++) {
        const q = x / A - 1.8;
        if (l[x] === HAIR) q < 0 ? (a = Math.max(a, -q)) : (b = Math.max(b, q));
      }
      return [a, b];
    },
    ear = eye + 0.16,
    hairEar = [share(-0.75, -0.42, ear - 0.04, ear + 0.16, HAIR), share(0.42, 0.75, ear - 0.04, ear + 0.16, HAIR)],
    hat = share(-0.32, 0.32, top - 0.3, top - 0.04, OTHER) + share(-0.32, 0.32, top - 0.3, top - 0.04, CLOTH),
    onTop = [],
    // cloth on both sides of the face, up to the eyes: a hood
    hood = Math.min(...[-0.7, 0.56].map((x) => share(x, x + 0.14, eye, lip, CLOTH) + share(x, x + 0.14, eye, lip, OTHER)));
  // and what colour it is: white hair is easily taken for something else
  if (hat > 0.4)
    for (let y = top - 0.26; y < top - 0.04; y += 1 / 40)
      for (let x = -0.3; x <= 0.3; x += 1 / 40) {
        const i = [OTHER, CLOTH].includes(cell(x, y)) ? pix(...at(x, y)) : -1;
        if (i >= 0) onTop.push(col(i));
      }
  // how wide all of them is in cloth, just under the shoulders
  let across = 0;
  for (let y = chin + 0.6; y < chin + 1.1; y += 0.1) {
    let n = 0;
    for (let x = -2.2; x <= 2.2; x += 0.04) if (cell(x, y) === CLOTH) n += 0.04;
    across = Math.max(across, n);
  }

  const hatPx = [];
  if (hat > 0.5)
    for (let y = top - 0.28; y < top; y += 1 / 40)
      for (let x = -0.4; x < 0.4; x += 1 / 40) {
        const i = pix(...at(x, y));
        if (i >= 0 && (mask[i] === OTHER || mask[i] === CLOTH)) hatPx.push(col(i));
      }
  // waves: how often the direction of the strands changes. Straight hair is all one way
  let coh = 0,
    cn = 0;
  const g = (i, o) => (i < o || i + o >= w * h ? 0 : lum(col(i + o)) - lum(col(i - o))),
    step = Math.max(1, Math.round(S / 90));
  for (let y = Y0; y < Math.min(Y1, chin + 1); y += 0.12)
    for (let x = -0.95; x <= 0.95; x += 0.12) {
      let xx = 0,
        yy = 0,
        xy = 0,
        c = 0;
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const i = pix(...at(x + a * 0.013, y + b * 0.013));
          if (i < 0 || mask[i] !== HAIR) continue;
          const gx = g(i, step),
            gy = g(i, step * w);
          xx += gx * gx;
          yy += gy * gy;
          xy += gx * gy;
          c++;
        }
      if (c < 60 || xx + yy < c * 18) continue;
      coh += Math.sqrt((xx - yy) ** 2 + 4 * xy * xy) / (xx + yy);
      cn++;
    }
  // ---- glasses: skin round the eyes is smooth, a frame is a hard line under both of them and one across the nose
  const line = (x, y0, y1) => {
      // the hardest step from light to dark on the way down
      let m = 0;
      const v = [];
      for (let y = y0; y <= y1; y += 1 / 160) {
        const i = pix(...at(x, y));
        v.push(i < 0 ? 0 : lum(col(i)));
      }
      const k = 3;
      for (let i = k; i + k < v.length; i++) m = Math.max(m, Math.min(v[i - k], v[i + k]) - v[i], (Math.max(v[i - k], v[i + k]) - v[i]) * 0.55);
      return m;
    },
    under = [145, 374].map((k) => {
      const [x, y] = own(k),
        e = 0.03;
      return mid([-2, -1, 0, 1, 2].map((q) => line(x + q * e, y + 0.045, y + 0.2)), 0.6);
    }),
    bridge = [-0.02, 0, 0.02].map((q) => line(own(168)[0] + q, own(168)[1] - 0.05, own(168)[1] + 0.12)),
    calm = [205, 425].map((k) => line(own(k)[0], own(k)[1] - 0.05, own(k)[1] + 0.06));
  // ---- beard: how much darker (or how much less like skin) lip, chin and jaw are than the cheeks beside them
  const patch = (k, r, dx = 0, dy = 0) => {
      const l = [],
        [x, y] = own(k);
      for (let a = -r; a <= r; a += 0.01)
        for (let b = -r; b <= r; b += 0.01) {
          const i = pix(...at(x + dx + a, y + dy + b));
          if (i >= 0 && (mask[i] === FACE || mask[i] === HAIR)) l.push(col(i));
        }
      return l.length > 6 ? [0, 1, 2].map((i) => mid(l.map((c) => c[i]))) : null;
    },
    cheek = [patch(50, 0.04), patch(280, 0.04)],
    // each side against its own cheek, so that a shadow on one side is no beard
    diff = (p, side) => {
      const c = side < 0 ? cheek[0] : side > 0 ? cheek[1] : cheek[0] && cheek[1] && cheek[0].map((v, i) => (v + cheek[1][i]) / 2);
      if (!p || !c) return 0;
      const s = (q) => (Math.max(...q) - Math.min(...q)) / (Math.max(...q) + 1);
      return { dark: (lum(c) - lum(p)) / (lum(c) + 1), grey: s(c) - s(p), col: p };
    },
    beard = {
      lip: diff(patch(164, 0.022), 0),
      chin: diff(patch(199, 0.035), 0),
      jawL: diff(patch(214, 0.035), -1),
      jawR: diff(patch(434, 0.035), 1),
    },
    hairOnJaw = share(-0.24, 0.24, lip[1] + 0.12, chin - 0.02, HAIR);
  // ---- brows: a landmark knows where they are, only the picture knows how heavy
  const heavy = [
      [70, 63, 105, 66, 107],
      [300, 293, 334, 296, 336],
    ].map((l) =>
      mid(
        l.slice(1, 4).map((k) => {
          const [x, y] = own(k);
          let a = 0;
          const base = lum(all);
          for (let q = -0.05; q <= 0.075; q += 0.005) {
            const i = pix(...at(x, y + q));
            if (i >= 0 && mask[i] !== HAIR) a += clamp((base * 0.86 - lum(col(i))) / (base * 0.45)) * 0.005;
          }
          return a;
        }),
      ),
    ),
    browPx = [];
  for (const k of [105, 66, 334, 296, 52, 282]) {
    const i = pix(...P[k]);
    if (i >= 0) browPx.push(col(i));
  }
  browPx.sort((a, b) => lum(a) - lum(b));
  // ---- the eye by its four points: corners, the highest of the upper lid, the lowest of the lower. In its own direction, the outer corner on the right
  const lids = [
      { out: 33, inn: 133, up: [246, 161, 160, 159, 158, 157, 173], lo: [7, 163, 144, 145, 153, 154, 155], s: -1 },
      { out: 263, inn: 362, up: [466, 388, 387, 386, 385, 384, 398], lo: [249, 390, 373, 374, 380, 381, 382], s: 1 },
    ].map((e) => {
      const o = F[e.out],
        i = F[e.inn],
        len = hyp(o[0] - i[0], o[1] - i[1]),
        turn = Math.atan2(i[1] - o[1], Math.abs(o[0] - i[0])),
        off = (k) => {
          const d = [(F[k][0] - i[0]) * e.s, F[k][1] - i[1]],
            u = [(o[0] - i[0]) * e.s, o[1] - i[1]];
          return [(d[0] * u[0] + d[1] * u[1]) / len / len, (-d[1] * u[0] + d[0] * u[1]) / len / len];
        },
        up = e.up.map(off),
        lo = e.lo.map(off),
        hi = up.reduce((a, b) => (b[1] > a[1] ? b : a));
      return { len: len / W, turn, open: hi[1] - Math.min(...lo.map((q) => q[1])), peak: hi[0] * 2 - 1 };
    }),
    both = (k) => (lids[0][k] + lids[1][k]) / 2,
    brows = [
      { l: [55, 65, 52, 53, 46], s: -1, eye: 159 },
      { l: [285, 295, 282, 283, 276], s: 1, eye: 386 },
    ].map(({ l, s, eye }) => {
      const p = l.map((k) => F[k]),
        a = p[0],
        b = p[4],
        len = hyp(a[0] - b[0], a[1] - b[1]),
        bow = p.map((q) => {
          const t = (q[0] - a[0]) / (b[0] - a[0]);
          return [t, (a[1] + (b[1] - a[1]) * t - q[1]) / len];
        }),
        hi = bow.reduce((m, q) => (q[1] > m[1] ? q : m));
      return { len: len / W, tilt: Math.atan2(a[1] - b[1], (b[0] - a[0]) * s), bend: hi[1], peak: hi[0] * 2 - 1, up: (F[eye][1] - (p[1][1] + p[2][1] + p[3][1]) / 3) / W };
    }),
    pair = (k) => (brows[0][k] + brows[1][k]) / 2;
  // ---- clothes: only what is under this face, not the neighbour's shirt
  const cloth = { mid: [], side: [], edge: [], leg: [], vee: [], hip: [], shank: [], flank: [] };
  // right under the chin: where a suit shows the shirt in it
  for (let y = chin + 0.15; y < chin + 0.8; y += 1 / 40)
    for (let x = -0.17; x <= 0.17; x += 1 / 40) {
      const i = cell(x, y) === CLOTH ? pix(...at(x, y)) : -1;
      if (i >= 0) cloth.vee.push(col(i));
    }
  // a tie: a light shirt, something else as wide as a tie, the shirt again, row under row
  const tie = { rows: 0, of: 0, col: [], sides: [] };
  for (let y = chin + 0.2; y < chin + 1.1; y += 1 / 40) {
    const row = [];
    for (let x = -0.4; x <= 0.4; x += 1 / 40) {
      const i = cell(x, y) === CLOTH ? pix(...at(x, y)) : -1;
      row.push(i < 0 ? null : col(i));
    }
    const top = row.reduce((a, c) => (c && lum(c) > lum(a) ? c : a), [0, 0, 0]);
    if (lum(top) < 110) continue;
    tie.of++;
    const white = row.map((c) => !!c && hyp(...c.map((v, q) => v - top[q])) < 62);
    let best = null;
    for (let a = 1; a < row.length; a++)
      if (white[a - 1] && !white[a]) {
        let b = a;
        while (b < row.length && row[b] && !white[b]) b++;
        if (white[b] && b - a > 1 && b - a < 13 && (!best || Math.abs(a + b - 32) < Math.abs(best[0] + best[1] - 32))) best = [a, b];
      }
    if (!best || Math.abs((best[0] + best[1]) / 2 - 16) > 7) continue;
    // beyond the shirt comes the jacket, on both sides
    let [l, r] = [best[0] - 1, best[1]];
    while (white[l]) l--;
    while (white[r]) r++;
    if (l < 0 || r >= row.length) continue;
    tie.rows++;
    tie.col.push(row[(best[0] + best[1]) >> 1]);
    tie.sides.push(top);
  }
  cloth.tie = tie;
  for (let y = chin + 0.15; y < Math.min(Y1, chin + 1.9); y += 1 / 30)
    for (let x = -1.15; x <= 1.15; x += 1 / 30)
      if (cell(x, y) === CLOTH) {
        const i = pix(...at(x, y));
        if (i >= 0 && Math.abs(x) > 0.75) cloth.edge.push(col(i));
        if (i >= 0) (Math.abs(x) < 0.2 ? cloth.mid : Math.abs(x) > 0.42 ? cloth.side : []).push(col(i));
      }
  // a pattern: neighbours that differ again and again
  let busy = 0,
    bn = 0;
  const part = { mid: [0, 0], side: [0, 0], edge: [0, 0] };
  /** how often the brightness turns, per face width: along x or along y */
  const turns = (dx, dy, x0 = -0.75, x1 = 0.75) => {
    let n = 0,
      len = 0;
    for (let a = 0; a < 40; a++) {
      let last = null,
        dir = 0;
      for (let b = 0; b < 60; b++) {
        const x = dx ? x0 + ((x1 - x0) * b) / 60 : x0 + ((x1 - x0) * a) / 40,
          y = dy ? chin + 0.3 + b / 40 : chin + 0.3 + a / 28,
          i = y < Y1 ? pix(...at(x, y)) : -1;
        if (i < 0 || mask[i] !== CLOTH) {
          last = null;
          continue;
        }
        const v = lum(col(i));
        if (last === null) (last = v), (dir = 0);
        else if (Math.abs(v - last) > 22) {
          const d = Math.sign(v - last);
          if (d !== dir) n++, (dir = d);
          last = v;
        } else if (Math.sign(v - last) === dir) last = v;
        len += dx ? (x1 - x0) / 60 : 1 / 40;
      }
    }
    return len > 4 ? n / len : 0;
  };
  for (let y = chin + 0.35; y < chin + 1.6; y += 1 / 40) {
    let was = null;
    for (let x = -1.1; x <= 1.1; x += 1 / 40) {
      const i = pix(...at(x, y)),
        v = i >= 0 && mask[i] === CLOTH ? lum(col(i)) : null;
      if (v !== null && was !== null) {
        const d = Math.abs(v - was) > 26 ? 1 : 0,
          q = Math.abs(x) < 0.2 ? part.mid : Math.abs(x) > 0.75 ? part.edge : Math.abs(x) > 0.42 ? part.side : [];
        if (Math.abs(x) < 0.8) bn++, (busy += d);
        q[0]++, (q[1] += d);
      }
      was = v;
    }
  }
  const po = seen.pose,
    /** how much of an arm is bare, between two joints. -1: not in the picture */
    bare = (l) => {
      let skin = 0,
        all = 0;
      for (const [a, b] of l)
        if (po?.[a]?.[2] > 0.6 && po[b]?.[2] > 0.6)
          for (let k = 0.25; k < 0.9; k += 0.03) {
            const i = pix(mix(po[a][0], po[b][0], k) * w, mix(po[a][1], po[b][1], k) * h);
            if (i >= 0 && (mask[i] === CLOTH || mask[i] === BODY)) all++, mask[i] === BODY && skin++;
          }
      return all > 7 ? skin / all : -1;
    };
  // the sleeves: whatever is worn on top has that colour
  cloth.arm = [];
  for (const [a, b] of [
    [11, 13],
    [12, 14],
  ])
    // prettier-ignore
    if (po?.[a]?.[2] > 0.6 && po[b]?.[2] > 0.15)
      for (let k = 0.1; k < 0.9; k += 0.04) {
        const i = pix(mix(po[a][0], po[b][0], k) * w, mix(po[a][1], po[b][1], k) * h);
        if (i >= 0 && mask[i] === CLOTH) cloth.arm.push(col(i));
      }
  // legs and shoes, when the picture goes that far. They may be in a wider picture than the face
  const L = seen.low || seen,
    lp = L.pose,
    // knees may be just outside: most of the thigh is still in the picture
    knee = (k) => k === 25 || k === 26,
    there = (...l) => l.every((k) => lp?.[k]?.[2] > (knee(k) ? 0.35 : 0.6) && lp[k][1] < (knee(k) ? 1.06 : 0.985)),
    spot = (x, y) => {
      const i = Math.round(y) * L.w + Math.round(x);
      return x >= 0 && y >= 0 && x < L.w && y < L.h ? i : -1;
    },
    paint = (i) => [L.px[L.n * i], L.px[L.n * i + 1], L.px[L.n * i + 2]],
    wide1 = there(23, 24) ? Math.max(6, hyp((lp[23][0] - lp[24][0]) * L.w, (lp[23][1] - lp[24][1]) * L.h)) : S * 0.8,
    part1 = [],
    shirt = colours([...cloth.mid, ...cloth.side], 3).filter((c) => c[3] > 0.15),
    leg = { thigh: [0, 0], shin: [0, 0] };
  cloth.shoe = [];
  if (there(23, 25) || there(24, 26))
    for (const [a, b, q] of [[23, 25, 'thigh'], [24, 26, 'thigh'], [25, 27, 'shin'], [26, 28, 'shin']]) // prettier-ignore
      if (there(a, b))
        for (let k = q === 'thigh' ? 0.3 : 0.15; k < 0.9; k += 0.04)
          for (let d = -2; d <= 2; d++) {
            const i = spot(mix(lp[a][0], lp[b][0], k) * L.w + d * wide1 * 0.05, mix(lp[a][1], lp[b][1], k) * L.h);
            if (i < 0) continue;
            if (L.mask[i] === CLOTH) leg[q][1]++, cloth.leg.push(paint(i)), (q === 'shin' ? cloth.shank : k > 0.4 && k < 0.75 ? cloth.hip : []).push(paint(i));
            else if (L.mask[i] === BODY) leg[q][0]++;
          }
  // beside the thighs, further out than any trousers: only a long coat is there, open or not
  for (const [a, b, c] of [[23, 25, 24], [24, 26, 23]]) // prettier-ignore
    if (there(a, b, c)) {
      const s = Math.sign(lp[a][0] - lp[c][0]);
      for (let k = 0.42; k < 0.75; k += 0.03)
        for (const d of [0.42, 0.55]) {
          const i = spot(mix(lp[a][0], lp[b][0], k) * L.w + s * d * wide1, mix(lp[a][1], lp[b][1], k) * L.h);
          cloth.flank.push(i >= 0 && L.mask[i] === CLOTH ? paint(i) : null);
        }
    }
  // the picture ends above the knees: whatever is to be seen below the hips, straight on from the body
  if (!(there(23, 25) || there(24, 26)) && lp)
    for (const [s, a, b] of [
      [11, 23, 25],
      [12, 24, 26],
    ]) {
      // prettier-ignore
      if (!(lp[s]?.[2] > 0.6 && lp[a]?.[2] > 0.6 && lp[a][1] < 0.98)) continue;
      const from = [lp[a][0] * L.w, lp[a][1] * L.h],
        body = hyp(from[0] - lp[s][0] * L.w, from[1] - lp[s][1] * L.h),
        // sitting people have their knees anywhere, and they are still expected about right
        seen = lp[b]?.[2] > 0.2,
        to = seen ? [lp[b][0] * L.w, lp[b][1] * L.h] : [from[0], from[1] + body * 0.85],
        far = hyp(to[0] - from[0], to[1] - from[1]) || 1;
      const under = Math.min(0.5, (body * 0.3) / far);
      for (let k = 0.06; k < 1; k += 0.03)
        for (let d = -2; d <= 2; d++) {
          const i = spot(mix(from[0], to[0], k) + d * wide1 * 0.05, mix(from[1], to[1], k));
          if (i < 0) continue;
          // the end of a shirt has its colours: only another one is certain to be trousers
          if (L.mask[i] === CLOTH && shirt.every((c) => hyp(...paint(i).map((v, q) => v - c[q])) > (k > under ? 42 : 60)))
            part1.push(paint(i));
          else if (L.mask[i] === BODY && k > under) leg.thigh[0]++;
        }
    }
  if (part1.length > 14)
    (cloth.leg.push(...part1),
      (leg.thigh = [leg.thigh[0] > part1.length ? leg.thigh[0] : 0, part1.length]),
      (cloth.partly = true));
  else if (!cloth.leg.length && part1.length) leg.thigh = [0, 0];
  // how much of it has the colours of the shirt: then it is the end of the shirt, or a dress. 0..1, -1 nothing to see
  const all1 = colours([...cloth.mid, ...cloth.side], 5).filter((c) => c[3] > 0.05),
    other = cloth.leg.filter((v) => all1.every((c) => hyp(...v.map((q, i) => q - c[i])) > 45));
  cloth.same = cloth.leg.length ? 1 - other.length / cloth.leg.length : -1;
  cloth.other = other;
  // how much of the legs is in the picture, in lengths of the body from shoulder to hip. Little, when nobody can tell where the knees are
  cloth.below = Math.max(
    0,
    ...[[11, 23, 25], [12, 24, 26]].map(([a, b, c]) => (lp?.[a]?.[2] > 0.6 && lp[b]?.[2] > 0.6 && lp[c]?.[2] > 0.42 ? ((1 - lp[b][1]) * L.h) / hyp((lp[a][0] - lp[b][0]) * L.w, (lp[a][1] - lp[b][1]) * L.h) : 0)), // prettier-ignore
  );
  // shorts so short that there is none of them on the thigh: their colour is just below the hips
  if (!cloth.leg.length && leg.thigh[0] > 12)
    for (const [a, b] of [[23, 25], [24, 26]]) // prettier-ignore
      if (there(a, b))
        for (let k = 0.06; k < 0.3; k += 0.02)
          for (let d = -2; d <= 2; d++) {
            const i = spot(mix(lp[a][0], lp[b][0], k) * L.w + d * wide1 * 0.05, mix(lp[a][1], lp[b][1], k) * L.h);
            if (i >= 0 && L.mask[i] === CLOTH) cloth.leg.push(paint(i));
          }
  cloth.sole = [];
  let toes = 0;
  for (const [a, b] of [[29, 31], [30, 32]]) // prettier-ignore
    if (there(a, b, a - 2)) {
      const worn = (i) => i >= 0 && (L.mask[i] === CLOTH || L.mask[i] === OTHER);
      // the last bit of it above the ground, where the shoe is seen from the side
      if (Math.abs(lp[a][0] - lp[b][0]) * L.w > wide1 * 0.35)
        for (let k = 0.2; k <= 0.9; k += 0.05) {
          const x = mix(lp[a][0], lp[b][0], k) * L.w,
            y = mix(lp[a][1], lp[b][1], k) * L.h;
          let end = -1;
          for (let d = -0.1; d < 0.3; d += 0.02) if (worn(spot(x, y + d * wide1))) end = d;
          for (const up of [0.03, 0.05]) if (end > -0.1 && end < 0.26 && worn(spot(x, y + (end - up) * wide1))) cloth.sole.push(paint(spot(x, y + (end - up) * wide1)));
        }
      for (let k = 0.1; k <= 1; k += 0.06)
        for (let d = -3; d <= 1; d++) {
          const i = spot(mix(lp[a][0], lp[b][0], k) * L.w, mix(lp[a][1], lp[b][1], k) * L.h + d * wide1 * 0.05);
          if (worn(i)) cloth.shoe.push(paint(i));
          else if (i >= 0 && L.mask[i] === BODY) toes++;
        }
    }
  cloth.toes = cloth.shoe.length + toes > 20 ? toes / (cloth.shoe.length + toes) : -1;
  // the outline of the hair around the face: how much of each square is hair, -1 outside the picture. The chin is always as far below the eyes
  const outline = [];
  for (let j = 0; j < 29; j++)
    for (let i = 0; i < 19; i++) {
      let c = 0,
        k = 0;
      for (const a of [0.17, 0.5, 0.83])
        for (const b of [0.17, 0.5, 0.83]) {
          const q = pix(...at(-0.95 + (i + a) / 10, eye + ((-1.15 + (j + b) / 10) * (chin - eye)) / 0.64));
          if (q >= 0) k++, (c += mask[q] === HAIR);
        }
      outline.push(k > 4 ? c / k : -1);
    }
  const skinny = ([s, c]) => (s + c > 12 ? s / (s + c) : -1);
  const [sideL, sideR] = side(ear);
  return {
    size: S,
    turned,
    face: {
      long: H / W,
      jaw: wide(172, 397),
      chin: wide(149, 378),
      low: wide(132, 361),
      fore: wide(54, 284),
    },
    eyes: { len: both('len'), turn: both('turn'), open: both('open'), peak: both('peak'), gap: wide(133, 362) },
    brows: { len: pair('len'), tilt: pair('tilt'), bend: pair('bend'), peak: pair('peak'), up: pair('up'), heavy: (heavy[0] + heavy[1]) / 2, col: browPx[1] || [60, 40, 35] },
    nose: { wide: wide(129, 358), long: (F[2][1] - F[168][1]) / W },
    mouth: { wide: wide(61, 291), up: gap(0, 13), low: gap(14, 17), open: gap(13, 14) },
    smile: ((seen.bs?.mouthSmileLeft || 0) + (seen.bs?.mouthSmileRight || 0)) / 2,
    skin,
    white: { teeth, whites, scene, skin: mean(skinAt, 0.5, 0.9) },
    iris: mean(irisPx, 0.3, 0.75),
    // where the eyes sit between hairline and chin, and how wide the shoulders are in faces: both say how grown up somebody is
    low: (eye - top) / (chin - top),
    broad: po?.[11]?.[2] > 0.7 && po[12]?.[2] > 0.7 ? hyp((po[11][0] - po[12][0]) * w, (po[11][1] - po[12][1]) * h) / S : 0,
    hair: {
      outline,
      n: hairPx.all.length / A / A,
      low: low - chin, // 0: ends at the chin
      cut,
      high: top - crown, // over the forehead
      side: (sideL + sideR) / 2,
      ear: hairEar,
      over: share(-0.3, 0.3, brow - 0.13, brow - 0.03, HAIR), // over the forehead, down to the brows
      fore: share(-0.3, 0.3, top, brow - 0.03, HAIR),
      back: share(-1, 1, chin + 0.05, chin + 0.5, HAIR),
      straight: cn ? coh / cn : 0.6,
      top: hairPx.top,
      lower: hairPx.low,
      all: hairPx.all,
    },
    hat,
    onTop,
    across,
    hatPx,
    glasses: { under, bridge: mid(bridge), calm: mid(calm) },
    beard: { ...beard, hair: hairOnJaw },
    cloth: { ...cloth, hood, busy: bn ? busy / bn : 0, busyMid: part.mid[1] / (part.mid[0] || 1), busySide: part.side[1] / (part.side[0] || 1), busyEdge: part.edge[0] > 60 ? part.edge[1] / part.edge[0] : -1, across: turns(1, 0), down: turns(0, 1), upper: bare([[11, 13], [12, 14]]), fore: bare([[13, 15], [14, 16]]), thigh: skinny(leg.thigh), shin: skinny(leg.shin) },
    at: { chin, top, brow, eye, nose, lip },
  };
}

// ---------- and in our words ----------
const lin = (pairs, v) => {
    // between the two nearest of a list [[value, thing]], the values going down
    if (v >= pairs[0][0]) return pairs[0][1];
    for (let i = 1; i < pairs.length; i++)
      if (v >= pairs[i][0]) {
        const k = (v - pairs[i][0]) / (pairs[i - 1][0] - pairs[i][0]);
        return hex(num(pairs[i][1]).map((c, j) => mix(c, num(pairs[i - 1][1])[j], k)));
      }
    return pairs[pairs.length - 1][1];
  },
  far = (a, b) => hyp(...num(a).map((v, i) => v - num(b)[i])),
  blend = (a, b, k) => hex(num(a).map((v, i) => mix(v, num(b)[i], k)));
/** skin by how bright it is beside something white in the same light. The two ends are the lightest and the deepest we have */
const TONES = [[1.12, '#fbceb2'], [0.96, '#f9c6a6'], [0.92, '#f3bb96'], [0.88, '#d3a37f'], [0.79, '#bd8a66'], [0.67, '#98664a'], [0.54, '#74472f'], [0.42, '#553024']]; // prettier-ignore
const HUES = { light: 1.02, tan: 0.87, brown: 0.74, dark: 0.53 };
/** the haircut of ours that is most like theirs. Without the trained eye: by how much hair there is, and where */
function cutOf(H, head, hatted, look, young) {
  const { outline, ...hair } = H;
  if (!head)
    return H.n < 0.05 && !hatted ? 'none' : H.back > 0.26 ? (H.straight < 0.5 ? 'loose' : 'sleek') : H.back > 0.1 ? 'midsleek' : H.n < 0.35 ? 'buzz' : H.over > 0.45 ? 'fringe' : H.straight < 0.3 ? 'mop' : 'sidepart';
  // a bare head, or a baby's
  if (!hatted && ((H.n < 0.1 && head.hair.bald > 0.4) || (H.n < 0.12 && head.hair.short + head.hair.middle < 0.3))) return 'none';
  // nobody is given plaits by a guess
  return askHair({ outline, hair, head, look, young: young?.[0] || 0, hatted }).find(([k]) => k !== 'plaits' && !(k === 'none' && (hatted || head.hair.bald < 0.3)))[0];
}
/** the player is asked which top it is, unless the first one is ahead by this much: then it was right 15 times out of 17 */
const DOUBT = 4;
/** what looks nearly the same on a small person */
const ALIKE = [['tshirt', 'layered', 'tiedye', 'jersey'], ['hoodie', 'ziphoodie'], ['sweatshirt', 'sweater'], ['bomber', 'track', 'varsity']];
export function likeness(seen) {
  const m = measure(seen),
    o = {},
    sure = {};
  // ---- colours, in ordinary daylight
  const W = m.white,
    sk = lum(W.skin),
    smiled = m.smile > 0.3 && m.mouth.open > 0.05 && lum(W.teeth) > sk * 0.7 && W.teeth[2] / W.teeth[0] > (W.skin[2] / W.skin[0]) * 0.98,
    beside = (sk / lum(W.scene)) * 1.3, // the brightest of the picture is white, more or less
    // the whites of small or shaded eyes are darker than they should be: they never count for much more than the picture around them
    lit = smiled ? sk / lum(W.teeth) : Math.max(beside, Math.min(beside + 0.25, (sk / lum(W.whites)) * 0.65)),
    // how dark somebody is and how dark it is around them look the same in numbers. The trained eye can tell: it says about where, the light only how much within that
    head = askHead(seen.worn),
    about = head && Object.entries(head.skin).reduce((v, [k, p]) => v + p * HUES[k], 0),
    bright = head ? clamp(lit, about - 0.06, about + 0.06) : lit;
  o.skin = lin(TONES, bright);
  sure.skin = smiled ? 0.9 : 0.6;
  sure.bright = bright;
  const to = num(o.skin),
    gain = m.skin.map((v, i) => clamp(to[i] / Math.max(20, v), 0.8, 2)),
    // light is warm or cool, never green or pink: what says so is a rosy cheek
    tint = [gain[0], Math.sqrt(gain[0] * gain[2]), gain[2]],
    day = (c, k = 0.6, sat = 1.2, by = gain) => {
      const lit = c.slice(0, 3).map((v, i) => v * by[i] ** k),
        over = Math.max(1, Math.max(...lit) / 252), // brighter than white is still the same colour
        q = hsl(lit.map((v) => clamp(v / over, 0, 255)));
      return hex(rgbOf([q[0], clamp(q[1] * (q[1] > 0.1 ? sat : 0.8), 0, 0.85), q[2]]));
    };
  // ---- hair: neither its shine nor its shadows
  const crowned = m.onTop.length > 20 && m.hair.n < 0.05 && head?.hat.none > 0.7 && head.hair.short > 0.5,
    H = crowned ? { ...m.hair, all: m.onTop, n: 0.3 } : m.hair,
    by = [...H.all].sort((a, b) => lum(a) - lum(b)),
    part = by.slice(Math.floor(by.length * 0.3), Math.floor(by.length * 0.78)),
    raw = part.length ? [0, 1, 2].map((i) => part.reduce((s, c) => s + c[i], 0) / part.length) : [74, 48, 40];
  let hair = day(raw, 0.55, 1.25);
  const vivid = (c) => (Math.max(...c) - Math.min(...c)) / Math.max(1, ...c),
    grey = H.n > 0.05 && vivid(raw) < 0.17 && vivid(m.skin) > 0.05 && lum(raw) > 85 && lum(raw) > sk * 0.5,
    green = hsl(num(hair));
  // under trees blond hair looks green
  if (!grey && lum(raw) > 90 && green[0] > 0.16 && green[0] < 0.45 && vivid(raw) < 0.35) hair = hex(rgbOf([0.115, Math.max(0.34, green[1]), green[2]]));
  const q = hsl(num(hair)),
    // what is as dark as that, or hardly there, has no colour anybody could be sure of
    dyed = !grey && H.n > 0.1 && lum(raw) > sk * 0.25 && q[1] > 0.38 && (q[0] > 0.88 || (q[0] > 0.2 && q[0] < 0.88) || (q[0] < 0.02 && q[1] > 0.5));
  // lamplight turns pink into red
  if (dyed) hair = hex(rgbOf([q[0] > 0.93 || q[0] < 0.02 ? (q[0] + 0.952) % 1 : q[0], Math.max(0.68, q[1]), clamp(q[2] + 0.08, 0.38, 0.62)]));
  else if (grey) hair = hex(rgbOf([q[0], q[1] * 0.5, clamp(q[2] + 0.05, 0.42, 0.86)]));
  else if (H.n < 0.05 && about < 0.8 && head) hair = '#2a1e27';
  // black hair in the sun looks brown
  else if (!dyed && head && about < 0.68 && lum(raw) < (head.skin.dark + head.skin.brown > 0.7 && vivid(raw) < 0.3 ? 135 : 105)) hair = blend(hair, '#2a1e27', 0.8);
  else if (q[2] < 0.24 && q[1] < 0.22) hair = blend(hair, '#2a1e27', 0.8);
  else if (q[2] < 0.5 && q[1] < 0.24) hair = blend(hair, '#74492f', 0.6);
  else if (q[2] < 0.13) hair = blend(hair, '#2c2026', 0.75);
  // paint is a little deeper than a photo in the sun
  if (!dyed && !grey && q[2] > 0.24 && q[2] < 0.6) hair = blend(hair, '#2a1512', 0.14);
  if (H.side < 0.12 && lum(num(hair)) > 140) hair = blend(hair, '#e2dbd0', 0.65); // thin and light is white
  o.hairCol = hair;
  o.browCol = dyed ? '#4f2c33' : lum(num(hair)) > 115 ? blend(hair, '#5a3c22', 0.5) : blend(hair, '#3a2620', 0.25);
  const kid = grown(m, young(seen.worn)),
    // cloth above the forehead is a hat, unless it goes on down both cheeks. What kind of hat, the eye says
    on = Object.entries(head?.hat || {}).filter(([k]) => k !== 'none' && k !== 'hood').sort((a, b) => b[1] - a[1])[0],
    hooded = m.cloth.hood > 0.4 || (head && head.hat.hood > 0.3 && head.hat.hood > on[1] * 0.8),
    hatted = !hooded && (m.hat > 0.5 ? !(head?.hat.none > (H.n > 1.3 ? 0.5 : 0.7)) : on?.[1] > 0.7);
  o.hat = !hatted ? 'none' : { cap: 'cap', beanie: 'fisher', brim: 'flatcap', band: 'kerchief' }[on?.[0]] || 'cap';
  o.hair = cutOf(H, head, hatted, seen.worn?.head, young(seen.worn));
  sure.hair = 0.7;
  // ---- the shape of the face, with small steps to either side of it
  const { long: L, jaw, chin } = m.face,
    strong = chin > 0.466;
  o.shape = kid < 0.5 ? 'round' : strong ? (L > 1.2 ? 'long' : 'square') : L < 1.13 ? 'round' : L < 1.2 ? (jaw < 0.77 ? 'heart' : 'soft') : 'oval'; // prettier-ignore
  o.long = clamp((L - 1.2) * 0.35, -0.05, 0.06);
  o.wide = clamp((1.2 - L) * 0.12, -0.02, 0.02);
  o.jaw = clamp((jaw - 0.8) * 9, -0.45, 0.45);
  o.chin = clamp((chin - 0.45) * 7, -0.4, 0.4);
  o.cheeks = clamp((1.22 - L) * 1.4 + (0.45 - chin) * 5, -0.4, 0.5);
  // ---- eyes: which of ours has its four points nearest to these. A smile closes them, and that is not their shape
  const e = m.eyes,
    turn = clamp((e.turn - 0.03) * 1.2, -0.16, 0.17),
    peak = clamp(e.peak * 0.9, -0.35, 0.35),
    open = clamp(0.62 + (e.open * (1 + 0.45 * m.smile) - 0.24) * 1.35, 0.62, 1);
  let best = 1e9;
  for (const id of FIELDS.eyes.list) {
    const y = EYES[id],
      d = ((y.turn ?? (y.slant || 0) * 0.6) - turn) ** 2 / 0.0036 + ((y.peak ?? 0) - peak) ** 2 / 0.05 + (y.h / y.w - open) ** 2 / 0.012 + (y.hood ? 1.5 : 0) + (y.bow ? 0 : 1); // prettier-ignore
    if (d < best) (best = d), (o.eyes = id);
  }
  o.eyeSize = clamp(1 + (e.len - 0.195) * 3 + (1 - kid) * 0.06, 0.88, 1.12);
  o.gap = clamp(1.02 + (e.gap - 0.265) * 2.2, 0.95, 1.1);
  const ir = m.iris.map((v, i) => v * gain[i] ** 0.5);
  o.eyeCol = ir[2] > ir[0] * 1.02 ? '#1f3a54' : ir[1] > ir[0] * 0.98 ? '#2c4636' : lum(ir) > 95 ? '#4a2c1a' : '#2a1912';
  o.lash = 0.35;
  // ---- brows
  const b = m.brows;
  o.brows = b.bend > 0.176 ? (b.heavy < 0.034 ? 'thin' : 'arch') : b.bend < 0.146 ? (b.heavy > 0.058 ? 'thick' : 'straight') : b.heavy > 0.058 ? 'thick' : 'soft'; // prettier-ignore
  o.browSize = clamp(0.78 + b.heavy * 6, 0.78, 1.25);
  o.browY = clamp((b.up - 0.113) * 24, -1.1, 0.3);
  // ---- nose and mouth
  const N = m.nose;
  o.nose = kid < 0.5 ? 'child' : N.wide > 0.341 ? (N.long > 0.37 && N.wide < 0.359 ? 'long' : 'broad') : N.long > 0.36 ? 'straight' : N.long > 0.33 && strong ? 'long' : 'soft'; // prettier-ignore
  o.noseSize = clamp((N.wide - 0.27) * 6 + (N.long - 0.34) * 3, 0.1, 0.9);
  const Mw = m.mouth.wide / (1 + 0.25 * m.smile),
    fat = m.mouth.up + m.mouth.low;
  o.mouth = Mw < 0.35 && m.smile < 0.5 ? 'small' : Mw < 0.385 && m.smile < 0.5 ? 'plain' : 'wide';
  o.mouthW = clamp(1.02 + (Mw - 0.385) * 1.6, 0.9, 1.12);
  o.lips = clamp(0.4 + (fat - 0.09) * 10, 0.3, 1.2);
  o.rest = m.smile > 0.8 && m.mouth.open > 0.07 ? 'laugh' : m.smile > 0.45 ? (m.mouth.open > 0.02 ? 'teeth' : 'beam') : m.smile > 0.15 ? 'beam' : 'little';
  o.blush = lum(num(o.skin)) < 130 ? 0.4 : 0.7;
  // ---- glasses and beard
  const g = m.glasses,
    under = (g.under[0] + g.under[1]) / 2;
  sure.glasses = clamp((under + g.bridge - 2 * g.calm) / 52);
  o.glasses = sure.glasses > 0.5 ? 'round' : 'none';
  o.glassCol = '#1f1a24';
  const B = m.beard,
    j = (B.jawL.dark + B.jawR.dark) / 2;
  o.stache = 'none';
  if (head) {
    // in doubt the chin decides: darker and greyer than the cheeks is a beard
    const seen = B.chin.grey > 0.1 && B.chin.dark > 0.1,
      kinds = Object.entries(head.beard).sort((a, b) => b[1] - a[1]);
    let [k, p] = kinds.find(([k]) => k !== 'none' || !seen || head.beard.none > 0.6);
    const { stubble, goatee, full } = head.beard,
      // the light may be coloured: lip and chin both much darker than the cheeks is a beard as well
      deep = B.chin.dark > 0.35 && B.lip.dark > 0.4;
    if (deep && head.beard.none < 0.5 && k === 'none') k = kinds.find(([k]) => k !== 'none')[0];
    if (k === 'full') k = full > 0.75 ? 'bush' : goatee > 0.3 ? 'circle' : 'short';
    else if (k === 'goatee') k = 'circle';
    else if (k === 'stubble' && ((goatee + full > 0.33 && B.lip.dark > 0.24) || B.chin.dark > 0.35)) k = 'scruff';
    o.beard = kid < 0.6 || k === 'none' || (!seen && !(deep && head.beard.none < 0.5) && (head.beard.none > 0.4 || p < 0.35)) ? 'none' : k;
    // hardly any darker than the cheeks: it is only a few days old
    if (o.beard === 'short' && B.chin.dark < 0.16 && B.chin.grey < 0) o.beard = 'scruff';
    // what grows on the lip only is no goatee
    if (o.beard === 'circle' && k === 'circle' && full <= 0.3 && B.chin.dark < 0.08) (o.stache = 'down'), (o.beard = 'none');
    // a dark lip over a clean chin, and the eye half sees something
    if (o.beard === 'none' && kid > 0.6 && B.lip.dark > 0.36 && B.lip.grey > 0.045 && goatee + full > 0.25) o.stache = 'down';
  } else {
    o.beard = kid < 0.6 ? 'none' : B.hair > 0.3 ? 'bush' : B.hair > 0.14 ? 'short' : B.chin.grey > 0.11 && B.chin.dark > 0.1 ? 'goatee' : B.chin.grey > 0.055 && B.chin.dark > 0.3 && j > 0.25 ? 'stubble' : 'none'; // prettier-ignore
    if (kid > 0.6 && o.beard === 'none' && B.lip.dark > 0.36 && B.lip.grey > 0.045) o.stache = 'down';
  }
  // a beard has its own colour: grey under brown hair, brown under none
  const bc = B.chin.col && ['circle', 'goatee', 'bush', 'short'].includes(o.beard) && (!head || (B.chin.grey > 0.2 && B.chin.dark < 0.1)) ? day(B.chin.col, 1, 0.8) : null;
  o.beardCol = bc && (head || hsl(num(bc))[1] < 0.3) ? blend(bc, '#e6dfdb', 0.85) : grey ? blend(hair, '#4a4048', 0.2) : H.n < 0.03 ? (B.chin.dark > 0.45 ? '#2f2226' : head && B.chin.grey > 0.13 && B.chin.dark < 0.3 ? '#a59c98' : '#5a3b30') : o.browCol;
  sure.beard = 0.4;
  // ---- body
  o.height = kid > 0.6 ? 1.74 : mix(1.0, 1.5, clamp(kid / 0.6));
  o.shoulders = m.broad ? clamp((m.broad - 2.5) * 0.9, -0.2, 0.9) : 0.2;
  // ---- what they wear: their colours, on our street
  // cloth may be any colour, so the light is only partly taken out of it: a yellow shirt is not a white one in warm light
  const WHITE = 0.35,
    paint = (c, sat = 1.25) => day(c, WHITE, sat, tint),
    rich = (c) => Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)),
    apartOf = (c, a, b) => hyp(...[0, 1, 2].map((i) => c[a][i] - c[b][i])),
    /** the colours of a cloth, the most of it first. Half of it in the sun: the other half has the colour */
    list = (px, n = 4) => {
      const l = colours(px, n).filter((c) => c[3] > 0.08),
        sun = l[0] && lum(l[0]) > 150 && l.find((c) => c[3] > 0.2 && rich(c) > rich(l[0]) + 25 && lum(l[0]) - lum(c) > 0 && lum(l[0]) - lum(c) < 85);
      return sun ? [sun, ...l.filter((c) => c !== sun)] : l;
    },
    all = list([...m.cloth.side, ...m.cloth.mid]),
    mids = list(m.cloth.mid, 3),
    a = all[0] ? paint(all[0]) : null,
    seed = Math.round(num(o.skin)[1] + num(o.hairCol)[0] + (a ? num(a)[2] : 7) + m.face.long * 50),
    one = (l, k = 0) => l[(seed + k) % l.length];
  o.topA = a || one(CLOTHES)[1];
  // a busy shirt in the middle and a calm cloth outside of it is a jacket over it, whatever the colours
  // the garment itself, as it is in the photo
  const asked = ask(seen.worn),
    coated = asked.open?.open ?? 0.5,
    own = garb(seen, paint, coated),
    sureOf = !!own?.sure;
  const calmEdge = m.cloth.busyMid > 0.25 && m.cloth.busyEdge >= 0 && m.cloth.busyEdge < 0.4 * m.cloth.busyMid,
    jacket = sureOf ? own.open || calmEdge : calmEdge || (coated > 0.15 && mids[0] && a && far(paint(mids[0]), a) > (coated > 0.6 ? 70 : 110));
  // the piece itself. Whatever is not in the picture is one of ours, always the same for the same photo
  if (own?.bareArms && own.reach < 0 && m.cloth.fore < 0) m.cloth.fore = 0.7;
  if (own?.reach > 0.8 && !(asked.sleeve?.long < 0.3)) m.cloth.fore = Math.min(m.cloth.fore < 0 ? 1 : m.cloth.fore, 0.2);
  const C = Object.assign(m.cloth, { open: !!jacket, calmEdge, kid, own }),
    seenAs = judge(seen.worn, C, kid, { ...asked, beard: ['short', 'circle', 'bush', 'long', 'goatee', 'full'].includes(o.beard) });
  const apart = (from, d) => {
    const l = CLOTHES.filter(([, c]) => from.every((f) => far(c, f) > d));
    return one(l.length ? l : CLOTHES, 3)[1];
  };
  /** the top, when it is this: the piece, its pattern, its colours */
  const top = (j) => {
    const g = ours(j, C, kid),
      t = { top: g.top || one(['tee', 'hoodie', 'sweat', 'short', 'pullover', 'wind', 'stadium']), cloth: g.cloth, under: g.under, print: g.print, topA: o.topA, topC: NONE, garb: '' };
    t.topB = jacket && mids[0] ? paint(mids[0]) : all[1] && far(paint(all[1]), t.topA) > 90 ? paint(all[1]) : apart([t.topA], 170);
    if (calmEdge && m.cloth.edge.length) t.topA = paint(colours(m.cloth.edge, 3)[0]);
    if (!g.top) return t;
    // stripes, a picture, a zip: painted as they are, wherever nothing we could weave comes closer
    const coated = OPEN.includes(t.top);
    // a coat goes on below the hips and ends above the shins. What does not is a jacket
    if (t.top === 'overcoat' && C.hip.length + C.flank.filter(Boolean).length > 12) {
      const main = sureOf ? own.ground : t.topA,
        of = (l) => l.filter((c) => c && far(paint(c), main) < 80).length / Math.max(1, l.length),
        // trousers of the same colour: nobody can say where it ends
        same = C.shank.length > 12 && of(C.shank) > 0.5,
        beside = same ? 0 : of(C.flank);
      if (beside < 0.22 && (same || of(C.hip) < 0.3)) t.top = 'blazer';
    }
    if (own && !COATS.includes(t.top) && (own.open ? coated : true)) {
      // a pattern that is large enough to be told as it is, or that is none
      const large = (kind, k, busy) => (['dots', 'flowers'].includes(kind) && asked.pattern?.[kind] > 0.6 && k === 0 ? false : own.mixed[k] < 0.1 && ['dots', 'flowers'].includes(kind) ? true : own.lost > 0.5 ? own.mixed[k] < 0.2 && busy < 0.45 : own.mixed[k] > 0.1 ? own.faith[k] > (kind === 'bands' ? 0.72 : 0.88) : ['dots', 'flowers'].includes(kind) || busy < 0.13);
      if (large(t.cloth, 0, C.busySide)) t.cloth = 'plain';
      if (own.open ? large(t.under, 1, C.busyMid) : ['dots', 'flowers'].includes(t.under)) t.under = 'plain';
      if (t.cloth === 'plain' && t.under === 'plain') {
        t.garb = t.top === 'tank' && own.crop ? own.cropped : own.plain && own.deep < 8 ? '' : own.text;
        if (sureOf) t.topA = own.ground;
        t.print = 0;
      }
    }
    // leather, denim, down: their own drawing, but the colour it has in the photo and not that of the shirt in it
    if (sureOf && own.open && COATS.includes(t.top)) t.topA = own.ground;
    const under = t.under !== 'plain',
      open = OPEN.includes(t.top) || t.top === 'openknit';
    // one cloth is one colour, also at its collar and its hem. Under something open there is always another
    if (!open && !['tee', 'dye'].includes(t.top)) t.topB = t.topA;
    if (open && !jacket) t.topB = (asked.open?.open > 0.5 && mids.filter((c) => c[3] > 0.15).map((c) => paint(c)).find((c) => far(c, t.topA) > 90)) || (sureOf ? blend(t.topA, '#1e1b45', 0.3) : far(t.topA, '#fff1d6') > 120 ? '#fff1d6' : '#2f2b38');
    if (open && own?.open && own.inner) t.topB = own.inner;
    if (t.top === 'blazer' && !own?.open) {
      const v = colours(C.vee, 4).filter((c) => c[3] > 0.12 && far(paint(c), t.topA) > 90);
      if (v.length) t.topB = paint(v.reduce((a, b) => (lum(b) > lum(a) ? b : a)));
    }
    if (open && m.cloth.arm.length > 12) {
      // somebody who stands sideways shows more of the shirt than of the jacket
      const sleeves = paint(colours(m.cloth.arm, 2)[0]);
      if (far(sleeves, t.topA) > far(sleeves, t.topB) + 60) (([t.topA, t.topB] = [sleeves, t.topA]), (t.garb = ''));
    }
    if (under || t.cloth !== 'plain') {
      // its two colours: the largest, and what is furthest from it
      const l = (under ? mids : jacket ? list(m.cloth.side) : all).filter((c) => c[3] > 0.06),
        [p, q] = l.length > 1 ? [l[0], l.slice(1).reduce((b, c) => (apartOf([l[0], c], 0, 1) > apartOf([l[0], b], 0, 1) ? c : b))] : [l[0], null],
        kind = under ? t.under : t.cloth;
      if (p) {
        let ground = paint(p),
          ink = q ? paint(q, 1.35) : NONE;
        // checks are drawn on the lighter one
        if (q && (kind === 'check' || kind === 'plaid') && lum(num(ink)) > lum(num(ground))) [ground, ink] = [ink, ground];
        if (q && far(ground, ink) < 60) ink = NONE;
        const two = ['check', 'plaid'].includes(kind) && own?.pairs[under && own.open ? 1 : 0];
        if (two) [ground, ink] = two;
        t[under ? 'topB' : 'topA'] = ground;
        t.topC = ink;
        if (!under && !open) t.topB = ground;
        // these have their stripes sewn in
        if (kind === 'bands' && (t.top === 'jumper' || t.top === 'rugby')) (t.cloth = 'plain'), (t.topB = ink !== NONE ? ink : lum(num(ground)) > 150 ? '#2b2f6b' : '#fff1d6'), (t.topC = NONE);
      }
    }
    // on a suit stripes are thin and soft
    if ((t.top === 'blazer' || t.top === 'overcoat') && ['bands', 'pins'].includes(t.cloth)) (t.cloth = 'pins'), (t.topC = blend(t.topA, t.topC === NONE ? '#fff1d6' : t.topC, 0.3));
    // and so are the checks
    else if (t.top === 'blazer' && ['check', 'plaid'].includes(t.cloth) && asked.top?.suit > 0.6 && t.topC !== NONE) t.topC = blend(t.topA, t.topC, 0.35);
    // a tie: 20 of 40 were found, and none on 99 people without one
    const T = m.cloth.tie;
    if ((t.top === 'blazer' || t.top === 'overcoat') && T.rows > 2 && asked.top?.suit > 0.75 && asked.collar?.collar > 0.85) {
      const shirt = paint(colours(T.sides, 2)[0]),
        ink = paint(colours(T.col, 3)[0]);
      if (hyp(...colours(T.col, 3)[0].slice(0, 3).map((v, i) => v - colours(T.sides, 2)[0][i])) > 105 && far(ink, shirt) > 80) (t.under = 'tie'), (t.topB = shirt), (t.garb = ''), t.cloth === 'pins' && (t.cloth = 'plain'), t.cloth === 'plain' && (t.topC = ink);
    }
    return t;
  };
  Object.assign(o, top(seenAs));
  const g2 = ours(seenAs, C, kid),
    legs = colours(m.cloth.leg, 2);
  o.bottom = g2.bottom || one(['jeans', 'slim', 'plain', 'barrel', 'pleated'], 2);
  // legs that are not in the picture: something quiet that goes with the top, nobody should wonder about them
  o.botA = legs[0] ? paint(legs[0], 1.2) : quiet(o.topA, o.bottom, seed);
  if (seenAs.top === 'dress') (o.botA = o.topA), (o.botB = o.topB);
  else o.botB = blend(o.botA, lum(num(o.botA)) > 90 ? '#1e1b45' : '#fff1d6', 0.18);
  // a pattern on them: the most of it, and what is furthest from that
  o.botCloth = 'plain';
  if (legs[0] && g2.botCloth && seenAs.top !== 'dress') {
    const l = colours(m.cloth.leg, 3).filter((c) => c[3] > 0.1),
      ink = l.length > 1 && paint(l.slice(1).reduce((b, c) => (apartOf([l[0], c], 0, 1) > apartOf([l[0], b], 0, 1) ? c : b)), 1.35);
    if (ink && far(ink, o.botA) > 45) (o.botCloth = g2.botCloth), (o.botC = ink);
  }
  o.shoes = g2.shoes || one(['fat', 'runner', 'boot', 'moc'], 1);
  const [shoe, ...more] = colours(m.cloth.shoe, 3);
  o.sole = NONE;
  if (g2.shoes && shoe) {
    // their own colours, and a sole that is as light or as dark as theirs
    o.shoeA = paint(shoe, 1.2);
    const [under] = colours(m.cloth.sole, 2),
      second = more.map((c) => (c[3] > 0.14 ? paint(c, 1.2) : o.shoeA)).find((c) => far(c, o.shoeA) > 75);
    o.shoeB = second || blend(o.shoeA, lum(shoe) > 120 ? '#1e1b45' : '#fff1d6', 0.16);
    if (under && m.cloth.sole.length > 7 && far(paint(under), o.shoeA) > 60) o.sole = lum(under) > 140 ? '#fff6e8' : paint(under);
    else if (lum(shoe) < 85) o.sole = blend(o.shoeA, '#1e1b45', 0.25);
  } else {
    o.shoeA = lum(num(o.botA)) > 150 ? '#2f2b38' : '#fff4e4';
    o.shoeB = apart([o.shoeA, o.botA], 120);
  }
  // what else it may be: the three best that are different pieces. A dress is a top with a skirt, and none without
  const guesses = [],
    legsOf = (word) => {
      if ((word === 'dress') === (seenAs.top === 'dress')) return null;
      const g = ours({ ...seenAs, top: word, legs: word === 'dress' || seenAs.legs !== 'skirt' ? seenAs.legs : null }, C, kid);
      if (word === 'dress') return (t) => ({ bottom: g.bottom, botA: t.topA, botB: t.topB, botCloth: 'plain' });
      const bottom = g.bottom || one(['jeans', 'slim', 'plain', 'barrel', 'pleated'], 2);
      return (t) => ({ bottom, botA: quiet(t.topA, bottom, seed), botCloth: 'plain' });
    },
    [first, second] = seenAs.tops.reduce((l, [word, fits]) => (l.some((q) => q[0] === pieceOf(word, C)) ? l : [...l, [pieceOf(word, C), fits]]), []),
    // nobody can be sure of a dress whose skirt is not in the picture
    unsure = first && second && (first[1] - second[1] < DOUBT || (seenAs.top === 'dress' && !seenAs.legs));
  // three tees that hardly differ are no choice: one of a kind
  const kinds = [];
  for (const [word] of unsure ? seenAs.tops : []) {
    if (guesses.length > 2) break;
    const kind = ALIKE.find((l) => l.includes(word)) || word;
    if (kinds.includes(kind)) continue;
    const t = top({ ...seenAs, top: word }),
      low = legsOf(word);
    if (guesses.some((g) => g.top === t.top && !!g.dress === (word === 'dress'))) continue;
    guesses.push({ ...t, ...low?.(t), dress: word === 'dress' });
    kinds.push(kind);
  }
  for (const g of guesses) delete g.dress;
  // a cap from the side has a brim like any other hat: here the words know better
  if (o.hat === 'flatcap' && /cap/.test(g2.hat || '') && head.hat.cap > 0.2) o.hat = 'cap';
  // glasses: both the eye and the lines round the eyes have to say so. A shadow has lines, a pair pushed up into the hair is seen
  if (seenAs.wears !== null) o.glasses = seenAs.wears > 0.5 && sure.glasses > (seenAs.wears > 0.9 ? 0.35 : 0.5) ? 'round' : 'none';
  if (o.glasses !== 'none' && g2.glasses) o.glasses = g2.glasses;
  if (o.hat !== 'none') {
    const c = colours(m.hatPx, 3).sort((x, y) => hsl(y)[1] * y[3] - hsl(x)[1] * x[3])[0];
    o.hatCol = c ? day(c, 0.35, 1.15) : '#2f2b38';
  }
  o.tipCol = o.lipCol = NONE;
  return { recipe: clean(o), sure, guesses: guesses.length > 1 ? guesses : [] };
}
/** trousers nobody has seen, for a top: dark blue, grey, sand. jeans are blue */
function quiet(top, bottom, seed) {
  const l = (/jeans|slim|barrel/.test(bottom) ? ['#34466f', '#5b79a8', '#2b2f42'] : ['#2b2f42', '#8b8577', '#c9b592', '#565b6b']).filter((c) => far(c, top) > 75);
  return l[seed % l.length] || '#2b2f42';
}
/** 0: small child, 1: grown up. By where the eyes sit and how wide the shoulders are; when in doubt grown up */
function grown(m, says) {
  if (says) {
    // the picture as a whole says it, and a short face and narrow shoulders have to agree: no adult wants to be a child in there
    const [head, whole] = says,
      sum = head + whole,
      narrow = (b) => !m.broad || m.broad < b;
    if (sum > 5.5 && head > 2 && m.face.long < 1.25 && narrow(1.8)) return clamp(0.55 - (sum - 5.5) * 0.05, 0.12, 0.55);
    if (sum > 1.9 && head > 3.4 && m.face.long < 1.2 && m.broad && narrow(1.72)) return 0.58;
    return 1;
  }
  return m.low > 0.315 && m.broad && m.broad < 1.5 && m.across < 2.7 ? clamp((m.broad - 1.2) / 0.6) : 1;
}
