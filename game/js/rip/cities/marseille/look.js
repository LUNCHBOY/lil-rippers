// The colours of the old port, and its light: a morning after the wind has swept the sky. White stone in the sun, deep blue shade, glitter on the water.
export const C = {
  // stone: the quays, the town hall and the long blocks, the pink stone of the fort
  stone: '#f7ecd9',
  stone2: '#e6d5c0',
  stone3: '#cdb9ab',
  quay: '#e4d8cd',
  quay2: '#d8c9be',
  quay3: '#efe5d9',
  joint: '#c4b3ac',
  fort: '#f0cdb0',
  fort2: '#dcb196',
  fort3: '#f8dfc4',
  dust: '#e9cfa4', // the sand where they play boules
  dust2: '#dcbc8e',
  // painted walls
  ochre: '#f2bf72',
  rose: '#ee9f88',
  butter: '#f9e09c',
  peach: '#f7c79c',
  sky: '#a9cfd8',
  brick: '#d9694c',
  cream: '#fbeed2',
  // shutters and doors
  blue: '#4f8fb4',
  blue2: '#2c5f94',
  green: '#6fa292',
  green2: '#3c7a72',
  grey: '#93a9b4',
  wine: '#a8455a',
  tile: '#de8257',
  tile2: '#c66a4a',
  terra: '#d97a52', // the ceilings under the arcades
  slate: '#66759c',
  iron: '#2e3560',
  steel: '#dfe6ee',
  wood: '#a4623f',
  wood2: '#c98a55',
  plank: '#d3b08c',
  plank2: '#bf9a78',
  // boats
  hull: ['#2467c9', '#e8452c', '#1f9a92', '#ffc53a', '#fff6e4', '#e8628a', '#35a0d6'],
  red: '#e8452c',
  navy: '#24306b',
  // plants
  leaf: '#6f9a45',
  leaf2: '#a5bf55',
  olive: '#93a57c',
  pine: '#4f7d50',
  bougain: '#e0428c',
  // the water, from the shallow to the deep, and what glitters on it
  sea: ['#4fb8b4', '#2b9cb0', '#1c7fa6', '#176394', '#154f82'],
};
/** the sun in the south east: the north quay is lit, the south quay and the houses in the east lie in blue shade */
export const SKY = {
  sun: [40, 46],
  bands: [
    [-4, '#d7ecec'],
    [3, '#d9f0ee'],
    [11, '#aadff0'],
    [26, '#66bfec'],
    [50, '#2f97df'],
    [90, '#1f78cb'],
  ],
  glow: '#fff6dc',
  clouds: { n: 4, low: 9, high: 24, size: 0.85, seed: 21, lit: '#ffffff', mid: '#f2f6fb', shade: '#c6d8f0', deep: '#a5bfe4' },
  lit: '#fffbf2',
  hazeNear: '#3d5074',
  hazeFar: '#a9cfe6',
  hazeSun: '#fff0cf',
  haze: 0.75,
  depth: 0.55,
  hue: 0.45,
  rich: 0.7,
}; // prettier-ignore
