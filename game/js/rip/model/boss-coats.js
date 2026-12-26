// The coats of the ten Lil Rippers that belong to the Riplords, and the paint each of them wears. Plain data, no imports, so that colours.js
// can take it in. fur pale mark pink white pupil x1 x2 x3. The ninth, as with the great deeds: the thing it carries, whatever is painted
export const BOSS_COATS = {
  // rust red and cream, stockings and ears of dark plum. Its lantern: glowing paper, red band, black lacquer
  fox: ['#d4562a', '#fff1d6', '#4c2742', '#ff9a8a', '#fff6e0', '#2a1838', '#ffd873', '#e5392d', '#33224a'],
  // slate, and a knitted pullover, for it has no hair and it starts work before sunrise
  xolo: ['#696c8c', '#a6a8bf', '#45466a', '#ff9a94', '#fff6e0', '#2a1838', '#ee4b86', '#ffe3c4', '#ffad24'],
  // tawny and cream, dark brown behind the ears and at the tip of the tail. Somebody's keys on a blue collar
  cougar: ['#dfa960', '#fff3e0', '#4e2f35', '#f0938a', '#fff6e0', '#2a1838', '#f0dcb8', '#ffc845', '#2f62b8'],
  // orange all over, the blue of its young days still round the fins, white sun cream
  garibaldi: ['#ff7a17', '#ffb04a', '#e2471b', '#ff8f7c', '#ffffff', '#2a1838', '#38b6f2', '#ffd9a6', '#fffaf0'],
  // sand, a dark face, red clay from a hand that has just patted it
  kangal: ['#ecd09c', '#fff1d6', '#46303f', '#ff8f8f', '#fff6e0', '#2a1838', '#cd5b36', '#ff8088', '#2fa8a0'],
  // light back, dark mane, antlers with frost on them, a yellow pencil
  elk: ['#bd8a59', '#f1dfbd', '#5e3a3c', '#f5a08c', '#fff6e0', '#2a1838', '#ecd3a4', '#d3edf8', '#ffc02e'],
  // gold, barred with ink, red below, and a sprig of tea
  pheasant: ['#ffc02c', '#ffe4b0', '#2c3370', '#ff9a7a', '#fff6e0', '#2a1838', '#ff8a2b', '#dc332d', '#5fb548'],
  // river green, belly like a sandbank, a curl of planed wood
  crocodile: ['#7c9849', '#f4e6ae', '#4d6540', '#ff9a8a', '#fff6e0', '#2a1838', '#f6cf8c', '#a6b65c', '#d98a45'],
  // coral red, mottled, banded with cream. A slate with a heart in chalk
  rascasse: ['#e94a38', '#ffc3a4', '#a5233f', '#ff9a8a', '#fff6e0', '#2a1838', '#ff8a5c', '#fff0d8', '#343a58'],
  // blue grey and white, a brow of ink, a yellow bill, orange rope with a green hook
  heron: ['#86a3c8', '#f6f3ea', '#2a3464', '#ff9a94', '#fff6e0', '#2a1838', '#ffb834', '#ff6d2c', '#7fdcc4'],
  // marble with a little lilac in its shadows, gold where it was broken, a gilded beak, the handle of a red brush
  tiger: ['#ff9034','#fff1cd','#482039','#ff8677','#fffaf0','#24162d','#ed6132','#fac568','#fff4de'],
  griffin: ['#e9e1ea', '#fffaf4', '#ab9ec6', '#ff9f98', '#fff6e0', '#2a1838', '#f6b21c', '#ffc23f', '#d8402f'],
};
/** what their Lil Rippers are painted with: made for the crown of that place */
export const BOSS_PAINT = {
  fox: { a: '#ffe2a4', b: '#e03a2c', c: '#33224a', pattern: 'plain', sticker: 'none' },
  xolo: { a: '#ff9012', b: '#ffd034', c: '#2f8a4a', pattern: 'plain', sticker: 'none' },
  cougar: { a: '#1f4c97', b: '#fbfcff', c: '#8fc0f0', pattern: 'plain', sticker: 'none' },
  garibaldi: { a: '#c9a52a', b: '#1f7f86', c: '#ffe08a', pattern: 'plain', sticker: 'none' },
  kangal: { a: '#666a8c', b: '#c65a34', c: '#38b8ac', pattern: 'plain', sticker: 'none' },
  elk: { a: '#e2b878', b: '#a9dcf2', c: '#3d5a6e', pattern: 'plain', sticker: 'none' },
  pheasant: { a: '#ffbe2a', b: '#e5482a', c: '#2b3a7a', pattern: 'plain', sticker: 'none' },
  crocodile: { a: '#7f8a42', b: '#e8cf86', c: '#2c6a72', pattern: 'plain', sticker: 'none' },
  rascasse: { a: '#ef4a34', b: '#ffcba6', c: '#5a2050', pattern: 'plain', sticker: 'none' },
  heron: { a: '#3f9a4e', b: '#b4da62', c: '#8f4a32', pattern: 'plain', sticker: 'none' },
  tiger: { a:'#f2552c',b:'#1e1b45',c:'#ffd56b',pattern:'zebra',sticker:'none' },
  griffin: { a: '#f3eae6', b: '#f2a51f', c: '#2b5f86', pattern: 'plain', sticker: 'none' },
};
/** which crown is whose */
export const BOSS_CROWN = {
  fox: 'boss_alley',
  xolo: 'boss_mexico',
  cougar: 'boss_orem',
  garibaldi: 'boss_malibu',
  kangal: 'boss_anatolia',
  elk: 'boss_timp',
  pheasant: 'boss_leshan',
  crocodile: 'boss_cuando',
  rascasse: 'boss_marseille',
  heron: 'boss_seattle',
  tiger: 'boss_cincinnati',
  griffin: 'boss_met',
};
/** for colours.js: what each wears when it is shown alone */
export const BOSS_FACTORY = {
  core: { ...BOSS_PAINT },
  crown: Object.fromEntries(Object.entries(BOSS_CROWN).map(([id, crown]) => [crown, BOSS_PAINT[id]])),
};
