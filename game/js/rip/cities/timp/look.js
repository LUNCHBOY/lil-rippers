// The colours of the mountain, and its light: late summer, an hour after sunrise. The sun stands over the camp and shines full on the great wall.
export const C = {
  /** limestone: grey with a little warmth in it, never sand */
  rock: { talus: '#8b888a', low: '#96949a', mid: '#b0adac', warm: '#bdae9f', top: '#cac7c2', line: '#66627a', lip: '#dcd9d0', edge: '#e9e5dc', rust: '#a8795f', stain: '#7b7990' },
  scree: { c: ['#a5a19c', '#918e8f', '#9c9b72', '#c0bcb4'], at: 0.35 },
  alp: { c: ['#98a552', '#adb35c', '#87984c', '#c4b98a'], at: 0.1 },
  meadow: { c: ['#7f9f45', '#93ad4c', '#a9b858', '#c0bd62'], at: 0.1 },
  turf: { c: ['#8a984a', '#79894a', '#a3a356', '#b39a6c'], at: 0.1 },
  forest: { c: ['#8f8550', '#7d7a4c', '#a18f5a', '#86684c'], at: 0 },
  /** the slope with the letter: dry grass, oak brush, a little scree */
  brush: ['#b39a72', '#8f8a50', '#c4a884', '#a08a5c'],
  trail: ['#d9b184', '#b98a64'],
  /** outside the camp: earth, then dust between the stones, and wet earth */
  dirt: ['#a68463', '#917254'],
  dust: ['#c6ac8d', '#b39877'],
  mud: ['#7a5a48', '#8b6a52'],
  slab: ['#c2bab0', '#aaa297'],
  /** whitewash of many summers */
  wash: ['#fbf8f6', '#e9e2e4'],
  bank: '#94694e',
  snow: ['#f6f3f6', '#e4dfef', '#cfd1ee'],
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
