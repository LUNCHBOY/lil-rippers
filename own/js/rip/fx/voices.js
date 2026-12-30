// A quick call on activation, a full layered gesture in the signature cut-in.
// Layers specify sample, gain, speed and delay in seconds.
const calls = {
  cat: [
    ['cat', 0.89, 1.14],
    ['slide', 0.62, 1.32, 0.05],
    ['contact', 0.76, 1.42, 0.26],
  ],
  crab: [
    ['crab', 1.1, 1.09],
    ['steel', 0.82, 1.32, 0.04],
    ['steel2', 0.64, 0.96, 0.19],
  ],
  gull: [
    ['bird', 0.95, 1.12],
    ['pass', 0.49, 0.96, 0.14],
    ['moth', 0.4, 0.85, 0.27],
  ],
  puffer: [
    ['puffer', 0.87, 1.14],
    ['pop', 1.05, 0.76, 0.35],
    ['splash', 0.42, 1.25, 0.4],
  ],
  bulldog: [
    ['bulldog', 1, 0.95],
    ['guard', 0.83, 0.86, 0.12],
    ['punch', 0.75, 0.84, 0.31],
  ],
  moth: [
    ['moth', 1.1, 1.13],
    ['shine', 0.59, 1.3, 0.025],
    ['whoosh', 0.43, 0.91, 0.17],
  ],
  chili: [
    ['blast', 0.77, 1.74],
    ['fire', 0.78, 1.5, 0.05],
    ['punch', 0.61, 1.36, 0.24],
  ],
  octopus: [
    ['octopus', 1, 1.16],
    ['splash', 0.65, 0.83, 0.15],
    ['drip', 1.15, 0.71, 0.51],
  ],
  axolotl: [
    ['axolotl', 1.28, 1.65],
    ['pick', 0.74, 1.18, 0.07],
    ['shine', 0.52, 1.52, 0.24],
  ],
  colibri: [
    ['colibri', 0.95, 1.16],
    ['moth', 0.58, 2, 0.04],
    ['bird', 0.65, 1.45, 0.19],
  ],
  bee: [
    ['bee', 0.95, 1.16],
    ['bee', 0.63, 0.93, 0.13],
    ['bee', 0.48, 1.47, 0.29],
  ],
  raptor: [
    ['raptor', 0.84, 0.8],
    ['thud', 0.73, 0.72, 0.08],
    ['smashHit', 0.68, 1.1, 0.38],
  ],
  sealion: [
    ['sea', 0.95, 0.81],
    ['splash', 0.76, 1.27, 0.18],
    ['back', 0.48, 0.76, 0.37],
  ],
  pelican: [
    ['beak', 1, 0.84],
    ['moth', 0.66, 0.76, 0.035],
    ['splash', 0.73, 0.9, 0.21],
  ],
  tortoise: [
    ['tortoise', 1, 0.8],
    ['shell', 0.86, 1.16, 0.12],
    ['parry', 0.46, 0.62, 0.2],
  ],
  horse: [
    ['whinny', 0.9, 0.87],
    ['knock', 0.73, 1.32, 0.07],
    ['knock', 0.87, 1.42, 0.35],
  ],
  // the 27 that came last, all from sounds we have
  frog: [
    ['puffer', 0.8, 0.62],
    ['pop', 0.8, 0.7, 0.08],
    ['drip', 0.9, 0.8, 0.26],
  ],
  hedgehog: [
    ['squeak', 0.7, 1.3],
    ['beads', 0.7, 1.5, 0.05],
    ['snap', 0.8, 1.3, 0.3],
  ],
  raccoon: [
    ['teeth', 0.81, 1.35],
    ['steel', 0.7, 0.8, 0.1],
    ['smash', 0.45, 1.4, 0.3],
  ],
  snail: [
    ['slide', 0.7, 0.6],
    ['back', 0.6, 0.8, 0.12],
    ['dash', 0.8, 1.3, 0.3],
  ],
  bat: [
    ['squeak', 0.75, 2],
    ['moth', 0.7, 1.5, 0.06],
    ['shine', 0.4, 1.8, 0.28],
  ],
  goat: [
    ['goat', 0.89, 1.15],
    ['knock', 0.9, 1.1, 0.08],
    ['punch', 0.7, 1.1, 0.32],
  ],
  dumpling: [
    ['pop', 0.9, 0.62],
    ['fry', 0.6, 1.3, 0.06],
    ['puffer', 0.6, 1.4, 0.3],
  ],
  dragon: [
    ['tiger', 0.97, 0.69],
    ['pop', 0.7, 1.5, 0.05],
    ['fire', 0.7, 1.7, 0.26],
  ],
  marmot: [
    ['bird', 0.78, 1.12],
    ['rub', 0.6, 1.2, 0.1],
    ['thud', 0.6, 1.3, 0.32],
  ],
  macaque: [
    ['coo', 0.8, 1.9],
    ['swipe', 0.7, 1.1, 0.1],
    ['punch', 0.7, 1.2, 0.3],
  ],
  panda: [
    ['coo', 0.8, 0.9],
    ['leaves', 0.7, 1.1, 0.1],
    ['smashHit', 0.6, 0.8, 0.32],
  ],
  hippo: [
    ['bulldog', 0.8, 0.6],
    ['splash', 0.7, 0.8, 0.1],
    ['puffer', 0.8, 0.5, 0.3],
  ],
  elephant: [
    ['trumpet', 0.83, 1.09],
    ['splash', 0.6, 1.2, 0.14],
    ['thud', 0.9, 0.6, 0.32],
  ],
  cicada: [
    ['bee', 0.83, 1.9],
    ['rattle', 0.5, 1.8, 0.06],
    ['shine', 0.45, 1.6, 0.28],
  ],
  sardine: [
    ['drip', 0.68, 1.3],
    ['water', 0.6, 1.5, 0.06],
    ['splash', 0.6, 1.5, 0.28],
  ],
  otter: [
    ['squeak', 0.7, 1.1],
    ['water', 0.6, 1.2, 0.08],
    ['splash', 0.6, 1.1, 0.3],
  ],
  orca: [
    ['sea', 0.8, 1.3],
    ['water', 0.7, 0.8, 0.08],
    ['splash', 0.9, 0.62, 0.3],
  ],
  fox: [
    ['cat', 0.6, 1.5],
    ['shine', 0.5, 1.1, 0.08],
    ['fire', 0.5, 1.4, 0.28],
  ],
  xolo: [
    ['pant', 0.6, 1.2],
    ['bulldog', 0.6, 1.4, 0.1],
    ['shine', 0.5, 0.9, 0.28],
  ],
  // a chirp, a purr, and the keys
  cougar: [
    ['tiger', 0.83, 1.58],
    ['purr', 0.9, 1.3, 0.08],
    ['coin', 0.5, 1.15, 0.3],
  ],
  garibaldi: [
    ['snap', 0.87, 1.2],
    ['water', 0.7, 1, 0.06],
    ['leaves', 0.6, 0.8, 0.28],
  ],
  kangal: [
    ['bulldog', 0.95, 0.72],
    ['bulldog', 0.8, 0.78, 0.16],
    ['guard', 0.6, 0.8, 0.34],
  ],
  elk: [
    ['whinny', 0.7, 0.8],
    ['whoosh', 0.6, 1.2, 0.1],
    ['glass', 0.6, 1.2, 0.32],
  ],
  pheasant: [
    ['beak', 0.8, 1.3],
    ['moth', 0.7, 1.1, 0.05],
    ['shine', 0.6, 1.1, 0.28],
  ],
  crocodile: [
    ['creak', 0.7, 0.7],
    ['water', 0.6, 0.7, 0.08],
    ['clack', 0.7, 0.8, 0.32],
  ],
  rascasse: [
    ['puffer', 0.7, 0.8],
    ['crack', 0.6, 1.2, 0.08],
    ['whoosh', 0.7, 1.1, 0.24],
  ],
  heron: [
    ['beak', 0.7, 0.7],
    ['whoosh', 0.4, 0.8, 0.05],
    ['swipe2', 0.48, 1.3, 0.32],
  ],
  faience: [
    ['glass', 0.6, 0.8],
    ['splash', 0.7, 0.8, 0.08],
    ['puffer', 0.7, 0.62, 0.3],
  ],
  unicorn: [
    ['whinny', 0.8, 1.15],
    ['swipe2', 0.6, 1.1, 0.12],
    ['shine', 0.6, 1, 0.3],
  ],
  redpanda: [
    ['cat', 0.49, 1.42],
    ['swipe2', 0.42, 1.31, 0.14],
    ['pick', 0.38, 1.15, 0.31],
  ],
  giraffe: [
    ['whinny', 0.52, 0.89],
    ['foot', 0.58, 0.81, 0.11],
    ['shine', 0.61, 1.12, 0.23],
  ],
  tiger: [
    ['tiger', 1, 0.84],
    ['whoosh', 0.68, 0.74, 0.12],
    ['punch', 0.54, 0.78, 0.33],
  ],
  // two high barks and the bell
  schnauzer: [
    ['bulldog', 0.8, 1.42],
    ['bulldog', 0.7, 1.55, 0.13],
    ['shine', 0.5, 1.25, 0.3],
  ],
  griffin: [
    ['hawk', 0.68, 0.82],
    ['whoosh', 0.6, 0.9, 0.06],
    ['shine', 0.7, 0.8, 0.3],
  ],
};
export function voices(k, core, signature) {
  if (!k) return;
  const layers = calls[core];
  if (!layers) return;
  if (!signature && core === 'axolotl') k.sample('snap', 0.68, 1.35, 0.034);
  if (!signature && core === 'pelican') k.sample('beak', 0.82, 1.12, 0.108);
  if (!signature && core === 'crab') k.sample('tap', 0.72, 1.38, 0.045);
  // Short attacks that otherwise disappear under a snare.
  if (!signature) {
    if (core === 'sardine') k.sample('splash', 0.69, 1.69, 0.018, 0.26);
    if (core === 'pheasant') k.sample('moth', 0.79, 1.32, 0.025, 0.47);
    if (core === 'heron') k.sample('wind', 0.6, 0.89, 0.048, 0.35);
    if (core === 'faience') k.sample('snap', 0.59, 0.88, 0.018);
    if (core === 'snail') k.sample('pop', 0.74, 0.8, 0.065);
  }
  const pitch = 0.98 + Math.random() * 0.04;
  for (const [name, gain, speed, delay] of layers.slice(0, signature ? 3 : 1))
    k.sample(name, gain, speed * pitch, delay, signature ? 1.38 : 0.62);
}
