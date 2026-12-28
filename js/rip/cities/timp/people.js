// Who is up on the mountain this evening. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   the best climber here: comes to the bowl when three of them are beaten
//   RIPLORD  Ruth Haskell, the ranger               FOLK   how they spend the evening, with four more who only camp here
import { withMore } from '../kit/soul.js';
import { more } from './more.js';
const SKIN = { light: '#f5d0b0', sand: '#ecbf98', olive: '#dfae82', warm: '#d49e72', tan: '#c08a60', brown: '#a56f4b', dark: '#80523c' },
  boot = (main, sole = '#f3dfb8') => ({ id: 'boot', colors: { main, sole } }),
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return { id: 'folk-' + id, name, core, crown, weight, tip, paint: { a, b, c, pattern, sticker }, bond, wins: 0, losses: 0 }; // prettier-ignore
  };
export const LOCALS = [
  {
    // eight. Has a notebook with every animal seen so far. The marmot has a page of its own, and the page is still empty
    id: 'timp-1',
    name: 'June',
    hand: 'left',
    moves: 'eager',
    spot: 'practise-camp',
    rival: { cord: 'string', skill: 0.22, style: 'rusher', shout: 'p07', ripper: rip('timp-1', 'Pinecone', 'crab ring washer marble', ['#b5703f', '#ffd56b', '#3f7a5a'], 'dots', 'star'), says: { hi: ['Shh. I heard a whistle!', 'Can you spin and walk? I can!'], won: ['I am writing that down!'], lost: ['Whoa! What was that one?'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.7, chub: 0.2, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.05, brows: 'soft', browSize: 0.9, nose: 'child', mouth: 'wide', lashes: 0.7, blush: 0.55, freckles: 1, brow: '#8a5434' }, // prettier-ignore
      hair: { style: 'braid', color: '#b5703f', color2: '#e0a05e', tie: '#d9402f' },
      body: { skin: SKIN.light, height: 1.28, weight: -0.1, shoulders: -0.2, age: 8, limbs: { leg: 0.96, arm: 0.96, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: { id: 'capback', colors: { main: '#3f8f6a', brim: '#2f6f52', logo: '#3f8f6a', button: '#ffd23e', seam: '#2f6f52' } },
        top: { id: 'breton', colors: { main: '#fff1d6', stripe: '#e8574a', trim: '#fff1d6' } },
        bottom: { id: 'crop', colors: { main: '#4a63a8', pocket: '#5f78bd', seam: '#3a4f8a' } },
        shoes: boot('#d9402f'),
        extra: [],
      },
    },
  },
  {
    // first night in a tent. Packed four lamps, and slept wonderfully without any
    id: 'timp-2',
    name: 'Theo',
    hand: 'right',
    moves: 'loose',
    spot: 'food-box',
    rival: { cord: 'zip', skill: 0.29, style: 'dancer', shout: 'p05', ripper: rip('timp-2', 'Backpack', 'tortoise trio brick wheel', ['#f07a3a', '#3f7a72', '#ffe2a0'], 'halves', 'bolt'), says: { hi: ['I slept on a root. Let us go!', 'Careful, it is packed heavy.'], won: ['Even without supper!'], lost: ['Ha! I packed the wrong tip.'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0.3, rest: 'grin', eyes: 'natural', eyeSize: 1, brows: 'thick', browSize: 0.95, nose: 'soft', noseSize: 0.4, mouth: 'wide', lashes: 0.5, blush: 0.42, brow: '#4a2e22' }, // prettier-ignore
      hair: { style: 'mop', color: '#5a3828', color2: '#8f6040' },
      body: { skin: SKIN.light, height: 1.82, weight: -0.3, shoulders: 0.2, age: 17 },
      wear: {
        hat: null,
        top: { id: 'hoodie', colors: { main: '#ffc24a', trim: '#fff1d6', cord: '#fff1d6' }, print: 'none' },
        bottom: { id: 'cargo', colors: { main: '#5f7a5a', pocket: '#4f6a4c', seam: '#43593f' } },
        shoes: { id: 'runner' },
        extra: [],
      },
    },
  },
  {
    // up and down before breakfast, every day, and still has time for a round
    id: 'timp-3',
    name: 'Priya',
    hand: 'right',
    moves: 'eager',
    spot: 'meadow-look',
    rival: { cord: 'zip', skill: 0.35, style: 'dancer', shout: 'p02', ripper: rip('timp-3', 'Switchback', 'colibri wing feather cone', ['#e8447a', '#ffd56b', '#3f3a8a'], 'zigzag', 'comet'), says: { hi: ['Quick one? My legs get cold.', 'Left, right, left, up!'], won: ['Record time!'], lost: ['You take the corners well!'] } }, // prettier-ignore
    look: {
      face: { shape: 'heart', cheeks: 0.2, rest: 'grin', eyes: 'almond', eyeSize: 1.02, brows: 'arch', browSize: 1, nose: 'straight', noseSize: 0.4, mouth: 'full', lashes: 0.9, blush: 0.45, brow: '#1f1518' }, // prettier-ignore
      hair: { style: 'bun', color: '#241a22', color2: '#574352', tie: '#ffc93f' },
      body: { skin: SKIN.tan, height: 1.66, weight: -0.4, shoulders: 0, age: 29 },
      wear: {
        hat: null,
        top: { id: 'wind', colors: { main: '#38b0b8', band: '#ffd56b', rib: '#2a8a92', zip: '#fff1d6', lapel: '#ffd56b', tee: '#fff1d6', collar: '#2a8a92' } }, // prettier-ignore
        bottom: { id: 'track', colors: { main: '#3a3468', stripe: '#e8447a', seam: '#3a3468' } },
        shoes: { id: 'runner' },
        extra: [],
      },
    },
  },
  {
    // waits for the light on one single flower. Has done so since six, and is in no hurry
    id: 'timp-4',
    name: 'Walt',
    hand: 'left',
    moves: 'careful',
    spot: 'flowers',
    rival: { cord: 'string', skill: 0.42, style: 'waiter', shout: 'p09', ripper: rip('timp-4', 'Columbine', 'moth petal halo needle', ['#7f8df0', '#fffaf2', '#ffd24a'], 'rays', 'tulip', 20), says: { hi: ['Mind the paintbrush, please.', 'The light is good. Shall we?'], won: ['Patience. It is all patience.'], lost: ['Oh, lovely. Do that again.'] } }, // prettier-ignore
    look: {
      face: { shape: 'soft', cheeks: 0.5, jowl: 0.4, rest: 'kind', eyes: 'gentle', eyeSize: 0.95, brows: 'thick', browSize: 0.95, browY: 0.1, nose: 'broad', noseSize: 0.6, mouth: 'plain', lashes: 0.3, blush: 0.5, creases: 0.45, brow: '#d8d0d0', beard: { style: 'short', color: '#efe8e4', amount: 1 }, glasses: { shape: 'round', color: '#5a4458' } }, // prettier-ignore
      hair: { style: 'crew', color: '#d8d0d0', color2: '#ffffff' },
      body: { skin: SKIN.sand, height: 1.74, weight: 0.8, shoulders: 0.2, age: 69 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#6f8f5a', stripe: '#86a56f', brim: '#567046' } },
        top: { id: 'checkshirt', colors: { main: '#c8503c', pale: '#e08a6a', cream: '#fff3e2', apron: '#c8503c', trim: '#a03c2e' } },
        bottom: { id: 'worker', colors: { main: '#5a5a78', patch: '#6d6d8c', seam: '#45455f', cord: '#d9d2c4' } },
        shoes: boot('#8a5a3c'),
        extra: [],
      },
    },
  },
  {
    // builds the trail. Every flat stone up to the lake has been in these hands
    id: 'timp-5',
    name: 'Kaya',
    hand: 'right',
    moves: 'steady',
    spot: 'hut-door',
    rival: { cord: 'crank', skill: 0.48, style: 'mirror', shout: 'p06', ripper: rip('timp-5', 'Cairn', 'bulldog hammer boulder tentpeg', ['#b9a08e', '#e6d3b6', '#6a4fcf'], 'patches', 'eye', 40), says: { hi: ['Stone on stone. Ready?', 'I set that ring myself.'], won: ['It holds. It always holds.'], lost: ['Well placed. Very well placed.'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.6, jaw: -0.2, rest: 'warm', eyes: 'crescent', eyeSize: 0.98, brows: 'soft', browSize: 1, nose: 'soft', noseSize: 0.6, mouth: 'full', lashes: 0.7, blush: 0.5, creases: 0.2, brow: '#2a1a1c' }, // prettier-ignore
      hair: { style: 'lob', color: '#2a1e24', color2: '#5f4a50' },
      body: { skin: SKIN.warm, height: 1.7, weight: 0.9, shoulders: 0.8, age: 41 },
      wear: {
        hat: { id: 'trucker', colors: { main: '#f07a3a', brim: '#d0602a', logo: '#fff1d6' } },
        top: { id: 'chore', colors: { main: '#7a9a5a', trim: '#5f7c44', button: '#ffe6b0' } },
        bottom: { id: 'worker', colors: { main: '#8a6a4a', patch: '#a17f5c', seam: '#6f5238', cord: '#d9d2c4' } },
        shoes: boot('#5f3a30'),
        extra: [],
      },
    },
  },
];
/** goes straight up where others go round. The goats have got used to it, and one of them has given the top its name */
export const HERO = {
  id: 'timp-hero',
  name: 'Mika',
  hand: 'left',
  moves: 'dancer',
  spot: 'hero',
  rival: { cord: 'chain', skill: 0.55, style: 'mirror', shout: 'p02', ripper: rip('timp-hero', 'Hoofbeat', 'goat hook cog spring', ['#fffaf0', '#33283f', '#38b0b8'], 'argyle', 'bolt', 90), says: { hi: ['Up is the short way!', 'Hoofbeat never slips. Ready?'], won: ['Told you. Four feet!'], lost: ['Ha! You climb like a goat!'] } }, // prettier-ignore
  look: {
    face: { shape: 'oval', cheeks: 0.1, rest: 'grin', eyes: 'tall', eyeSize: 1, brows: 'thick', browSize: 0.92, nose: 'straight', noseSize: 0.3, mouth: 'wide', lashes: 0.7, blush: 0.6, freckles: 1, brow: '#a8783f' }, // prettier-ignore
    hair: { style: 'gust', color: '#d9a55a', color2: '#ffdf9a' },
    body: { skin: SKIN.light, height: 1.78, weight: -0.1, shoulders: 0.7, age: 26 },
    wear: {
      hat: null,
      top: { id: 'jersey', colors: { main: '#6a4fcf', cuff: '#ffd56b', trim: '#ffd56b' }, print: 'none' },
      bottom: { id: 'taper', colors: { main: '#e09a4a', seam: '#c07f36' } },
      shoes: boot('#38b0b8', '#fff1d6'),
      extra: [],
    },
  },
};
/** the ranger. On the summit five hundred times, and signs the book every time */
export const RIPLORD = {
  id: 'timp-riplord',
  name: 'Ruth Haskell',
  hand: 'right',
  moves: 'steady',
  spot: 'tent-door',
  at: [
    ['tent-door', 'book', 80],
    ['board-look', 'tidy', 40],
    ['tent-door', 'keep', 70],
    ['tent-door', 'wave', 6],
  ],
  early: ['Evening. The top first, then the top.', 'Sign the book up there. I will know.', 'No hurry. The mountain is not going.'],
  ready: 'I saw your name in the book. Shall we?',
  beaten: 'Five hundred times up, and never saw that.',
  card: { line: 'Five hundred times on the summit' },
  rival: {
    cord: 'crank',
    skill: 0.72,
    style: 'elk',
    shout: 'p10',
    ripper: rip('timp-riplord', 'First Frost', 'elk boss_timp boulder whisk', ['#a8683f', '#fff4e2', '#7fb6d8'], 'snowflake', 'crest_timp', 90), // prettier-ignore
    says: { hi: ['First Frost comes early up here.', 'Feet apart. Deep breath. Good.'], won: ['Same time tomorrow?', 'You read the ground well.'], lost: ['Well, look at that. Put it in the book!'] }, // prettier-ignore
  },
  look: {
    face: { shape: 'soft', cheeks: 0.5, jowl: 0.08, rest: 'warm', eyes: 'crescent', eyeSize: 1, brows: 'arch', browSize: 0.95, nose: 'soft', noseSize: 0.5, mouth: 'wide', lashes: 0.6, blush: 0.6, creases: 0.2, freckles: 0.65, brow: '#722f25' }, // prettier-ignore
    hair: { style: 'braid', color: '#a3321f', color2: '#e66826', tie: '#7fb6d8' },
    body: { skin: SKIN.sand, height: 1.68, weight: 0.3, shoulders: 0.4, age: 39 },
    wear: {
      hat: null,
      top: { id: 'wind', fabric: 'summit', colors: { main: '#2e5146', rib: '#1a3836', zip: '#f5ac39', tee: '#fa9732', collar: '#fff1c5', lapel: '#2f4a3a', lining: '#153338' } },
      bottom: { id: 'cargo', colors: { main: '#685035', pocket: '#96633e', flap: '#553c30', button: '#f9b941', seam: '#3c3533' } },
      shoes: boot('#7a4430'),
      extra: [],
    },
  },
  wears: ({ head, chest }) => {
    // Felt campaign hat. The gold badge repeats the summit on her jacket.
    head.cyl(0.218, 0.218, 0.013, '#94552e', [0, 0.134, -0.012], { n: 36, s: [1, 1, 0.94] });
    head.cyl(0.119, 0.084, 0.116, '#c28545', [0, 0.192, -0.012], { n: 22 });
    head.cyl(0.122, 0.113, 0.033, '#3d3028', [0, 0.16, -0.012], { n: 24 });
    head.cut([[-0.03, 0], [0, 0.044], [0.03, 0]], 0.013, '#ffce4b', [0, 0.15, 0.108]);
    chest.rope([[-0.078, 0.166, 0.02], [0, 0.153, 0.107], [0.08, 0.167, 0.02], [0, 0.2, -0.081]], 0.026, '#f26121', { closed: true, n: 24 });
    chest.cut([[-0.048, 0], [0.047, 0], [0, -0.102]], 0.027, '#f26121', [0, 0.145, 0.115]);
    chest.ring(0.017, 0.007, '#ffe387', [0, 0.121, 0.136], { n: 12 });
  },
};
/** who else is about: they talk, and cheer */
export const OTHERS = [
  {
    // runs the stand. Carries everything up, and nearly nothing down
    id: 'timp-dot',
    name: 'Dot',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'round', cheeks: 0.8, chub: 0.6, rest: 'grin', eyes: 'bean', eyeSize: 1, brows: 'soft', browSize: 0.9, nose: 'button', noseSize: 0.7, mouth: 'wide', lashes: 0.8, blush: 0.6, creases: 0.3, brow: '#8a3a2c' }, // prettier-ignore
      hair: { style: 'bob', color: '#c8503c', color2: '#f08a5a' },
      body: { skin: SKIN.light, height: 1.6, weight: 1.3, shoulders: 0.3, age: 52 },
      wear: {
        hat: { id: 'woolly', colors: { main: '#ffd56b', cuff: '#d9402f' } },
        top: { id: 'checkshirt', colors: { main: '#3f86c8', pale: '#7fb6d8', cream: '#fff3e2', apron: '#d9402f', trim: '#2f6aa0' } },
        bottom: { id: 'jeans', colors: { main: '#3f4f8a' } },
        shoes: boot('#ffc53a', '#fff1d6'),
        extra: [],
      },
    },
  },
  {
    // draws the ridge. It takes eleven strokes, and the eleventh is the hard one
    id: 'timp-otis',
    name: 'Otis',
    hand: 'left',
    moves: 'flowing',
    look: {
      face: { shape: 'long', cheeks: 0.1, rest: 'easy', eyes: 'gentle', eyeSize: 0.96, brows: 'soft', browSize: 1, nose: 'straight', noseSize: 0.5, mouth: 'wide', lashes: 0.4, blush: 0.4, brow: '#1f1518', stache: { color: '#241820' } }, // prettier-ignore
      hair: { style: 'crew', color: '#241820', color2: '#4d3a40' },
      body: { skin: SKIN.dark, height: 1.84, weight: 0, shoulders: 0.3, age: 38 },
      wear: {
        hat: null,
        top: { id: 'rollneck', colors: { main: '#e8a04a', trim: '#c8823a' } },
        bottom: { id: 'cords', colors: { main: '#8a4a5a' } },
        shoes: boot('#5a4a6a'),
        extra: [],
      },
    },
  },
  {
    // came up to see where the photograph of the grandparents was taken. It was the hut
    id: 'timp-ines',
    name: 'Ines',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'oval', cheeks: 0.4, rest: 'warm', eyes: 'natural', eyeSize: 1, brows: 'arch', browSize: 0.9, nose: 'long', noseSize: 0.3, mouth: 'wide', lashes: 0.9, blush: 0.5, brow: '#4a2c28' }, // prettier-ignore
      hair: { style: 'flow', color: '#5a342c', color2: '#9a6248' },
      body: { skin: SKIN.olive, height: 1.71, weight: 0.4, shoulders: 0.1, age: 33 },
      wear: {
        hat: null,
        top: { id: 'jumper', colors: { main: '#fff1d6', stripe: '#d9402f', rib: '#2f8f9a', trim: '#2f8f9a' } },
        bottom: { id: 'turnup', colors: { main: '#3f5f9f' } },
        shoes: boot('#d98a4c'),
        extra: [{ id: 'backpack', colors: { main: '#2f8f9a', pocket: '#4fb0b8', strap: '#1f6a74' } }],
      },
    },
  },
  {
    // ten. Has slid down the snow nine times since breakfast. Wet trousers, no regrets
    id: 'timp-sam',
    name: 'Sam',
    hand: 'right',
    moves: 'eager',
    look: {
      face: { shape: 'round', cheeks: 0.6, chub: 0.1, rest: 'grin', eyes: 'round', eyeSize: 1.02, brows: 'thick', browSize: 0.85, nose: 'child', mouth: 'wide', lashes: 0.5, blush: 0.7, brow: '#5e3c28' }, // prettier-ignore
      hair: { style: 'mop', color: '#7a4e30', color2: '#b07c4c' },
      body: { skin: SKIN.light, height: 1.4, weight: 0, shoulders: 0, age: 10, limbs: { leg: 0.97, arm: 0.97, hand: 0.95 } },
      wear: {
        hat: { id: 'woolly', colors: { main: '#e8447a', cuff: '#fff1d6' } },
        top: { id: 'shell', colors: { main: '#2f9f8a', trim: '#ffd56b', zip: '#fff1d6' } },
        bottom: { id: 'track', colors: { main: '#4a3f8a', stripe: '#fff1d6', seam: '#4a3f8a' } },
        shoes: boot('#ffd56b', '#fff1d6'),
        extra: [],
      },
    },
  },
];
/** looks after the caves, and says little in there, because one hears the drops better. Always has a lamp in the hand: under.js hangs it there */
export const GUIDE = {
  id: 'timp-hazel',
  name: 'Hazel',
  hand: 'right',
  moves: 'steady',
  look: {
    face: { shape: 'soft', cheeks: 0.5, rest: 'kind', eyes: 'gentle', eyeSize: 1.02, brows: 'soft', browSize: 0.95, nose: 'soft', noseSize: 0.5, mouth: 'full', lashes: 0.6, blush: 0.55, creases: 0.3, brow: '#4a3230' }, // prettier-ignore
    hair: { style: 'bob', color: '#4a3230', color2: '#8a6458' },
    body: { skin: SKIN.light, height: 1.69, weight: 0.2, shoulders: 0.1, age: 47 },
    wear: {
      hat: { id: 'woolly', colors: { main: '#e07a3a', cuff: '#ffe2a0' } },
      top: { id: 'rollneck', colors: { main: '#3f8f8a', trim: '#2f746f' } },
      bottom: { id: 'worker', colors: { main: '#6a5a7a', patch: '#7f6e90', seam: '#524560', cord: '#d9d2c4' } },
      shoes: boot('#c8643c'),
      extra: [],
    },
  },
};
export const FOLK = withMore({
  spot: 'main',
  bowl: true,
  cast: [],
  people: [...LOCALS, ...OTHERS, GUIDE],
  riplord: RIPLORD,
  rounds: {
    'timp-1': [
      ['practise-camp', 'practise', 80],
      ['creek', 'peer', 26, { run: 1 }],
      ['fire-log-3', 'eatsit', 50],
    ],
    'timp-2': [
      ['fire-log', 'warm', 90],
      ['food-box', 'tidy', 40],
      ['falls', 'stretch', 20],
    ],
    'timp-3': [
      ['meadow-look', 'stretch', 50],
      ['opens', 'stretch', 30],
      ['meadow-look', 'idle', 40],
    ],
    'timp-4': [
      ['flowers', 'photo', 110],
      ['flowers', 'peer', 50],
    ],
    'timp-5': [
      ['hut-door', 'sweep', 60],
      ['shore-2', 'mend', 80],
      ['watch-4', 'watch', 40],
    ],
    'timp-dot': [
      ['shop-look', 'keep', 110],
      ['shop-look', 'tidy', 50],
      ['fire-log-2', 'sit', 40],
    ],
    'timp-otis': [
      ['summit', 'draw', 140],
      ['summit', 'idle', 24],
    ],
    'timp-ines': [
      ['watch-1', 'watch', 60],
      ['shore', 'photo', 50],
      ['hut-door-2', 'peer', 26],
    ],
    'timp-hazel': [
      ['cave-heart', 'idle', 120],
      ['cave-twigs', 'peer', 30],
    ],
    'timp-sam': [
      ['watch-5', 'cheer', 50],
      ['shore', 'skip', 40, { run: 1 }],
      ['watch-5', 'practise', 40, { run: 1 }],
    ],
  },
  chats: [
    ['timp-ines', 'timp-5', 'shore', 34],
    ['timp-2', 'timp-dot', 'shop-look', 30],
  ],
  duelists: ['timp-ines', 'timp-sam', 'timp-5'],
  every: 2, // half the time the bowl is free for you
  tight: true, // logs, ropes and rocks: they go round them
  kids: ['timp-ines', 'timp-sam'], // the first two at the bowl: it is far for whoever stands in the camp
  pace: {
    'timp-1': [1.15, 2.4],
    'timp-3': [1.5, 2.9],
    'timp-4': [0.75, 1.1],
    'timp-hazel': [0.8, 1.3],
    'timp-sam': [1.15, 2.6],
  },
  words: {
    'timp-1': [['It whistles, and then it hides.'], ['I have drawn eleven beetles.']],
    'timp-2': [['Is it always this quiet?'], ['Four lamps. I brought four lamps.']],
    'timp-3': [['The big Y is the best warm-up.'], ['Up in the sun, down in the dark.']],
    'timp-4': [['Hold still, dear. Not you.'], ['It opens when it opens.']],
    'timp-5': [['Every flat stone, carried up.'], ['The snow stays all summer.']],
    'timp-dot': [['Hot cocoa! It was cold cocoa.'], ['The boulders sell themselves.'], ['Lock the box. The bears can read.']],
    'timp-otis': [['Eleven strokes, that whole ridge.'], ['You can see my house. Nearly.'], ['Did you sign the book?']],
    'timp-ines': [['My grandparents stood right here.'], ['I will not swim in that. Brr.']],
    'timp-hazel': [['Listen. That was one drop.'], ['The twigs grow as they please.'], ['It has a heart, this mountain.'], ['The lake is up there, past the swing.']],
    'timp-sam': [['Nine times down the snow!'], ['Seven gates unlock the leaf trail!'], ['My trousers are frozen.']],
  },
}, more(SKIN));
