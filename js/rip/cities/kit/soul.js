// People who only live in a place and have no ripper of their own, in one line each. Plain data, runs in node.
//   const soul = souls('timp', SKIN);
//   soul('gwen', 'Gwen', 'ledge', { h: 1.7, age: 31, skin: 'warm', hair: ['bun', '#3a2430', '#7a5464'], top: ['chore', '#2f6b5e', '#ffd56b'], bottom: ['jeans', '#3f5f9f'], shoes: '#a5402c' })
// top, bottom, hat: [id, main colour, second colour, light colour]. A garment takes from them what it has parts for.
export const cut = (id, a, b = '#ffd56b', c = '#fff1d6') => ({
  id,
  colors: { main: a, pocket: a, trim: b, stripe: b, rib: b, seam: b, collar: b, band: b, brim: b, cuff: b, apron: b, line: b, dots: c, button: c, tee: c, blouse: c, cream: c, pale: c, zip: c, lapel: c, cord: c, logo: c }, // prettier-ignore
});
export const souls =
  (city, SKIN) =>
  (id, name, spot, { h, age, skin, w = 0.3, sh = age < 13 ? -0.27 : 0.15, hair, face = {}, top, bottom, hat, shoes = '#8a5a40', extra = [], moves = 'steady', hand = 'right' }, wears) => ({
    id: city + '-' + id,
    name,
    hand,
    moves,
    spot,
    look: {
      face: { shape: 'round', cheeks: 0.6, chub: 0.3, rest: 'smile', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 0.95, nose: age < 13 ? 'child' : 'button', noseSize: 0.4, mouth: 'wide', lashes: 0.5, blush: 0.6, brow: hair[1], ...(age > 60 && { creases: 0.4 }), ...face }, // prettier-ignore
      hair: { style: hair[0], color: hair[1], color2: hair[2] },
      body: { skin: SKIN[skin], height: h, weight: w, shoulders: sh, age },
      wear: { hat: hat ? cut(...hat) : null, top: cut(...top), bottom: cut(...bottom), shoes: { id: 'boot', colors: { main: shoes, sole: '#fff1d6' } }, extra }, // prettier-ignore
    },
    ...(wears && { wears }),
  });
/** a guitar on a strap, for whoever plays (act: groove) */
export const guitar = (b, body = '#d98a42', strap = '#e8452c') => {
  b.rope([[0.12, 0.15, -0.02], [0.07, 0.1, 0.13], [-0.06, -0.06, 0.17], [-0.15, -0.16, 0.13]], 0.012, strap, { n: 16, m: 6 }); // prettier-ignore
  b.ball(0.13, body, [-0.1, -0.2, 0.2], { n: 18, s: [1, 0.92, 0.32] });
  b.ball(0.1, body, [0.05, -0.13, 0.2], { n: 16, s: [1, 0.9, 0.34] });
  b.ball(0.042, '#4a2a2a', [-0.02, -0.165, 0.236], { n: 14, s: [1, 1, 0.2] });
  b.rope([[0.08, -0.115, 0.215], [0.25, -0.03, 0.215], [0.42, 0.055, 0.21]], 0.016, '#7a4030', { n: 10, m: 7 });
  b.box([0.085, 0.045, 0.018], '#4a2a2a', [0.46, 0.075, 0.21], { r: 0.008, rot: [0, 0, 0.46] });
};
/** what several files know about the people of one place, put together */
export const withMore = (folk, more) => ({
  ...folk,
  people: [...folk.people, ...more.people],
  rounds: { ...folk.rounds, ...more.rounds },
  pace: { ...folk.pace, ...more.pace },
  words: { ...folk.words, ...more.words },
});
