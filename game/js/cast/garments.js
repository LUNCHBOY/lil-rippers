// Which of our clothes somebody in a photo wears. Two witnesses: the picture compared with words (rip/maker/wear.js gives the numbers,
// garment-words.js has the words as numbers), and what was measured (likeness.js): how much of an arm or a leg is bare, whether something
// is worn open over something else, and how often light and dark change along and down the cloth.
//   judge(worn, m, kid)     { tops, top, cloth, picture, legs, shoes, hat, glasses }: a word each, or null when it is not in the picture.
//                           tops: [[word, how well it fits]...], the best first
//   ours(judged, m, kid)    the same as pieces of the wardrobe: { top, print, cloth, under, bottom, shoes, hat, glasses }
// Plain data, node can run it. The adjustments were set with about a hundred pictures of people in clothes we know, and tried on others.
import { WORDS } from './garment-words.js';
let sets = null;
/** the words come as bytes: 512 for each */
function open() {
  const bytes = (t) => Int8Array.from(atob(t), (c) => c.charCodeAt(0));
  sets = {};
  for (const [set, list] of Object.entries(WORDS))
    sets[set] = list.map(([word, bias, t]) => {
      const v = bytes(t),
        n = Math.hypot(...v);
      return { word, bias, v: Float32Array.from(v, (q) => q / n) };
    });
}
/** how well each word fits: { word: number }. pics: [[numbers, weight]...] */
function fit(set, pics) {
  if (!sets) open();
  const out = {};
  for (const { word, bias, v } of sets[set]) {
    out[word] = -bias;
    for (const [p, w] of pics) out[word] += w * 100 * p.reduce((s, q, i) => s + q * v[i], 0);
  }
  return out;
}
const best = (s) => Object.keys(s).reduce((a, b) => (s[b] > s[a] ? b : a)),
  add = (s, words, k) => words.split(' ').forEach((w) => (s[w] += k));
/** what is worn over something else */
const OVER = 'suit leather denim trench rain bomber puffer varsity track ziphoodie cardigan openshirt';
/** what a cloth looks like. busy: how often it changes */
function pattern(pic, busy, m) {
  const c = fit('cloth', [[pic, 1]]),
    calm = Math.max(0, 0.2 - busy);
  add(c, 'plain picture', 1.1 + calm * 9);
  add(c, 'check pins bands', -0.7);
  add(c, 'picture dots', busy < 0.02 ? -3.5 : -1.2);
  if (m.across > 1.5 * m.down && m.across > 7) add(c, 'pins', 2), add(c, 'bands', -1.5);
  if (m.down > 1.5 * m.across && m.down > 7) add(c, 'bands', 2), add(c, 'pins', -1.5);
  if (m.across > 18 && m.down > 14) add(c, 'check', 3);
  else if (busy < 0.2) add(c, 'check', -1.2);
  return c;
}
export function judge(worn, m, kid = 1) {
  const out = { tops: [], top: null, cloth: 'plain', picture: null, legs: null, shoes: null, hat: null, glasses: null };
  if (worn?.head) {
    const h = fit('hat', [[worn.head, 1]]),
      g = fit('glasses', [[worn.head, 1]]);
    add(h, 'backwards', -1.2);
    add(g, 'sunglasses', -1);
    out.hat = best(h);
    out.glasses = best(g);
  }
  if (worn?.legs && (m.leg?.length !== 0 || m.thigh > 0.3)) {
    const s = fit('legs', [[worn.legs, 1]]);
    if (m.thigh > 0.3) add(s, 'shorts', 1);
    if (m.shin > 0.55) add(s, 'shorts skirt', 3);
    else if (m.shin >= 0 && m.shin < 0.25) add(s, 'shorts', -4), add(s, 'skirt', -1.5);
    out.legs = best(s);
  }
  if (worn?.cloth) {
    const s = fit('top', [[worn.cloth, 0.5], [worn.whole, 0.5]]), // prettier-ignore
      bare = m.upper > 0.7,
      short = !bare && (m.upper > 0.13 || m.fore > 0.6),
      long = m.fore >= 0 && m.fore < 0.3;
    // ---- the arms
    if (bare) add(s, 'tank dress', 5), add(s, 'hoodie sweatshirt sweater turtleneck shirt layered', -4);
    else if (m.upper >= 0) add(s, 'tank', -4), add(s, 'dress', -0.5);
    if (short) add(s, 'tshirt polo', 2.2), add(s, 'openshirt romper', 0.8), add(s, 'hoodie sweatshirt sweater turtleneck cardigan', -3.5), add(s, OVER, -3);
    if (long) add(s, 'tshirt polo jersey', -1.8), add(s, 'sweatshirt sweater hoodie shirt', 0.4);
    // the upper arm all covered: sleeves of a tee end half way down
    if (m.upper >= 0 && m.upper < 0.06) add(s, 'tshirt polo jersey', -1.2);
    // ---- what the words say too rarely or too often
    add(s, 'tshirt', 0.6);
    add(s, 'shirt', 1.6);
    // a dress has no trousers under it, and nobody can be sure of one without seeing where it ends
    add(s, 'dress', out.legs === 'skirt' ? 1 : out.legs === 'shorts' || (out.legs && m.thigh >= 0 && m.thigh < 0.15) ? -9 : -2);
    add(s, 'tiedye', -4.5);
    add(s, 'turtleneck blouse rain puffer', -0.7);
    add(s, 'hoodie', 0.5);
    add(s, 'jersey varsity', -1.2);
    add(s, 'romper', 0.5 - 10 * Math.min(1, kid / 0.35));
    if (kid < 0.6) add(s, 'suit bomber dress blouse', -1.5);
    if (!m.open) add(s, 'suit', -1);
    if (m.open) add(s, 'ziphoodie openshirt suit denim rain bomber cardigan', 1.8), add(s, 'puffer varsity track', 0.8), add(s, 'turtleneck sweater sweatshirt hoodie polo tshirt', -1), add(s, 'shirt blouse dress tank', -2.5);
    else add(s, 'openshirt ziphoodie denim cardigan', -0.8);
    // ---- what the garment itself says (garb.js)
    const g = m.own;
    if (g?.sure && g.open) add(s, OVER, 2), add(s, 'tshirt layered tiedye hoodie sweatshirt sweater turtleneck polo shirt blouse tank jersey dress romper', -2.5);
    if (g?.sure && !g.open) {
      if (!g.line) add(s, 'ziphoodie openshirt cardigan suit denim bomber', -2.5), add(s, 'varsity track rain trench', -1.5);
      else add(s, 'track', 1.5), add(s, 'tshirt sweater sweatshirt hoodie turtleneck', -1.5);
    }
    // a hood or a high collar would hide this much neck
    if (g?.deep > 8 && !g.open) add(s, 'hoodie turtleneck', -1.6), add(s, 'tshirt blouse', 0.8);
    if (m.hood > 0.4) add(s, 'hoodie ziphoodie', 4), add(s, 'rain', 1.5);
    // ---- the pattern of it
    const c = pattern(worn.cloth, m.busy, m);
    out.cloth = best(c);
    // it changes a lot, and in one direction only: stripes, whatever the picture looks like
    if (g?.lost > 0.5 && g.mixed[0] > 0.2 && !g.open && m.busy > 0.2) {
      if (g.stripes > 1.6) out.cloth = 'pins';
      else if (g.stripes < 0.7) out.cloth = 'bands';
    }
    if (out.cloth === 'plaid' || out.cloth === 'check') add(s, m.open ? 'openshirt' : 'shirt', 2.2), add(s, 'sweater tiedye polo rain leather', -1.5);
    if (out.cloth === 'flowers' || out.cloth === 'dots') add(s, 'shirt blouse dress', 0.8), add(s, 'tiedye', -3);
    if (out.cloth === 'pins') add(s, 'shirt', 1.5);
    if (out.cloth === 'picture') {
      out.cloth = 'plain';
      out.picture = best(fit('picture', [[worn.cloth, 1]]));
      add(s, 'tshirt sweatshirt hoodie jersey', 0.8);
      add(s, 'shirt blouse', -1);
    }
    out.tops = Object.entries(s).sort((a, b) => b[1] - a[1]);
    out.top = out.tops[0][0];
  }
  if (worn?.feet) out.shoes = best(fit('shoes', [[worn.feet, 1]]));
  return out;
}
/** the piece of ours for a word */
export function pieceOf(word, m) {
  const long = m.fore >= 0 && m.fore < 0.3,
    bare = m.upper > 0.7,
    short = m.upper > 0.13 || m.fore > 0.6,
    shut = m.own?.sure && !m.own.open;
  // a jacket that is closed: with its collar up, and its zip painted on
  if (shut && ['bomber', 'track', 'rain', 'varsity'].includes(word)) return 'rollneck';
  return {
    tshirt: long ? 'sweat' : 'short', layered: 'tee', tiedye: 'dye', hoodie: m.open ? 'hoodie' : 'pullover', ziphoodie: 'hoodie', sweatshirt: 'sweat', sweater: 'jumper',
    turtleneck: 'rollneck', cardigan: 'openknit', polo: long ? 'polo' : 'jersey', shirt: long || !short ? 'buttoned' : 'oxford', openshirt: short ? 'bowl' : 'chore', blouse: 'airy',
    suit: 'chore', denim: 'denim', leather: 'leather', trench: 'chore', rain: 'shell', bomber: 'bomber', puffer: 'puffer', varsity: 'stadium', track: 'racer', tank: 'tank', jersey: 'jersey', dress: bare ? 'tank' : 'airy', romper: 'romper',
  }[word]; // prettier-ignore
}
/** an open one of these shows the pattern of the shirt in it */
const SHOWN = ['chore', 'bomber', 'stadium', 'racer', 'bowl', 'leather', 'denim'];
export function ours(j, m, kid = 1) {
  const o = { cloth: 'plain', under: 'plain', print: 0 };
  if (j.top) {
    o.top = pieceOf(j.top, m);
    if (j.cloth !== 'plain') {
      // open over something: whichever of the two is the busy one
      const under = m.own?.open ? m.own.mixed[1] > m.own.mixed[0] : m.calmEdge || (m.open && SHOWN.includes(o.top) && (m.busyMid > m.busySide * 1.3 || (j.top !== 'openshirt' && m.busyMid > 0.12)));
      if (m.calmEdge && !SHOWN.includes(o.top)) o.top = 'chore';
      if (under) o.under = j.cloth;
      else if (!['leather', 'denim', 'puffer', 'racer', 'bomber'].includes(o.top)) o.cloth = j.cloth;
      if (j.cloth === 'bands' && j.top === 'polo') o.top = 'rugby';
    }
    if (j.top === 'jersey') o.print = 1;
    if (j.picture && ['short', 'tee', 'sweat'].includes(o.top)) o.print = { rainbow: 'crane', words: 'arch', animal: 'cat', face: 'seer', monster: 'beast', sun: 'sun', car: 'truck', mountain: 'bike' }[j.picture] || 'arch'; // prettier-ignore
    if (o.top === 'romper') o.print = m.busy > 0.03 ? 1 : 0; // its anchors
  }
  if (j.legs) o.bottom = { jeans: 'jeans', skinny: 'slim', suit: 'pleated', chinos: 'plain', cargo: 'cargo', sweatpants: 'taper', leggings: 'narrow', wide: 'sail', shorts: m.thigh > 0.5 ? 'hotpants' : m.thigh > 0.25 ? 'midshorts' : 'shorts', skirt: m.thigh > 0.3 ? 'miniskirt' : 'kneeskirt' }[j.legs]; // prettier-ignore
  if (j.top === 'dress' && !['kneeskirt', 'miniskirt'].includes(o.bottom)) o.bottom = 'kneeskirt';
  if (j.shoes) o.shoes = { sneakers: 'fat', runners: 'runner', boots: 'boot', loafers: 'moc', sandals: 'sandal' }[j.shoes];
  if (j.hat) o.hat = { cap: 'cap', backwards: 'capback', beanie: 'fisher', other: 'cap' }[j.hat];
  if (j.glasses) o.glasses = { sunglasses: 'sunnies', square: 'square', round: 'round' }[j.glasses];
  return o;
}
