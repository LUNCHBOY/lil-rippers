// Who is on the trail this morning. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   the best of the trail: comes to the lookout when three of them are beaten
//   RIPLORD  Duy Tran, at the foot of his cedar    FOLK   how they spend the morning, with four more who only like it here
import { CROWD_FOLK, CROWD_DAY } from './crowd.js';
const SKIN = { light: '#f3cba8', sand: '#ecbd94', warm: '#dea87c', brown: '#cd9468', deep: '#b87c54', dark: '#9a6446' },
  boot = (main, sole = '#fff1d6') => ({ id: 'boot', colors: { main, sole } }),
  runner = (main, side, toe, heel) => ({ id: 'runner', colors: { main, side, toe, heel } }),
  /** a Lil Ripper: id, name, 'core crown weight tip', colours, pattern, sticker */
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return {
      id: 'folk-' + id,
      name,
      core,
      crown,
      weight,
      tip,
      paint: { a, b, c, pattern, sticker },
      bond,
      wins: 0,
      losses: 0,
    };
  };
/** the hood of a rain coat, down: a soft roll behind the neck */
const hood = (b, c, inside) => {
  b.rope([[0.095, 0.13, 0.04], [0.105, 0.17, -0.03], [0.06, 0.19, -0.1], [0, 0.185, -0.125], [-0.06, 0.19, -0.1], [-0.105, 0.17, -0.03], [-0.095, 0.13, 0.04]], 0.036, c, { n: 26, m: 9 }); // prettier-ignore
  b.rope([[0.08, 0.165, 0.02], [0.082, 0.195, -0.03], [0.045, 0.21, -0.075], [0, 0.208, -0.09], [-0.045, 0.21, -0.075], [-0.082, 0.195, -0.03], [-0.08, 0.165, 0.02]], 0.016, inside, { n: 26, m: 7 }); // prettier-ignore
};
/** binoculars on a strap */
const glasses = (b, c = '#2b2a4a') => {
  b.rope([[0.075, 0.16, 0.05], [0.06, 0.06, 0.12], [0.036, -0.03, 0.142]], 0.006, '#e8a35c', { n: 14, m: 5 }), b.rope([[-0.075, 0.16, 0.05], [-0.06, 0.06, 0.12], [-0.036, -0.03, 0.142]], 0.006, '#e8a35c', { n: 14, m: 5 }); // prettier-ignore
  for (const s of [-1, 1])
    b.cyl(0.026, 0.021, 0.085, c, [s * 0.031, -0.065, 0.152], { n: 14 }),
      b.cyl(0.027, 0.027, 0.012, '#8fd0ee', [s * 0.031, -0.106, 0.152], { n: 14 });
  b.box([0.034, 0.03, 0.022], c, [0, -0.055, 0.152], { r: 0.005 });
};
/** a rope in a coil, worn over one shoulder, its ends tied with a hitch */
const coil = (b, c, c2) => {
  for (const [d, r, k] of [[0, 0.0125, c], [0.019, 0.0125, c2], [-0.018, 0.012, c]]) // prettier-ignore
    b.rope([[0.1 + d * 0.4, 0.15, 0.02], [0.05 + d, 0.09, 0.118], [-0.04 + d, -0.03, 0.14], [-0.115 + d, -0.13, 0.09], [-0.135 + d, -0.16, -0.01], [-0.08 + d, -0.1, -0.125], [0.02 + d, 0.03, -0.14], [0.085 + d * 0.6, 0.13, -0.08], [0.1 + d * 0.4, 0.15, 0.02]], r, k, { n: 44, m: 7 }); // prettier-ignore
  b.ring(0.02, 0.009, '#e8452c', [-0.035, -0.02, 0.15], { rot: [0.3, 0.2, 0.7], n: 14 });
};
/** a fern somebody has stuck behind an ear */
const sprig = (b) => {
  b.rope(
    [
      [0.108, 0.05, -0.05],
      [0.118, 0.1, -0.03],
      [0.128, 0.155, -0.045],
    ],
    0.004,
    '#5f9444',
    { n: 8, m: 5 },
  );
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.ball(0.012, i % 2 ? '#7fb04c' : '#5f9444', [0.113 + i * 0.0035, 0.075 + i * 0.018, -0.04 + s * (0.02 - i * 0.003)], { n: 7, s: [0.35, 0.6, 1.3] }); // prettier-ignore
};
export const LOCALS = [
  {
    // eight. Knows every puddle by name, and which one is deeper than it looks
    id: 'seattle-1',
    name: 'Wren',
    hand: 'right',
    moves: 'eager',
    spot: 'puddle',
    rival: { cord: 'string', skill: 0.34, style: 'rusher', shout: 'p07', ripper: rip('seattle-1', 'Puddle', 'frog trio washer rubber', ['#ffc83e', '#2f9fa0', '#fff1d6'], 'splash', 'star'), says: { hi: ['Mine likes puddles!', 'I go first! Always!'], won: ['Splash! I won!'], lost: ['Whoa! Do that again!'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.9, chub: 0.35, long: -0.03, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.05, brows: 'soft', browSize: 0.85, nose: 'child', mouth: 'wide', lashes: 0.6, blush: 0.65, brow: '#6b3a2c', freckles: 1 }, // prettier-ignore
      hair: { style: 'chop', color: '#a5502c', color2: '#d98a4a' },
      body: { skin: SKIN.light, height: 1.28, weight: 0.15, shoulders: -0.25, age: 8, limbs: { leg: 0.94, arm: 0.95, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'shell', colors: { main: '#ffc83e', trim: '#2f9fa0', zip: '#fff1d6' } },
        bottom: { id: 'taper', colors: { main: '#3f5a94', seam: '#2f4678' } },
        shoes: boot('#e8452c'),
        extra: [],
      },
    },
    wears: ({ chest }) => hood(chest, '#ffc83e', '#2f9fa0'),
  },
  {
    // the stand is his. He pours slowly, talks slowly, and has never been wet
    id: 'seattle-2',
    name: 'Gus',
    hand: 'left',
    moves: 'steady',
    spot: 'barista',
    rival: { cord: 'string', skill: 0.4, style: 'waiter', shout: 'p06', ripper: rip('seattle-2', 'Slow Pour', 'snail ring mug flat', ['#8a5a48', '#fff1d6', '#2f7d6a'], 'swirl', 'heart'), says: { hi: ['Let it drip. Then sip.', 'One round. Milk is on.'], won: ['Good things take time.'], lost: ['Ha! Too hot for me!'] } }, // prettier-ignore
    look: {
      face: { shape: 'soft', cheeks: 0.6, chub: 0.4, rest: 'warm', eyes: 'gentle', eyeSize: 0.98, brows: 'thick', browSize: 0.95, browY: 0.15, nose: 'broad', noseSize: 0.35, mouth: 'plain', lashes: 0.4, blush: 0.5, brow: '#3a2620', beard: { style: 'full', color: '#5a3a2e', amount: 0.8 } }, // prettier-ignore
      hair: { style: 'crew', color: '#4a2f28', color2: '#80543f' },
      body: { skin: SKIN.sand, height: 1.79, weight: 1.0, shoulders: 0.7, age: 34 },
      wear: {
        hat: { id: 'woolly', colors: { main: '#e8452c', cuff: '#ffc83e' } },
        top: { id: 'checkshirt', colors: { main: '#c9483a', pale: '#e88a70', cream: '#fff3e2', apron: '#2f6b5e', trim: '#a83a34' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#3a3f5a' } },
        shoes: boot('#8a5a40'),
        extra: [],
      },
    },
  },
  {
    // runs the loop four times before breakfast, and stops for nothing but slugs
    id: 'seattle-3',
    name: 'Pilar',
    hand: 'right',
    moves: 'loose',
    spot: 'climb',
    rival: { cord: 'zip', skill: 0.47, style: 'dancer', shout: 'p10', ripper: rip('seattle-3', 'Switchback', 'goat wing feather wheel', ['#e8447a', '#ffd56b', '#33305e'], 'zigzag', 'bolt'), says: { hi: ['Round and round! Come on!', 'Keep up with me!'], won: ['And I am not even tired!'], lost: ['Phew! You are quick!'] } }, // prettier-ignore
    look: {
      face: { shape: 'oval', cheeks: 0.4, rest: 'grin', eyes: 'almond', eyeSize: 1, brows: 'arch', browSize: 0.95, nose: 'straight', noseSize: 0.25, mouth: 'wide', lashes: 0.9, blush: 0.65, brow: '#2a1e26' }, // prettier-ignore
      hair: { style: 'braid', color: '#33242c', color2: '#6b4a52', tie: '#ffd56b' },
      body: { skin: SKIN.brown, height: 1.66, weight: -0.3, shoulders: 0.1, age: 31 },
      wear: {
        hat: { id: 'capback', colors: { main: '#ffd56b', brim: '#e8a83c', logo: '#ffd56b', button: '#e8447a', seam: '#e8a83c' } }, // prettier-ignore
        top: { id: 'wind', colors: { main: '#e8447a', band: '#ffd56b', rib: '#b82f60', zip: '#fff1d6', lapel: '#ffd56b', tee: '#fff1d6', collar: '#b82f60' } }, // prettier-ignore
        bottom: { id: 'track', colors: { main: '#33305e', stripe: '#ffd56b', seam: '#33305e' } },
        shoes: runner('#8fe3cf', '#fff4e0', '#5fc0ac', '#e8447a'),
        extra: [],
      },
    },
  },
  {
    // counts birds from the rail. Four hundred and twelve kinds so far, and one he will not talk about
    id: 'seattle-4',
    name: 'Theo',
    hand: 'right',
    moves: 'careful',
    spot: 'glasses',
    rival: { cord: 'zip', skill: 0.53, style: 'mirror', shout: 'p03', ripper: rip('seattle-4', 'Murmur', 'gull hook halo flat', ['#3f6a9f', '#fff1d6', '#ffc83e'], 'scales', 'eye', 20), says: { hi: ['Shh. I saw what you do.', 'I look first. Then I hit.'], won: ['That one goes in the book.'], lost: ['Remarkable! Which kind are you?'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0.3, rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 1, browY: 0.15, nose: 'long', noseSize: 0.35, mouth: 'small', lashes: 0.5, blush: 0.4, creases: 0.25, brow: '#241a1e', glasses: { shape: 'round', color: '#ffc83e' } }, // prettier-ignore
      hair: { style: 'crew', color: '#2a2026', color2: '#574a56' },
      body: { skin: SKIN.dark, height: 1.84, weight: -0.2, shoulders: 0.3, age: 47 },
      wear: {
        hat: null,
        top: { id: 'chore', colors: { main: '#5f8a4c', trim: '#4a703c', button: '#ffe6b0' } },
        bottom: { id: 'cords', colors: { main: '#8a5a44' } },
        shoes: boot('#b9783f'),
        extra: [],
      },
    },
    wears: ({ chest }) => glasses(chest),
  },
  {
    // sixty-nine. Paddles over in the red kayak whenever the water is flat, and has never said from where
    id: 'seattle-5',
    name: 'Ida',
    hand: 'left',
    moves: 'steady',
    spot: 'public-pier',
    rival: { cord: 'crank', skill: 0.59, style: 'waiter', shout: 'p09', ripper: rip('seattle-5', 'Low Tide', 'otter ring buoy paddle', ['#e8452c', '#8fc7d6', '#fff1d6'], 'waves', 'heart', 40), says: { hi: ['The tide comes to me.', 'No hurry. Water waits.'], won: ['There. The tide is in.'], lost: ['Well! That was a wave!'] } }, // prettier-ignore
    look: {
      face: { shape: 'soft', cheeks: 0.6, chub: 0.1, jowl: 0.4, rest: 'kind', eyes: 'crescent', eyeSize: 0.96, lashes: 0.5, brows: 'thin', browSize: 0.9, browY: 0.3, nose: 'soft', noseSize: 0.4, mouth: 'wide', blush: 0.7, creases: 0.55, brow: '#b5aab2', freckles: 0.6 }, // prettier-ignore
      hair: { style: 'bob', color: '#ded6dc', color2: '#ffffff' },
      body: { skin: SKIN.light, height: 1.62, weight: 0.2, shoulders: 0.4, age: 69 },
      wear: {
        hat: { id: 'woolly', colors: { main: '#2f8f86', cuff: '#ffd56b' } },
        top: { id: 'jumper', colors: { main: '#fff1d6', stripe: '#3f6a9f', rib: '#3f6a9f', trim: '#3f6a9f' } },
        bottom: { id: 'worker', colors: { main: '#e8763c', seam: '#c95f2c' } },
        shoes: boot('#2f5f7a'),
        extra: [],
      },
    },
  },
];
/** ties the ferry to its pier forty times a day, and is on the trail between two boats */
export const HERO = {
  id: 'seattle-hero',
  name: 'Noor',
  hand: 'right',
  moves: 'dancer',
  spot: 'hero',
  rival: { cord: 'chain', skill: 0.66, style: 'charger', shout: 'p02', ripper: rip('seattle-hero', 'Undertow', 'orca hammer brick wheel', ['#1e2b5e', '#ffffff', '#ff9a4c'], 'halves', 'bolt', 90), says: { hi: ['She comes straight up!', 'Wait. Then boom!'], won: ['All aboard! She is off.'], lost: ['Ha! You held the line!'] } }, // prettier-ignore
  look: {
    face: { shape: 'heart', cheeks: 0.5, rest: 'grin', eyes: 'almond', eyeSize: 1.04, brows: 'thick', browSize: 1, browY: 0.15, nose: 'straight', noseSize: 0.35, mouth: 'wide', lashes: 1, wing: 0.3, blush: 0.55, brow: '#231a20' }, // prettier-ignore
    hair: { style: 'curtain', color: '#241c2a', color2: '#4a3a56' },
    body: { skin: SKIN.warm, height: 1.72, weight: 0.3, shoulders: 0.5, age: 26 },
    wear: {
      hat: { id: 'trucker', colors: { main: '#1e2b5e', brim: '#ff7a3c', logo: '#fff1d6' } },
      top: { id: 'bomber', colors: { main: '#ff7a3c', trim: '#1e2b5e' } },
      bottom: { id: 'crop', colors: { main: '#24306b', pocket: '#2f3f86', seam: '#1a2350' } },
      shoes: runner('#fff1d6', '#1e2b5e', '#8fc7d6', '#ff7a3c'),
      extra: [],
    },
  },
};
/** climbs the giant trees to look after them: checks their tops after a storm, hangs up the bird houses. Up before the sun, on the ground by noon */
export const RIPLORD = {
  id: 'seattle-riplord',
  name: 'Duy Tran',
  hand: 'right',
  moves: 'flowing',
  spot: 'cedar-foot',
  at: [
    ['cedar-foot', 'knot', 130],
    ['cedar-foot', 'stretch', 24],
    ['cedar-foot', 'keep', 60],
    ['cedar-foot', 'wave', 6],
  ],
  early: [
    'Four more trees before noon. You?',
    'This one is eight hundred. Hello, old one.',
    'Tea? It is still hot from this morning.',
  ],
  ready: 'On the ground, and wide awake.',
  beaten: 'You waited longer than a heron!',
  card: { line: 'He knows every tree by its top' },
  rival: {
    cord: 'crank',
    skill: 0.82,
    style: 'heron',
    shout: 'p03',
    ripper: rip(
      'seattle-riplord',
      'Slow Morning',
      'heron boss_seattle boulder paddle',
      ['#7f9cc4', '#fff6e8', '#5f9444'],
      'fern',
      'crest_seattle',
      90,
    ),
    says: { hi: ['We stand very still, he and I.', 'Take your time. We do.'], won: ['One slip is all he needs.'], lost: ['Lovely. You never once hurried.'] }, // prettier-ignore
  },
  look: {
    face: { shape: 'long', cheeks: 0.23, jaw: 0.4, rest: 'warm', eyes: 'gentle', eyeSize: 1, brows: 'thick', browSize: 1.07, browY: 0.2, nose: 'broad', noseSize: 0.42, mouth: 'wide', blush: 0.4, brow: '#221b22', beard: { style: 'short', color: '#292231', amount: 0.84 } }, // prettier-ignore
    hair: { style: 'chop', color: '#262030', color2: '#395469' },
    body: { skin: SKIN.sand, height: 1.74, weight: -0.18, shoulders: 0.96, age: 25 },
    wear: {
      hat: { id: 'fisher', colors: { main: '#ff9216', cuff: '#ffc538', rib: '#d55f18', tag: '#184239' } },
      top: { id: 'shell', fabric: 'cedar', colors: { main: '#105445', lapel: '#113e3d', zip: '#fad230', tee: '#f8a622', rib: '#e45421', string: '#fff8ea', lining: '#214055' } },
      bottom: { id: 'narrow', colors: { main: '#26324b', seam: '#42747a', crease: '#3e5171' } },
      shoes: boot('#e9971e', '#ffcf4a'),
      extra: ['hipbag'],
    },
  },
  wears: ({ head, chest }) => {
    coil(chest, '#ffb04a', '#fff1d6');
    sprig(head);
    // A climbing carabiner clipped to the rope.
    chest.ring(0.031, 0.007, '#ed4b25', [-0.089, -0.087, 0.151], { n: 13, s: [0.77, 1.45, 1], rot: [0, 0, -0.38] });
    chest.box([0.016, 0.035, 0.016], '#ffe480', [-0.11, -0.078, 0.152], { rot: [0, 0, -0.38] });
  },
};
/** who else is about: they talk, and cheer */
export const OTHERS = [
  {
    // draws the same log every Sunday. It has grown four trees since
    id: 'seattle-marnie',
    name: 'Marnie',
    hand: 'left',
    moves: 'careful',
    look: {
      face: { shape: 'heart', cheeks: 0.4, chub: 0.2, rest: 'warm', eyes: 'round', eyeSize: 1, brows: 'thin', browSize: 0.9, nose: 'button', noseSize: 0.3, mouth: 'small', lashes: 0.8, blush: 0.6, brow: '#7a4a38', glasses: { shape: 'square', color: '#e8447a' } }, // prettier-ignore
      hair: { style: 'bun', color: '#c9824a', color2: '#e8b06a' },
      body: { skin: SKIN.light, height: 1.58, weight: 0.5, shoulders: -0.1, age: 29 },
      wear: {
        hat: null,
        top: { id: 'cardigan', colors: { main: '#8f6fc4', blouse: '#fff1dc', trim: '#ffd56b' } },
        bottom: { id: 'longskirt', colors: { main: '#3f6a5a' } },
        shoes: boot('#e8a83c'),
        extra: [],
      },
    },
  },
  {
    // sat down for a moment in March
    id: 'seattle-abe',
    name: 'Abe',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'square', cheeks: 0.5, jowl: 0.6, rest: 'kind', eyes: 'crescent', eyeSize: 0.94, brows: 'thick', browSize: 1, browY: 0.2, nose: 'broad', noseSize: 0.6, mouth: 'plain', lashes: 0.2, blush: 0.5, creases: 0.5, brow: '#cfc6c8', stache: { color: '#f0e8e4' } }, // prettier-ignore
      hair: { style: 'crew', color: '#cfc6c8', color2: '#ffffff' },
      body: { skin: SKIN.deep, height: 1.74, weight: 0.8, shoulders: 0.5, age: 72 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#6b5a7a', stripe: '#7d6b8c', brim: '#544664' } },
        top: { id: 'sweat', colors: { main: '#e8a35c', trim: '#c9803c' }, print: 'none' },
        bottom: { id: 'slacks', colors: { main: '#4a5a74' } },
        shoes: boot('#6b4a44'),
        extra: [],
      },
    },
  },
  {
    // runs behind Pilar. Far behind
    id: 'seattle-dev',
    name: 'Dev',
    hand: 'right',
    moves: 'eager',
    look: {
      face: { shape: 'oval', cheeks: 0.5, chub: 0.3, rest: 'smile', eyes: 'natural', eyeSize: 1, brows: 'thick', browSize: 1, browY: 0.15, nose: 'straight', noseSize: 0.4, mouth: 'wide', lashes: 0.5, blush: 0.75, brow: '#231a20' }, // prettier-ignore
      hair: { style: 'gust', color: '#2a2028', color2: '#584a58' },
      body: { skin: SKIN.brown, height: 1.76, weight: 0.6, shoulders: 0.3, age: 27 },
      wear: {
        hat: null,
        top: { id: 'short', colors: { main: '#8fd0ee', trim: '#fff1d6' }, print: 'none' },
        bottom: { id: 'track', colors: { main: '#3a3f5a', stripe: '#8fe3cf', seam: '#3a3f5a' } },
        shoes: runner('#ffd56b', '#fff4e0', '#e8a83c', '#3f6a9f'),
        extra: [],
      },
    },
  },
  {
    // walks two dogs, or they walk her
    id: 'seattle-nell',
    name: 'Nell',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'round', cheeks: 0.8, chub: 0.5, rest: 'grin', eyes: 'bean', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'button', noseSize: 0.45, mouth: 'wide', lashes: 0.7, blush: 0.6, brow: '#3a2a30' }, // prettier-ignore
      hair: { style: 'cloud', color: '#3a2a34', color2: '#7a5a68' },
      body: { skin: SKIN.dark, height: 1.65, weight: 0.8, shoulders: 0.2, age: 41 },
      wear: {
        hat: null,
        top: { id: 'hoodie', colors: { main: '#2f9fa0', trim: '#ffd56b', cord: '#ffd56b' }, print: 'none' },
        bottom: { id: 'jeans', colors: { main: '#3f5f9f' } },
        shoes: boot('#e8447a'),
        extra: [],
      },
    },
  },
];
export const FOLK = {
  spot: 'main',
  bowl: true,
  cast: [],
  people: [...LOCALS, ...OTHERS, ...CROWD_FOLK],
  riplord: RIPLORD,
  rounds: {
    ...CROWD_DAY.rounds,
    'seattle-1': [
      ['puddle', 'practise', 70],
      ['watch-3', 'cheer', 40, { run: 1 }],
      ['nurse-look', 'peer', 24, { run: 1 }],
    ],
    'seattle-2': [
      ['barista', 'keep', 110],
      ['barista', 'tidy', 50],
    ],
    'seattle-3': [
      ['climb', 'stretch', 34],
      ['trailhead', 'stretch', 16, { run: 1 }],
      ['order-1', 'idle', 24, { run: 1 }],
      ['edge', 'idle', 20, { run: 1 }],
    ],
    'seattle-4': [
      ['glasses', 'photo', 100],
      ['pier-view', 'photo', 52],
      ['order-2', 'idle', 24],
    ],
    'seattle-5': [
      ['public-pier', 'peer', 70],
      ['aquarium', 'idle', 35],
      ['great-wheel', 'wave', 50],
      ['colman', 'idle', 40],
    ],
    'seattle-marnie': [
      ['nurse', 'draw', 170],
      ['nurse', 'peer', 30],
    ],
    'seattle-abe': [
      ['stump-a', 'nod', 120],
      ['stump-a', 'doze', 60],
    ],
    'seattle-dev': [
      ['stump-b', 'sit', 60],
      ['creek', 'stretch', 30, { run: 1 }],
      ['trailhead', 'idle', 30],
      ['wheel', 'peer', 32, { run: 1 }],
      ['watch-4', 'cheer', 40],
    ],
    'seattle-nell': [
      ['creek', 'peer', 40],
      ['edge', 'peer', 50],
      ['order-1', 'chat', 30],
    ],
  },
  chats: [
    ['seattle-dev', 'seattle-marnie', 'nurse-look', 30],
    ['seattle-nell', 'seattle-4', 'glasses', 26],
  ],
  duelists: ['seattle-1', 'seattle-dev', 'seattle-nell', 'seattle-3'],
  every: 2,
  tight: true, // logs, ferns and rails: they go round them
  kids: ['seattle-1'],
  pace: {
    ...CROWD_DAY.pace,
    'seattle-1': [1.15, 2.6],
    'seattle-3': [1.4, 3.2],
    'seattle-5': [0.8, 1.4],
    'seattle-abe': [0.6, 0.9],
    'seattle-dev': [1.1, 2.4],
  },
  front: { 'deck-table': [0.55, -0.1], chess: [0.6, -0.1], 'stump-a': [0.1, -0.62], 'stump-b': [-0.1, -0.62] }, // the game of stones is before them
  words: {
    ...CROWD_DAY.words,
    'seattle-1': [['That one is deep!'], ['I found a slug. He is Kevin.']],
    'seattle-2': [['Cocoa? It is raining. Was.'], ['Umbrellas are for visitors.']],
    'seattle-3': [['Mind the slugs!'], ['Lap four!']],
    'seattle-4': [['Spot the fins from Overlook Walk!'], ['Watch for a spout.']],
    'seattle-5': [['Tide turns at four.'], ['Fish from Pier 62. Reel when the float dives!']],
    'seattle-marnie': [['It lies there and feeds them all.'], ['Four trees since I began!']],
    'seattle-abe': [['Your move. Take a year.'], ['The mountain is out!']],
    'seattle-dev': [['Is... she... gone?'], ['Ida took the ferry to Seattle.']],
    'seattle-nell': [['They smell every single tree.'], ['Two dogs, one stick.']],
  },
};
