// The neighbours: eight people of our own who live and work in the alley. Looks in the same form as the files in cast/, so every body tool
// understands them. What they do is in habits.js, what they say in words.js.
//
//   NEIGHBOURS            [{ id, name, hand, moves, look, wears? }]
//   RIPLORD               the one to beat last in the alley: Tomoe, who makes the lanterns
//   neighbour(id)         one of them, or undefined
//   wears(b)              things the wardrobe does not have. b: { head, chest } two Builds (shop/kit.js) in the bones' own coordinates
const SKIN = { light: '#f3c9a6', warm: '#ecbd94', sun: '#dfa679', child: '#f7cfae' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } });
/** a cloth twisted into a ring round the forehead, its knot over one ear */
const band = (b, a, c) => {
  const R = [0.106, 0.114],
    N = 26,
    ring = (phase) =>
      Array.from({ length: N }, (_, i) => {
        const t = (i / N) * Math.PI * 2,
          w = t * 9 + phase;
        return [Math.sin(t) * (R[0] + Math.cos(w) * 0.006), 0.122 + Math.sin(w) * 0.008 + Math.cos(t) * 0.012, Math.cos(t) * (R[1] + Math.cos(w) * 0.006) - 0.006]; // prettier-ignore
      });
  b.rope(ring(0), 0.0125, a, { closed: true, n: 150, m: 7 });
  b.rope(ring(Math.PI), 0.0125, c, { closed: true, n: 150, m: 7 });
  b.ball(0.021, a, [0.106, 0.128, 0.034], { n: 12, s: [0.8, 1, 1.1] });
  b.box([0.012, 0.05, 0.026], a, [0.122, 0.155, 0.03], { r: 0.006, rot: [0.3, 0, -0.5] });
  b.box([0.012, 0.046, 0.024], c, [0.124, 0.104, 0.05], { r: 0.006, rot: [-0.5, 0, 0.35] });
};
/** a sun hat as wide as the shoulders, brim low at the sides */
const straw = (b, main, dark, ribbon) => {
  const N = 40,
    M = 7,
    brim = (under) => {
      const P = [],
        I = [];
      for (let j = 0; j <= M; j++)
        for (let i = 0; i < N; i++) {
          const t = (i / N) * Math.PI * 2,
            k = j / M,
            r = 0.1 + 0.155 * k,
            wave = Math.cos(2 * t) * 0.022 * k * k + Math.sin(3 * t + 0.6) * 0.006 * k;
          P.push([Math.sin(t) * r, 0.138 - 0.03 * k * k + wave - (under ? 0.004 : 0), Math.cos(t) * r * 1.02 - 0.004]);
        }
      for (let j = 0; j < M; j++)
        for (let i = 0; i < N; i++) {
          const a = j * N + i,
            c = j * N + ((i + 1) % N),
            d = a + N,
            e = c + N;
          I.push(...(under ? [a, c, d, c, e, d] : [a, d, c, c, d, e]));
        }
      return [P, I];
    };
  b.sheet(...brim(false), main);
  b.sheet(...brim(true), dark);
  b.lathe([[0.112, 0.13], [0.113, 0.165], [0.108, 0.205], [0.085, 0.236], [0.04, 0.247], [0.0001, 0.248]], main, [0, 0, -0.004], { smooth: true, n: 32 }); // prettier-ignore
  b.cyl(0.1155, 0.1145, 0.03, ribbon, [0, 0.153, -0.004], { n: 32, open: true });
  b.box([0.05, 0.026, 0.012], ribbon, [0.075, 0.155, -0.094], { r: 0.006, rot: [0, 2.4, 0.3] });
};
/** a small towel laid round the neck, its ends hanging in front */
const towel = (b, c, line) => {
  const at = (x, y, z) => [x, y, z];
  for (const [off, col, r] of [
    [0, c, 0.024],
    [0.012, line, 0.015],
  ])
    b.rope(
      [
        at(0.062, 0.0, 0.118 + off),
        at(0.07, 0.08, 0.112 + off),
        at(0.078, 0.15, 0.062 + off * 0.8),
        at(0.066, 0.192, -0.02),
        at(0, 0.202, -0.066 - off),
        at(-0.066, 0.192, -0.02),
        at(-0.078, 0.15, 0.062 + off * 0.8),
        at(-0.07, 0.085, 0.112 + off),
        at(-0.06, 0.03, 0.118 + off),
      ],
      r,
      col,
      { n: 48, m: 8 },
    );
};
/** two bunches of hair, high at the sides */
const bunches = (b, c, hi, tie) => {
  for (const s of [-1, 1]) {
    b.ring(0.02, 0.009, tie, [s * 0.098, 0.115, -0.03], { rot: [0, s * 1.2, 0], n: 16 });
    b.rope([[s * 0.1, 0.116, -0.03], [s * 0.142, 0.112, -0.036], [s * 0.168, 0.07, -0.034], [s * 0.17, 0.02, -0.026]], 0.03, c, { n: 18, m: 10 }); // prettier-ignore
    b.ball(0.03, c, [s * 0.17, 0.014, -0.026], { n: 14, s: [0.86, 1.5, 0.86] });
    b.rope([[s * 0.15, 0.122, -0.012], [s * 0.176, 0.082, -0.008], [s * 0.184, 0.035, -0.006]], 0.009, hi, { n: 12, m: 6 }); // prettier-ignore
  }
};
/** a paper brush behind the ear, its tip still a little orange */
const brush = (b) => {
  b.rope([[0.107, 0.076, -0.075], [0.113, 0.084, 0.06]], 0.005, '#8a4a34', { n: 4, m: 7 }); // prettier-ignore
  b.ball(0.0085, '#fff1d6', [0.1135, 0.085, 0.068], { n: 10, s: [0.8, 0.8, 1.6] });
  b.ball(0.005, '#f2552c', [0.114, 0.086, 0.081], { n: 8, s: [0.8, 0.8, 1.5] });
};
export const NEIGHBOURS = [
  {
    // she has had the sweets shop for fifty years, and knows what everybody likes
    id: 'n1',
    name: 'Fumi',
    hand: 'right',
    moves: 'careful',
    look: {
      face: { shape: 'round', cheeks: 0.5, chub: 0.4, jowl: 0.7, chin: -0.2, long: -0.05, rest: 'kind', eyes: 'gentle', eyeSize: 0.92, brows: 'thin', browSize: 0.8, browY: 0.35, nose: 'button', mouth: 'small', lashes: 0.4, blush: 0.9, creases: 0.4, brow: '#8d8796', glasses: { shape: 'round', color: '#e8b04c' } }, // prettier-ignore
      hair: { style: 'cloud', color: '#b7adc9', color2: '#e9e2f0' },
      body: { skin: SKIN.light, height: 1.47, weight: 0.5, shoulders: -0.3, age: 77, head: 1.06 },
      wear: {
        hat: null,
        top: { id: 'blouse', colors: { main: '#4a5aa8', dot: '#fff1d6', apron: '#fff6e8', pin: '#e8447a', trim: '#4a5aa8' } }, // prettier-ignore
        bottom: { id: 'apronskirt', colors: { main: '#33407f', apron: '#fff6e8', pin: '#e8447a' } },
        shoes: shoe('#a03a34'),
        extra: ['stocking'],
      },
    },
  },
  {
    // her husband. He sits, she runs the shop, and both say it is the other way round
    id: 'n2',
    name: 'Jiro',
    hand: 'right',
    moves: 'heavy',
    look: {
      face: { shape: 'long', jaw: -0.2, jowl: 0.9, ears: 1.2, rest: 'warm', eyes: 'crescent', eyeSize: 0.85, brows: 'thick', browSize: 1.15, browY: -0.3, nose: 'broad', noseSize: 0.4, mouth: 'wide', lashes: 0.2, blush: 0.8, creases: 0.6, brow: '#e6dfdb' }, // prettier-ignore
      hair: { style: 'crew', color: '#d9d3d0', color2: '#ffffff' },
      body: { skin: SKIN.sun, height: 1.6, weight: -0.1, shoulders: 0.2, age: 80 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#6d5a78', stripe: '#806b8c', brim: '#574663' } },
        top: { id: 'rollneck', colors: { main: '#c8662f', trim: '#ad5325' } },
        bottom: { id: 'slacks', colors: { main: '#5b5047' } },
        shoes: shoe('#3a2f3a'),
        extra: [],
      },
    },
  },
  {
    // fries the cakes. Always hot, always glad you came
    id: 'n3',
    name: 'Goro',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'round', cheeks: 0.9, chub: 0.8, jaw: 0.3, rest: 'grin', eyes: 'small', eyeSize: 1.1, brows: 'thick', browSize: 1.3, browY: -0.4, nose: 'button', noseSize: 0.6, mouth: 'wide', mouthW: 1.1, lashes: 0.2, blush: 1.1, brow: '#2b2026', beard: { style: 'stubble', color: '#3a2c33', amount: 0.3 } }, // prettier-ignore
      hair: { style: 'crew', color: '#2b2230', color2: '#5a4d60' },
      body: { skin: SKIN.warm, height: 1.76, weight: 2, shoulders: 1.6, neck: 0.5, age: 49 },
      wear: {
        hat: null,
        top: { id: 'checkshirt', colors: { main: '#fff1d6', pale: '#f6dcb4', cream: '#fffaf0', apron: '#b23a34', trim: '#f0d9b8' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#3a4266' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
    wears: ({ head }) => band(head, '#fffaf0', '#c9d6ee'),
  },
  {
    // keeps the bath house. The alley in front of it has never been this clean
    id: 'n4',
    name: 'Kiyoshi',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'long', long: 0.05, jaw: 0.2, cheeks: -0.3, rest: 'easy', eyes: 'natural', eyeSize: 0.9, brows: 'straight', browSize: 1.1, browY: -0.5, nose: 'long', noseSize: 0.3, mouth: 'plain', lashes: 0.2, blush: 0.6, creases: 0.4, brow: '#6d6570', stache: { color: '#8d8796' } }, // prettier-ignore
      hair: { style: 'comb', color: '#77707f', color2: '#bdb6c4' },
      body: { skin: SKIN.warm, height: 1.86, weight: -0.5, shoulders: 0.3, neck: 0.3, age: 63 },
      wear: {
        hat: null,
        top: { id: 'buttoned', colors: { main: '#2f6f8f', button: '#fff1d6', trim: '#fff1d6' } },
        bottom: { id: 'plain', colors: { main: '#c9b999', seam: '#ad9c7c' } },
        shoes: shoe('#8a5a34'),
        extra: [],
      },
    },
    wears: ({ chest }) => towel(chest, '#fffaf0', '#f0a7a0'),
  },
  {
    // waters everything that grows, also what is not hers
    id: 'n5',
    name: 'Emi',
    hand: 'right',
    moves: 'flowing',
    look: {
      face: { shape: 'heart', cheeks: 0.3, rest: 'smile', eyes: 'almond', eyeSize: 0.95, brows: 'soft', nose: 'soft', noseSize: 0.3, mouth: 'full', lashes: 1, wing: 0.3, blush: 0.9, brow: '#3a2a30' }, // prettier-ignore
      hair: { style: 'braid', color: '#3a2830', color2: '#6b4c52', tie: '#ffd56b' },
      body: { skin: SKIN.warm, height: 1.66, weight: 0.05, age: 35 },
      wear: {
        hat: null,
        top: { id: 'breton', colors: { main: '#fff6e8', stripe: '#e8765a', trim: '#fff6e8' } },
        bottom: { id: 'longskirt', colors: { main: '#5f8f5a' } },
        shoes: shoe('#f2b632'),
        extra: [],
      },
    },
    wears: ({ head }) => straw(head, '#f0cf86', '#c99a55', '#e8447a'),
  },
  {
    // mends bicycles, and anything else with a wheel
    id: 'n6',
    name: 'Ren',
    rival: {
      cord: 'string', skill: 0.24, style: 'waiter',
      says: { hi: ['Want to take it for a spin?'], won: ['Still running smooth!'], lost: ['Time for a tune-up.'] },
      ripper: {
        id: 'folk-n6', name: 'Spoke', core: 'cat', crown: 'trio', weight: 'cog', tip: 'marble',
        paint: { a: '#2f8f86', b: '#e08a35', c: '#ffd56b', pattern: 'rays', sticker: 'bolt' },
        bond: 0, wins: 0, losses: 0,
      },
    },
    hand: 'left',
    moves: 'loose',
    look: {
      face: { shape: 'oval', jaw: 0.1, rest: 'smirk', eyes: 'bean', eyeSize: 1, brows: 'bar', browSize: 0.95, browY: -0.4, nose: 'straight', noseSize: 0.1, mouth: 'plain', lashes: 0.6, blush: 0.8, brow: '#2b2230', plaster: 1 }, // prettier-ignore
      hair: { style: 'crew', color: '#2b2230', color2: '#5b4a68' },
      body: { skin: SKIN.sun, height: 1.71, weight: 0, shoulders: 0.4, age: 26 },
      wear: {
        hat: { id: 'woolly', colors: { main: '#2f8f86', cuff: '#ffd56b' } },
        top: { id: 'buttoned', colors: { main: '#e08a35', button: '#fff1d6', trim: '#c9732a' } },
        bottom: { id: 'plain', colors: { main: '#e08a35', seam: '#c9732a' } },
        shoes: shoe('#4a2747'),
        extra: [],
      },
    },
  },
  {
    // always at the public bowl
    id: 'n7',
    name: 'Sota',
    rival: { cord: 'string', skill: 0.12, style: 'rusher', says: { hi: ['Me? Yes!', 'I am ready!'], won: ['I won! Mio, look!'], lost: ['Whoa! Show me that!'] }, ripper: { id: 'folk-n7', name: 'Turbo', core: 'crab', crown: 'saw', weight: 'cog', tip: 'marble', paint: { a: '#ffc93c', b: '#2b4fd8', c: '#fff1d6', pattern: 'rays', sticker: 'bolt' }, bond: 0, wins: 0, losses: 0 } }, // prettier-ignore
    hand: 'right',
    moves: 'eager',
    look: {
      face: { shape: 'round', cheeks: 0.9, chub: 0.4, long: -0.03, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.06, brows: 'thick', browSize: 0.9, nose: 'child', mouth: 'wide', lashes: 0.4, blush: 1.1, brow: '#2f2026', plaster: 1 }, // prettier-ignore
      hair: { style: 'chop', color: '#35242c', color2: '#64464f' },
      body: { skin: SKIN.child, height: 1.27, weight: 0.7, shoulders: -0.1, age: 8, limbs: { leg: 0.92, arm: 0.95, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: { id: 'cap', colors: { main: '#ffc928', brim: '#f2b01e', logo: '#ffc928', wave: '#ffc928', button: '#f2b01e', seam: '#d9941a' } }, // prettier-ignore
        top: { id: 'short', colors: { main: '#8fd0ee', trim: '#6db4d8' }, print: 'none' },
        bottom: { id: 'crop', colors: { main: '#33407f', pocket: '#3c4a8f', seam: '#33407f' } },
        shoes: shoe('#fff4e4'),
        extra: [{ id: 'backpack', colors: { main: '#2b2f55', pocket: '#3a3f6e', strap: '#1e2140' } }],
      },
    },
  },
  {
    // and she is always there first
    id: 'n8',
    name: 'Mio',
    rival: { cord: 'string', skill: 0.12, style: 'dancer', says: { hi: ['My turn! Finally!', 'You and me?'], won: ['Told you! Again?'], lost: ['Nice one! Again?'] }, ripper: { id: 'folk-n8', name: 'Plum', core: 'octopus', crown: 'petal', weight: 'washer', tip: 'cone', paint: { a: '#8b5bb0', b: '#fff1d6', c: '#e8447a', pattern: 'dots', sticker: 'heart' }, bond: 0, wins: 0, losses: 0 } }, // prettier-ignore
    hand: 'right',
    moves: 'dancer',
    look: {
      face: { shape: 'oval', cheeks: 0.5, rest: 'smile', eyes: 'tall', eyeSize: 0.98, gap: 1.05, brows: 'straight', browSize: 0.85, browY: 0.1, nose: 'child', mouth: 'small', mouthW: 1.05, lashes: 0.8, blush: 1, brow: '#4a3038' }, // prettier-ignore
      hair: { style: 'chop', color: '#4a2f36', color2: '#7f5558' },
      body: { skin: SKIN.child, height: 1.41, weight: -0.2, shoulders: -0.2, age: 10, limbs: { leg: 0.98, arm: 0.97, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'buttoned', colors: { main: '#fff6e8', button: '#e8447a', trim: '#f6dcb4' } },
        bottom: { id: 'checkskirt', colors: { main: '#8b5bb0', mid: '#6f4596', dark: '#54327a' } },
        shoes: shoe('#e8447a'),
        extra: ['stocking', { id: 'backpack', colors: { main: '#d23a3f', pocket: '#e8575a', strap: '#9c2430' } }],
      },
    },
    wears: ({ head }) => bunches(head, '#4a2f36', '#8a5f60', '#ffd56b'),
  },
];
/** nine. Helps in the family workshop and draws a different lantern for every door. The Riplord here (SECRETS.md) */
export const RIPLORD = {
  id: 'alley-riplord',
  name: 'Tomoe Hayashi',
  hand: 'right',
  moves: 'eager',
  spot: 'lantern-maker',
  at: [
    ['lantern-maker', 'lantern', 150, { with: { bench: 0.74 } }],
    ['lantern-maker', 'keep', 30],
    ['lantern-maker', 'lantern', 120, { with: { bench: 0.74 } }],
  ],
  early: [
    'No peeking! Yours is still drying.',
    'I bet I can name every door in this alley. Can you?',
    'I tried blowing on the glue. It just got in my bangs.',
  ],
  ready: 'See the one with the fox? I made it for you! Wanna play?',
  beaten: 'You won! I am putting a gold star on yours.',
  card: { line: 'A light for every door' },
  rival: {
    cord: 'string',
    skill: 0.62,
    style: 'fox',
    shout: 'p09',
    ripper: {
      id: 'folk-alley-riplord',
      name: 'Yoimatsuri',
      core: 'fox',
      crown: 'boss_alley',
      weight: 'halo',
      tip: 'flat',
      paint: { a: '#fff1d6', b: '#f2552c', c: '#ffb04a', pattern: 'rays', sticker: 'crest_alley' },
      bond: 90,
      wins: 0,
      losses: 0,
    },
    says: { hi: ['Ready? On the count of three!'], won: ['You blocked too soon!', 'Wait for the fox to jump!'], lost: ['Whoa! Did you see that glow?'] },
  },
  look: {
    face: { shape: 'round', cheeks: 0.95, chub: 0.35, rest: 'grin', eyes: 'round', eyeSize: 1.1, gap: 1.05, lashes: 0.85, brows: 'soft', browY: 0.35, nose: 'child', noseSize: 0.25, mouth: 'wide', blush: 0.85, brow: '#26182e' }, // prettier-ignore
    hair: { style: 'bob', color: '#231433', color2: '#614372', tie: '#f2552c' },
    body: { skin: SKIN.light, height: 1.32, weight: -0.12, shoulders: -0.35, age: 9, limbs: { leg: 0.97, arm: 0.97, hand: 0.95 } }, // prettier-ignore
    wear: {
      hat: null,
      top: { id: 'close', fabric: 'lantern', colors: { main: '#332457', trim: '#fff5dc' } },
      bottom: { id: 'longskirt', colors: { main: '#332457' } },
      shoes: { id: 'ankleshoe', colors: { main: '#fff3de', sole: '#ad273b' } },
      extra: [],
    },
  },
  wears: ({ head, chest }) => {
    brush(head);
    // Twin buns tied with strips of the same red as her obi.
    for (const s of [-1, 1]) {
      head.ball(0.063, '#d72939', [s * 0.081, 0.169, -0.03], { n: 12 });
      head.ball(0.061, '#231433', [s * 0.099, 0.192, -0.036], { n: 14 });
      head.ball(0.017, '#ffbd33', [s * 0.097, 0.15, 0.03], { n: 8 });
    }
    // A small lantern hangs from the end of a gold hairpin.
    head.rope([[-0.045, 0.14, -0.04], [-0.146, 0.2, 0.012]], 0.005, '#ffba26', { n: 4 });
    head.rope([[-0.14, 0.195, 0.012], [-0.14, 0.038, 0.012]], 0.004, '#f8b525', { n: 4 });
    head.ball(0.032, '#ed292d', [-0.14, 0.113, 0.012], { s: [1, 1.28, 1], n: 10 });
    for (const s of [-1, 1]) {
      head.cyl(0.018, 0.018, 0.012, '#ffbd33', [-0.14, 0.113 + s * 0.04, 0.012], { n: 10 });
      // Folded obi, its two outer loops and the doubled knot.
      chest.box([0.148, 0.135, 0.086], '#ee3530', [s * 0.084, -0.064, -0.131], { r: 0.022, rot: [0, s * 0.17, s * 0.23] });
      chest.box([0.022, 0.128, 0.09], '#ffae23', [s * 0.114, -0.057, -0.135], { rot: [0, s * 0.17, s * 0.23] });
    }
    chest.box([0.095, 0.112, 0.09], '#ffac21', [0, -0.069, -0.162], { r: 0.021 });
  },
};
export const neighbour = (id) => (id === RIPLORD.id ? RIPLORD : NEIGHBOURS.find((p) => p.id === id));
