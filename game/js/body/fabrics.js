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
  // Xochitl in the ring. A marigold bursts open over her heart, and its flames run down both sides.
  marigold: {
    back: true,
    skirt: () => {},
    top({ base, band, path, oval, cuff }) {
      base('#1c1426');
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          r = i % 2 ? 205 : 150;
        path(i % 2 ? '#ff7a12' : '#ffc21f', [Math.cos(a - 0.17) * 40, 1125 + Math.sin(a - 0.17) * 40, Math.cos(a) * r, 1125 + Math.sin(a) * r, Math.cos(a + 0.17) * 40, 1125 + Math.sin(a + 0.17) * 40]);
      }
      oval('#f0206c', 0, 1125, 54);
      oval('#ffc21f', 0, 1125, 30);
      for (const s of both) {
        path('#f0206c', [s * 62, 1330, s * 104, 1240, s * 190, 1160, s * 300, 1100, s * 262, 1062, s * 160, 1128, s * 82, 1214, s * 44, 1330]);
        path('#ff7a12', [s * 200, 700, s * 128, 850, s * 170, 860, s * 112, 990, s * 176, 965, s * 150, 1080, s * 260, 960, s * 260, 700]);
      }
      band('#ffc21f', 905, 100, -230, 460);
      band('#f0206c', 925, 60, -230, 460);
      cuff('#ff7a12', 310, 20);
    },
    bottom({ base, path }) {
      base('#1c1426');
      for (const s of both) {
        path('#ff7a12', [s * 260, 1000, s * 128, 960, s * 158, 860, s * 112, 780, s * 150, 720, s * 104, 610, s * 140, 560, s * 98, 440, s * 260, 300]);
        path('#ffc21f', [s * 260, 1000, s * 158, 930, s * 180, 850, s * 142, 770, s * 172, 700, s * 136, 600, s * 160, 540, s * 126, 450, s * 260, 360]);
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
  // Claude. A wetsuit the colour of deep water, a wave of foam across it, and shorts as orange as the fish of the reef.
  breakers: {
    back: true,
    top({ base, path, band, cuff }) {
      base('#1257d6');
      for (const s of both) {
        path('#0b2f86', [s * 60, 1330, s * 200, 1330, s * 470, 1040, s * 300, 900, s * 190, 1070, s * 110, 1190]);
        path('#ff6a1a', [s * 84, 1318, s * 150, 1210, s * 300, 1070, s * 420, 960], 26);
        path('#fff6dc', [s * 104, 1322, s * 172, 1222, s * 322, 1082, s * 440, 972], 9);
      }
      const wave = [-260, 1010, -170, 1090, -90, 1100, -30, 1040, 40, 1010, 110, 1060, 180, 1130, 260, 1120, 260, 700, -260, 700];
      path('#fff6dc', wave.map((v, i) => (i % 2 && v > 700 ? v + 20 : v)));
      path('#2fc3e8', wave);
      path('#0b2f86', [-260, 940, -150, 1000, -60, 950, 40, 920, 140, 990, 260, 1010, 260, 700, -260, 700]);
      cuff('#ff6a1a', 330, 60);
      cuff('#fff6dc', 296, 10);
    },
    skirt(p, i) {
      p[i] *= 1 + 0.16 * Math.min(1, Math.max(0, (p[i + 1] - 0.49) / 0.07));
    },
    bottom({ base, path, band, flower }) {
      base('#0b2f86');
      band('#ff6a1a', 538, 470);
      band('#ffd277', 541, 30);
      band('#1257d6', 571, 26);
      for (const s of both) {
        path('#ffd277', [0, 640, s * 60, 720, s * 120, 690, s * 220, 800, s * 260, 760, s * 260, 700, s * 130, 640, s * 60, 660]);
        flower(s * 112, 850, 58, '#fff6dc', '#1257d6', 5);
      }
    },
  },
  // Yaman. A shepherd's red wool, and round his middle a sash as wide as two hands.
  glaze: {
    back: true,
    top({ base, band, path, diamond, oval, cuff }, back) {
      base('#c22b26');
      cuff('#20304f', 281, 118);
      cuff('#0f8f98', 291, 48);
      if (!back) {
        path('#fff1cd', [-60, 1320, 60, 1320, 0, 1130]);
        for (const s of both) path('#ffb92e', [s * 74, 1320, 0, 1118], 20);
        for (const y of [1075, 1035]) oval('#ffb92e', 0, y, 11);
      }
      for (const s of both) for (let i = 0; i < 4; i++) diamond(i % 2 ? '#fff1cd' : '#ffb92e', s * (112 + i * 4), 1180 - i * 46, 20, 20);
      band('#7c1a22', 838, 184, -260, 520);
      for (const [y, h, c] of [[984, 22, '#ffb92e'], [930, 34, '#0f8f98'], [878, 34, '#fff1cd'], [842, 18, '#ffb92e']]) band(c, y, h, -260, 520);
      for (let i = -4; i <= 4; i++) diamond('#20304f', i * 58, 947, 22, 15);
    },
  },
  // Ruth. The ridge under snow, right across her, and the last light behind it.
  summit: {
    back: true,
    top({ base, path, band, cuff }) {
      base('#2f7fc0');
      band('#ff6a1f', 1085, 90);
      band('#ffc46a', 1085, 34);
      for (const s of both) {
        path('#f6fbff', [0, 1130, s * 60, 1050, s * 110, 1190, s * 180, 1080, s * 250, 1200, s * 330, 1090, s * 330, 700, 0, 700]);
        path('#8fdcf5', [0, 1080, s * 60, 990, s * 108, 1120, s * 150, 1000, s * 190, 1050, s * 246, 1130, s * 270, 1000, s * 330, 1040, s * 330, 700, 0, 700]);
        path('#1a2340', [0, 980, s * 70, 900, s * 130, 990, s * 200, 900, s * 330, 960, s * 330, 700, 0, 700]);
      }
      cuff('#1a2340', 345, 70);
      cuff('#ff6a1f', 303, 16);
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
  // Inonge. The red of the festival boats, and the rows of scutes on Quiet Water.
  river: {
    skirt: spread(0.22, 0.13),
    top({ base, path, band, diamond }) {
      base('#e8361f');
      for (const [c, y] of [['#0c4a40', 1110], ['#ffbe26', 1150], ['#fff1cd', 1190]]) path(c, [-251, y + 107, -125, y + 74, 0, y, 125, y + 74, 251, y + 107], 30);
      band('#ffbe26', 872, 150);
      band('#0c4a40', 892, 110);
      for (let i = -3; i <= 3; i++) diamond('#ffbe26', i * 58, 947, 24, 46);
    },
    bottom({ base, band, path, diamond }) {
      base('#e8361f');
      for (let i = 0; i < 5; i++) {
        const y = 367 + i * 104;
        for (let j = -3; j <= 3; j++) {
          const x = j * 103 + (i % 2) * 51;
          path('#0c4a40', [x - 50, y + 12, x, y + 62, x + 50, y + 12, x, y - 26]);
          diamond(i % 2 ? '#1d8a5a' : '#ffbe26', x, y + 16, 27, 22);
        }
      }
      band('#0c4a40', 262, 78);
      for (let i = -5; i <= 5; i++) path('#fff1cd', [i * 56 - 28, 340, i * 56 + 28, 340, i * 56, 276]);
      band('#ffbe26', 338, 13);
      band('#ffbe26', 876, 112);
    },
  },
  // Magali. The stripes of a sailor, and over them the flag of the ship she thinks the market is.
  port: {
    back: true,
    top({ base, band, path, oval }, back) {
      base('#fff3dc');
      for (let i = 0; i < 9; i++) band('#16265e', 800 + i * 59, 29);
      band('#16265e', 846, 58, -260, 520);
      band('#fff3dc', 904, 46, -260, 520);
      band('#e3242b', 950, 58, -260, 520);
      if (back) return;
      oval('#ffbf2b', 0, 927, 62, 54);
      oval('#16265e', 0, 927, 48, 41);
      path('#ffbf2b', [0, 955, 0, 898], 8);
      path('#ffbf2b', [-26, 916, -14, 899, 0, 895, 14, 899, 26, 916], 8);
    },
  },
  // Duy. Lumberjack's flannel, worn by three before him.
  cedar: {
    back: true,
    top({ base, band, path, cuff }) {
      base('#c4302b');
      for (let y = 760; y < 1360; y += 92) band('#22304f', y, 40, -200, 400);
      for (let x = -184; x <= 184; x += 92) path('#7a1f35', [x, 700, x, 1340], 38);
      for (let y = 760; y < 1360; y += 92) for (let x = -184; x <= 184; x += 92) path('#141c33', [x - 19, y, x + 19, y, x + 19, y + 40, x - 19, y + 40]);
      for (let y = 826; y < 1360; y += 92) band('#ffb04a', y, 5, -200, 400);
      for (const s of both) path('#c4302b', [s * 176, 1010, s * 128, 1160, s * 150, 1290, s * 470, 1000, s * 440, 820]);
      for (let s = 60; s < 470; s += 92) cuff('#22304f', s, 40), cuff('#ffb04a', s + 46, 5);
    },
  },
  // Cornelia. A black dress that was torn once, and mended in gold like the griffin.
  curator: {
    back: true,
    skirt: spread(-0.06, 0.13),
    top({ base, path, band, cuff }) {
      base('#1b1524');
      path('#f7b52c', [-260, 1180, -150, 1120, -96, 1160, -20, 1060, 34, 1090, 90, 980, 150, 1010, 260, 900], 11);
      path('#f7b52c', [-20, 1060, -60, 980, -30, 900, -70, 800], 8);
      path('#f7b52c', [-96, 1160, -70, 1260, -90, 1330], 8);
      path('#f7b52c', [90, 980, 60, 900, 96, 800], 7);
      path('#f7b52c', [34, 1090, 80, 1190, 60, 1330], 6);
      band('#f7b52c', 912, 40, -230, 460);
      cuff('#fff5e2', 300, 14);
    },
    bottom({ base, band, path }) {
      base('#1b1524');
      path('#f7b52c', [-70, 1000, -40, 860, -92, 760, -30, 640, -76, 520, -20, 400, -50, 260], 11);
      path('#f7b52c', [96, 1000, 120, 850, 70, 740, 128, 600, 84, 470, 130, 330], 9);
      path('#f7b52c', [-92, 760, -190, 700, -260, 720], 7);
      path('#f7b52c', [-30, 640, 40, 610, 128, 600], 7);
      path('#f7b52c', [-76, 520, -150, 450, -260, 470], 7);
      path('#f7b52c', [84, 470, 20, 440, -20, 400], 7);
      band('#fff5e2', 270, 56);
      for (let i = -6; i <= 6; i++) path('#2c5fd0', [i * 44 - 15, 298, i * 44, 316, i * 44 + 15, 298, i * 44, 280]);
      band('#f7b52c', 326, 12);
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
  // Calvin. A ringmaster's coat with the stripes of a tiger, and gold cord from button to button.
  sundown: {
    back: true,
    top({ base, path, cuff, band, oval }, back) {
      base('#ff7412');
      for (const s of both) {
        for (let i = 0; i < 7; i++) {
          const y = 1290 - i * 74;
          path('#1d1524', [s * 210, y + 22, s * 150, y - 4, s * (back ? 24 : 78), y - 34, s * 146, y - 30, s * 214, y - 14]);
        }
      }
      for (let s = 40; s < 330; s += 66) cuff('#1d1524', s, 24);
      if (!back) {
        path('#fff1d2', [-52, 1340, 52, 1340, 62, 1100, 0, 800, -62, 1100]);
        for (let i = 0; i < 4; i++) {
          const y = 1190 - i * 62;
          path('#ffb52e', [-74, y + 14, 0, y - 6, 74, y + 14], 14);
          for (const s of both) oval('#ffb52e', s * 78, y + 14, 13);
        }
      }
      band('#d8203a', 862, 66, -230, 460);
      band('#ffb52e', 922, 12, -230, 460);
    },
  },
};

// Pack only the panels this outfit needs.
for (const f of Object.values(fabrics)) f.height = 680 + (f.back ? 680 : 0) + (f.bottom ? 1040 : 0);
