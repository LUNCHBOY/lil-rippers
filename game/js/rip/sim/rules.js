// Every number of a battle that somebody might want to change. All of them count for everybody in an online game (`sim: true`).
import { define, T } from '../../tuning.js';
import { IDS } from '../words.js';
import { SIGS } from '../../cast/index.js';
import { smooth, clamp, round } from '../../sim/dmath.js';
export { T };
const O = { sim: true };
define('ripMove', 'Lil Ripper: moving', {
  g: [7, 2, 20, 'Pull towards the middle', 'm/s²'],
  fall: [14, 5, 30, 'Falling', 'm/s²'],
  lip: [18, 1, 30, 'The lip is this much steeper than it looks', '×'],
  fresh: [3, 0, 6, 'Full of spin and whole, it holds on to the lip better by', '×'],
  lean: [11, 1, 40, 'The stick pushes', 'm/s²'],
  flung: [0.7, 0, 1, 'Just thrown, the stick still does', '×'],
  skim: [0.1, 0, 1, 'And feels the slope only', '×'],
  going: [4.5, 0.5, 6, 'Speed helps the stick until it runs that way with', 'm/s'],
  race: [0.7, 0.2, 4, 'How fast a tip likes to go', '×'],
  pull: [1, 0, 20, 'Everything is pulled to the middle, on top of the slope', 'm/s²'],
  meet: [0.5, 0, 30, 'And the two to each other, nearer than 1.6 m', 'm/s²'],
  hunt: [7, 0, 30, 'Going round each other, their ways bend together', '1/s'],
  tip: [0.5, 0.05, 3, 'Pushed the same way it has tipped right over after', 's'],
  little: [0.5, 0, 1, 'With next to no stick it tips this much as quickly', '×'],
  dead: [0.12, 0, 0.5, 'Less stick than this is none'],
  up: [0.5, 0.05, 3, 'Let go, it is up again after', 's'],
  over: [0.7, 0.1, 1.2, 'Right over is this far', 'rad'],
  floor: [0.5, 0.1, 1.2, 'Tipped this far, wobble included, the crown begins to drag', 'rad'],
  bites: [0.6, 0.05, 5, 'Held like that it drags more and more, the growing takes', 's'],
  lifts: [0.5, 0.02, 2, 'And stops after', 's'],
  slip: [0.9, 0, 1, 'Dragging, the stick pushes less by', '×'],
  scrub: [5, 0, 20, 'And it slows down', '1/s'],
  mid: [0.118, 0, 1, 'A tip that likes the middle feels the slope more', '×'],
  track0: [-0.4, 0, 2, 'The track pushes everybody', '×'],
  track: [1, 0, 3, 'And fast tips more', '×'],
  steep: [2, 0, 6, 'Between dips and hills it matters more how a tip climbs', '×'],
  gap: [0.15, 0, 1, 'In a gap, being fresh helps only this much', '×'],
  gapLip: [2.8, 0.1, 4, 'And its low lip holds only this much', '×'],
  dig: [60, 0, 60, 'Just ripped, it digs in at the wall', '1/s'],
  digFor: [3.5, 0, 10, 'For so long', 's'],
  shut: [1.1, 0, 6, 'A high wall holds better by', '×'],
  grip: [1, 0, 12, 'Turning while leaning', '1/s'],
  fric: [2, 0, 10, 'Slows down', '1/s'],
  flies: [1.5, 0, 10, 'And while it is thrown', '1/s'],
  back: [0.8, 0, 8, 'It rolls back down from the lip this fast at most', 'm/s'],
  soft: [30, 0, 60, 'And loses the rest', '1/s'],
  save: [2.2, 1, 4, 'Leaning back in from the lip', '×'],
  rim: [0.3, 0, 3, 'What the lip takes from its speed', '1/s'],
  rimSpin: [0.05, 0, 0.3, 'What the lip takes from its spin', '/s'],
  rush: [1.35, 0.3, 3, 'Speed of every rush in a move', '×'],
  rushTurn: [0.05, 0, 1, 'The stick turns it, every tick'],
  top: [8.5, 3, 12, 'Fastest anything goes', 'm/s'],
}, O); // prettier-ignore
define('ripSpin', 'Lil Ripper: spin and balance', {
  life: [150, 5, 400, 'Spins this long by itself', 's'],
  run: [0.0008, 0, 0.02, 'Cost of speed'],
  scrub: [0.12, 0, 1, 'Spin lost while the crown drags', '/s'],
  lean: [0.006, 0, 0.05, 'Cost of leaning', '/s'],
  crit: [0.3, 0.05, 0.6, 'Below this it wobbles'],
  right: [2.6, 0, 8, 'Stands up again', '1/s'],
  wobble: [3.2, 0, 12, 'Falls over when slow', '1/s'],
  scrape: [0.62, 0.3, 1.2, 'Crown touches the floor', 'rad'],
  drag: [0.03, 0, 0.5, 'What that takes', '/s'],
  circle: [3, 0, 10, 'Circles while it dies', 'm/s²'],
}, O); // prettier-ignore
define('ripVerb', 'Lil Ripper: dash and guard', {
  dash: [5.2, 1, 8, 'Dash', 'm/s'],
  dashWind: [2, 1, 20, 'From the press to the dash', 'ticks'],
  dashBack: [0.4, 0, 2, 'Draws back first', 'm/s'],
  dashFor: [18, 4, 60, 'Runs for', 'ticks'],
  dashPush: [24, 5, 200, 'Pushed that hard', 'm/s²'],
  dashDrag: [0.9, 0, 1, 'With the crown on the floor it is slower by', '×'],
  dashTurn: [0.08, 0, 1, 'The stick turns it, every tick'],
  dashWide: [0.5, -1, 1, 'Meant for the other one when the stick points at it like this (1 exactly, .5 within 60 degrees)'],
  dashLead: [1, 0, 1.5, 'Aims at where the other one will be', '×'],
  keep: [8, 1, 60, 'A press too early is kept for', 'ticks'],
  dazeMost: [30, 0, 60, 'Dazed at most', 'ticks'],
  heldMost: [30, 5, 60, 'Held by a move at most', 'ticks'],
  tear: [4, 0, 30, 'Every press of the one held shortens that by', 'ticks'],
  dashCd: [72, 10, 200, 'Dash again after', 'ticks'],
  dashCost: [0.012, 0, 0.1, 'Spin for a dash'],
  guard: [18, 4, 60, 'A block is up for', 'ticks'],
  perfect: [8, 2, 20, 'And perfect in the first', 'ticks'],
  open: [42, 0, 90, 'When nothing came: without hands for', 'ticks'],
  brake: [8, 0, 30, 'It takes the speed', '1/s'],
  guardCd: [72, 10, 200, 'Block again after, from the press', 'ticks'],
}, O); // prettier-ignore
define('ripHit', 'Lil Ripper: hits and health', {
  base: [0.65, 0, 2, 'How big a hit is: always'],
  per: [0.46, 0.05, 2, 'And for every m/s they meet at'],
  rush: [1.45, 0, 3, 'A rush in a move has its own strength', '×'],
  under: [0.3, 0, 1, 'What the underside does to the other one, of what the edge does'],
  firm: [0.22, 0.02, 2, 'What the hard edge still takes itself'],
  clear: [2, 1, 5, 'How clearly the better side wins it'],
  half: [0.12, 0, 1, 'Shared evenly, each gets this much of it', '×'],
  most: [0.85, 0.5, 1, 'One pays nearly all of it, at most'],
  even: [0.6, 0.5, 0.9, 'Below this share they pay about the same'],
  isEdge: [0.68, 0, 1, 'Called edge from'],
  isSide: [0.34, 0, 1, 'Called side from'],
  back: [1.4, 0, 4, 'A block gives back the speed that came in', '×'],
  exact: [2.2, 0, 4, 'A perfect one', '×'],
  up: [1.5, 0, 5, 'Whoever shows the underside is thrown up', 'm/s'],
  loose: [0.4, 0, 2, 'Without spin it is thrown further by', '×'],
  through: [0.5, 0, 1, 'Whoever pays nothing for it goes on, this much as fast as it came', '×'],
  behind: [0.55, 0, 1, 'But never faster than the other one flies', '×'],
  far: [0.26, 0, 1, 'The same for a blow in a move, for its strength'],
  from: [1.6, 1, 2, 'Up to this hard it is only a clink'],
  light: [0.02, 0, 0.5, 'Health a clink takes, at least'],
  lightTo: [0.015, 0, 0.5, 'And up to so much more'],
  solidFrom: [0.09, 0, 1, 'From this cost on it is a solid one', '100 points'],
  heavyFrom: [0.3, 0, 1, 'And a heavy one', '100 points'],
  first: [0.215, 0, 0.5, 'The softest that counts takes'],
  solid: [0.29, 0, 0.5, 'A solid one'],
  heavy: [0.385, 0, 1, 'A heavy one'],
  heavyTo: [0.1, 0, 0.5, 'And more'],
  crumbs: [0.03, 0, 0.2, 'Whoever would have less than this left has nothing', '100 points'],
  sway: [0.3, 0, 1, 'Power decides who pays too: how much'],
  stand: [1, 0, 4, 'Edge on edge, weight stands: how much'],
  fling: [3, 0, 5, 'Any hit throws', 'm/s'],
  flingPer: [31, 0, 60, 'And for every 100 points it costs', 'm/s'],
  held: [18, 0, 60, 'And cannot do anything for', 'ticks'],
  heldPer: [68, 0, 200, 'And for every 100 points', 'ticks'],
  heldMost: [42, 0, 90, 'At most', 'ticks'],
  bounce: [4.8, 0, 8, 'Off a bubble or a shell', 'm/s'],
  stop1: [0, 0, 20, 'Time stops, light', 'ticks'],
  stop2: [7, 0, 30, 'Solid', 'ticks'],
  stop3: [12, 0, 40, 'Heavy', 'ticks'],
  gap: [32, 0, 60, 'Between two hits', 'ticks'],
  along: [0.9, 0, 4, 'A light one throws them along the rim too', 'm/s'],
  apart: [1.6, 0, 6, 'Touching without a hit throws them apart', 'm/s'],
  tired: [0.5, 0, 1, 'Without spin it hits softer by', '×'],
  dizzy: [0.35, 0, 1, 'Spin lost with health', '×'],
  kick: [0.1, 0, 0.5, 'Balance lost to a hit', '×'],
  kickPer: [0.75, 0, 3, 'And for every 100 points it costs', '×'],
  heat: [0.045, 0, 0.3, 'Heat from a hit'],
  slam: [0.02, 0, 0.5, 'Health lost at a high wall, for each m/s'],
  slamFrom: [3, 0, 8, 'Faster than', 'm/s'],
  slamLeast: [0.012, 0, 0.1, 'Less than this is nothing'],
}, O); // prettier-ignore
define('ripEdge', 'Lil Ripper: which side it shows, 0 the underside, 0.5 the side, 1 the hard edge', {
  full: [0.35, 0.05, 1, 'Tipped so far towards the other one it is all edge'],
  away: [0.5, 0.05, 1, 'Tipped so far away it is all underside'],
  wobble: [0.5, 0, 2, 'Less when it wobbles'],
  thrown: [0.35, 0, 1, 'Less while thrown, dazed or without hands'],
  air: [0.12, 0, 1, 'Less in the air'],
  tired: [0.2, 0, 1, 'Less without spin'],
  hard: [0.3, 0, 1, 'More when a move makes it hard'],
}, O); // prettier-ignore
define('ripLock', 'Lil Ripper: the lock', {
  speed: [5.1, 1, 12, 'Meeting this fast, crowns bite', 'm/s'],
  each: [1.6, 0, 6, 'And each at least', 'm/s'],
  edge: [0.62, 0, 1, 'And both with the hard edge'],
  most: [1, 0, 5, 'At most, in a round'],
  time: [50, 12, 90, 'Lasts', 'ticks'],
  beat: [36, 6, 80, 'The right moment to press', 'ticks'],
  wide: [10, 2, 40, 'A press this far off is worth nothing', 'ticks'],
  press: [0.75, 0, 2, 'What a perfect press is worth'],
  lean: [0.66, 0, 4, 'What leaning in is worth', '/s'],
  body: [0.3, 0, 3, 'What spin, power and weight are worth', '/s'],
  move: [0.45, 0, 2, 'Pushed along', 'm/s'],
  blast: [5, 1, 9, 'The loser flies', 'm/s'],
  hurt: [0.22, 0, 0.6, 'The loser loses health'],
  daze: [20, 0, 60, 'And is thrown for', 'ticks'],
}, O); // prettier-ignore
define('ripLate', 'Lil Ripper: a long round, nothing changes but the crowd stands up', {
  at: [7, 2, 30, 'Begins after', 's'],
}, O); // prettier-ignore
define('ripSudden', 'Lil Ripper: sudden death, the next big hit wins', {
  at: [14.5, 3, 60, 'Begins so long after the landing, stops counted', 's'],
  wait: [1.5, 0, 6, 'A move or a flight may still end, for at most', 's'],
  breath: [30, 0, 120, 'Stillness before it', 'ticks'],
  spin: [0.65, 0.2, 1, 'Both get this much spin, and keep it'],
  off: [4, 0, 8, 'Both tear off with', 'm/s'],
  air: [0.68, 0, 1.2, 'They circle this far apart, until somebody dashes', 'm'],
  apart: [24, 0, 60, 'And are held there by', 'm/s²'],
  calm: [2.4, 0, 10, 'For so long. Then they are drawn together', 's'],
  more: [1.8, 0.05, 5, 'More every second', '×/s'],
  hard: [1.3, 1, 4, 'Every hit is so much harder', '×'],
  bar: [2.8, 1, 4, 'A hit this hard ends it'],
  less: [0.65, 0.01, 2, 'And every second a weaker one will do', '/s'],
  fly: [6.5, 2, 12, 'The loser flies', 'm/s'],
}, O); // prettier-ignore
define('ripCord', 'Lil Ripper: the rip', {
  count: [45, 15, 90, 'Between counts', 'ticks'],
  again: [30, 10, 90, 'From the second round on', 'ticks'],
  late: [30, 5, 90, 'Goes by itself after', 'ticks'],
  fly: [24, 8, 60, 'In the air', 'ticks'],
  low: [0.74, 0.3, 1, 'Spin of the worst rip'],
  go: [3.2, 0.5, 6, 'A perfect one shoots off at', 'm/s'],
  miss: [0.22, 0.05, 1, 'Lost for every perfect window beside the beat'],
  poor: [0.3, 0, 1, 'The worst one, of that', '×'],
  wide: [1.3, 0.3, 2, 'Aimed to a side: how far to the side'],
  near: [0.6, 0, 0.9, 'Pulled back: slower by', '×'],
  off: [0.18, 0, 0.6, 'Not aimed: off the middle, of a whole side'],
  safe: [2.5, 0, 6, 'Untouched, nobody goes out for', 's'],
}, O); // prettier-ignore
define('ripHeat', 'Lil Ripper: heat and moves', {
  slow: [0.012, 0, 0.05, 'Heat by itself', '/s'],
  time: [0.6, 0.2, 2, 'How long the long moves last', '×'],
  perfect: [0.14, 0, 0.5, 'Heat from a perfect guard'],
  saved: [0.07, 0, 0.5, 'Heat from a save at the edge'],
  tell: [3, 1, 30, 'Seen before it starts', 'ticks'],
  special: [12, 0, 60, 'Special stops time', 'ticks'],
  sig: [50, 20, 120, 'Signature stops time', 'ticks'],
  shout: [42, 20, 120, 'Shout stops time', 'ticks'],
  bond4: [1.25, 1, 2, 'Signature at Family', '×'],
}, O); // prettier-ignore
define('ripStat', 'Lil Ripper: what 50 points of a stat change', {
  power: [0.18, 0, 1, 'Power'],
  stamina: [0.45, 0, 1, 'Stamina'],
  speed: [0.45, 0, 1, 'Speed: the stick against its momentum'],
  weight: [0.28, 0, 1, 'Weight: momentum'],
  hp: [0.26, 0, 1, 'Weight: health'],
}, O); // prettier-ignore

define('ripTrait', 'Lil Ripper: traits', {
  cat: [0.5, 0, 1, 'On its feet: thrown for', '×'],
  crab: [0.85, 0, 1, 'Hard shell: the first hit', '×'],
  gull: [0.1, 0, 1, 'Glide: what the lip takes', '×'],
  puffer: [0.14, 0, 1, 'Spiky: hurts back', '×'],
  bulldog: [0.25, 0, 1, 'Stubborn: pushed near the rim', '×'],
  moth: [75, 0, 120, 'Light: cannot be touched for', 'ticks'],
  chili: [0.34, 0, 1, 'Runs hot: harder with less health', '×'],
  octopus: [0.035, 0, 0.1, 'Grippy: health from a good hit'],
  axolotl: [0.2, 0, 0.2, 'Grows back: health after a heavy hit'],
  colibri: [0.055, 0, 0.2, 'Hovers: health back while it keeps off', '/s'],
  bee: [0.22, 0, 0.5, 'Busy: quicker for each hit of a chain', '×'],
  raptor: [0.32, 0, 1, 'Hunter: faster towards one with little health', '×'],
  sealion: [0.85, 0, 1, 'Balance: thrown by hits', '×'],
  pelican: [0.8, 0, 1, 'Deep bill: what a dash from the front does', '×'],
  tortoise: [0.93, 0.2, 1, 'Old and calm: health lost to hits', '×'],
  horse: [0.3, 0, 1, 'Runs free: faster along the wall', '×'],
  // the later ones do what one of the first sixteen does (TRAIT), each with a number of its own
  frog: [0.05, 0, 1, 'Good legs: what the lip takes', '×'],
  hedgehog: [0.1, 0, 1, 'Prickles: hurts back', '×'],
  raccoon: [0.025, 0, 0.1, 'Sticky paws: health from a good hit'],
  snail: [0.75, 0, 1, 'Own home: thrown by hits', '×'],
  bat: [0.42, 0, 1, 'Night eyes: harder with less health', '×'],
  goat: [0.2, 0, 1, 'Sure hooves: pushed near the rim', '×'],
  dumpling: [0.12, 0, 0.2, 'Squishy: health after a heavy hit'],
  dragon: [0.08, 0, 0.5, 'Embers: quicker for each hit of a chain', '×'],
  marmot: [60, 0, 120, 'Look-out: cannot be touched for', 'ticks'],
  macaque: [0.65, 0, 1, 'Swings back: thrown for', '×'],
  panda: [0.015, 0, 0.2, 'Snack time: health back while it keeps off', '/s'],
  hippo: [0.96, 0, 1, 'Big mouth: what a dash from the front does', '×'],
  elephant: [0.95, 0, 1, 'Thick skin: health lost to hits', '×'],
  cicada: [0.7, 0, 1, 'Old skin: the first hit', '×'],
  sardine: [0.4, 0, 1, 'Round and round: faster along the wall', '×'],
  otter: [0.26, 0, 0.5, 'Playful: quicker for each hit of a chain', '×'],
  orca: [0.15, 0, 1, 'Last lap: faster towards one with little health', '×'],
  fox: [90, 0, 120, 'Light feet: cannot be touched for', 'ticks'],
  xolo: [0.22, 0, 1, 'Warm stone: harder with less health', '×'],
  bison: [0.8, 0, 1, 'Stands in the storm: thrown by hits', '×'],
  garibaldi: [0.32, 0, 1, 'My reef: pushed near the rim', '×'],
  kangal: [0.84, 0, 1, 'Good watch: what a dash from the front does', '×'],
  elk: [0.22, 0, 1, 'Runs the ridge: faster along the wall', '×'],
  pheasant: [0.2, 0, 1, 'Long tail: what the lip takes', '×'],
  crocodile: [0.82, 0, 1, 'Ridged back: the first hit', '×'],
  rascasse: [0.08, 0, 1, 'Spines: hurts back', '×'],
  heron: [0.01, 0, 0.2, 'All morning: health back while it keeps off', '/s'],
}, O); // prettier-ignore
/** which of the first sixteen traits a later creature has. The numbers are its own, in ripTrait */
export const TRAIT = { frog: 'gull', hedgehog: 'puffer', raccoon: 'octopus', snail: 'sealion', bat: 'chili', goat: 'bulldog', dumpling: 'axolotl', dragon: 'bee', marmot: 'moth', macaque: 'cat', panda: 'colibri', hippo: 'pelican', elephant: 'tortoise', cicada: 'crab', sardine: 'horse', otter: 'bee', orca: 'raptor', fox: 'moth', xolo: 'chili', bison: 'sealion', garibaldi: 'bulldog', kangal: 'pelican', elk: 'horse', pheasant: 'gull', crocodile: 'crab', rascasse: 'puffer', heron: 'colibri' }; // prettier-ignore
const strength = {},
  // measured: node tests/sim-fair.mjs field, and nudged until every core and shout won about as often as the others
  START = {
    charge: 0.91,
    headlong: 0.88,
    ink: 2.23,
    arms: 1.92,
    flutter: 1.7,
    lamp: 1.4,
    heat: 2.64,
    redhot: 1.95,
    puff: 1.0,
    bigpuff: 0.65,
    swoop: 5.63,
    dive: 8.39,
    pinch: 0.34,
    crush: 0.27,
    shout_zip: 0.5,
    shout_wall: 0.58,
    shout_ghost: 0.99,
    shout_roller: 0.98,
    shout_rewind: 0.54,
    shout_anchor: 2.2,
    shout_freeze: 2.46,
    shout_giant: 1.35,
    shout_pinball: 0.57,
    shout_portal: 1.89,
    pounce: 1.39,
    claws: 1.1,
    shout_steer: 1.3,
    shout_volley: 1.15,
    shout_bubble: 1.05,
    shout_swap: 2.38,
    leap: 0.58,
    stampede: 0.24,
    dart: 0.55,
    wings: 1.5,
    blub: 2.03,
    secondlife: 1.21,
    kick: 1.36,
    herd: 1.88,
    bark: 0.42,
    balltrick: 0.32,
    honey: 5.07,
    swarm: 4.3,
    scoop: 0.3,
    splashdown: 0.5,
    choir: 0.75,
    yawn: 0.26,
    comeup: 0.25,
    patience: 0.4,
    fog: 0.35,
    breach: 0.65,
    wavewash: 0.7,
    fireworks: 0.75,
    hiccup: 0.8,
    stone: 0.6,
    burrow: 0.7,
    sit: 0.6,
    fetch: 0.45,
    stay: 0.6,
    song: 1.2,
    swing: 0.4,
    shoal: 1.4,
  };
for (const id of ['pounce', 'pinch', 'swoop', 'puff', 'charge', 'flutter', 'heat', 'ink', 'claws', 'crush', 'dive', 'bigpuff', 'headlong', 'lamp', 'redhot', 'arms',
  'blub', 'secondlife', 'dart', 'wings', 'honey', 'swarm', 'leap', 'stampede', 'bark', 'balltrick', 'scoop', 'splashdown', 'tuck', 'hundred', 'kick', 'herd',
  'hop', 'curl', 'trail', 'echo', 'butt', 'steam', 'hiccup', 'burrow', 'swing', 'sit', 'yawn', 'shower', 'song', 'zigzag', 'slide', 'breach', 'foxfire', 'comealong', 'plough', 'reef', 'stay', 'antlers', 'fan', 'log', 'stone', 'patience', 'choir', 'pincushion', 'loot', 'express', 'lightsout', 'avalanche', 'basket', 'fireworks', 'whistle', 'picnic', 'roly', 'comeup', 'remember', 'newskin', 'shoal', 'hands', 'wavewash', 'lanterns', 'candles', 'whiteout', 'kelp', 'fetch', 'firstfrost', 'goldrain', 'over', 'mistral', 'fog', 'borrow']) strength[id] = [START[id] || 1, 0, 3, id, '×']; // prettier-ignore
for (const id of Object.keys(SIGS)) strength['shout_' + id] = [START['shout_' + id] || 1, 0, 3, 'shout ' + id, '×'];
define('ripMoves', 'Lil Ripper: how strong each move is', strength, O);
/** what each kind of part does by itself, on top of the stats it carries. Order of the columns, then one row for each id */
export const KIND = {
  crown: {
    // hit: harder. soft: takes less push. steal: health from a good hit. thorn: hurts whoever hits it, share of the hit. lift: up. bite: how much it matters which side hits
    of: ['hit', 'soft', 'steal', 'thorn', 'lift', 'bite'],
    trio: [1.076, 1, 0, 0, 0, 0.22],
    petal: [1.03, 0.7, 0, 0, 0, 0.08],
    ring: [1.05, 0.92, 0, 0, 0, 0],
    saw: [1.074, 1, 0, 0, 0, 0.05],
    hook: [0.999, 1, 0.035, 0, 0, 0.12],
    hammer: [1.05, 1.08, 0, 0, 0, 0.3],
    wing: [1.085, 1, 0, 0, 1.1, 0.12],
    bramble: [0.92, 0.96, 0, 0.2, 0, 0.05],
    // of the far places
    churro: [1, 1.08, 0, 0.09, 0, 0.1],
    fins: [1.08, 1.08, 0, 0, 0.8, 0.06],
    lotus: [1.04, 0.86, 0.01, 0, 0, 0.04],
    thorn: [1, 1.08, 0, 0.14, 0, 0.15],
    anchor: [1.02, 1.08, 0, 0, 0, 0.24],
    umbrella: [1.07, 1.07, 0, 0, 0.95, 0.03],
    // the Riplords' own
    boss_alley: [1.075, 1.07, 0, 0, 0.5, 0.05],
    boss_mexico: [1.04, 1.05, 0.012, 0, 0, 0.06],
    boss_orem: [1, 1.08, 0, 0, 0, 0.18],
    boss_malibu: [1.05, 1.04, 0.018, 0, 0, 0.03],
    boss_anatolia: [0.99, 1.07, 0, 0.12, 0, 0.12],
    boss_timp: [1.05, 1.08, 0, 0, 0.9, 0.22],
    boss_leshan: [1.075, 1.08, 0, 0, 0.3, 0.14],
    boss_cuando: [0.97, 1.06, 0, 0.1, 0, 0.18],
    boss_marseille: [0.99, 1.08, 0, 0.17, 0, 0.1],
    boss_seattle: [1.05, 0.92, 0, 0, 0.2, 0.02],
  },
  weight: {
    // mass. life: spins longer. right: stands up faster. kick: balance lost to hits. quick: leans faster
    of: ['mass', 'life', 'right', 'kick', 'quick'],
    washer: [1.036, 1.1, 1, 1, 1],
    cog: [1.014, 0.948, 1, 0.9, 1.05],
    brick: [1.08, 0.962, 1, 0.75, 1],
    feather: [1.029, 1.127, 1.1, 1.05, 1.06],
    halo: [1.015, 1.707, 1.05, 1.15, 0.97],
    gyro: [0.977, 0.861, 1.5, 0.72, 0.97],
    pretzel: [1.04, 1, 1, 0.78, 1],
    buoy: [1.03, 1.05, 1.42, 0.95, 1],
    balloon: [1.01, 1.4, 1.1, 1.12, 1.04],
    boulder: [1.075, 0.98, 1, 0.8, 0.98],
    teacup: [1.02, 1.12, 1, 1.14, 1.06],
    mug: [1.02, 1.5, 1, 1.05, 0.98],
  },
  tip: {
    // cruise: speed it likes, m/s. push: how much it wants it. curl: how it bends its own way. grip: turning. steer: leaning. mid: pull to the middle. drain: spin it costs.
    // dash. hop: m/s upwards now and then. climb: how much of the slope it feels. shove: how easily it is pushed
    of: ['cruise', 'push', 'curl', 'grip', 'steer', 'mid', 'drain', 'dash', 'hop', 'climb', 'shove'],
    marble: [0.7, 0.8, 0.9, 1, 1, 0, 1.013, 0.954, 0, 1, 1.14],
    cone: [0.25, 0.7, 0.8, 1.2, 1, 1.7, 0.932, 0.772, 0, 1.1, 1.1],
    flat: [1.6, 1.9, 1.15, 0.95, 1.05, 0, 1.3, 1.317, 0, 0.95, 0.9],
    rubber: [1.15, 1.4, 1.5, 2.4, 1.08, 0, 1.057, 1.086, 0, 0.72, 0.825],
    needle: [0.2, 0.6, 0.5, 0.5, 0.95, 0.5, 0.753, 0.858, 0, 1.1, 0.95],
    spring: [0.8, 0.9, 1, 1, 1.05, 0, 0.9, 0.953, 1.7, 0.95, 0.64],
    wheel: [2, 1.4, 0.35, 0.35, 0.95, 0, 0.974, 1.211, 0, 0.955, 0.84],
    whisk: [1, 1.1, 1.48, 1.9, 1.02, 0, 1, 1, 0, 0.95, 1.14],
    cart: [1.75, 1.5, 1.4, 0.6, 1, 0, 1, 1.18, 0, 0.955, 1.1],
    chimney: [0.25, 0.65, 0.5, 1, 0.96, 1.1, 0.9, 0.86, 0, 1.05, 1.05],
    tentpeg: [0.22, 0.6, 0.45, 0.45, 0.95, 0.8, 0.82, 0.88, 0, 1.1, 0.9],
    paddle: [0.9, 1, 0.9, 2.2, 1.07, 0, 1.02, 1, 0, 0.9, 1.14],
    boule: [0.5, 0.8, 0.6, 1, 0.97, 1.5, 0.95, 0.95, 0, 1.05, 1.14],
  },
  cord: {
    // rate: pull per tick. wide: ticks either side of the beat that are perfect. top: spin of a perfect rip. fast: speed on landing
    of: ['rate', 'wide', 'top', 'fast'],
    string: [0.02, 5, 0.973, 1],
    zip: [0.045, 7, 0.959, 1.04],
    chain: [0.018, 4, 1, 1.15],
    crank: [0.0095, 5, 0.976, 0.75],
  },
};
for (const [slot, t] of Object.entries(KIND)) {
  const f = {};
  for (const id of IDS[slot])
    (t[id] || t[IDS[slot][0]]).forEach(
      (v, i) => (f[id + '_' + t.of[i]] = [v, 0, Math.max(3, v * 3), id + ' ' + t.of[i]]),
    );
  define('rip_' + slot, 'Lil Ripper: ' + slot, f, O);
}
/** the spec of one Lil Ripper, numbers only (rip/parts/catalogue.js makes it), worked out once into everything the battle needs */
export function kitOf(spec) {
  const k = { spec };
  for (const slot of ['crown', 'weight', 'tip', 'cord']) {
    const id = IDS[slot][spec[slot === 'weight' ? 'disc' : slot]] || IDS[slot][0],
      o = (k[slot] = { id });
    for (const f of KIND[slot].of) o[f] = T['rip_' + slot][id + '_' + f];
  }
  const s = (n) => 1 + (((spec[n] ?? 50) - 50) / 50) * T.ripStat[n];
  k.power = s('power') * k.crown.hit;
  k.life = s('stamina') * k.weight.life;
  k.speed = s('speed'); // what the stick has against the momentum there is. Nothing else
  k.quick = k.weight.quick * k.tip.steer; // steering answers the same for everybody, but for the tip and the weight
  k.mass = s('weight') * k.weight.mass;
  k.hp = round(100 * clamp(1 + (((spec.weight ?? 50) - 50) / 50) * T.ripStat.hp, 0.75, 1.3)); // health in points
  k.core = IDS.core[spec.core] || 'cat';
  k.bond = spec.bond || 0;
  k.shout = SHOUTS[spec.shout] || SHOUTS[0];
  k.trait = k.bond >= 2 ? TRAIT[k.core] || k.core : ''; // what it does: one of the first sixteen
  k.traitK = T.ripTrait[k.core]; // and how much
  return k;
}
/** a shout's place in this list is its number in a spec */
export const SHOUTS = Object.keys(SIGS);
/** how much of itself is left at this spin: grip, push, balance */
export const alive = (spin) => smooth(0.02, 0.4, spin);
/** a spec with nothing special about it, for tests. The real ones, and their keys, come from specOf in rip/parts/catalogue.js */
export const plainSpec = (o = {}) => ({ power: 50, stamina: 50, speed: 50, weight: 50, crown: 0, core: 0, disc: 0, tip: 0, cord: 0, bond: 0, shout: 0, ...o }); // prettier-ignore
