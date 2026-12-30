// What the townsfolk wear. The players' own wardrobe doesn't list any of it: find() in wardrobe.js looks here second.
// Garments and colours are the ones Mckane gave each of them.
const item = (id, colors, o = {}) => ({ id, piece: id, colors, ...o }),
  hair = (id) => ({ id, piece: id });
export const TOWN = {
  hair: ['cloud', 'lowbun', 'bun', 'braid', 'crew', 'topknot', 'pony', 'buzz', 'ring', 'sidepart', 'quiff', 'rough', 'curltop', 'afro', 'twists', 'midwave', 'midsleek', 'ringlets', 'curlbob', 'lowknot', 'plaits'].map(hair),
  top: [
    item(
      'blouse',
      { main: '#ffcf3a', dot: '#fff6e0', apron: '#fff6e8', pin: '#2fae9c', trim: '#ffcf3a' },
      { more: ['blouse-neck'] },
    ),
    item('cardigan', { main: '#8a3fa0', blouse: '#fff1dc', trim: '#ef86b4' }, { more: ['scarf'] }),
    // the same cardigan open over a round neck, without the scarf
    { ...item('openknit', { main: '#1e1b22', blouse: '#1e1b22', trim: '#1a181e' }, { more: ['breton-neck'] }), piece: 'cardigan' },
    item('breton', { main: '#fff1dc', stripe: '#1f9d8f', trim: '#1f9d8f' }, { more: ['breton-neck'] }),
    item('pushed', { main: '#fff1dc', stripe: '#e2413a', trim: '#fff6ea' }, { more: ['pushed-collar'] }),
    // jackets without sleeves (store.js cuts them), in denim and quilted
    { ...item('vest', { main: '#5b86c0', pocket: '#6892cb', cuff: '#4f78b0', lining: '#f7f3ea', tee: '#f7f3ea', collar: '#fffaf0', lapel: '#6892cb', button: '#e8c98a' }, { more: ['vest-in', 'chore-co'] }) },
    { ...item('quilted', { main: '#22242e', lapel: '#2c2f3b', zip: '#8d93a6', tee: '#e6d9c2', rib: '#d3c4a9', string: '#22242e', lining: '#e6d9c2' }, { more: ['quilted-in', 'shell-co', 'shell-bits'] }) },
    // a suit jacket and a coat down to the knees: the chore jacket in cloth of their own (fabrics.js COATS)
    { ...item('blazer', { main: '#2b3350', pocket: '#2b3350', cuff: '#262d47', lining: '#39436a', tee: '#fffaf2', collar: '#fffaf2', lapel: '#333c5e', button: '#1c2136' }, { more: ['chore-in', 'chore-co'] }), piece: 'chore' },
    { ...item('overcoat', { main: '#b08a5e', pocket: '#b08a5e', cuff: '#a27e54', lining: '#c09a6c', tee: '#fffaf2', collar: '#fffaf2', lapel: '#bb9669', button: '#4a3524' }, { more: ['chore-in', 'chore-co'] }), piece: 'chore' },
    // a shirt worn open, without the chore jacket's turned up cuffs and big buttons
    { ...item('overshirt', { main: '#a8433a', pocket: '#a8433a', cuff: '#a8433a', lining: '#b8554a', tee: '#fffaf2', collar: '#fffaf2', lapel: '#a8433a', button: '#fff1d6' }, { more: ['chore-in', 'chore-co'] }), piece: 'chore' },
    item('rollneck', { main: '#24478a', trim: '#1d3a73' }, { more: ['rollneck-neck'] }),
    item(
      'checkshirt',
      { main: '#7fb2de', pale: '#b5d3ec', cream: '#fff6e8', apron: '#1f7a55', trim: '#8fbce2' },
      { more: ['shopapron', 'check-collar'] },
    ),
    item(
      'buttoned',
      { main: '#1fae9d', button: '#fff1d6', trim: '#fff1d6' },
      { more: ['buttoned-row', 'buttoned-collar'] },
    ),
    item('driver', { main: '#b4d6f2', trim: '#24478a' }, { more: ['driver-collar'] }),
    item('tunic', { main: '#d23235', button: '#ffc94a', trim: '#fff1d6' }, { more: ['tunic-row', 'tunic-collar'] }),
  ],
  bottom: [
    item('apronskirt', { main: '#2f6fae', apron: '#fff6e8', pin: '#2fae9c' }),
    item('checkskirt', { main: '#5b8cc4', mid: '#3f6aa3', dark: '#2a4a7c' }),
    item('longskirt', { main: '#41404f' }),
    item('cords', { main: '#ffc928' }),
    item('thin', { main: '#2c3a63' }),
    item('flares', { main: '#6283cf' }),
    item('slacks', { main: '#2f6fae' }),
    item('dotted', { main: '#ffdcc8', dot: '#e8483a' }),
  ],
  shoes: [
    item('ankleshoe', { main: '#3a2f3a', sole: '#fff4e4' }),
    // straight out of the sea
    item('barefoot', {}, { piece: null }),
  ],
  hat: [
    item('kerchief', { main: '#f4622f', dot: '#fff1d6' }),
    item('trucker', { main: '#e2413a', brim: '#fff1dc' }),
    item('woolly', { main: '#e2413a', cuff: '#e2413a' }),
    item('flatcap', { main: '#a88f7a', stripe: '#8d7462', brim: '#7d6555' }),
    item('stiffcap', { main: '#24478a', band: '#232030', brim: '#343044' }),
  ],
  extra: [
    item('backpack', { main: '#e2553a', pocket: '#f0704f', strap: '#a8371f' }, { pieces: ['backpack'] }),
    item('stocking', { stocking: '#d9cfc6' }, { pieces: ['stocking'] }),
  ],
};
