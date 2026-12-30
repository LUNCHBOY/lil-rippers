// Somebody made in the game: from a photo (likeness.js), by hand, or both. Everybody in the cast is a file; these are one short text, and the
// text is their id. So whoever has the id has the whole person: a save, a room, a battle, and nobody has to be told anything else.
//
//   clean(o)       a whole recipe out of anything: what we know, inside its limits. The rest is as in FIRST
//   idOf(recipe)   'me1' and about a hundred letters, and up to 330 more for a top out of a photo        recipeOf(id)   and back, or null
//   entryOf(id)    somebody like cast/p01.js, with that id. Always the same object for the same id. null for anything else, also from a stranger
//   isMade(id)
//   roll(rnd)      anybody at all
// Plain data: no three.js and no page, node can run it. FIELDS only ever grows at its end, or the ids people have already change their looks.
import { find } from '../body/wardrobe.js';
import { EYES, BROWS, RESTS } from '../body/face.js';
import { dye, SKINS, HAIR_COLS, CLOTH } from './mine.js';
import { cleanName } from './names.js';
import { CLOTHS, UNDER } from '../body/cloth.js';
import { unpack as garbOf, MOST as GARB } from '../body/garb.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const pick = (list, first = list[0]) => ({ kind: 'pick', list, first, n: 1 }),
  /** 0 to 63 between the two */
  range = (a, b, first) => ({ kind: 'range', a, b, first, n: 1 }),
  colour = (first) => ({ kind: 'colour', first, n: 4 });
export const SPECIALS = ['swap', 'freeze', 'steer', 'giant', 'rewind', 'volley', 'ghost', 'roller', 'pinball', 'zip', 'bubble', 'wall', 'portal', 'anchor', 'corner', 'echo']; // prettier-ignore
/** whose way of walking, winning and losing they have */
export const MANNERS = { springy: ['springy', 'p01'], dancer: ['dancer', 'p02'], calm: ['lazy', 'p03'], showoff: ['showoff', 'p04'], runner: ['runner', 'p05'], sturdy: ['heavy', 'p06'], loose: ['loose', 'p08'], steady: ['steady', 'p09'], quiet: ['sneaky', 'p11'], lanky: ['lanky', 'p15'] }; // prettier-ignore
// the first: anim/poses.js WAYS
export const FIELDS = {
  sig: pick(SPECIALS),
  hand: pick(['right', 'left']),
  manner: pick(Object.keys(MANNERS)),
  // ---- body
  skin: colour('#f9c7a8'),
  height: range(0.95, 2.0, 1.74),
  weight: range(-0.35, 0.7, 0),
  shoulders: range(-0.5, 2.6, 0.2),
  // ---- face
  shape: pick(['soft', 'oval', 'long', 'round', 'square', 'heart']),
  long: range(-0.12, 0.12, 0),
  wide: range(-0.05, 0.05, 0),
  jaw: range(-0.7, 1, 0),
  chin: range(-0.7, 0.8, 0),
  cheeks: range(-0.7, 0.8, 0),
  creases: range(0, 0.6, 0),
  eyes: pick(['upright', 'tall', 'almond', 'bean', 'small', 'natural', 'gentle', 'deep', 'crescent', 'round', 'hooded', 'upswept', 'snug', 'drooping', 'slim', 'rainbow', 'domed', 'level', 'open', 'inset', 'swept', 'bead', 'still', 'leaf', 'pip', 'folded', 'mellow', 'moon', 'oblong', 'winged', 'warm', 'merry', 'smooth']), // prettier-ignore
  eyeSize: range(0.8, 1.2, 1),
  gap: range(0.92, 1.12, 1.02),
  eyeCol: colour('#2a1912'),
  lash: range(0, 1, 0.35),
  brows: pick(['soft', 'thick', 'straight', 'bar', 'arch', 'thin', 'wing', 'corner', 'roof', 'slope', 'long', 'bold']),
  browSize: range(0.7, 1.4, 1),
  browY: range(-1.3, 0.5, -0.4),
  browCol: colour('#4d2e20'),
  nose: pick(['soft', 'button', 'long', 'straight', 'broad', 'hook', 'child']),
  noseSize: range(0, 1, 0.45),
  mouth: pick(['wide', 'plain', 'small', 'full']),
  mouthW: range(0.8, 1.2, 1.06),
  lips: range(0.2, 1.3, 0.6),
  lipCol: colour('#000000'), // black: their own, as the skin has it
  rest: pick(['smile', 'kind', 'warm', 'grin', 'level', 'smirk', 'easy', 'calm', 'little', 'beam', 'cat', 'fang', 'bunny', 'pout', 'ooh', 'teeth', 'gap', 'cheese', 'laugh', 'lick'], 'teeth'), // prettier-ignore
  blush: range(0.2, 1.1, 0.7),
  freckles: pick([0, 1]),
  glasses: pick(['none', 'round', 'square', 'sunnies']),
  glassCol: colour('#1f1a24'),
  beard: pick(['none', 'shadow', 'stubble', 'short', 'full', 'goatee', 'sideburns', 'scruff', 'circle', 'bush', 'long']),
  stache: pick(['none', 'down', 'up']),
  beardCol: colour('#5a3b30'),
  // ---- hair
  hair: pick(['chop', 'waves', 'curtain', 'sleek', 'loose', 'drape', 'shag', 'bob', 'tot', 'gust', 'mop', 'comb', 'lob', 'flow', 'fuzz', 'ebb', 'fringe', 'honey', 'pixie', 'shortcrop', 'backflow', 'none', 'tousle', 'crew', 'cloud', 'bun', 'lowbun', 'braid', 'topknot', 'pony', 'buzz', 'ring', 'sidepart', 'quiff', 'rough', 'curltop', 'afro', 'twists', 'midwave', 'midsleek', 'ringlets', 'curlbob', 'lowknot', 'plaits']), // prettier-ignore
  hairCol: colour('#4a3028'),
  tipCol: colour('#000000'), // black: the ends are like the rest
  // ---- what they wear
  hat: pick(['none', 'cap', 'capback', 'fisher', 'woolly', 'kerchief', 'trucker', 'flatcap']),
  hatCol: colour('#2b4fd8'),
  top: pick(['short', 'tee', 'hoodie', 'chore', 'shell', 'wind', 'block', 'bomber', 'dye', 'bowl', 'stadium', 'jersey', 'racer', 'jumper', 'rugby', 'polo', 'close', 'sweat', 'oxford', 'pullover', 'knit', 'airy', 'tank', 'romper', 'rollneck', 'openknit', 'buttoned', 'leather', 'denim', 'puffer', 'vest', 'quilted', 'blazer', 'overcoat', 'overshirt']), // prettier-ignore
  topA: colour('#f2552c'),
  topB: colour('#fff1d6'),
  print: pick([1, 0, 'arch', 'sun', 'crane', 'cat', 'beast', 'seer', 'truck', 'bike']), // 1: the one it comes with
  bottom: pick(['jeans', 'stack', 'cargo', 'pleated', 'sail', 'taper', 'track', 'flare', 'plain', 'crop', 'barrel', 'slim', 'turnup', 'chute', 'belted', 'charms', 'quilt', 'canvas', 'worker', 'panel', 'narrow', 'shorts', 'kneeskirt', 'midshorts', 'hotpants', 'miniskirt', 'maxiskirt']), // prettier-ignore
  botA: colour('#3d4f9e'),
  botB: colour('#475bab'),
  shoes: pick(['fat', 'runner', 'boot', 'moc', 'sandal']),
  shoeA: colour('#fff4e4'),
  shoeB: colour('#f2552c'),
  extra: pick(['none', 'shades', 'pendant', 'locket', 'hipbag', 'sling', 'tie', 'scarf']),
  // ---- since the clothes are read from the photo, too. Ids from before end here
  cloth: pick(['plain', ...Object.keys(CLOTHS)]), // what the top is made of
  under: pick(['plain', ...Object.keys(UNDER)]), // and the shirt under an open one
  topC: colour('#000000'), // the colour of either pattern. Black: one that goes with it
  // ---- since each piece is found by itself
  extraCol: colour('#000000'), // of a scarf or a tie. Black: the one it comes with
  // ---- since trousers and shoes are read from the photo, too
  botCloth: pick(['plain', ...Object.keys(CLOTHS)]),
  botC: colour('#000000'), // the colour of that pattern
  sole: colour('#000000'), // black: the one that goes with the shoe
};
/**
 * What there is to choose from, in the order it is shown: from short to long, from thin to warm, from plain to grand. The lists above only ever grow, at the end,
 * because ids count in them. Never more than 30 of anything, or nobody finds theirs. What is not here looks too much like something that is; whoever wears it keeps it
 */
export const SHOWN = {
  shape: ['oval', 'soft', 'round', 'heart', 'square', 'long'],
  eyes: ['round', 'moon', 'upright', 'oblong', 'open', 'winged', 'almond', 'crescent', 'hooded', 'slim', 'drooping', 'natural', 'small', 'rainbow'],
  brows: ['thin', 'soft', 'arch', 'wing', 'straight', 'thick', 'bold', 'bar'],
  nose: ['child', 'button', 'soft', 'straight', 'long', 'broad', 'hook'],
  rest: ['calm', 'little', 'beam', 'cat', 'fang', 'bunny', 'pout', 'ooh', 'teeth', 'gap', 'cheese', 'laugh', 'lick'], // shut, then open
  hair: [
    'none', 'ring', 'buzz', 'rough', 'sidepart', 'comb', 'quiff', 'gust', 'pixie', 'fringe', 'curltop', 'mop', 'twists', 'afro', 'cloud', // short, then curly
    'chop', 'bob', 'tot', 'curlbob', 'midsleek', 'midwave', 'shag', 'curtain', 'sleek', 'loose', 'ringlets', // longer
    'pony', 'topknot', 'lowknot', 'plaits', // tied
  ],
  beard: ['none', 'stubble', 'scruff', 'goatee', 'circle', 'short', 'bush', 'long'],
  hat: ['none', 'cap', 'capback', 'trucker', 'flatcap', 'fisher', 'woolly', 'kerchief'],
  top: [
    'tank', 'short', 'tee', 'dye', 'jersey', 'polo', 'oxford', 'buttoned', 'airy', // shirts
    'close', 'rollneck', 'jumper', 'rugby', 'sweat', 'pullover', 'hoodie', 'openknit', // knits and sweats
    'overshirt', 'denim', 'chore', 'leather', 'bomber', 'stadium', 'racer', 'wind', 'vest', 'quilted', 'puffer', 'blazer', 'overcoat', // jackets
  ],
  bottom: ['hotpants', 'midshorts', 'shorts', 'crop', 'narrow', 'slim', 'turnup', 'track', 'jeans', 'sail', 'flare', 'cargo', 'chute', 'charms', 'miniskirt', 'kneeskirt', 'maxiskirt'],
  shoes: ['runner', 'fat', 'moc', 'boot', 'sandal'],
  extra: ['none', 'pendant', 'locket', 'scarf', 'tie', 'shades', 'sling', 'hipbag'],
}; // prettier-ignore
const KEYS = Object.keys(FIELDS),
  LONG = KEYS.reduce((n, k) => n + FIELDS[k].n, 0),
  OLD = [LONG - 19, LONG - 13, LONG - 9], // how long ids were before something was added: those people are as they always were
  isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v),
  own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
export const NONE = '#000000'; // in lipCol and tipCol
export const FIRST = Object.freeze(Object.fromEntries(KEYS.map((k) => [k, FIELDS[k].first])));
/** a number is one of 64 steps, so a recipe is the same before and after it has travelled */
const snap = (f, v) => Math.round(((Math.min(f.b, Math.max(f.a, v)) - f.a) / (f.b - f.a)) * 63),
  value = (f, i) => +(f.a + ((f.b - f.a) * i) / 63).toFixed(4);
export function clean(o) {
  if (!o || typeof o !== 'object') o = {};
  const out = { name: [...cleanName(own(o, 'name'))].slice(0, 16).join('').trim() };
  for (const k of KEYS) {
    const f = FIELDS[k],
      v = own(o, k);
    if (f.kind === 'pick') out[k] = f.list.includes(v) ? v : f.first;
    else if (f.kind === 'colour') out[k] = isHex(v) ? v.toLowerCase() : f.first;
    else out[k] = value(f, snap(f, Number.isFinite(v) ? v : f.first));
  }
  // the top as it was in the photo, when it is from one: body/garb.js
  const g = own(o, 'garb');
  out.garb = g && garbOf(g) ? g : '';
  return out;
}
const MARK = 'me1',
  // a name may be in any language: its bytes, six bits at a time
  pack = (s) => {
    let t = '',
      b = 0,
      n = 0;
    for (const v of new TextEncoder().encode(s)) {
      b = (b << 8) | v;
      n += 8;
      while (n >= 6) (n -= 6), (t += ABC[(b >> n) & 63]);
      b &= (1 << n) - 1;
    }
    return n ? t + ABC[(b << (6 - n)) & 63] : t;
  },
  unpack = (t) => {
    const l = [];
    let b = 0,
      n = 0;
    for (const c of t) {
      b = (b << 6) | ABC.indexOf(c);
      n += 6;
      if (n >= 8) (n -= 8), l.push((b >> n) & 255);
      b &= (1 << n) - 1;
    }
    return new TextDecoder().decode(new Uint8Array(l));
  },
  SHAPE = new RegExp(`^${MARK}(?:${[LONG, ...OLD].map((n) => `[\\w-]{${n}}`).join('|')})\\.[\\w-]{0,90}(?:\\.[\\w-]{16,${GARB}})?$`);
export function idOf(recipe) {
  const o = clean(recipe);
  let t = MARK;
  for (const k of KEYS) {
    const f = FIELDS[k];
    if (f.kind === 'pick') t += ABC[f.list.indexOf(o[k])];
    else if (f.kind === 'range') t += ABC[snap(f, o[k])];
    else for (let v = parseInt(o[k].slice(1), 16), i = 18; i >= 0; i -= 6) t += ABC[(v >> i) & 63];
  }
  return t + '.' + pack(o.name) + (o.garb && '.' + o.garb);
}
export const isMade = (id) => typeof id === 'string' && SHAPE.test(id);
export function recipeOf(id) {
  if (!isMade(id)) return null;
  const o = {},
    end = id.indexOf('.');
  let i = MARK.length;
  for (const k of KEYS) {
    if (i >= end) break;
    const f = FIELDS[k],
      q = [...id.slice(i, (i += f.n))].map((c) => ABC.indexOf(c));
    if (f.kind === 'pick') o[k] = f.list[q[0]];
    else if (f.kind === 'range') o[k] = value(f, q[0]);
    else o[k] = '#' + q.reduce((v, c) => v * 64 + c, 0).toString(16).padStart(6, '0');
  }
  const [, name, garb] = id.split('.');
  o.name = unpack(name);
  o.garb = garb;
  return clean(o);
}

// ---------- a recipe becomes somebody ----------
const num = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), // prettier-ignore
  lum = (h) => num(h).reduce((s, v, i) => s + (v / 255) * [0.3, 0.59, 0.11][i], 0),
  blend = (a, b, k) => hex(num(a).map((v, i) => v + (num(b)[i] - v) * k)),
  far = (a, b) => Math.hypot(...num(a).map((v, i) => v - num(b)[i]));
/** the light strands: as far from the hair as they are in the cast, dark hair violet, light hair creamy */
export const strands = (c) => (lum(c) < 0.16 ? blend(c, '#8b7a96', 0.36) : lum(c) > 0.62 ? blend(c, '#fffaf0', 0.55) : blend(c, num(c)[2] > num(c)[1] * 1.25 ? '#ffb4dc' : '#f0c48c', 0.34)); // prettier-ignore
/** what stands out most of what they wear: their colour on every screen */
function shown(o) {
  const life = (h) => {
    const n = num(h);
    return (Math.max(...n) - Math.min(...n)) * (lum(h) > 0.8 || lum(h) < 0.12 ? 0.4 : 1);
  };
  const dyed = life(o.hairCol) > 120 ? [o.hairCol] : [],
    best = [o.topA, ...dyed, o.hat !== 'none' ? o.hatCol : o.topA, o.topB, o.botA, o.shoeB].reduce((a, b) => (life(b) > life(a) + 20 ? b : a)); // prettier-ignore
  return life(best) > 55 ? best : '#f2552c';
}
/** a print has to stand out from the cloth it is on */
const stand = (list, a, d = 70) => list?.map((v) => (far(v, a) < d ? (lum(a) > 0.55 ? '#1e1b45' : '#fff6ea') : v)),
  inks = (id, a) => stand(find('top', id).inks, a);
/** open over a shirt or a tee. On these three what is under them cannot be drawn on */
export const OPEN = ['hoodie', 'chore', 'shell', 'wind', 'block', 'bomber', 'bowl', 'stadium', 'racer', 'leather', 'denim', 'puffer', 'vest', 'quilted', 'blazer', 'overcoat', 'overshirt'],
  BARE = ['hoodie', 'shell', 'wind', 'puffer', 'quilted'];
/** drawn in their own cloth: no other pattern on them, save on those that are woven */
export const COATS = ['leather', 'denim', 'puffer', 'vest', 'quilted', 'blazer', 'overcoat'],
  WOVEN = ['blazer', 'overcoat'],
  SKIRTS = ['kneeskirt', 'miniskirt', 'maxiskirt'];
/** a top and a skirt of one colour are a dress, and its pattern goes all the way down */
const dress = (o) => SKIRTS.includes(o.bottom) && o.botA === o.topA && !OPEN.includes(o.top);
/** the colour a pattern has on its ground: the chosen one, or cream or ink */
export const patterned = (o, ground) => (o.topC !== NONE ? o.topC : lum(ground) > 0.55 ? '#2b2f6b' : '#fff1d6');
/** these have a front to put any picture on. The colours of a picture are those it has in the cast */
export const PICTURED = ['short', 'tee', 'sweat'];
const INKS = { arch: ['#1e1b45', '#f2552c', '#ffd56b'], sun: ['#e2432f', '#fff1d6', '#1e1b45'], crane: ['#ff8a3c', '#ffd56b', '#fff6ea'], cat: ['#e0262c', '#2a1a22', '#f4ecc0'], beast: ['#ef5a2a', '#2a52c8', '#f4f1f3', '#2a2433'], seer: ['#4a5478', '#d6333a', '#f0913f', '#f8d36a', '#7fa3dc', '#231d2c', '#efe6d6'], truck: ['#4e78b8', '#252936', '#4568a2'], bike: ['#b366c9', '#f4f1ea', '#d6d2dc'] }; // prettier-ignore
/** a pattern on what is on the legs lies on the same sheet as the top. A picture on the front has a sheet of its own, and it came first */
function outfit(o) {
  const t = topOf(o);
  if (o.botCloth === 'plain' || o.top === 'romper' || (!t.fabric && t.print !== 'none' && find('top', o.top).print)) return t;
  t.print = 'none';
  t.fabric = `${t.fabric || ''}|legs:${o.botCloth}:${o.botA}:${o.botC !== NONE ? o.botC : patterned({ topC: NONE }, o.botA)}`;
  return t;
}
function topOf(o) {
  const t = { id: o.top, colors: dye('top', o.top, o.topA, o.topB), inks: inks(o.top, o.topA) };
  if (!o.print || o.top === 'pullover') t.print = 'none';
  else if (o.print !== 1) (t.print = PICTURED.includes(o.top) ? o.print : 'none'), (t.inks = stand(INKS[o.print], o.topA, 110));
  if (o.garb && o.cloth === 'plain') {
    t.fabric = `garb:${o.topA}:${o.garb}:${o.skin}:${o.topB}`;
    t.print = 'none';
    return t;
  }
  const coat = COATS.includes(o.top);
  if (coat) (t.fabric = `coat:${{ vest: 'denim', quilted: 'puffer' }[o.top] || o.top}${WOVEN.includes(o.top) && o.cloth !== 'plain' ? `~${o.cloth}~${patterned(o, o.topA)}` : ''}:${o.topA}`), (t.print = 'none');
  if (coat && o.under !== 'plain' && !BARE.includes(o.top) && (o.under !== 'tie' || WOVEN.includes(o.top))) t.fabric += `:${o.under}:${o.topB}:${patterned(o, o.topB)}`;
  if (coat) return t;
  if (o.cloth !== 'plain') {
    t.fabric = `cloth:${o.cloth}:${o.topA}:${patterned(o, o.topA)}${dress(o) ? ':dress' : ''}`;
    t.print = 'none';
    // a sewn-in stripe would lie across the pattern
    if (['oxford', 'jumper', 'rugby', 'knit'].includes(o.top)) t.colors.stripe = o.topA;
  } else if (Object.hasOwn(CLOTHS, o.under) && OPEN.includes(o.top) && !BARE.includes(o.top)) {
    t.print = 'cloth-' + o.under;
    t.inks = [patterned(o, o.topB), o.topB];
  }
  return t;
}
/** children: a larger head, shorter limbs, as the two in the cast have them */
function growth(h) {
  const k = Math.max(0, Math.min(1, (1.5 - h) / 0.45));
  return k ? { age: Math.round(16 - 12 * k), limbs: { leg: 1 - 0.14 * k, arm: 1 - 0.08 * k, hand: 1 - 0.1 * k } } : null;
}
function build(o, id) {
  const made = EYES[o.eyes],
    light = lum(o.hairCol) > 0.6;
  return {
    id,
    made: true,
    name: o.name || 'You',
    hand: o.hand,
    look: {
      face: {
        shape: o.shape, long: o.long, wide: o.wide, jaw: o.jaw, chin: o.chin, cheeks: o.cheeks,
        ...(o.creases > 0.05 && { creases: o.creases }),
        ...(o.weight > 0.35 && { neck: (o.weight - 0.35) * 2 }),
        eyes: o.eyes, eyeSize: o.eyeSize, gap: o.gap, eye: o.eyeCol, lid: made.bow ? 1.2 : 1.1, mild: 0.8,
        lashes: 0.6 + 0.5 * o.lash, wing: 0.9 * o.lash * o.lash + 0.05,
        brows: o.brows, browSize: o.browSize, browY: o.browY, brow: o.browCol,
        nose: o.nose, noseSize: o.noseSize, mouth: o.mouth, mouthW: o.mouthW, lips: o.lips,
        ...(o.lipCol !== NONE && { lipColor: o.lipCol }),
        rest: RESTS['folk-' + o.rest]?.chosen ? 'folk-' + o.rest : o.rest, blush: o.blush,
        ...(o.freckles && { freckles: 1 }),
        ...(o.glasses !== 'none' && { glasses: o.glasses === 'sunnies' ? { shape: 'sunnies', colors: { main: o.glassCol, lens: '#2f2d42', glint: '#8d89ae' } } : { shape: o.glasses, color: o.glassCol } }),
        ...(o.beard !== 'none' && { beard: { style: o.beard, color: o.beardCol, ...(o.beard === 'shadow' && { amount: 0.13 }), ...(o.beard === 'stubble' && { amount: 0.26 }), ...(o.beard === 'scruff' && { amount: 0.52 }) } }),
        // a circle beard is one with the moustache
        ...((o.stache !== 'none' || o.beard === 'circle') && { stache: { color: o.beardCol, ...(o.stache === 'up' && { up: 1 }) } }),
      },
      hair: {
        style: o.hair === 'twists' && o.hat !== 'none' ? 'curltop' : o.hair, // twists that stand up come through a hat in scraps
        color: o.hairCol, color2: strands(o.hairCol),
        ...(o.tipCol !== NONE && (o.hair === 'shag' ? { ends: o.tipCol } : { tip: o.tipCol })),
        ...(['honey', 'pixie', 'shortcrop'].includes(o.hair) && { root: light ? blend(o.hairCol, '#5a3c22', 0.42) : blend(o.hairCol, '#b49a86', 0.25) }),
      },
      body: { skin: o.skin, height: o.height, weight: o.weight, shoulders: o.shoulders, ...growth(o.height) },
      wear: {
        hat: o.hat === 'none' ? null : { id: o.hat, colors: capped(o.hat, o.hatCol) },
        top: outfit(o),
        bottom: o.top === 'romper' ? { id: 'none', colors: {} } : { id: o.bottom, colors: dye('bottom', o.bottom, o.botA, o.botB) },
        shoes: { id: o.shoes, colors: { ...dye('shoes', o.shoes, o.shoeA, o.shoeB), ...(o.sole !== NONE && { sole: o.sole }) } },
        extra: o.extra === 'none' ? [] : [{ id: o.extra, ...(o.extraCol !== NONE && TINTED[o.extra] && { colors: TINTED[o.extra](o.extraCol) }) }],
      },
    },
    moves: MANNERS[o.manner][0],
    way: MANNERS[o.manner][1],
    stats: { arm: 6, aim: 6, hands: 6, speed: 6, jump: 6, spin: 6 },
    sig: o.sig,
    colour: shown(o),
  }; // prettier-ignore
}
/** these may have any colour */
export const TINTED = { scarf: (c) => ({ main: c, trim: blend(c, '#1e1b45', 0.14) }), tie: (c) => ({ main: c, knot: c, flower: c, petal: c }) };
/** a hat in one colour, its badge in cream or ink */
function capped(id, c) {
  const dark = blend(c, '#1e1b45', 0.22),
    mark = lum(c) > 0.6 ? '#2a1a2c' : '#fff6e6';
  if (id === 'kerchief') return { main: c, dot: lum(c) > 0.6 ? '#2b2f6b' : '#fff1d6' };
  if (id === 'flatcap') return { main: c, stripe: blend(c, '#1e1b45', 0.12), brim: dark };
  if (id === 'trucker') return { main: c, brim: lum(c) > 0.6 ? dark : '#fff1dc' };
  return id === 'fisher' || id === 'woolly' ? { main: c, cuff: blend(c, '#fff6ea', 0.16), rib: dark, tag: mark } : { main: c, brim: dark, logo: mark, wave: c, button: dark, seam: blend(c, '#1e1b45', 0.36) }; // prettier-ignore
}
const known = new Map();
export function entryOf(id) {
  if (known.has(id)) return known.get(id);
  const o = recipeOf(id);
  if (!o) return null;
  // the id as we would write it, whatever came in. One from before keeps its own: a save knows them by it
  const now = idOf(o),
    e = build(o, id.indexOf('.') < now.indexOf('.') ? id : now);
  if (known.size > 400) known.clear();
  known.set(id, e);
  known.set(e.id, e);
  return e;
}
/** the same, for somebody who is still being made */
export const preview = (recipe) => build(clean(recipe), 'me');
export function roll(rnd = Math.random, keep = {}) {
  const one = (l) => l[Math.floor(rnd() * l.length)],
    o = {};
  for (const k of KEYS) if (FIELDS[k].kind === 'pick') o[k] = one(SHOWN[k] || FIELDS[k].list);
    else if (FIELDS[k].kind === 'range') {
      // near the middle more often than at the ends
      const f = FIELDS[k];
      o[k] = f.first + ((rnd() + rnd()) / 2 - 0.5) * (f.b - f.a) * 0.9;
    }
  o.mouth = 'plain';
  o.height = 1.58 + rnd() * 0.32;
  o.skin = one(SKINS)[1];
  o.hairCol = one(rnd() < 0.75 ? HAIR_COLS.slice(0, 6) : HAIR_COLS)[1];
  o.browCol = lum(o.hairCol) > 0.45 ? blend(o.hairCol, '#5a3c22', 0.5) : o.hairCol;
  o.beardCol = o.browCol;
  if (rnd() < 0.8) o.beard = 'none';
  if (rnd() < 0.9) o.stache = 'none';
  if (rnd() < 0.7) o.glasses = 'none';
  if (rnd() < 0.75) o.hat = 'none';
  if (rnd() < 0.6) o.extra = 'none';
  if (rnd() < 0.8) o.freckles = 0;
  if (rnd() < 0.7) o.cloth = 'plain';
  if (rnd() < 0.5) o.under = 'plain';
  if (rnd() < 0.85) o.botCloth = 'plain';
  o.topC = o.botC = o.sole = NONE;
  if (o.hair === 'none' || o.hair === 'ring') o.hair = one(['sidepart', 'mop', 'bob', 'gust']);
  o.creases = 0;
  const apart = (from, d) => one(CLOTH.filter(([, c]) => from.every((q) => far(c, q) > d)))[1];
  o.topA = one(CLOTH)[1];
  o.topB = apart([o.topA], 170);
  o.botA = apart([o.topA], 150);
  o.botB = apart([o.botA], 120);
  o.shoeA = one(['#fff4e4', '#2f2b38', '#6d5a44', '#c22a48', '#2b3a78']);
  o.shoeB = apart([o.shoeA], 150);
  o.hatCol = one(CLOTH)[1];
  return clean({ ...o, ...keep });
}
