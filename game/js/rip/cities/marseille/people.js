// Who lives at the old port. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   the best of the harbour: comes to the bowl when three of them are beaten
//   RIPLORD  Magali Roubaud, admiral of the fish market          FOLK   how they spend the morning, with five more who only live here
import { withMore } from '../kit/soul.js';
import { more } from './more.js';
import { admiral } from '../../folk/lords.js';
const SKIN = { light: '#f6d0b0', sand: '#efc29b', warm: '#e2b088', brown: '#cd9468', deep: '#b87c54', dark: '#96613f' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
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
/** two round earrings */
const hoops = (b, c = '#f2b632', r = 0.02) => {
  for (const s of [-1, 1]) b.ring(r, 0.0035, c, [s * 0.108, -0.035, 0.0], { rot: [0, Math.PI / 2, 0], n: 18 });
};
/** a pencil behind the ear */
const pencil = (b) => {
  b.rope([[0.108, 0.07, -0.06], [0.113, 0.082, 0.05]], 0.0055, '#35a0d6', { n: 4, m: 6 }); // prettier-ignore
  b.ball(0.007, '#ffc53a', [0.108, 0.07, -0.064], { n: 8 });
};
/** two puffs of hair, a ribbon round each */
const puffs = (b, c, tie) => {
  for (const s of [-1, 1]) {
    b.ball(0.052, c, [s * 0.1, 0.115, -0.02], { n: 16 });
    b.ring(0.024, 0.009, tie, [s * 0.078, 0.082, -0.015], { rot: [0.3, s * 0.9, 0.2], n: 14 });
  }
};
export const LOCALS = [
  {
    // nine. Has been fishing at the same iron steps since he could hold a rod, and has caught a shoe
    id: 'marseille-1',
    name: 'Nino',
    hand: 'left',
    moves: 'eager',
    spot: 'kid',
    rival: { cord: 'string', skill: 0.31, style: 'rusher', shout: 'p07', ripper: rip('marseille-1', 'Zou', 'crab saw feather marble', ['#ff8436', '#2467c9', '#fff4dd'], 'dots', 'star'), says: { hi: ['Zou! Quick, one round!', 'The fish are asleep anyway.'], won: ['Better than my shoe!'], lost: ['Oh! Do that again!'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.8, chub: 0.2, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.05, brows: 'soft', browSize: 0.9, nose: 'child', mouth: 'wide', lashes: 0.5, blush: 0.6, freckles: 1, brow: '#6a4028' }, // prettier-ignore
      hair: { style: 'mop', color: '#8a5432', color2: '#c98a52' },
      body: { skin: SKIN.sand, height: 1.34, weight: -0.1, shoulders: -0.1, age: 9, limbs: { leg: 0.97, arm: 0.97, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'jersey', colors: { main: '#ffffff', cuff: '#35a0d6', trim: '#35a0d6' }, print: 'none' },
        bottom: { id: 'crop', colors: { main: '#2f4a8f', pocket: '#3a5aa6', seam: '#24386f' } },
        shoes: shoe('#ffc53a'),
        extra: [],
      },
    },
  },
  {
    // up at three, sings from five on. Her boat-shaped biscuits are eaten on every ferry
    id: 'marseille-2',
    name: 'Moina',
    hand: 'right',
    moves: 'flowing',
    spot: 'baker',
    rival: { cord: 'string', skill: 0.37, style: 'dancer', shout: 'p10', ripper: rip('marseille-2', 'Navette', 'dumpling petal halo wheel', ['#e2a052', '#fff4dd', '#e8447a'], 'swirl', 'bread'), says: { hi: ['Between two trays. Go!', 'Smell that? Orange blossom.'], won: ['Golden all round!'], lost: ['Lovely! Take a biscuit.'] } }, // prettier-ignore
    look: {
      face: { shape: 'soft', cheeks: 0.7, chub: 0.4, rest: 'grin', eyes: 'almond', eyeSize: 0.98, brows: 'arch', nose: 'broad', noseSize: 0.45, mouth: 'full', lashes: 1, blush: 0.45, brow: '#241a20' }, // prettier-ignore
      hair: { style: 'bun', color: '#241a22', color2: '#4d3a44', tie: '#ffc53a' },
      body: { skin: SKIN.dark, height: 1.65, weight: 0.8, shoulders: 0.2, age: 41 },
      wear: {
        hat: { id: 'kerchief', colors: { main: '#ffc53a', dot: '#e8447a' } },
        top: { id: 'blouse', colors: { main: '#e8447a', dot: '#ffd9a8', apron: '#fff4dd', pin: '#ffc53a', trim: '#e8447a' } }, // prettier-ignore
        bottom: { id: 'apronskirt', colors: { main: '#1f8f8a', apron: '#fff4dd', pin: '#ffc53a' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
    wears: ({ head }) => hoops(head, '#f2b632', 0.016),
  },
  {
    // his grandfather came by ship with one suitcase and opened the shop. Hagop knows what every knot is for
    id: 'marseille-3',
    name: 'Hagop',
    hand: 'right',
    moves: 'steady',
    spot: 'chandler',
    rival: { cord: 'chain', skill: 0.44, style: 'wall', shout: 'p06', ripper: rip('marseille-3', 'Double Knot', 'octopus ring buoy flat', ['#1f2a5c', '#ffc53a', '#e8452c'], 'mariner', 'eye', 30), says: { hi: ['Well tied, or not at all.', 'Mind the paint, it is wet.'], won: ['That one holds.'], lost: ['Ha! You untied me.'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.3, jowl: 0.3, rest: 'warm', eyes: 'gentle', eyeSize: 0.94, brows: 'thick', browSize: 1.15, browY: 0.15, nose: 'hook', noseSize: 0.6, mouth: 'plain', lashes: 0.3, blush: 0.42, creases: 0.35, brow: '#3a2c30', stache: { color: '#5a4a50' }, glasses: { shape: 'square', color: '#a8455a' } }, // prettier-ignore
      hair: { style: 'comb', color: '#4a3c42', color2: '#a49ca4' },
      body: { skin: SKIN.sand, height: 1.74, weight: 0.9, shoulders: 0.7, age: 52 },
      wear: {
        hat: null,
        top: { id: 'checkshirt', colors: { main: '#35a0d6', pale: '#a8d8ee', cream: '#fffaf0', apron: '#24306b', trim: '#35a0d6' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#6a4a3a' } },
        shoes: shoe('#4a3a44'),
        extra: [],
      },
    },
  },
  {
    // paints the harbour every day. It is a different one every day, she says, and she is not finished
    id: 'marseille-4',
    name: 'Lila',
    hand: 'left',
    moves: 'careful',
    spot: 'painter',
    rival: { cord: 'zip', skill: 0.5, style: 'mirror', shout: 'p03', ripper: rip('marseille-4', 'Blue Hour', 'gull hook cog needle', ['#2f7fc8', '#ffd9b0', '#e8628a'], 'splash', 'sun', 45), says: { hi: ['Stand there. Good light.', 'One round, it has to dry.'], won: ['Framed!'], lost: ['Wait, how blue was that?'] } }, // prettier-ignore
    look: {
      face: { shape: 'heart', cheeks: 0.3, rest: 'easy', eyes: 'natural', eyeSize: 1.02, brows: 'thick', browSize: 0.95, nose: 'long', noseSize: 0.25, mouth: 'full', lashes: 1, wing: 0.3, blush: 0.5, brow: '#2a1c22' }, // prettier-ignore
      hair: { style: 'cloud', color: '#3a2428', color2: '#80483f' },
      body: { skin: SKIN.warm, height: 1.68, weight: -0.2, shoulders: -0.1, age: 22 },
      wear: {
        hat: null,
        top: { id: 'chore', colors: { main: '#2f6fc0', trim: '#23559a', button: '#ffe6b0' } },
        bottom: { id: 'turnup', colors: { main: '#f0c25a', cuff: '#fff1d6', pocket: '#e0ae42', seam: '#b9853a' } },
        shoes: shoe('#e8452c'),
        extra: [],
      },
    },
    wears: ({ head }) => pencil(head),
  },
  {
    // sixty-seven. Unloaded ships for forty years, now he unloads his pockets: three boules, one cloth, one sweet
    id: 'marseille-5',
    name: 'Bachir',
    hand: 'right',
    moves: 'steady',
    spot: 'boules-1',
    rival: { cord: 'chain', skill: 0.56, style: 'waiter', shout: 'p09', ripper: rip('marseille-5', 'Carreau', 'tortoise hammer brick boule', ['#c9d3e2', '#1f8f8a', '#e9cfa4'], 'rays', 'one', 60), says: { hi: ['First you look. Then you throw.', 'Three metres of shade. Enough.'], won: ['Right on the little one.'], lost: ['Bravo! Even the tree saw it.'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0.2, jowl: 0.5, rest: 'warm', eyes: 'crescent', eyeSize: 0.95, brows: 'thick', browSize: 1.05, browY: 0.2, nose: 'straight', noseSize: 0.55, mouth: 'wide', lashes: 0.3, blush: 0.42, creases: 0.55, brow: '#c4bcc2', beard: { style: 'short', color: '#e0dade', amount: 0.55 } }, // prettier-ignore
      hair: { style: 'crew', color: '#d2cad0', color2: '#ffffff' },
      body: { skin: SKIN.warm, height: 1.78, weight: 0.5, shoulders: 1.1, age: 67 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#f4ead6', stripe: '#fff8ea', brim: '#dfcfb2' } },
        top: { id: 'short', colors: { main: '#1f8f8a', trim: '#fff4dd' }, print: 'none' },
        bottom: { id: 'slacks', colors: { main: '#c9a878' } },
        shoes: shoe('#6d4a3a'),
        extra: [],
      },
    },
  },
];
/** rebuilds old wooden boats and rows each of them once round the harbour before she lets it go. Her sardine blocks everybody's way */
export const HERO = {
  id: 'marseille-hero',
  name: 'Salomé',
  hand: 'right',
  moves: 'dancer',
  spot: 'hero',
  rival: { cord: 'zip', skill: 0.62, style: 'circler', shout: 'p02', ripper: rip('marseille-hero', 'Bouchon', 'sardine wing buoy paddle', ['#2467c9', '#dfe8f2', '#ffc53a'], 'scales', 'boat', 90), says: { hi: ['She blocked the whole harbour. Now you.', 'Oars down. Let us see it!'], won: ['Nobody gets past her!'], lost: ['The harbour is open again!'] } }, // prettier-ignore
  look: {
    face: { shape: 'oval', cheeks: 0.4, rest: 'grin', eyes: 'tall', eyeSize: 1, brows: 'straight', browSize: 0.95, nose: 'button', noseSize: 0.35, mouth: 'wide', lashes: 0.9, blush: 0.55, freckles: 1, brow: '#5a3426' }, // prettier-ignore
    hair: { style: 'braid', color: '#a8562f', color2: '#e08a4a', tie: '#35a0d6' },
    body: { skin: SKIN.light, height: 1.73, weight: 0.1, shoulders: 0.9, age: 26 },
    wear: {
      hat: { id: 'capback', colors: { main: '#ffc53a', brim: '#e8a828', logo: '#ffc53a', button: '#e8452c', seam: '#e8a828' } }, // prettier-ignore
      top: { id: 'breton', colors: { main: '#fff6e8', stripe: '#e8452c', trim: '#fff6e8' } },
      bottom: { id: 'worker', colors: { main: '#2b5f9c', seam: '#1f4678' } },
      shoes: { id: 'boot', colors: { main: '#ffc53a', sole: '#fff1d6' } },
      extra: [],
    },
  },
};
/** twenty-eight, the sixth Roubaud at this stall. The best fish of the morning, the loudest laugh of the port, an admiral's coat she won at cards,
 *  and a gull that never pays */
export const RIPLORD = {
  id: 'marseille-riplord',
  name: 'Magali Roubaud',
  hand: 'right',
  moves: 'loose',
  spot: 'magali',
  at: [
    ['magali', 'keep', 120],
    ['magali', 'tidy', 40],
    ['magali', 'keep', 90],
    ['magali', 'wave', 6],
  ],
  early: [
    'Ha! Beat the harbour first, then come hungry.',
    'Not yet, my dear. Mistral is still on ice.',
    'That gull? The Mayor. Never pays, always comes.',
  ],
  ready: 'Fish is sold. All hands on deck!',
  beaten: 'Ha! You swept my stall clean!',
  card: { line: 'The loudest laugh of the port' },
  rival: {
    cord: 'crank',
    skill: 0.79,
    style: 'rascasse',
    shout: 'p09',
    ripper: rip('marseille-riplord', 'Mistral', 'rascasse boss_marseille brick boule', ['#ee3f2c', '#ffb08a', '#24306b'], 'scales', 'crest_marseille', 90), // prettier-ignore
    says: { hi: ['Mistral blows. Hold on!', 'Come closer, she does not bite. Much.'], won: ['Ha! That was the wind.', 'Her spines tell you when.'], lost: ['Ha! Listen to that, my whole stall claps!'] }, // prettier-ignore
  },
  look: {
    face: { shape: 'soft', cheeks: 0.75, chub: 0.2, rest: 'grin', eyes: 'round', eyeSize: 1.08, brows: 'corner', browSize: 1.15, browY: 0.2, nose: 'straight', noseSize: 0.55, mouth: 'wide', mouthW: 1.15, lashes: 1, blush: 0.75, freckles: 0.8, brow: '#a3202a' }, // prettier-ignore
    hair: { style: 'pixie', color: '#c71c2b', color2: '#ff7a35' },
    body: { skin: '#f6c7a2', height: 1.76, weight: 0.85, shoulders: 1.0, age: 28 },
    wear: {
      hat: null,
      top: { id: 'wind', fabric: 'port', colors: { main: '#ffc31f', band: '#ffc31f', rib: '#f0a512', zip: '#16265e', lapel: '#ffd659', tee: '#fff8ea', collar: '#fff8ea', button: '#16265e', lining: '#16265e' } },
      bottom: { id: 'track', colors: { main: '#16265e', stripe: '#fff3dc', seam: '#24388a' } },
      shoes: { id: 'boot', colors: { main: '#e3242b', toe: '#e3242b', sole: '#fff3dc', line: '#ffbf2b', tab: '#ffbf2b', lace: '#fff3dc' } },
      extra: [],
    },
  },
  wears: admiral,
};
/** who else is about: they talk, and cheer */
export const OTHERS = [
  {
    // two hundred and eighty metres, there and back, forty times a day. He has never been anywhere else and has met everybody
    id: 'marseille-louis',
    name: 'Louis',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'soft', cheeks: 0.7, chub: 0.5, jowl: 0.6, rest: 'warm', eyes: 'crescent', eyeSize: 0.95, brows: 'soft', browSize: 1, nose: 'broad', noseSize: 0.65, mouth: 'plain', lashes: 0.2, blush: 0.7, creases: 0.5, brow: '#b9b0b8', stache: { color: '#ece4e0' } }, // prettier-ignore
      hair: { style: 'crew', color: '#c4bcc4', color2: '#ffffff' },
      body: { skin: SKIN.light, height: 1.72, weight: 1.4, shoulders: 0.7, age: 60 },
      wear: {
        hat: { id: 'cap', colors: { main: '#24306b', brim: '#1a2350', logo: '#24306b', wave: '#24306b', button: '#ffc53a', seam: '#1a2350' } }, // prettier-ignore
        top: { id: 'polo', colors: { main: '#fff6e8', collar: '#2467c9', placket: '#e8ddc8', cuff: '#2467c9', button: '#2467c9', sheen: '#ffffff' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#2f4a8f' } },
        shoes: shoe('#4a3a44'),
        extra: [],
      },
    },
  },
  {
    // out at two in the night, back at seven. Mends his nets where he sells, so that people ask
    id: 'marseille-tuan',
    name: 'Tuan',
    hand: 'left',
    moves: 'careful',
    look: {
      face: { shape: 'long', cheeks: 0.2, rest: 'easy', eyes: 'almond', eyeSize: 0.96, brows: 'straight', browSize: 0.95, nose: 'button', noseSize: 0.5, mouth: 'plain', lashes: 0.4, blush: 0.42, creases: 0.25, brow: '#2a2026' }, // prettier-ignore
      hair: { style: 'chop', color: '#2a2230', color2: '#5a4e60' },
      body: { skin: SKIN.sand, height: 1.71, weight: 0, shoulders: 0.7, age: 47 },
      wear: {
        hat: null,
        top: { id: 'rollneck', colors: { main: '#e8452c', trim: '#c9341e' } },
        bottom: { id: 'worker', colors: { main: '#1f8f8a', seam: '#176f6a' } },
        shoes: { id: 'boot', colors: { main: '#ffffff', sole: '#dfe8f2' } },
        extra: [],
      },
    },
  },
  {
    // seven, holds the net for Nino. It is a large net
    id: 'marseille-yasmine',
    name: 'Yasmine',
    hand: 'right',
    moves: 'eager',
    rival: { cord: 'string', skill: 0.14, style: 'dancer', shout: 'p07', ripper: rip('marseille-yasmine', 'Bisou', 'axolotl petal washer flat', ['#e8628a', '#ffc53a', '#fff4dd'], 'hearts', 'heart'), says: { hi: ['Me first! Nino, look!'], won: ['Nino! Did you see?'], lost: ['One more. Please?'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 1, chub: 0.4, long: -0.04, rest: 'smile', eyes: 'round', eyeSize: 1.02, gap: 1.05, brows: 'soft', browSize: 0.85, nose: 'child', mouth: 'wide', lashes: 0.9, blush: 0.55, brow: '#241a20' }, // prettier-ignore
      hair: { style: 'chop', color: '#2a1c22', color2: '#54404a' },
      body: { skin: SKIN.warm, height: 1.2, weight: 0.1, shoulders: -0.3, age: 7, limbs: { leg: 0.93, arm: 0.95, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'short', colors: { main: '#ffc53a', trim: '#e8452c' }, print: 'none' },
        bottom: { id: 'dotted', colors: { main: '#2467c9', dot: '#fff4dd' } },
        shoes: shoe('#e8628a'),
        extra: [],
      },
    },
    wears: ({ head }) => puffs(head, '#2a1c22', '#e8452c'),
  },
  {
    // sells flowers under the big parasol and gives the bent ones to children
    id: 'marseille-giulia',
    name: 'Giulia',
    hand: 'right',
    moves: 'flowing',
    look: {
      face: { shape: 'oval', cheeks: 0.4, jowl: 0.3, rest: 'kind', eyes: 'gentle', eyeSize: 0.98, brows: 'thin', browSize: 0.9, browY: 0.25, nose: 'long', noseSize: 0.45, mouth: 'small', lashes: 0.8, blush: 0.6, creases: 0.4, brow: '#a89aa4', glasses: { shape: 'round', color: '#1f8f8a' } }, // prettier-ignore
      hair: { style: 'bob', color: '#d8ccd4', color2: '#ffffff' },
      body: { skin: SKIN.sand, height: 1.62, weight: 0.2, shoulders: -0.1, age: 64 },
      wear: {
        hat: null,
        top: { id: 'cardigan', colors: { main: '#e8628a', blouse: '#fff4dd', trim: '#1f8f8a' } },
        bottom: { id: 'longskirt', colors: { main: '#3a6f5a' } },
        shoes: shoe('#ffc53a'),
        extra: ['stocking'],
      },
    },
  },
  {
    // carries letters up all the stairs of the old quarter, and boules in the same bag
    id: 'marseille-malik',
    name: 'Malik',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'long', jaw: 0.2, rest: 'grin', eyes: 'natural', eyeSize: 0.98, brows: 'soft', browSize: 1, nose: 'straight', noseSize: 0.4, mouth: 'wide', lashes: 0.5, blush: 0.4, brow: '#1f171c', beard: { style: 'short', color: '#241a20', amount: 0.4 } }, // prettier-ignore
      hair: { style: 'stubble', color: '#2a2026', color2: '#4d424a' },
      body: { skin: SKIN.dark, height: 1.83, weight: 0, shoulders: 0.7, age: 31 },
      wear: {
        hat: null,
        top: { id: 'polo', colors: { main: '#ffc53a', collar: '#24306b', placket: '#e8a828', cuff: '#24306b', button: '#24306b', sheen: '#ffd76a' } }, // prettier-ignore
        bottom: { id: 'crop', colors: { main: '#24306b', pocket: '#2f3f86', seam: '#1a2350' } },
        shoes: { id: 'runner' },
        extra: ['sling'],
      },
    },
  },
  {
    // watches the boats drift past from the upper fort terrace, sketching the masts
    id: 'marseille-claire',
    name: 'Claire',
    hand: 'right',
    moves: 'calm',
    look: {
      face: { shape: 'oval', cheeks: 0.4, rest: 'kind', eyes: 'gentle', eyeSize: 0.96, brows: 'soft', browSize: 0.9, nose: 'button', noseSize: 0.4, mouth: 'small', lashes: 0.6, blush: 0.5, brow: '#4a3228' }, // prettier-ignore
      hair: { style: 'bob', color: '#5a3a2c', color2: '#8a624a' },
      body: { skin: SKIN.light, height: 1.66, weight: 0.1, shoulders: 0.1, age: 38 },
      wear: {
        hat: null,
        top: { id: 'cardigan', colors: { main: '#3f6fb8', blouse: '#fff6e8', trim: '#ffc53a' } },
        bottom: { id: 'slacks', colors: { main: '#d8c2a0' } },
        shoes: shoe('#4a3a44'),
        extra: [],
      },
    },
  },
];
export const FOLK = withMore({
  spot: 'main',
  bowl: true,
  cast: [],
  people: [...LOCALS, ...OTHERS],
  riplord: RIPLORD,
  rounds: {
    'marseille-1': [
      ['kid', 'watch', 100],
      ['fish-queue', 'peer', 20, { run: 1 }],
      ['kid', 'practise', 60],
    ],
    'marseille-2': [
      ['baker', 'keep', 120],
      ['baker', 'tidy', 40],
      ['lane', 'stretch', 16],
    ],
    'marseille-3': [
      ['chandler', 'keep', 120],
      ['chandler', 'tidy', 50],
      ['ship-look', 'peer', 24],
    ],
    'marseille-4': [
      ['painter', 'draw', 130],
      ['painter', 'peer', 20],
    ],
    'marseille-5': [
      ['boules-1', 'peer', 60],
      ['boules-1', 'practise', 60],
      ['square-a', 'eatsit', 40],
    ],
    'marseille-louis': [
      ['ferry', 'keep', 70],
      ['ferry', 'wave', 6],
      ['quay-a', 'sit', 60],
    ],
    'marseille-tuan': [
      ['fisher', 'mend', 150],
      ['fisher', 'keep', 50],
    ],
    'marseille-yasmine': [
      ['watch-1', 'cheer', 50],
      ['flowers-look', 'peer', 24, { run: 1 }],
      ['papers-look', 'peer', 20, { run: 1 }],
    ],
    'marseille-giulia': [
      ['flowers', 'keep', 110],
      ['flowers', 'water', 40],
    ],
    'marseille-malik': [
      ['boules-2', 'practise', 60],
      ['fountain', 'idle', 20],
      ['lane', 'idle', 20],
      ['bench-1b', 'sit', 60],
    ],
    'marseille-claire': [
      ['terrace', 'peer', 110],
      ['terrace', 'idle', 50],
    ],
  },
  chats: [
    ['marseille-5', 'marseille-malik', 'boules-look', 40],
    ['marseille-louis', 'marseille-3', 'town-hall', 34],
  ],
  duelists: ['marseille-1', 'marseille-yasmine', 'marseille-4', 'marseille-malik'],
  every: 2, // half the time the bowl is free for you
  tight: true, // stalls, nets and tables: they go round them
  kids: ['marseille-1', 'marseille-yasmine'],
  pace: {
    'marseille-1': [1.15, 2.5],
    'marseille-5': [0.8, 1.2],
    'marseille-louis': [0.8, 1.3],
    'marseille-giulia': [0.8, 1.2],
    'marseille-yasmine': [1.05, 2.4],
  },
  skip: ['south-2'],
  words: {
    'marseille-1': [['I caught a shoe once.'], ['Shh. They can hear you.']],
    'marseille-2': [['Hot navettes! Like little boats.'], ['One for the way.']],
    'marseille-3': [['Rope, paint, good advice.'], ['The bell? Polished every day.']],
    'marseille-4': [['Look, now it is green.'], ['The church is the hard part.']],
    'marseille-5': [['The tree sings when it is hot.'], ['Closest to the little one wins.']],
    'marseille-louis': [['Hop on. It is going anyway.'], ['There and back. Forty times.']],
    'marseille-tuan': [['Every hole is a story.'], ['Five floats came loose last night.']],
    'marseille-yasmine': [['The sardine was THIS big!'], ['I hold the net.']],
    'marseille-giulia': [['Mimosa for the kitchen table?'], ['The bent ones are for you.']],
    'marseille-malik': [['Stairs again. My legs know.'], ['A letter for the gull?']],
    'marseille-claire': [['Best view of the whole port up here.'], ['Count the sails with me.']],
  },
}, more(SKIN));
