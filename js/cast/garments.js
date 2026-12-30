// Which of our clothes somebody in a photo wears. Three witnesses: an eye trained on clothes (garment-ask.js), the picture compared with words (rip/maker/wear.js gives the numbers,
// garment-words.js has the words as numbers), and what was measured (likeness.js): how much of an arm or a leg is bare, whether something
// is worn open over something else, and how often light and dark change along and down the cloth.
//   judge(worn, m, kid, asked)     asked: ask(worn), when it is there already.  { tops, top, cloth, picture, legs, shoes, hat, glasses }: a word each, or null when it is not in the picture.
//                           tops: [[word, how well it fits]...], the best first
//   ours(judged, m, kid)    the same as pieces of the wardrobe: { top, print, cloth, under, bottom, shoes, hat, glasses }
// Plain data, node can run it. The adjustments were set with about a hundred pictures of people in clothes we know, and tried on others.
import { WORDS } from './garment-words.js';
import { ask } from './garment-ask.js';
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
/** how much of a child there is in the picture: about 14 for a small one, 7 for one at school, below 0 for nearly every adult. [head, whole] */
export function young(worn) {
  const of = (pic) => {
    const s = fit('age', [[pic, 1]]);
    return s.child - s.adult;
  };
  if (!worn?.head) return null;
  const head = of(worn.head);
  return [head, worn.whole ? of(worn.whole) : head];
}
/** what is worn over something else */
const OVER = 'suit leather denim trench rain bomber puffer varsity track ziphoodie cardigan openshirt';
/** what a cloth looks like. busy: how often it changes */
function pattern(pic, busy, m, said) {
  let c = fit('cloth', [[pic, 1]]);
  if (said) c = taught(c, CLOTH, said, TRUST.cloth, TRUST.clothWords);
  const calm = Math.max(0, 0.2 - busy);
  add(c, 'plain picture', said ? calm * 6 : 1.1 + calm * 9);
  if (!said) add(c, 'check pins bands', -0.7);
  add(c, 'picture dots', busy < 0.02 ? -3.5 : said ? 0 : -1.2);
  if (m.across > 1.5 * m.down && m.across > 7) add(c, 'pins', 2), add(c, 'bands', -1.5);
  if (m.down > 1.5 * m.across && m.down > 7) add(c, 'bands', 2), add(c, 'pins', -1.5);
  if (m.across > 18 && m.down > 14) add(c, 'check', 3);
  else if (busy < 0.2) add(c, 'check', -1.2);
  return c;
}
/** what the trained eye calls it, and which of the words may be that. The words choose among them */
const KINDS = {
  tshirt: 'tshirt layered tiedye jersey', longtop: 'sweatshirt', polo: 'polo', shirt: 'shirt openshirt', blouse: 'blouse', tank: 'tank', sweater: 'sweater turtleneck', hoodie: 'hoodie', ziphoodie: 'ziphoodie',
  cardigan: 'cardigan', suit: 'suit', leather: 'leather', denim: 'denim', bomber: 'bomber', varsity: 'varsity', track: 'track', puffer: 'puffer', coat: 'trench rain', dress: 'dress romper', vest: 'vest',
}; // prettier-ignore
const LEGS = { jeans: 'jeans', slim: 'skinny', straight: 'chinos suit', cargo: 'cargo', sweatpants: 'sweatpants', leggings: 'leggings', loose: 'wide', shorts: 'shorts', skirt: 'skirt' },
  CLOTH = { plain: 'plain', stripe: 'bands pins', check: 'check plaid', flowers: 'flowers', dots: 'dots', picture: 'picture' };
/** how much the eye counts against the words */
export const TRUST = { eye: 2.4, words: 0.8, cloth: 1.2, clothWords: 0.5, rules: 0.5, arms: 1, hood: 0.3, neck: 1, legs: 1.8, legWords: 0.8 };
function taught(s, kinds, said, eye, words) {
  const all = Math.max(...Object.values(s)),
    out = {};
  for (const [k, l] of Object.entries(kinds)) {
    const of = l.split(' '),
      top = Math.max(...of.map((w) => s[w]));
    for (const w of of) out[w] = eye * Math.log((said[k] || 0) + 0.004) + words * (top - all) * 0.5 + (s[w] - top) * 0.8;
  }
  for (const w in s) out[w] ??= -12;
  return out;
}
export function judge(worn, m, kid = 1, asked = ask(worn)) {
  const out = { tops: [], top: null, cloth: 'plain', picture: null, legs: null, legCloth: 'plain', length: null, mini: null, shoes: null, hat: null, glasses: null, wears: null };
  let one = 0;
  if (worn?.head) {
    const h = fit('hat', [[worn.head, 1]]),
      g = fit('glasses', [[worn.head, 1]]);
    add(h, 'backwards', -1.2);
    add(g, 'sunglasses', -1);
    out.hat = best(h);
    out.glasses = best(g);
    // whether there are any at all, 0..1
    out.wears = asked.glasses?.glasses ?? null;
  }
  // hardly anything below the hips is in the picture, and that looks like the shirt: then it is the shirt
  if (m.leg?.length && m.below < 0.5 && !(asked.top?.dress > 0.25)) {
    m.leg = m.same > 0.6 || m.other.length < 12 ? [] : m.other;
    if (!m.leg.length) m.thigh = m.shin = -1;
  }
  if (worn?.legs && (m.leg?.length !== 0 || m.thigh > 0.3)) {
    let s = fit('legs', [[worn.legs, 1]]);
    if (asked.legs) s = taught(s, LEGS, asked.legs, TRUST.legs, TRUST.legWords);
    if (m.thigh > 0.3) add(s, 'shorts', asked.legs ? 0.3 : 1);
    // the eye takes a very short skirt for shorts far more often than the other way round
    if (asked.legs && !asked.beard && asked.length?.mini > 0.6) add(s, 'shorts', -0.9);
    // only the thighs are in the picture, and they are covered
    if (m.shin < 0 && m.thigh >= 0 && m.thigh < 0.1) add(s, 'shorts', -2.5), add(s, 'skirt', -1);
    // a bit of them above the knee, and it is covered: most likely trousers
    if (m.partly && m.thigh < 0.3) add(s, 'shorts skirt', -2.5);
    // covered above the knee and below it: those are no shorts, however somebody sits
    if (m.thigh >= 0 && m.thigh < 0.1 && m.shin >= 0 && m.shin < 0.3) add(s, 'shorts', -6);
    // how wide they are, the thighs do not tell
    if (!(m.shin >= 0) && !(m.thigh > 0.3)) add(s, 'wide', m.partly ? -2.5 : -1.2), add(s, 'leggings', -1), add(s, 'skirt', m.partly || asked.top?.dress > 0.4 ? 0 : -1.2);
    if (m.shin > 0.55) add(s, 'shorts skirt', 3);
    else if (m.shin >= 0 && m.shin < 0.25) add(s, 'shorts', -4), add(s, 'skirt', asked.length?.long > 0.2 ? -2 : -4);
    // hardly anybody with a beard wears one, and a long shirt looks like one
    if (asked.beard) add(s, 'skirt', -4);
    out.legs = best(s);
    if (asked.legpat) out.legCloth = best(asked.legpat);
    // it was the pattern of the shirt, the trousers have other colours
    if (out.legCloth !== 'plain' && m.same >= 0 && m.same < 0.7 && m.other.length > 60 && best(asked.pattern) === out.legCloth) (out.legCloth = 'plain'), (m.leg = m.other);
    if (asked.length) (out.length = best(asked.length)), (out.mini = asked.length.mini);
    // the same pattern from the shoulders down, and it may well be a dress: then it is one, not a top and trousers
    if (asked.top?.dress > (asked.beard ? 0.8 : m.partly ? 0.6 : 0.25) && !(m.same >= 0 && m.same < 0.7) && out.legCloth !== 'plain' && best(asked.pattern) === out.legCloth) (out.legs = 'skirt'), (one = 2);
    // the picture ends at the belt: that is the end of a patterned shirt, not trousers
    else if (out.legs !== 'skirt' && !(m.shin >= 0) && !(m.thigh > 0.3) && out.legCloth !== 'plain' && best(asked.pattern) === out.legCloth) (out.legs = null), (out.legCloth = 'plain'), (out.length = null);
  }
  if (worn?.cloth) {
    let s = fit('top', [[worn.cloth, 0.5], [worn.whole, 0.5]]); // prettier-ignore
    s.vest = Math.max(s.denim, s.puffer) - 1;
    if (asked.top) {
      const said = { ...asked.top };
      // a jacket without sleeves is a vest
      if (m.upper > 0.5 && m.fore > 0.7) (said.vest += said.denim + said.puffer), (said.denim = said.puffer = 0);
      s = taught(s, KINDS, said, TRUST.eye, TRUST.words);
      out.padded = asked.top.puffer > asked.top.denim;
    }
    // arms that could not be measured: what they look like
    const arms = asked.sleeve;
    if (arms && m.upper < 0 && m.fore < 0) {
      if (arms.none > 0.7) m.upper = m.fore = 0.9;
      else if (arms.short > 0.6) (m.upper = 0.3), (m.fore = 0.9);
      else if (arms.long > 0.75) m.upper = m.fore = 0.02;
    }
    // long sleeves, pushed up
    if (arms?.long > 0.65 && m.upper >= 0 && m.upper < 0.08 && m.fore > 0.3) m.fore = 0.2;
    // only a forearm to be seen, and it looks like a sleeve: a cardigan nearly the colour of skin
    if (arms?.long > 0.75 && m.upper < 0 && m.fore > 0.3 && m.fore < 0.8) m.fore = -1;
    // a tee does not cover the arm down to the elbow. That is something longer, pushed up
    const pushed = m.upper >= 0 && m.upper < 0.03 && m.fore > 0.3,
      bare = m.upper > 0.7,
      short = !bare && !pushed && (m.upper > 0.13 || m.fore > 0.6),
      long = m.fore >= 0 && m.fore < 0.3;
    // ---- the arms
    const n = asked.top ? TRUST.arms : 1;
    // ours has nothing under it that covers an arm
    if (!(m.upper > 0.5)) add(s, 'vest', -8);
    else add(s, 'vest', 0.5 * n);
    if (bare) add(s, 'tank dress', 5 * n), add(s, 'hoodie sweatshirt sweater turtleneck shirt layered', -4 * n);
    else if (m.upper >= 0) add(s, 'tank', -4 * n), add(s, 'dress', -0.5 * n);
    if (short) add(s, 'tshirt polo', 2.2 * n), add(s, 'openshirt romper', 0.8 * n), add(s, 'hoodie sweatshirt sweater turtleneck cardigan', -3.5 * n), add(s, OVER, -3 * n);
    if (long) add(s, 'tshirt polo jersey', -1.8 * n), add(s, 'sweatshirt sweater hoodie shirt', 0.4 * n);
    // the upper arm all covered: sleeves of a tee end half way down
    if (m.upper >= 0 && m.upper < 0.06) add(s, 'tshirt polo jersey', -1.2);
    if (pushed) add(s, 'sweatshirt hoodie sweater', 1.5), add(s, 'tshirt layered jersey', -0.6);
    // ---- knitted: one colour, and yet it changes all the time, as much along as down
    const even = m.across > 11 && m.down > 11 && Math.max(m.across, m.down) < 1.4 * Math.min(m.across, m.down);
    if (m.own?.plain && even && m.busy > 0.3) add(s, 'sweater turtleneck cardigan', 2), add(s, 'puffer leather rain hoodie ziphoodie bomber track varsity tshirt', -1.5);
    // ---- what the words say too rarely or too often
    if (!asked.top) add(s, 'tshirt', 0.6), add(s, 'shirt', 1.6);
    // a dress has no trousers under it, and nobody can be sure of one without seeing where it ends
    add(s, 'dress', out.legs === 'skirt' ? 1 + one : out.legs === 'shorts' || (out.legs && m.thigh >= 0 && m.thigh < 0.15) ? (asked.top ? -5 : -9) : asked.top ? -1 : -2);
    if (asked.beard) add(s, 'dress', -4);
    add(s, 'tiedye', -4.5);
    // a second shirt with long sleeves under it would be seen
    if (arms) add(s, 'layered', arms.long > 0.5 ? 0 : -2.5);
    if (!asked.top) add(s, 'turtleneck blouse rain puffer', -0.7), add(s, 'hoodie', 0.5), add(s, 'jersey varsity', -1.2);
    // the eye knows many kinds of shirts and says suit and coat too rarely: 16 of 52 suits, counted on 510 photos
    else add(s, 'jersey', -1.2), asked.zip?.zip < 0.42 && asked.hood?.hood < 0.1 && (add(s, 'suit', 1.2), add(s, 'trench rain', 0.6));
    add(s, 'romper', 0.5 - 10 * Math.min(1, kid / 0.35));
    if (kid < 0.6) add(s, 'suit bomber', -1.5);
    // the eye has seen for itself most of what these say
    const k = asked.top ? TRUST.rules : 1;
    if (!m.open) add(s, 'suit', -k);
    if (m.open) add(s, 'ziphoodie openshirt suit denim rain bomber cardigan', 1.8 * k), add(s, 'puffer varsity track', 0.8 * k), add(s, 'turtleneck sweater sweatshirt hoodie polo tshirt', -k), add(s, 'shirt blouse dress tank', -2.5 * k);
    else add(s, 'openshirt ziphoodie denim cardigan', -0.8 * k);
    // ---- what the garment itself says (garb.js)
    const g = m.own;
    if (g?.sure && g.open) add(s, OVER, 2), add(s, 'tshirt layered tiedye hoodie sweatshirt sweater turtleneck polo shirt blouse tank jersey dress romper', -2.5);
    if (g?.sure && !g.open) {
      if (!g.line) add(s, 'ziphoodie openshirt cardigan suit denim bomber', -2.5), add(s, 'varsity track rain trench', -1.5);
      else add(s, 'track', 1.5), add(s, 'tshirt sweater sweatshirt hoodie turtleneck', -1.5);
    }
    // a hood or a high collar would hide this much neck
    if (g?.deep > 8 && !g.open) add(s, 'hoodie turtleneck', -1.6), add(s, 'tshirt blouse', 0.8);
    const odds = (p) => Math.max(-1.6, Math.min(1.6, Math.log((p + 0.02) / (1.02 - p))));
    if (asked.hood) add(s, 'hoodie ziphoodie', TRUST.hood * odds(asked.hood.hood));
    if (asked.neck && !(m.own?.deep > 8)) add(s, 'turtleneck', TRUST.neck * odds(asked.neck.high)), add(s, 'sweater', -TRUST.neck * odds(asked.neck.high) * 0.5);
    if (m.hood > 0.4) add(s, 'hoodie ziphoodie', 4), add(s, 'rain', 1.5);
    // ---- the pattern of it
    const c = pattern(worn.cloth, m.busy, m, asked.pattern);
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
    turtleneck: 'rollneck', cardigan: 'openknit', polo: long ? 'polo' : 'jersey', shirt: long || !short ? 'buttoned' : 'oxford', openshirt: short ? 'bowl' : 'overshirt', blouse: 'airy',
    suit: 'blazer', denim: 'denim', leather: 'leather', trench: 'overcoat', rain: 'shell', bomber: 'bomber', puffer: 'puffer', varsity: 'stadium', track: 'racer', tank: 'tank', jersey: 'jersey', dress: bare ? 'tank' : 'airy', romper: 'romper', vest: 'vest',
  }[word]; // prettier-ignore
}
/** an open one of these shows the pattern of the shirt in it */
const SHOWN = ['chore', 'bomber', 'stadium', 'racer', 'bowl', 'leather', 'denim', 'vest', 'blazer', 'overcoat', 'overshirt'];
export function ours(j, m, kid = 1) {
  const o = { cloth: 'plain', under: 'plain', print: 0 };
  if (j.top) {
    o.top = pieceOf(j.top, m);
    if (o.top === 'vest' && j.padded) o.top = 'quilted';
    if (j.cloth !== 'plain') {
      // open over something: whichever of the two is the busy one
      const under = m.own?.open ? m.own.mixed[1] > m.own.mixed[0] : m.calmEdge || (m.open && SHOWN.includes(o.top) && (m.busyMid > m.busySide * 1.3 || (j.top !== 'openshirt' && m.busyMid > 0.12)));
      if (m.calmEdge && !SHOWN.includes(o.top)) o.top = 'overshirt';
      if (under) o.under = j.cloth;
      else if (!['leather', 'denim', 'puffer', 'racer', 'bomber', 'vest', 'quilted'].includes(o.top)) o.cloth = j.cloth;
      if (j.cloth === 'bands' && j.top === 'polo') o.top = 'rugby';
    }
    if (j.top === 'jersey') o.print = 1;
    if (j.picture && ['short', 'tee', 'sweat'].includes(o.top)) o.print = { rainbow: 'crane', words: 'arch', animal: 'cat', face: 'seer', monster: 'beast', sun: 'sun', car: 'truck', mountain: 'bike' }[j.picture] || 'arch'; // prettier-ignore
    if (o.top === 'romper') o.print = m.busy > 0.03 ? 1 : 0; // its anchors
  }
  // how much of a thigh is bare says more about its length than how it looks, when that could be measured
  const far = m.thigh >= 0 ? (m.thigh > 0.5 ? 'mini' : m.thigh > 0.25 ? 'knee' : 'under') : j.length,
    dress = j.top === 'dress' || j.legs === 'skirt',
    skirt = j.length === 'long' && !(m.thigh > 0.15) && !(m.shin > 0.6) ? 'maxiskirt' : (m.thigh >= 0 ? m.thigh + (j.mini || 0) > (j.mini === null ? 0.3 : 0.66) : j.length === 'mini') ? 'miniskirt' : 'kneeskirt';
  if (j.legs) o.bottom = { jeans: 'jeans', skinny: 'slim', suit: 'pleated', chinos: 'plain', cargo: 'cargo', sweatpants: 'taper', leggings: 'narrow', wide: 'sail', shorts: far === 'mini' ? 'hotpants' : far === 'knee' ? 'midshorts' : 'shorts', skirt }[j.legs]; // prettier-ignore
  if (j.legs && !dress) o.botCloth = { stripe: 'pins', check: 'check', flowers: 'flowers', dots: 'dots' }[j.legCloth];
  else if (j.legs === 'skirt') o.botCloth = { stripe: 'bands', check: 'check', flowers: 'flowers', dots: 'dots' }[j.legCloth];
  if (j.top === 'dress') o.bottom = j.legs ? skirt : 'kneeskirt';
  if (j.shoes) o.shoes = m.toes > 0.45 ? 'sandal' : { sneakers: 'fat', runners: 'runner', boots: 'boot', loafers: 'moc', sandals: 'sandal' }[j.shoes];
  if (j.hat) o.hat = { cap: 'cap', backwards: 'capback', beanie: 'fisher', other: 'cap' }[j.hat];
  if (j.glasses) o.glasses = { sunglasses: 'sunnies', square: 'square', round: 'round' }[j.glasses];
  return o;
}
