// Full-garment prints, in millimetres on the same cutting board as the wardrobe.
// One sheet per outfit. Leave a white gutter for shoes, hair and the joined body.
import { arm } from './rig.js';
import { word } from './prints.js';
import { CLOTHS, weave } from './cloth.js';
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
const drawn = new Map();
function coat(name) {
  const [, kind, colour, under, ground, ink] = /^coat:(\w+):(#[0-9a-f]{6})(?::(\w+):(#[0-9a-f]{6}):(#[0-9a-f]{6}))?$/i.exec(name || '') || [];
  if (!kind || !Object.hasOwn(COATS, kind)) return null;
  if (!drawn.has(name))
    drawn.set(name, {
      height: under ? 1260 : 700,
      covers: (area) => ['main', 'sheen', 'line', 'seam'].includes(area),
      top: (pen) => COATS[kind](pen, colour),
      ...(Object.hasOwn(CLOTHS, under || '') && { inner: weaver(under, ground, ink, [-0.2, 0.2, 0.8, 1.35]) }),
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
  // Xochitl's Xochimilco flower boat, reflected in the hem.
  marigold: {
    sleeves: bell(0.45, 0.35),
    skirt: spread(0.34, 0.077),
    top({ base, band, path, flower, cuff }) {
      base('#fff3d8');
      cuff('#c91656', 347, 52);
      cuff('#ff9d15', 298, 14);
      path('#c91656', [-212, 1320, 212, 1320, 151, 1178, 0, 1087, -151, 1178]);
      for (let i = -3; i <= 3; i++) flower(i * 49, 1146 + 26 * Math.abs(i), 26, i % 2 ? '#ffab10' : cream, '#f16619');
      band('#007c75', 710, 249, -215, 430);
      band('#ffbe2c', 913, 13, -215, 430);
    },
    bottom({ base, path, band, oval, flower }) {
      base('#7b174e');
      band('#ea2462', 290, 145);
      band('#ff9618', 354, 40);
      band(cream, 410, 9);
      for (let i = -3; i <= 3; i++) {
        const x = i * 79,
          y = 537 + 60 * (i & 1);
        path(teal, [x - 28, 446, x + 6, y + 12], 13);
        oval('#44c198', x + 16, 470, 32, 14, 0.58);
        flower(x, y, 50, '#fa6714', cream, 10);
        flower(x, y, 34, '#ffbb1c', '#f95727', 8);
        flower(x, y + 115, 18, cream, '#ff9023');
      }
    },
  },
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
  // Claude. A wetsuit under hibiscus board shorts, with a strap for his board.
  breakers: {
    back: true,
    top({ base, path, band, cuff }, back) {
      base('#12273a');
      for (const s of both) {
        path('#028b9a', [s * 65, 1317, s * 220, 1324, s * 420, 1080, s * 267, 1060, s * 116, 1166]);
        path('#25dec1', [s * 80, 1316, s * 156, 1196, s * 289, 1094], 23);
      }
      cuff('#102038', 345, 132);
      cuff('#ff6544', 305, 31);
      cuff(cream, 336, 12);
      band('#f04e32', 820, 140, -199, 398);
      if (!back) {
        const sling = [123, 1312, 69, 1205, -179, 950];
        path('#071326', sling, 58);
        path('#394664', sling, 33);
        path('#ffbc34', [-15, 1120, -45, 1088], 39);
        path(ink, [-21, 1114, -39, 1094], 24);
      }
    },
    skirt(p, i) {
      p[i] *= 1 + 0.12 * Math.min(1, Math.max(0, (p[i + 1] - 0.49) / 0.07));
    },
    bottom({ base, path, band, flower }) {
      base('#12273a');
      band('#f04e32', 538, 460);
      band('#ffab25', 541, 33);
      band(cream, 577, 14);
      for (const s of both) {
        for (const [x, y, r] of [[123, 765, 62], [56, 635, 32], [167, 626, 24]]) {
          flower(s * x, y + s * 22, r, s > 0 ? '#ffcc44' : '#ffe7a8', '#c42e31', 5);
          path(teal, [s * x, y + s * 22 + 17, s * (x - 46), y + s * 22 + 61, s * (x - 22), y + s * 22 + 19]);
        }
      }
    },
  },
  // Cem. A potter's terracotta wrap with bands of turquoise slip.
  glaze: {
    back: true,
    top({ base, band, path, diamond, oval, cuff }, back) {
      base('#bc4628');
      cuff('#174459', 281, 118);
      cuff('#26b5b3', 291, 48);
      if (!back) {
        path('#173651', [-87, 1304, 0, 1170, 88, 1304], 44);
        path('#ffdc89', [-71, 1304, 0, 1194, 71, 1304], 15);
        path('#173651', [0, 1170, 0, 1025], 34);
        for (const y of [1113, 1063]) oval(gold, 0, y, 9);
      }
      band('#183752', 905, 128, -204, 408);
      for (let i = -3; i <= 3; i++) {
        diamond('#21b6ae', i * 79, 971, 40, 55);
        diamond(cream, i * 79, 971, 20, 30);
        oval('#bd4326', i * 79, 971, 10);
      }
      band(gold, 866, 12, -230, 460);
    },
  },
  summit: {
    top({ base, path, band, cuff }) {
      base('#245547');
      band('#449695', 1080, 270);
      for (const s of both) {
        path(cream, [0, 1100, s * 112, 1252, s * 180, 1164, s * 223, 1204, s * 350, 1050, 0, 1010]);
        path('#245547', [
          0,
          1112,
          s * 70,
          1159,
          s * 86,
          1125,
          s * 124,
          1176,
          s * 201,
          1116,
          s * 232,
          1156,
          s * 345,
          1037,
          0,
          920,
        ]);
      }
      cuff('#e57721', 342, 59);
      cuff(cream, 294, 13);
    },
  },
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
  // Inonge. Broken reflections, then the rows of scutes on Quiet Water.
  river: {
    skirt: spread(0.05, 0.11),
    top({ base, path, band, diamond }) {
      base('#025163');
      for (const [c, y] of [
        [gold, 1110],
        ['#ff7132', 1150],
        [cream, 1190],
      ])
        path(c, [-251, y + 107, -125, y + 74, 0, y, 125, y + 74, 251, y + 107], 30);
      band('#ffc830', 882, 137);
      for (let i = -2; i <= 2; i++) diamond('#e95121', i * 62, 980, 27);
    },
    bottom({ base, band, path, diamond }) {
      base('#007b82');
      for (let i = 0; i < 5; i++) {
        const y = 357 + i * 108;
        for (let j = -3; j <= 3; j++) {
          const x = j * 103 + (i % 2) * 51;
          path('#183456', [x - 54, y + 10, x, y + 65, x + 54, y + 10, x, y - 23]);
          diamond(i % 2 ? '#19b2aa' : '#ffb424', x, y + 12, 32, 23);
        }
      }
      band('#e75121', 292, 60);
      band(gold, 347, 12);
      band(gold, 876, 112);
    },
  },
  // Zohra. A mariniere under saffron oilskins. Mistral on the bib.
  port: {
    back: true,
    top({ base, band, oval, path }, back) {
      base(cream);
      for (let i = 0; i < 9; i++) band('#142c5a', 796 + i * 59, 27);
      if (back) {
        for (const s of both) path('#ef9212', [s * 94, 1300, -s * 121, 907], 39);
        band('#ffaf16', 700, 226, -183, 366);
        return;
      }
      band('#ffaf16', 700, 415, -146, 292);
      for (const s of both) {
        path('#f29a12', [s * 96, 1070, s * 92, 1315], 39);
        oval('#24344b', s * 96, 1087, 13);
      }
      path(
        '#c41d2b',
        [-45, 1020, -48, 1074, -12, 1052, 9, 1088, 24, 1053, 59, 1078, 46, 995, 98, 1049, 96, 941, 44, 981],
      );
      oval('#e93526', -13, 993, 78, 49);
      oval(cream, -53, 1004, 16);
      oval(ink, -57, 1004, 9);
      path('#922433', [-107, 905, -107, 843, 107, 843, 107, 905], 7);
    },
  },
  // Duy. Sword ferns growing up the sleeves of a rain shell.
  cedar: {
    top({ base, path, oval, cuff }) {
      base('#0c544d');
      for (const s of both) {
        path('#139582', [0, 1250, s * 211, 1310, s * 179, 861, 0, 1002]);
        path('#caf04f', [s * 370, 950, s * 130, 1264], 9);
        for (let i = 0; i < 7; i++) {
          const x = 184 + i * 27,
            y = 1196 - 35 * i;
          oval('#b4df41', s * (x - 23), y + 4, 40 - i * 2, 10, 0);
          oval('#e5f584', s * (x + 2), y + 31, 11, 43 - i * 2);
        }
      }
      cuff('#ffad21', 367, 77);
    },
  },
  // Odessa. An ivory jacket, black satin lapels and a gallery frieze at the hem.
  curator: {
    showCollar: true,
    back: true,
    skirt: spread(-0.15, 0.035),
    top({ base, path, band, cuff, oval }, back) {
      base('#fff1d7');
      cuff('#251932', 382, 64);
      cuff('#d49a43', 333, 9);
      if (back) {
        path('#d3ad95', [0, 1305, 0, 810], 5);
        return;
      }
      path('#291937', [-99, 1319, 96, 1319, -34, 948]);
      for (const s of both) {
        path('#43314e', [s * 76, 1316, s * 148, 1190, s * 94, 1185, s * 128, 1162, -34, 948]);
        path('#d49544', [s * 128, 1162, -34, 948], 6);
        for (const y of [893, 961]) oval('#be8231', s * 50, y, 11);
        band('#caa482', 854, 10, s * 112 - 38, 76);
      }
    },
    bottom({ base, band, path }) {
      base('#281830');
      for (const h of [349, 426]) band('#e5b969', h, 7);
      for (let i = -3; i < 3; i++) {
        const x = i * 66;
        path('#dea455', [x, 366, x, 416, x + 46, 416, x + 46, 387, x + 24, 387, x + 24, 366, x + 66, 366], 9);
      }
    },
  },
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
  // Calvin. Black tiger bars cut into a Cincinnati satin jacket.
  sundown: {
    top({ base, path, cuff, band }) {
      base('#ff7716');
      for (const s of both) {
        path('#ffb22b', [0, 1146, s * 296, 1300, 0, 1360]);
        for (let i = 0; i < 4; i++) {
          const x = 145 + i * 68,
            y = 1286 - i * 65;
          path('#171e2f', [
            s * x,
            y + 30,
            s * (x + 45),
            y + 12,
            s * (x + 11),
            y - 71,
            s * (x - 74),
            y - 115,
            s * (x - 23),
            y - 49,
          ]);
        }
        path('#172332', [s * 220, 1098, s * 204, 1037, s * 47, 997]);
        path('#172332', [s * 211, 991, s * 216, 951, s * 99, 942]);
      }
      cuff(ink, 400, 83);
      cuff(cream, 371, 15);
      band(ink, 804, 103, -210, 420);
      band(cream, 875, 11, -210, 420);
    },
  },
};

// Pack only the panels this outfit needs.
for (const f of Object.values(fabrics)) f.height = 680 + (f.back ? 680 : 0) + (f.bottom ? 1040 : 0);
