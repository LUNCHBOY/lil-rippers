// The colours of the trail, and its light: the rain has just stopped and the sun comes in low under the clouds. Everything shines, no two greens are the same.
export const C = {
  // the ground
  path: '#8d6d63',
  path2: '#a98474', // where many feet have gone
  path3: '#6d4f55', // wet, at its edges
  duff: '#7c5648', // needles
  duff2: '#94684f',
  moss: '#7d9a3a',
  moss2: '#a4ba48',
  moss3: '#56783c',
  clay: '#d6bb98', // the bluff, where it has slipped
  clay2: '#b99a86',
  pebble: '#b3aab2',
  pebble2: '#cfc6c4',
  pebble3: '#8b8397',
  stone: '#9a94a4',
  stone2: '#7b7690',
  // trunks
  fir: '#8a6458',
  fir2: '#6d4c4e',
  fir3: '#a57e68',
  crack: '#40303c',
  cedar: '#a56a52',
  cedar2: '#8a5148',
  cedar3: '#c08a68',
  madrona: '#d9693c',
  madrona2: '#e8925a',
  madrona3: '#b9c46e', // the fresh bark under the red
  alder: '#cfc8c4',
  alder2: '#a9a2a8',
  // what grows
  bough: '#3f6b4c',
  bough2: '#2f5648',
  bough3: '#5c8a4e',
  bough4: '#84a850',
  fern: '#5f9444',
  fern2: '#7fb04c',
  fern3: '#3f7446',
  salal: '#4c7f58',
  salal2: '#79a864',
  maple: '#ffc23a',
  maple2: '#ffdb5e',
  maple3: '#f2913a',
  huckle: '#a9c95a',
  red: '#e8402f',
  // old cedar boards, silver above, warm where they are cut
  board: '#c3a692',
  board2: '#a98c80',
  board3: '#d9c0a6',
  board4: '#8d6f6b',
  cut: '#dc9c66',
  drift: '#d8cbc4',
  drift2: '#bfb0b0',
  drift3: '#a4949c',
  rope: '#e6cf9c',
  iron: '#4d4a63',
  cream: '#fff1d6',
  // the sound, from the beach out
  sea: ['#a9c6c4', '#7fb0b8', '#5a97ac', '#47839f', '#4f86a4', '#6c9db4'],
  shine: '#e9f6f0',
  sky: '#cfe6ee',
  mist: '#cfe0d8',
}; // prettier-ignore
/** which way the city lies: angles from straight out (-z), to the right, in radians. far.js draws by them */
export const SUN_AT = 116; // degrees from straight out: behind your right shoulder when you look at the city
export const SKY = {
  sun: [180 - SUN_AT, 35],
  bands: [
    [-4, '#dbe9e6'],
    [3, '#f3efdc'],
    [9, '#dcebe8'],
    [18, '#aed6e4'],
    [32, '#7ab6d8'],
    [52, '#4f94c4'],
    [90, '#3d7fb4'],
  ],
  glow: '#fff3cc',
  clouds: { n: 9, low: 13, high: 40, size: 1.15, seed: 8, lit: '#fffdf2', mid: '#e6e8ee', shade: '#b9c3d8', deep: '#94a2c2' },
  lit: '#fff4d8',
  hazeNear: '#3f5f58',
  hazeFar: '#c4dcdc',
  hazeSun: '#fff2cc',
  haze: 0.75,
  depth: 0.62,
  hue: 0.5,
  rich: 0.7,
}; // prettier-ignore
