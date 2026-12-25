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
    ['gull', 0.51, 1.35],
    ['pass', 0.76, 0.96, 0.14],
    ['moth', 0.56, 0.85, 0.27],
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
    ['wind', 0.43, 0.91, 0.17],
  ],
  chili: [
    ['blast', 0.77, 1.74],
    ['fire', 0.78, 1.5, 0.05],
    ['slam', 0.61, 1.36, 0.24],
  ],
  octopus: [
    ['octopus', 1, 1.16],
    ['splash', 0.65, 0.83, 0.15],
    ['drip', 1.15, 0.71, 0.51],
  ],
  axolotl: [
    ['axolotl', 1.28, 1.65],
    ['bip', 0.74, 1.18, 0.07],
    ['chime', 0.52, 1.52, 0.24],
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
    ['slam2', 0.68, 1.1, 0.38],
  ],
  sealion: [
    ['sea', 0.95, 0.81],
    ['splash', 0.76, 1.27, 0.18],
    ['bip2', 0.48, 0.76, 0.37],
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
};
export function voices(k, core, signature) {
  if (!k) return;
  const layers = calls[core];
  if (!layers) return;
  if (!signature && core === 'axolotl') k.sample('bip', 0.65, 1.35, 0.034);
  if (!signature && core === 'pelican') k.sample('beak', 0.82, 1.12, 0.108);
  if (!signature && core === 'crab') k.sample('steel', 0.55, 1.38, 0.045);
  const pitch = 0.967 + Math.random() * 0.066;
  for (const [name, gain, speed, delay] of layers.slice(0, signature ? 3 : 1))
    k.sample(name, gain, speed * pitch, delay, signature ? 1.38 : 0.62);
}
