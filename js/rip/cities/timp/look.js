// The colours of the mountain, and its light: a clear evening late in the summer. The sun goes down over the valley, in the
// south-west: it lies pink on the snow and warm on every edge that looks that way, and what is out of it goes violet.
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
  /** what the evening does to it: a wash of pink, rose where it is trodden or turns away */
  snow: ['#fff3f1', '#ffe2e6', '#f7cadd'],
  snowCut: '#d9a3cf',
  bed: ['#8d8474', '#a5967c'],
}; // prettier-ignore
export const SKY = {
  sun: [-40, 16],
  bands: [
    [-4, '#ff9a6a'],
    [2, '#ffb070'],
    [8, '#ffc48c'],
    [15, '#ffa595'],
    [25, '#ea90b4'],
    [38, '#ae84c8'],
    [58, '#7274c4'],
    [90, '#4a5aa6'],
  ],
  disc: '#fff6cf',
  glow: '#ffd482',
  halo: 46,
  round: true,
  clouds: { n: 8, low: 8, high: 26, size: 0.9, seed: 5, clear: 26, lit: '#ffdcb4', mid: '#ffa9a4', shade: '#c78ac2', deep: '#957cc2' },
  lit: '#ffe6d4',
  shade: '#f2dcf4',
  hazeNear: '#4e3c68',
  hazeFar: '#cfa2ca',
  hazeSun: '#ffb890',
  haze: 0.75,
  snowlight: 0.28, // the bright sky comes back up from the ground
  snowTint: '#ecc0d4',
  depth: 0.62,
  hue: 0.5,
  rich: 0.6,
}; // prettier-ignore
