// The colours of the mountain, and its light: late summer, an hour after sunrise. The sun stands over the camp and shines full on the great wall.
export const C = {
  /** limestone in beds. Warm where the sun is, never plain grey */
  rock: { talus: '#a8917f', low: '#b9a08e', mid: '#d2b99c', warm: '#c99b78', top: '#dcc8ae', line: '#6f5570', lip: '#e6d3b6', edge: '#efe0c4', rust: '#b9704e', stain: '#7d6a86' },
  scree: { c: ['#cbb39a', '#bda18c', '#a9a468', '#d8c6ac'], at: 0.35 },
  alp: { c: ['#98a552', '#adb35c', '#87984c', '#c4b98a'], at: 0.1 },
  meadow: { c: ['#7f9f45', '#93ad4c', '#a9b858', '#c0bd62'], at: 0.1 },
  turf: { c: ['#8a984a', '#79894a', '#a3a356', '#b39a6c'], at: 0.1 },
  forest: { c: ['#8f8550', '#7d7a4c', '#a18f5a', '#86684c'], at: 0 },
  /** the slope with the letter: dry grass, oak brush, a little scree */
  brush: ['#a8a25a', '#8f9350', '#b98f5c', '#c4ae78'],
  trail: ['#d9b184', '#b98a64'],
  bank: '#94694e',
  snow: ['#fdf3ea', '#eadff0', '#d3d3ee'],
  snowCut: '#c3c4e6',
  bed: ['#8d8474', '#a5967c'],
}; // prettier-ignore
export const SKY = {
  sun: [72, 30],
  bands: [
    [-4, '#e9c9b4'],
    [2, '#ffdcae'],
    [9, '#ffe9c6'],
    [17, '#dfe6dc'],
    [27, '#a5d3e0'],
    [42, '#5fb0d6'],
    [90, '#2f7fbe'],
  ],
  disc: '#fffbe6',
  glow: '#ffe3a0',
  round: true,
  clouds: { n: 7, low: 8, high: 26, size: 0.9, seed: 5, clear: 30, lit: '#fff8ec', mid: '#fbe2d8', shade: '#cdbfe0', deep: '#9fb0d8' },
  lit: '#fff2dc',
  shade: '#e6e6ff',
  hazeNear: '#4a4468',
  hazeFar: '#b8bfe0',
  hazeSun: '#ffdcc0',
  haze: 0.7,
  depth: 0.74,
  hue: 0.5,
  rich: 0.6,
}; // prettier-ignore
