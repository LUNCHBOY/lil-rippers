// Which of our clothes somebody in a photo wears. Two witnesses: the picture compared with words (rip/maker/wear.js gives the numbers,
// garment-words.js has the words as numbers), and what was measured (likeness.js): how much of an arm or a leg is bare, whether something
// is worn open over something else, and how often light and dark change along and down the cloth.
//   judge(worn, m, kid)     { top, cloth, picture, legs, shoes, hat, glasses }: a word each, or null when it is not in the picture
//   ours(judged, m, kid)    the same as pieces of the wardrobe: { top, print, cloth, under, bottom, shoes, hat, glasses }
// Plain data, node can run it. The adjustments were set by trying about eighty pictures of people in clothes we know.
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
export function judge(worn, m, kid = 1) {
  const out = { top: null, cloth: 'plain', picture: null, legs: null, shoes: null, hat: null, glasses: null };
  if (worn?.head) {
    const h = fit('hat', [[worn.head, 1]]),
      g = fit('glasses', [[worn.head, 1]]);
    add(h, 'backwards', -1.2);
    add(g, 'sunglasses', -1);
    out.hat = best(h);
    out.glasses = best(g);
  }
  if (worn?.cloth) {
    const s = fit('top', [[worn.cloth, 0.5], [worn.whole, 0.5]]), // prettier-ignore
      bare = m.upper > 0.7,
      short = !bare && (m.upper > 0.13 || m.fore > 0.6),
      long = m.fore >= 0 && m.fore < 0.3;
    if (bare) add(s, 'tank dress', 5), add(s, 'hoodie ziphoodie sweatshirt sweater turtleneck cardigan suit denim rain bomber puffer varsity track shirt layered', -4);
    else if (m.upper >= 0) add(s, 'tank', -4), add(s, 'dress', -1.5);
    if (short) add(s, 'tshirt polo', 2.2), add(s, 'openshirt romper', 0.8), add(s, 'hoodie ziphoodie sweatshirt sweater turtleneck cardigan suit denim rain bomber puffer varsity track', -3.5);
    if (long) add(s, 'tshirt polo jersey', -1.8), add(s, 'sweatshirt sweater hoodie shirt', 0.4);
    // a crew neck tee is what most people wear, and what the words say the least about
    add(s, 'tshirt', 0.6);
    add(s, 'shirt', 1.6);
    add(s, 'dress', -1.5);
    if (!m.open) add(s, 'suit', -1);
    // the upper arm all covered: sleeves of a tee end half way down
    if (m.upper >= 0 && m.upper < 0.06) add(s, 'tshirt polo jersey', -1.2);
    add(s, 'tiedye', -4.5);
    add(s, 'turtleneck blouse rain puffer', -0.7);
    add(s, 'hoodie', 0.5);
    add(s, 'jersey varsity', -1.2);
    add(s, 'romper', 0.5 - 10 * Math.min(1, kid / 0.35));
    if (kid < 0.6) add(s, 'suit bomber dress blouse', -1.5);
    if (m.open) add(s, 'ziphoodie openshirt suit denim rain bomber cardigan', 1.8), add(s, 'puffer varsity track', 0.8), add(s, 'turtleneck sweater sweatshirt hoodie polo tshirt', -1), add(s, 'shirt blouse dress tank', -2.5);
    else add(s, 'openshirt ziphoodie denim cardigan', -0.8);
    // the pattern
    const c = fit('cloth', [[worn.cloth, 1]]),
      calm = Math.max(0, 0.2 - m.busy);
    add(c, 'plain picture', 1.1 + calm * 9);
    add(c, 'check pins bands', -0.7);
    add(c, 'picture dots', m.busy < 0.02 ? -3.5 : -1.2);
    if (m.across > 1.5 * m.down && m.across > 7) add(c, 'pins', 2), add(c, 'bands', -1.5);
    if (m.down > 1.5 * m.across && m.down > 7) add(c, 'bands', 2), add(c, 'pins', -1.5);
    if (m.across > 18 && m.down > 14) add(c, 'check', 3);
    else if (m.busy < 0.2) add(c, 'check', -1.2);
    out.cloth = best(c);
    // stripes and checks say something about the piece, too
    if (out.cloth === 'plaid' || out.cloth === 'check') add(s, 'shirt openshirt', 2.2), add(s, 'sweater tiedye polo rain', -1.5);
    if (out.cloth === 'flowers' || out.cloth === 'dots') add(s, 'shirt blouse dress', 0.8), add(s, 'tiedye', -3);
    if (out.cloth === 'pins') add(s, 'shirt', 1.5);
    if (out.cloth === 'picture') {
      out.cloth = 'plain';
      out.picture = best(fit('picture', [[worn.cloth, 1]]));
      add(s, 'tshirt sweatshirt hoodie jersey', 0.8);
      add(s, 'suit shirt blouse', -1);
    }
    out.top = best(s);
  }
  if (worn?.legs && m.leg?.length !== 0) {
    const s = fit('legs', [[worn.legs, 1]]);
    if (m.shin > 0.55) add(s, 'shorts skirt', 3);
    else if (m.shin >= 0 && m.shin < 0.25) add(s, 'shorts', -4), add(s, 'skirt', -1.5);
    out.legs = best(s);
  }
  if (worn?.feet) out.shoes = best(fit('shoes', [[worn.feet, 1]]));
  return out;
}
export function ours(j, m, kid = 1) {
  const o = { cloth: 'plain', under: 'plain', print: 0 },
    long = m.fore >= 0 && m.fore < 0.3,
    bare = m.upper > 0.7,
    short = m.upper > 0.13 || m.fore > 0.6;
  if (j.top) {
    o.top = {
      tshirt: long ? 'sweat' : 'short', layered: 'tee', tiedye: 'dye', hoodie: m.open ? 'hoodie' : 'pullover', ziphoodie: 'hoodie', sweatshirt: 'sweat', sweater: 'jumper',
      turtleneck: 'rollneck', cardigan: 'openknit', polo: long ? 'polo' : 'jersey', shirt: long ? 'buttoned' : 'oxford', openshirt: short ? 'bowl' : 'chore', blouse: 'airy',
      suit: 'chore', denim: 'chore', rain: 'shell', bomber: 'bomber', puffer: 'shell', varsity: 'stadium', track: 'racer', tank: 'tank', jersey: 'jersey', dress: bare ? 'tank' : 'airy', romper: 'romper',
    }[j.top]; // prettier-ignore
    if (j.cloth !== 'plain') {
      // open over something: whichever of the two is the busy one
      const under = m.calmEdge || (m.open && ['chore', 'bomber', 'stadium', 'racer', 'bowl'].includes(o.top) && (m.busyMid > m.busySide * 1.3 || (j.top !== 'openshirt' && m.busyMid > 0.12)));
      if (m.calmEdge && !['chore', 'bomber', 'stadium', 'racer'].includes(o.top)) o.top = 'chore';
      o[under ? 'under' : 'cloth'] = j.cloth;
      if (j.cloth === 'bands' && j.top === 'polo') o.top = 'rugby';
    }
    if (j.top === 'jersey') o.print = 1;
    if (j.picture && ['short', 'tee', 'sweat'].includes(o.top)) o.print = { rainbow: 'crane', words: 'arch', animal: 'cat', face: 'seer', monster: 'beast', sun: 'sun', car: 'truck', mountain: 'bike' }[j.picture] || 'arch'; // prettier-ignore
    if (o.top === 'romper') o.print = m.busy > 0.03 ? 1 : 0; // its anchors
  }
  if (j.legs) o.bottom = { jeans: 'jeans', skinny: 'slim', suit: 'pleated', chinos: 'plain', cargo: 'cargo', sweatpants: 'taper', leggings: 'narrow', wide: 'sail', shorts: m.thigh > 0.3 ? 'midshorts' : 'shorts', skirt: 'kneeskirt' }[j.legs]; // prettier-ignore
  if (j.top === 'dress' && (!j.legs || j.legs === 'skirt')) o.bottom = 'kneeskirt';
  if (j.shoes) o.shoes = { sneakers: 'fat', runners: 'runner', boots: 'boot', loafers: 'moc', sandals: 'sandal' }[j.shoes];
  if (j.hat) o.hat = { cap: 'cap', backwards: 'capback', beanie: 'fisher', other: 'cap' }[j.hat];
  if (j.glasses) o.glasses = { sunglasses: 'sunnies', square: 'square', round: 'round' }[j.glasses];
  return o;
}
