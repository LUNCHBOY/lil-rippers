// Full-garment prints, in millimetres on the same cutting board as the wardrobe.
// One sheet per outfit. Leave a white gutter for shoes, hair and the joined body.
import { arm } from './rig.js';
import { word } from './prints.js';
import { CLOTHS, UNDER, weave } from './cloth.js';
import { garb } from './garb.js';

const W = 1120,
  shirt = 1370,
  reverse = 2050,
  within = 2730; // the shirt in an open coat that has a back of its own
export const fabricOf = (name) => (Object.hasOwn(fabrics, name) ? fabrics[name] : legs(name) || coat(name) || woven(name) || photo(name));
// Trousers or a skirt in a pattern, with any top at all: '<the cloth of the top, or nothing>|legs:check:#ffffff:#2450d8'
const LEGS = new Set(['main', 'pocket', 'flap', 'fade', 'cuff', 'side', 'left', 'patch']),
  pairs = new Map();
function legs(name) {
  const at = name ? name.indexOf('|') : -1;
  if (at < 0) return null;
  if (!pairs.has(name)) {
    const [, kind, ground, ink] = /^legs:(\w+):(#[0-9a-f]{6}):(#[0-9a-f]{6})$/i.exec(name.slice(at + 1)) || [],
      top = at ? fabricOf(name.slice(0, at)) : null;
    if (pairs.size > 60) pairs.clear();
    pairs.set(name, !kind || !Object.hasOwn(CLOTHS, kind) || top?.bottom ? top : { ...top, covers: top ? top.covers || (() => true) : () => false, height: (top?.height || 0) + 1040, legs: (area) => LEGS.has(area), bottom: weaver(kind, ground, ink, [-0.5, 0.5, 0.03, 1.01]) }); // prettier-ignore
  }
  return pairs.get(name);
}
/** a top as it was in a photo (garb.js): 'garb:#the garment:what is on it:#the skin:#the shirt under it' */
function photo(name) {
  const [, ground, text, skin, under] = /^garb:(#[0-9a-f]{6}):([\w-]+):(#[0-9a-f]{6}):(#[0-9a-f]{6})$/i.exec(name || '') || [];
  return ground ? garb(ground, text, skin, under) : null;
}
// A pattern in two colours, 'cloth:check:#ffffff:#2450d8', for any top at all. Collars, cuffs, zips and buttons keep their own colour.
const CLOTH = new Set(['main', 'pocket', 'placket', 'stripe', 'sheen', 'soft', 'belly', 'panel', 'seam', 'front', 'back']),
  made = new Map();
const mm = (v) => v * 1000,
  /** a pattern of cloth.js with this file's brush. box in metres */
  weaver = (kind, ground, ink, box) => ({ path, oval }) => weave(kind, { poly: (c, p) => path(c, p.flat().map(mm)), disc: (c, x, y, r, v = r, turn = 0) => oval(c, mm(x), mm(y), mm(r), mm(v), turn) }, ground, ink, box); // prettier-ignore
function woven(name) {
  const [, kind, ground, ink, dress] = /^cloth:(\w+):(#[0-9a-f]{6}):(#[0-9a-f]{6})(:dress)?$/i.exec(name || '') || [];
  if (!kind || !Object.hasOwn(CLOTHS, kind)) return null;
  if (!made.has(name)) {
    const draw = (box) => weaver(kind, ground, ink, box);
    made.set(name, {
      covers: (area) => CLOTH.has(area),
      ...(dress
        ? // the skirt is the same cloth
          { height: 1720, skirt: () => {}, top: draw([-0.5, 0.5, 0.71, 1.35]), bottom: draw([-0.5, 0.5, 0.03, 1.0]) }
        : // down to the legs of a romper
          { height: 1000, low: 380, top: draw([-0.5, 0.5, 0.38, 1.35]) }),
    });
  }
  return made.get(name);
}

// Cloth that is more than a colour: leather shines, denim has seams in thread, a puffer is quilted. 'coat:leather:#1d1a20', and with a pattern
// on the shirt in it 'coat:leather:#1d1a20:check:#ffffff:#2450d8'
const COATS = {
  leather({ base, path, cuff }, c) {
    const light = mix(c, '#fff2ea', 0.3),
      soft = mix(c, '#fff2ea', 0.14),
      deep = mix(c, '#08060c', 0.45);
    base(c);
    for (const s of both) {
      // light along the shoulder and the sleeve, broken where it bends
      path(soft, [s * 92, 1282, s * 168, 1252, s * 262, 1158, s * 236, 1150, s * 150, 1226, s * 96, 1254]);
      path(light, [s * 120, 1266, s * 176, 1236, s * 216, 1194, s * 170, 1222]);
      path(soft, [s * 286, 1130, s * 372, 1040, s * 356, 1036, s * 268, 1124]);
      path(light, [s * 300, 1108, s * 344, 1062, s * 336, 1060, s * 292, 1100]);
      // folds from the armpit, and a panel down the front
      path(deep, [s * 150, 1120, s * 104, 1086, s * 142, 1102]);
      path(deep, [s * 152, 1096, s * 98, 1050, s * 144, 1074]);
      path(soft, [s * 62, 1190, s * 84, 1186, s * 96, 1000, s * 78, 960]);
      path(light, [s * 70, 1160, s * 79, 1158, s * 85, 1050, s * 78, 1040]);
      // a zipped pocket on the slant
      path(deep, [s * 142, 1010, s * 82, 950], 13);
      path('#c9ccd6', [s * 140, 1008, s * 84, 952], 4.5);
      path(deep, [s * 60, 1230, s * 168, 1186], 4);
    }
    cuff(deep, 330, 6);
  },
  denim({ base, path, band, cuff, oval }, c) {
    const light = mix(c, '#eef6ff', 0.26),
      deep = mix(c, '#101a3a', 0.34),
      thread = '#f0b45e',
      seam = (p) => (path(deep, p, 7), path(thread, p, 2.6));
    base(c);
    for (const s of both) {
      // worn where it rubs
      path(light, [s * 108, 1268, s * 176, 1236, s * 224, 1186, s * 176, 1200, s * 116, 1236]);
      path(light, [s * 290, 1120, s * 352, 1056, s * 336, 1050, s * 276, 1106]);
      path(light, [s * 92, 1090, s * 128, 1084, s * 118, 940, s * 96, 930]);
      // yoke, the two seams that run down to the hem, a flap on the chest
      seam([s * 20, 1176, s * 172, 1176]);
      seam([s * 62, 1140, s * 40, 900]);
      seam([s * 136, 1140, s * 104, 900]);
      path(light, [s * 56, 1176, s * 140, 1176, s * 140, 1146, s * 98, 1130, s * 56, 1146]);
      seam([s * 56, 1172, s * 56, 1146, s * 98, 1130, s * 140, 1146, s * 140, 1172]);
      oval('#e8c98a', s * 98, 1144, 5.5);
    }
    cuff(deep, 336, 7);
    cuff(thread, 342, 2.6);
    seam([-180, 906, 180, 906]);
  },
  puffer({ base, path, band, cuff }, c) {
    const light = mix(c, '#f4f6ff', 0.13),
      deep = mix(c, '#05060e', 0.34);
    base(c);
    for (let y = 890; y < 1250; y += 62) {
      band(light, y + 34, 15, -172, 344);
      band(deep, y - 3, 6, -190, 380);
    }
    // round the arms the seams go across them
    for (const s of both) path(c, [s * 176, 1010, s * 128, 1160, s * 150, 1290, s * 470, 1000, s * 440, 820]);
    for (let s = 70; s < 470; s += 64) cuff(light, s + 36, 15), cuff(deep, s, 6);
  },
};
/** what a suit and a coat have in common: a crease of light, pockets with a flap, a row of buttons */
function tailored({ path, oval, cuff }, c, { low, pocket, buttons, breast }, back) {
  const light = mix(c, '#fff6ec', 0.13),
    deep = mix(c, '#0a0814', 0.36);
  for (const s of both) {
    path(light, [s * 104, 1272, s * 172, 1238, s * 236, 1172, s * 206, 1172, s * 150, 1224, s * 104, 1250]);
    path(deep, [s * 150, 1122, s * 108, 1084, s * 142, 1100]);
    if (back) continue;
    // the dart that makes a waist
    path(deep, [s * 112, 1110, s * 108, 1010], 3.5);
    path(light, [s * 98, pocket + 9, s * 146, pocket + 3, s * 146, pocket - 20, s * 98, pocket - 14]);
    path(deep, [s * 96, pocket + 9, s * 148, pocket + 3], 5);
    path(deep, [s * 98, pocket - 14, s * 146, pocket - 20], 3);
  }
  cuff(deep, 356, 4);
  if (back) return path(deep, [0, 1270, 0, 700], 3.5);
  // the lapels go on down to the first button
  for (const s of both) path(light, [s * 30, 1130, s * 98, 1122, s * 88, 1086, s * 64, low, s * 30, low]), path(deep, [s * 98, 1122, s * 88, 1086, s * 64, low], 4);
  if (breast) path('#fffaf2', [66, 1108, 74, 1122, 84, 1112, 94, 1120, 102, 1104]), path(deep, [62, 1106, 108, 1102], 5);
  for (const y of buttons) oval(deep, 90, y, 8), oval(mix(c, '#fff0dc', 0.42), 90, y + 1, 5.4);
}
Object.assign(COATS, {
  blazer: (pen, c, back) => tailored(pen, c, { low: 1006, pocket: 946, buttons: [992, 946], breast: true }, back),
  overcoat: (pen, c, back) => tailored(pen, c, { low: 1030, pocket: 985, buttons: [1034, 984, 934, 890] }, back),
});
/** buttoned: below the chest the two edges of the front meet, the left one on top */
const shut = (p, i) => {
  const x = Math.abs(p[i]),
    k = p[i + 2] < 0.02 ? 0 : Math.min(1, Math.max(0, (1.13 - p[i + 1]) / 0.1)) * Math.min(1, Math.max(0, (0.15 - x) / 0.07));
  if (p[i] > 0) p[i + 2] += 0.005 * k;
  p[i] -= Math.sign(p[i]) * 0.076 * k;
};
/** the widest trousers have to go under a coat: what it hides of them is narrower */
const beneath = (skirt) => (p, i) => {
  const k = 0.36 * Math.min(1, Math.max(0, (p[i + 1] - 0.4) / 0.14)),
    mid = skirt ? 0 : Math.sign(p[i]) * 0.085;
  if (Math.abs(p[i]) > Math.abs(mid)) p[i] += (mid - p[i]) * k * (skirt ? 0.7 : 1);
  p[i + 2] *= 1 - k * (skirt ? 0.9 : 0.6);
};
/** a coat hangs down over the thighs, a suit follows the waist */
const HANG = {
  blazer: (p, i) => (shut(p, i), larger({ long: 0.065, boxy: 0, flare: 0.05, puff: 0 })(p, i)),
  overcoat: (p, i) => {
    // a step takes the thigh forward
    if (Math.abs(p[i]) < 0.19 && p[i + 2] > 0) p[i + 2] += 0.03 * Math.min(1, Math.max(0, (1.0 - p[i + 1]) / 0.13));
    larger({ long: 0.36, boxy: 0.14, flare: 0.34, puff: 0.12 })(p, i);
  },
};
const drawn = new Map();
function coat(name) {
  // 'coat:blazer~check~#ink:#colour': woven in a pattern
  const [, kind, cloth, thread, colour, under, ground, ink] = /^coat:(\w+)(?:~(\w+)~(#[0-9a-f]{6}))?:(#[0-9a-f]{6})(?::(\w+):(#[0-9a-f]{6}):(#[0-9a-f]{6}))?$/i.exec(name || '') || [];
  if (!kind || !Object.hasOwn(COATS, kind)) return null;
  if (!drawn.has(name))
    drawn.set(name, {
      height: Object.hasOwn(HANG, kind) ? 2060 : under ? 1260 : 700,
      back: Object.hasOwn(HANG, kind),
      covers: (area) => ['main', 'sheen', 'line', 'seam'].includes(area),
      top: (pen, back) => {
        if (Object.hasOwn(HANG, kind)) pen.base(colour);
        if (Object.hasOwn(CLOTHS, cloth || '')) weaver(cloth, colour, thread, [-0.5, 0.5, 0.7, 1.35])(pen);
        COATS[kind](pen, colour, back);
      },
      ...(Object.hasOwn(HANG, kind) && { sleeves: HANG[kind] }),
      ...(kind === 'overcoat' && { legsUnder: beneath }),
      ...(Object.hasOwn(UNDER, under || '') && { [Object.hasOwn(HANG, kind) ? 'shirt' : 'inner']: weaver(under, ground, ink, [-0.2, 0.2, 0.74, 1.35]) }),
    });
  return drawn.get(name);
}
const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join(''); // prettier-ignore

// Shirts with different artwork on the back need a seam. Only duplicate the
// vertices shared across it. Never change the wardrobe's copy of the shirt.
const split = new WeakMap();
export function panels(p) {
  if (split.has(p)) return split.get(p);
  const sides = new Uint8Array(p.n),
    F = p.F.slice(),
    copies = new Map();
  for (let i = 0; i < F.length; i += 3) {
    const z = (v) => p.P[3 * v + 2];
    const side = z(F[i]) + z(F[i + 1]) + z(F[i + 2]) < -0.018 ? 2 : 1;
    for (let j = i; j < i + 3; j++) {
      const v = F[j];
      sides[v] ||= side;
      if (sides[v] === side) continue;
      if (!copies.has(v)) copies.set(v, p.n + copies.size);
      F[j] = copies.get(v);
    }
  }
  const n = p.n + copies.size,
    back = new Uint8Array(n);
  for (let i = 0; i < p.n; i++) back[i] = sides[i] === 2;
  for (const [v, k] of copies) back[k] = 1 - back[v];
  const cut = { ...p, n, F, back, J: null, K: null };
  for (const key of ['P', 'N', 'A', 'AO', 'T']) {
    const src = p[key],
      stride = src.length / p.n;
    const dest = (cut[key] = new src.constructor(n * stride));
    dest.set(src);
    for (const [v, k] of copies) dest.set(src.subarray(v * stride, (v + 1) * stride), k * stride);
  }
  split.set(p, cut);
  return cut;
}

export function fabricUV(fabric, uv, k, p, i, bottom, inner) {
  const offset = inner ? (fabric.shirt ? within : reverse) : bottom ? fabric.height - 30 : p.back?.[i] ? reverse : shirt;
  uv[2 * k] = 0.5 + (p.P[i * 3] * 1000) / W;
  uv[2 * k + 1] = (offset - p.P[i * 3 + 1] * 1000) / fabric.height;
}

// Alter only this wearer's copy, after weighting. The broad folds bend with
// the same elbow or shin as the cloth they came from.
export function cutFabric(cut, fit) {
  if (!cut) return fit;
  return (P, i) => {
    fit?.(P, i);
    cut(P, i);
  };
}
const spread = (flare, length) => (p, i) => {
  const t = Math.max(0, (0.86 - p[i + 1]) / 0.56);
  p[i] *= 1 + flare * t;
  p[i + 1] -= length * Math.max(0, (0.47 - p[i + 1]) / 0.17);
  p[i + 2] *= 1 + t * 0.12;
};
const bell = (width, drop) => (p, i) => {
  const [s, n] = arm(p[i], p[i + 1]);
  if (s < 0.1 || Math.abs(p[i]) < 0.19) return;
  const t = Math.min(1, (s - 0.1) / 0.29);
  const fold = (n * width + Math.min(0, n) * drop) * t * Math.SQRT1_2;
  p[i] += Math.sign(p[i]) * fold;
  p[i + 1] += fold;
  p[i + 2] *= 1 + width * t;
};

export function drawFabric(g, fabric, w, h) {
  const panel = (at, draw, low, high) => {
    if (!draw) return;
    g.save();
    g.scale(w / W, h / fabric.height);
    g.translate(W / 2, at);
    g.scale(1, -1);
    g.beginPath();
    g.rect(-500, low, 1000, high - low);
    g.clip();
    draw(brush(g), at === reverse);
    g.restore();
  };
  panel(shirt, fabric.top, fabric.low ?? 710, 1350);
  if (fabric.back) panel(reverse, fabric.top, 710, 1350);
  if (fabric.inner) panel(reverse, fabric.inner, 800, 1350);
  if (fabric.shirt) panel(within, fabric.shirt, 740, 1350);
  panel(fabric.height - 30, fabric.bottom, 30, 1010);
  return true;
}

// Paint on unposed cloth so a stripe stays continuous through a bent elbow.
function brush(g) {
  const band = (color, y, h, x = -500, w = 1000) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const path = (color, p, width) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    if (width) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    } else {
      g.fillStyle = color;
      g.fill();
    }
  };
  const oval = (color, x, y, r, v = r, angle = 0) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, r, v, angle, 0, Math.PI * 2);
    g.fill();
  };
  const flower = (x, y, r, color, core, count = 6) => {
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count;
      oval(color, x + 0.56 * r * Math.cos(a), y + 0.56 * r * Math.sin(a), 0.52 * r, 0.32 * r, a);
    }
    oval(core, x, y, 0.31 * r);
  };
  const diamond = (color, x, y, r, v = r) => path(color, [x - r, y, x, y + v, x + r, y, x, y - v]);
  const cuff = (color, s, width) => {
    for (const side of [-1, 1]) path(color, [side * (s - 200), 700, side * (s + 300), 1200], width);
  };
  /** several outlines at once: one inside another is a hole */
  const loops = (color, list) => {
    g.beginPath();
    for (const p of list) {
      for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
      g.closePath();
    }
    g.fillStyle = color;
    g.fill('evenodd');
  };
  return { band, path, loops, oval, flower, diamond, cuff, base: (c) => band(c, 0, 1400) };
}
const cream = '#fff1cd',
  gold = '#ffbd33',
  red = '#e62c37',
  ink = '#172439',
  teal = '#007877';
const both = [-1, 1];
// An open jacket that is painted all over, front and back. Its rib, zip and buttons keep their own colour, and `shirt` is what is under it.
const JACKET = new Set(['main', 'sheen', 'gleam', 'line', 'seam', 'pocket', 'low', 'panel', 'yoke', 'back', 'band', 'stripe']),
  jacket = (o) => ({ back: true, covers: (area) => JACKET.has(area), ...o });
/** the same jacket cut larger. long: metres further down. boxy, flare: how much wider, all over and at the hem. puff: rounder sleeves */
const larger = ({ long = 0, boxy = 0.06, flare = 0, puff = 0.12 }) => (p, i) => {
  if (Math.abs(p[i]) > 0.19) {
    const [s, n] = arm(p[i], p[i + 1]);
    if (s < 0.1) return;
    const t = Math.min(1, (s - 0.1) / 0.1) * Math.min(1, Math.max(0, (0.43 - s) / 0.05)),
      fold = n * puff * t * Math.SQRT1_2;
    p[i] += Math.sign(p[i]) * fold;
    p[i + 1] += fold;
    p[i + 2] *= 1 + puff * t;
    return;
  }
  const d = Math.max(0, (1.12 - p[i + 1]) / 0.25),
    w = 1 + boxy * Math.min(1, d * 2.5) + flare * d;
  p[i] *= w;
  p[i + 2] *= w;
  p[i + 1] -= long * d ** 1.2;
};
const fabrics = {
  // Tomoe. A left-over-right collar, a cord around a deep obi, and a procession
  // of lanterns among falling plum flowers. The folded bow is on the back.
  lantern: {
    back: true,
    sleeves: bell(1.55, 2.65),
    skirt: spread(-0.09, 0.154),
    top({ base, path, band, flower, cuff, diamond }, back) {
      base('#32245c');
      cuff('#d52841', 389, 50);
      cuff(gold, 352, 9);
      for (const s of both) {
        flower(s * 323, 1005, 35, '#ff6853', cream, 5);
        flower(s * 265, 1103, 18, cream, gold, 5);
      }
      if (back) {
        flower(0, 1193, 36, cream, red, 5);
      } else {
        path(cream, [-73, 1320, 77, 1320, 0, 1153]);
        for (const s of [-1, 1]) {
          const lapel = s < 0 ? [-79, 1310, 1, 1175] : [79, 1310, -76, 1050];
          path(gold, lapel, 50);
          path('#b8153e', lapel, 40);
          path(cream, [s * 57, 1305, 0, 1208], 12);
        }
      }
      band('#e52b34', 870, 220, -173, 346);
      band('#ff9b19', 950, 114, -173, 346);
      for (let i = -3; i <= 3; i++) diamond(gold, i * 54, 1005, 26, 57);
      band('#ab183b', 992, 24, -173, 346);
      diamond(cream, 0, 1004, 33, 29);
      diamond(red, 0, 1004, 15);
    },
    bottom({ base, band, path, flower, oval }) {
      base('#32245c');
      band('#df2536', 892, 110);
      band('#df2536', 270, 60);
      band(gold, 336, 9);
      path('#9c244e', [-112, 910, -134, 290], 18);
      for (const [x, y, r] of [
        [-93, 519, 49],
        [47, 445, 61],
        [148, 649, 38],
      ]) {
        path(gold, [x, y + r, x, y + r * 2.15], 5);
        oval('#ff432b', x, y, r, r * 1.22);
        oval('#ffac29', x, y, r * 0.7, r * 1.2);
        oval(cream, x, y, r * 0.32, r * 1.2);
        for (const s of both) band(ink, y + s * r * 1.1 - 9, 18, x - r * 0.6, r * 1.2);
      }
      for (const [x, y, r] of [
        [-38, 710, 29],
        [-151, 382, 32],
        [123, 549, 26],
        [11, 615, 16],
        [-15, 377, 19],
      ])
        flower(x, y, r, '#ff7770', cream, 5);
    },
  },
  // Xóchitl. A black satin bomber with one marigold as wide as her back, and the face of a mask on the tee under it.
  marigold: jacket({
    sleeves: larger({ boxy: 0.1, puff: 0.3 }),
    top({ base, band, path, oval, flower, cuff }, back) {
      base('#1e1628');
      for (const s of both) path('#3a2b4c', [s * 118, 1282, s * 190, 1240, s * 262, 1158, s * 236, 1150, s * 160, 1216]);
      cuff('#ff7a12', 372, 16);
      cuff('#f0206c', 346, 16);
      if (back) {
        flower(0, 1090, 158, '#e8530c', '#e8530c', 13);
        flower(0, 1090, 120, '#ff8a12', '#ff8a12', 11);
        flower(0, 1090, 80, '#ffc21f', '#ffc21f', 9);
        oval('#f0206c', 0, 1090, 26);
        return;
      }
    },
    shirt({ base, path, oval }) {
      base('#fff6ea');
      path('#f0206c', [-62, 1180, 0, 1206, 62, 1180, 66, 1110, 40, 1036, 0, 1016, -40, 1036, -66, 1110]);
      for (const s of both) {
        path('#ffc21f', [s * 8, 1118, s * 24, 1164, s * 60, 1160, s * 56, 1112, s * 28, 1096]);
        oval('#1e1628', s * 34, 1130, 15, 12);
      }
      oval('#ffc21f', 0, 1056, 24, 13);
      oval('#1e1628', 0, 1056, 16, 7);
    },
  }),
  // Gary. Notch lapels, a white collar and a silk tie with a Utah beehive pin.
  sunday: {
    showCollar: true,
    back: true,
    top({ base, path, oval, band, cuff }, back) {
      base('#1c2b43');
      cuff('#fffaf0', 411, 28);
      if (back) {
        path('#304565', [-110, 1314, 0, 1245, 110, 1314], 26);
        path('#142238', [0, 1248, 0, 800], 5);
        return;
      }
      path('#fffcf3', [-90, 1320, 90, 1320, 0, 973]);
      path('#ac1637', [-31, 1253, 31, 1253, 14, 1213, 32, 1042, 0, 987, -32, 1042, -14, 1213]);
      for (let i = 0; i < 4; i++) path('#ee5461', [-21, 1174 - 42 * i, 21, 1195 - 42 * i], 9);
      for (const s of both) {
        const x = (d) => s * d;
        path('#344867', [x(55), 1311, x(127), 1222, x(87), 1203, x(130), 1187, -x(8), 963]);
        path('#d8e6f7', [x(61), 1306, 0, 1254, x(36), 1182]);
        path('#fffefa', [x(61), 1306, 0, 1254, x(35), 1205]);
        band('#101e34', 910, 16, x(101) - 40, 80);
      }
      band('#101e34', 800, 162, -10, 6);
      for (const y of [955, 874]) oval('#0f1627', 6, y, 11);
      band('#121c31', 1114, 9, 84, 65);
      path('#fffcf3', [86, 1123, 111, 1141, 120, 1134, 142, 1142, 146, 1123]);
      for (let i = 0; i < 4; i++) band(gold, 1092 + i * 9, 7, -23 + i * 4, 46 - i * 8);
      oval('#63172e', 0, 1099, 6);
    },
  },
  // Claude. An open shirt from a surf shop that closed in 1988: the orange fish of the reef between leaves of kelp.
  breakers: jacket({
    covers: (area) => JACKET.has(area) || area === 'cuff',
    sleeves: larger({ boxy: 0.12, puff: 0.35 }),
    top({ base, path, oval }) {
      base('#fff1d6');
      const kelp = (x, y, h, lean) => {
        path('#1f8f86', [x, y, x + lean * 0.4, y + h / 2, x + lean, y + h], 9);
        for (let i = 1; i < 6; i++) oval(i % 2 ? '#1f8f86' : '#33b5a4', x + (lean * i) / 6 + (i % 2 ? 16 : -16), y + (h * i) / 6, 22, 9, i % 2 ? 0.6 : 2.5);
      };
      for (const [x, y, h, l] of [[-196, 840, 250, 24], [-60, 960, 270, -26], [70, 830, 230, 20], [196, 980, 260, -22], [-330, 940, 200, 30], [330, 900, 220, -30]]) kelp(x, y, h, l); // prettier-ignore
      const fish = (x, y, k, d) => {
        path('#ff6a1a', [x - d * 44 * k, y, x - d * 84 * k, y + 34 * k, x - d * 72 * k, y, x - d * 84 * k, y - 34 * k]);
        path('#ff6a1a', [x - d * 34 * k, y + 20 * k, x - d * 10 * k, y + 52 * k, x + d * 26 * k, y + 22 * k]);
        oval('#ff6a1a', x, y, 54 * k, 32 * k);
        path('#ffb04a', [x + d * 14 * k, y + 28 * k, x + d * 4 * k, y, x + d * 14 * k, y - 28 * k], 7 * k);
        oval('#1d3a78', x + d * 34 * k, y + 7 * k, 7 * k);
      };
      for (const [x, y, k, d] of [[-120, 1120, 0.95, 1], [118, 1130, 1, -1], [-130, 940, 1, -1], [140, 930, 0.9, 1], [0, 1030, 0.9, 1], [-262, 1130, 0.8, -1], [262, 1130, 0.8, 1], [0, 1230, 0.7, -1]]) fish(x, y, k, d); // prettier-ignore
    },
    shirt({ base }) {
      base('#ffffff');
    },
  }),
  // Yaman. Suede as blue as the glass of a nazar, and the eye itself: one over his whole back, and a row of them all the way round him.
  nazar: jacket({
    showCollar: 0.82, // what hangs round his neck belongs into the picture of him
    sleeves: larger({ long: 0.05, boxy: 0.1, puff: 0.3 }),
    top({ base, band, path, oval, cuff }, back) {
      const [glass, milk, sky, ink, gold] = ['#1437c4', '#fffaf0', '#4cc3f2', '#141230', '#ffb92e'],
        eye = (x, y, r, tall = 1) => [[glass, 1], [milk, 0.7], [sky, 0.47], [ink, 0.24]].forEach(([c, k]) => oval(c, x, y, r * k, r * k * tall)); // prettier-ignore
      base(glass);
      // the row of eyes on a white border
      band(gold, 902, 104, -200, 400);
      band(milk, 910, 88, -200, 400);
      for (let i = -3; i <= 3; i++) eye(i * 54, 954, 25);
      band('#0e2690', 700, 202);
      // the sleeves are drawn in rings, too
      cuff(ink, 438, 30);
      cuff(sky, 412, 26);
      cuff(milk, 384, 28);
      cuff(gold, 376, 8);
      if (!back) return;
      // and the one nobody gets past
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 2 * Math.PI,
          at = (r, w) => [Math.cos(a + w) * r, 1118 + Math.sin(a + w) * r * 1.14];
        path(gold, [...at(102, -0.1), ...at(126, 0), ...at(102, 0.1)]);
      }
      oval(ink, 0, 1118, 103, 117);
      eye(0, 1118, 97, 1.14);
      oval(milk, -9, 1130, 7, 8);
    },
    shirt({ base, path }) {
      base('#f0e2c6');
      for (let x = -160; x <= 160; x += 40) path('#dac7a4', [x, 800, x, 1320], 6);
      for (let y = 840; y < 1300; y += 34) path('#dac7a4', [-20, y, 0, y + 16, 20, y], 6);
    },
  }),
  // Ruth. A down jacket: night at the bottom, the ridge under snow, and the last light over it.
  summit: jacket({
    sleeves: larger({ long: 0.02, boxy: 0.14, puff: 0.6 }),
    top({ base, path, band, cuff }, back) {
      base('#ff6a1f');
      band('#2f7fc0', 700, 400);
      for (const s of both) path('#f6fbff', [0, 1106, s * 58, 1056, s * 104, 1150, s * 180, 1064, s * 190, 990, s * 120, 1050, s * 60, 980, 0, 1030]);
      band('#1a2340', 700, 262);
      // down, sewn into rows
      for (const y of [905, 985, 1065, 1145, 1225]) {
        band('#10182c', y, 5);
      }
      for (const [s, c] of [[60, '#ff6a1f'], [130, '#ff6a1f'], [200, '#f6fbff'], [270, '#2f7fc0'], [340, '#2f7fc0'], [410, '#1a2340']]) cuff(c, s, 72); // prettier-ignore
      for (const s of [95, 165, 235, 305, 375]) cuff('#10182c', s, 5);
      if (!back) return;
      band('#2f7fc0', 966, 184, -186, 372);
      path('#8fdcf5', [-186, 1150, -120, 1186, -70, 1156, 0, 1204, 70, 1156, 120, 1186, 186, 1150]);
    },
    shirt({ base, band }) {
      base('#c9d6e6');
      for (let y = 820; y < 1320; y += 26) band('#b3c3d6', y, 5);
    },
  }),
  // Shen Wei. Wide ochre sleeves and a pieced mantle over his left shoulder.
  novice: {
    showCollar: true,
    back: true,
    sleeves: bell(1.04, 1.75),
    skirt: spread(0.05, 0.17),
    top({ base, path, band, cuff }, back) {
      base('#f59a24');
      cuff('#bc501e', 380, 37);
      cuff('#ffca51', 346, 12);
      if (!back) {
        path('#683b35', [-93, 1310, 103, 1310, 0, 1165]);
        path('#fff0cc', [-72, 1309, 0, 1200, 69, 1309], 23);
        path('#c7661a', [87, 1306, -141, 1004], 32);
      }
      const edge = [119, 1317, 67, 1210, -38, 1081, -185, 1002];
      path('#ad2c23', [...edge, -170, 809, 174, 800, 205, 1181, 175, 1279]);
      for (const x of [14, 117]) band('#db5024', 895, x > 50 ? 337 : 234, x, 10);
      for (const y of [954, 1087]) band('#db5024', y, 10, y > 1000 ? -20 : -170, y > 1000 ? 192 : 342);
      path('#87211f', edge, 55);
      path('#d13a20', edge, 40);
      path('#ffbb44', edge, 7);
    },
    bottom({ base, path, band }) {
      base('#f79a25');
      path('#b62c20', [-300, 995, 300, 995, 300, 502, 80, 622, -200, 704]);
      path('#8d241d', [-201, 720, 94, 632, 291, 524], 40);
      path('#ffb232', [-201, 720, 94, 632, 291, 524], 8);
      path('#c66016', [-90, 652, -106, 305], 19);
      path('#ffbd38', [62, 595, 97, 305], 42);
      band('#cd5f18', 300, 30);
    },
  },
  // Inonge. A bomber in the red of the festival boats with the hide of a crocodile for sleeves, and trousers in a print from the market.
  river: jacket({
    sleeves: larger({ boxy: 0.12, puff: 0.5 }),
    top({ base, path, oval, cuff }, back) {
      base('#d92a1c');
      for (const s of both) path('#f0573a', [s * 60, 1180, s * 100, 1160, s * 112, 960, s * 92, 900, s * 80, 1060]);
      for (let r = 0; r < 11; r++) cuff(r % 2 ? '#0c4a40' : '#125b4d', 72 + r * 34, 35);
      for (const s of both)
        for (let r = 0; r < 10; r++)
          for (let j = -2; j <= 2; j++) {
            // scale beside scale, along the arm
            const a = 90 + r * 34,
              n = j * 42 + (r % 2) * 21,
              [x, y] = [212 + (a - 50) * 0.7071 + n * 0.7071, 1210 - (a - 50) * 0.7071 + n * 0.7071];
            oval('#1d8a5a', s * x, y, 17, 13, s * -0.785);
          }
      if (!back) return;
      // the river, and the two eyes that look out of it
      path('#0c4a40', [-104, 1040, -88, 1092, -60, 1118, -30, 1090, 0, 1074, 30, 1090, 60, 1118, 88, 1092, 104, 1040]);
      for (const s of both) {
        oval('#ffbe26', s * 58, 1082, 22, 20);
        path('#1a1420', [s * 58, 1100, s * 58, 1064], 7);
      }
      for (let i = 0; i < 3; i++) path(i % 2 ? '#fff1cd' : '#ffbe26', [-140 + i * 24, 1026 - i * 28, -70, 1036 - i * 28, 0, 1026 - i * 28, 70, 1036 - i * 28, 140 - i * 24, 1026 - i * 28], 10);
    },
    shirt({ base }) {
      base('#1b1420');
    },
    legs: (area) => ['main', 'pocket'].includes(area),
    bottom({ base, band, path, oval, diamond }) {
      base('#14162e');
      for (let r = 0; r < 9; r++)
        for (let j = -2; j <= 2; j++) {
          const x = j * 116 + (r % 2) * 58,
            y = 70 + r * 104;
          oval('#ffbe26', x, y, 45, 45);
          oval('#d92a1c', x, y, 33, 33);
          diamond('#ffe9b0', x, y, 20, 20);
          for (const k of both) path('#1d8a5a', [x + k * 58, y + 30, x + k * 42, y + 52, x + k * 58, y + 74, x + k * 74, y + 52]);
        }
      band('#ffbe26', 40, 14);
    },
  }),
  // Magali. The yellow oilskin of the fish quay, two sizes too large, with the wind's name on the back.
  port: jacket({
    sleeves: larger({ long: 0.12, boxy: 0.14, flare: 0.06, puff: 0.4 }),
    top({ base, band, path, cuff }, back) {
      base('#ffc31f');
      for (const s of both) path('#ffdf72', [s * 112, 1282, s * 190, 1240, s * 262, 1158, s * 240, 1152, s * 160, 1216]);
      band('#16265e', 902, 50);
      band('#f4f7ff', 917, 20);
      cuff('#16265e', 330, 50);
      cuff('#f4f7ff', 330, 20);
      if (!back) return;
      const pen = { poly: (color, p) => path(color, p.flatMap(([x, y]) => [-x, y])) };
      word(pen, '#e3242b', 'MISTRAL', 0, 1136, 56, { stretch: 0.52, arch: 14, paper: '#ffc31f' });
      // the fin of a scorpion fish
      path('#e3242b', [-120, 980, -96, 1072, -66, 1020, -44, 1092, -14, 1026, 12, 1098, 36, 1026, 62, 1082, 80, 1012, 112, 1050, 120, 980]);
    },
    shirt({ base, band }) {
      base('#fff8ea');
      for (let i = 0; i < 9; i++) band('#16265e', 812 + i * 56, 25);
    },
  }),
  // Duy. Lumberjack's flannel, worn by three before him, open over a tee from a tree nursery.
  cedar: jacket({
    covers: (area) => JACKET.has(area) || area === 'cuff' || area === 'lapel',
    sleeves: larger({ long: 0.08, boxy: 0.1, puff: 0.3 }),
    top({ base, band, path, cuff }) {
      base('#c4302b');
      for (let y = 760; y < 1360; y += 92) band('#22304f', y, 40, -200, 400);
      for (let x = -184; x <= 184; x += 92) path('#7a1f35', [x, 700, x, 1340], 38);
      for (let y = 760; y < 1360; y += 92) for (let x = -184; x <= 184; x += 92) path('#141c33', [x - 19, y, x + 19, y, x + 19, y + 40, x - 19, y + 40]);
      for (let y = 826; y < 1360; y += 92) band('#ffb04a', y, 5, -200, 400);
      for (const s of both) path('#c4302b', [s * 176, 1010, s * 128, 1160, s * 150, 1290, s * 470, 1000, s * 440, 820]);
      for (let s = 60; s < 470; s += 92) cuff('#22304f', s, 40), cuff('#ffb04a', s + 46, 5);
    },
    shirt({ base, path, band }) {
      base('#eef0e2');
      for (const [y, w] of [[1050, 62], [1090, 48], [1128, 34]]) path('#3f7d3a', [-w, y, 0, y + 62, w, y]);
      band('#5a3a2e', 1022, 28, -8, 16);
    },
  }),
  // Cornelia. A long black coat that was torn once and mended in gold, with the griffin's wings stitched across the back.
  curator: jacket({
    covers: (area) => JACKET.has(area) || area === 'lapel' || area === 'cuff',
    sleeves: larger({ long: 0.42, boxy: 0.14, flare: 0.24, puff: 0.35 }),
    top({ base, path, cuff }, back) {
      base('#1b1524');
      cuff('#f7b52c', 404, 26);
      for (const s of both) path('#f7b52c', [s * 150, 1290, s * 216, 1190, s * 262, 1172, s * 318, 1062, s * 372, 1040], 8);
      path('#f7b52c', [-190, 1010, -140, 985, -118, 940, -74, 930, -60, 880, -80, 850], 8);
      path('#f7b52c', [190, 960, 148, 950, 122, 905, 84, 900, 70, 850], 8);
      path('#f7b52c', [122, 905, 134, 850], 6);
      path('#f7b52c', [-118, 940, -140, 850], 6);
      if (!back) return;
      for (const s of both) {
        for (let i = 0; i < 6; i++) {
          const a = 1.25 - i * 0.36,
            l = 150 - i * 12,
            [x, y] = [Math.cos(a), Math.sin(a)];
          path(i % 2 ? '#fff5e2' : '#f7b52c', [s * 12, 1084, s * (x * l * 0.6 - y * 15 + 12), 1084 + y * l * 0.6 + x * 15, s * (x * l + 12), 1084 + y * l, s * (x * l * 0.6 + y * 15 + 12), 1084 + y * l * 0.6 - x * 15]); // prettier-ignore
        }
      }
      path('#f7b52c', [0, 1110, 14, 1080, 0, 1000, -14, 1080]);
    },
    shirt({ base }) {
      base('#fff5e2');
    },
  }),
  // Lucien. Cream raglan sleeves on a blue body, and two rows of felt letters.
  raglan: {
    back: true,
    close: true,
    top({ base, path, band, cuff }, back) {
      base('#efe6d2');
      path('#1f4fc0', [-64, 1330, 64, 1330, 88, 1255, 172, 1105, 262, 1010, 262, 700, -262, 700, -262, 1010, -172, 1105, -88, 1255]);
      for (const s of both) path('#d6c9ae', [s * 66, 1330, s * 90, 1255, s * 174, 1105], 5);
      // seen from behind, left and right change places
      const pen = { poly: (color, p) => path(color, p.flatMap(([x, y]) => [back ? -x : x, y])) };
      word(pen, '#ff6a1f', back ? 'LUCIEN' : 'NEW YORK', 0, back ? 1110 : 1118, back ? 56 : 50, { stretch: back ? 0.72 : 0.44, arch: 24, paper: '#1f4fc0' });
      if (!back) word(pen, '#ff6a1f', 'RIPPERS', 0, 1030, 52, { stretch: 0.62, arch: 24, paper: '#1f4fc0' });
      cuff('#e0d5bd', 415, 40);
    },
  },
  // Yiming. Rows of white knots on black wool, worn open, with plain black cuffs.
  pearls: {
    back: true,
    close: true,
    top({ base, path, oval, cuff }, back) {
      base('#1e1b22');
      for (let y = 780, j = 0; y < 1340; y += 17, j++)
        for (let x = -480 + (j % 2) * 9; x < 480; x += 18) oval('#f1e9dd', x, y, 6.6, 5.4);
      if (!back) path('#1e1b22', [-70, 1340, 70, 1340, 92, 1150, 84, 700, -84, 700, -92, 1150]);
      cuff('#1e1b22', 400, 70);
    },
  },
  // Calvin. A team jacket in the stripes of a tiger, bought to grow into, and the tiger itself on the back.
  sundown: jacket({
    sleeves: larger({ long: 0.06, boxy: 0.14, puff: 0.5 }),
    top({ base, path, cuff, oval }, back) {
      base('#ff7412');
      cuff('#fff1d2', 250, 420);
      for (const s of both) path('#ff7412', [s * 60, 1340, s * 150, 1300, s * 196, 1230, s * 168, 1090, s * 60, 1000]);
      for (let s = 96; s < 400; s += 62) cuff('#1d1524', s, 25);
      if (!back) {
        for (const s of both)
          for (let i = 0; i < 4; i++) {
            const y = 1200 - i * 84;
            path('#1d1524', [s * 176, y + 16, s * 128, y + 2, s * 78, y - 24, s * 126, y - 24, s * 178, y - 12]);
          }
        return;
      }
      for (const s of both) {
        oval('#1d1524', s * 74, 1166, 34);
        oval('#ff9a3a', s * 74, 1164, 21);
      }
      oval('#1d1524', 0, 1070, 122, 112);
      oval('#ff9a3a', 0, 1070, 110, 100);
      for (const s of both) {
        oval('#fff1d2', s * 34, 1022, 42, 36);
        oval('#1d1524', s * 44, 1090, 14, 18);
        oval('#ffffff', s * 40, 1097, 5);
        for (const y of [1100, 1062, 1024]) path('#1d1524', [s * 114, y + 13, s * 70, y, s * 114, y - 11]);
      }
      for (const x of [-26, 0, 26]) path('#1d1524', [x - 9, 1168 - Math.abs(x) * 0.2, x + 9, 1168 - Math.abs(x) * 0.2, x, 1122]);
      path('#d8203a', [-17, 1054, 17, 1054, 0, 1036]);
      path('#1d1524', [-34, 1016, -14, 1006, 0, 1036, 14, 1006, 34, 1016], 7);
    },
    shirt({ base, path }) {
      base('#fff6e6');
      path('#ffb52e', Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * (i % 2 ? 20 : 46), 1108 + Math.cos((i * Math.PI) / 5) * (i % 2 ? 20 : 46)]).flat());
    },
  }),
  // Lord Ripper. A souvenir jacket: black satin, golden sleeves, and Sovereign wound across the whole back.
  sovereign: jacket({
    sleeves: larger({ long: 0.05, boxy: 0.14, puff: 0.5 }),
    top({ base, path, cuff, oval }, back) {
      base('#17131f');
      cuff('#f2ae2c', 250, 420);
      for (const s of both) path('#17131f', [s * 40, 1340, s * 140, 1306, s * 186, 1240, s * 166, 1090, s * 40, 1000]);
      for (const s of both) path('#ffd873', [s * 236, 1206, s * 300, 1130, s * 372, 1054, s * 362, 1050, s * 284, 1124]);
      cuff('#d61f35', 90, 14);
      const body = '#f2ae2c';
      if (back) path('#17131f', [-178, 1250, 178, 1250, 192, 700, -192, 700]);
      if (!back) {
        for (const s of both) {
          path('#d61f35', [s * 84, 1186, s * 116, 1156, s * 92, 1126, s * 124, 1096, s * 104, 1066], 24);
          path(body, [s * 84, 1186, s * 116, 1156, s * 92, 1126, s * 124, 1096, s * 104, 1066], 15);
        }
        return;
      }
      // the whole length of it: up, over and round, every scale a stitch
      const way = Array.from({ length: 40 }, (_, i) => {
        const t = i / 39;
        return [Math.sin(t * 7.8 + 1.6) * (104 - 40 * t), 896 + t * 262];
      });
      way.forEach(([x, y], i) => i % 2 || oval('#d61f35', x, y + 4, 15 + Math.min(i, 14) * 1.25, 14 + Math.min(i, 14) * 1.25));
      way.forEach(([x, y], i) => oval(body, x, y, 8 + Math.min(i, 14), 7 + Math.min(i, 14)));
      way.forEach(([x, y], i) => i % 3 === 1 && oval('#c97b16', x, y, 8, 5, 0.5));
      const [x, y] = way[39];
      for (const s of both) {
        path('#ffd873', [x + s * 14, y + 16, x + s * 34, y + 66, x + s * 74, y + 84, x + s * 42, y + 40, x + s * 30, y + 8]);
        path('#d61f35', [x + s * 28, y + 6, x + s * 82, y + 16, x + s * 44, y - 12, x + s * 78, y - 34, x + s * 26, y - 26]);
      }
      path(body, [x - 34, y + 16, x, y + 34, x + 34, y + 16, x + 30, y - 16, x + 20, y - 50, x - 20, y - 50, x - 30, y - 16]);
      for (const s of both) {
        path('#17131f', [x + s * 8, y - 2, x + s * 26, y + 10, x + s * 24, y - 6]);
        oval('#17131f', x + s * 9, y - 38, 4);
      }
    },
    shirt({ base }) {
      base('#fff4e2');
    },
  }),
};

// Pack only the panels this outfit needs.
for (const f of Object.values(fabrics)) f.height = (f.shirt ? 2060 : 680 + (f.back ? 680 : 0)) + (f.bottom ? 1040 : 0);
