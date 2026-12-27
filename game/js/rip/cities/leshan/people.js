// Who lives and works under the great Buddha. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   carries tiles up the Nine Turns: comes to the bowl when three of them are beaten
//   RIPLORD  Shen Wei, a novice monk who serves tea              FOLK   how they spend the morning, with six more who live here or came to look
// Whoever prays has no battle. Spoken to they hold the incense still, and answer.
import { withMore } from '../kit/soul.js';
import { more } from './more.js';
const SKIN = { light: '#f6d6b4', sand: '#efc49c', warm: '#dfab80', tan: '#cd9468', brown: '#b97f56' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
  /** a Lil Ripper: id, name, 'core crown weight tip', colours, pattern, sticker */
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return { id: 'folk-' + id, name, core, crown, weight, tip, paint: { a, b, c, pattern, sticker }, bond, wins: 0, losses: 0 }; // prettier-ignore
  };
export const LOCALS = [
  {
    // eight. Knows every frog between the bridge and the pier by its voice
    id: 'leshan-1',
    name: 'Doudou',
    hand: 'right',
    moves: 'eager',
    spot: 'practise-corner',
    rival: { cord: 'string', skill: 0.25, style: 'rusher', shout: 'p07', ripper: rip('leshan-1', 'Guagua', 'frog petal feather marble', ['#6fb04a', '#ffd56b', '#e8447a'], 'dots', 'star'), says: { hi: ['My frog jumps first!', 'Quick, before the noodles!'], won: ['Gua gua! That is frog for ha!'], lost: ['Again! He was still wet.'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.8, chub: 0.3, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.06, brows: 'soft', browSize: 0.85, nose: 'child', mouth: 'wide', lashes: 0.6, blush: 0.7, brow: '#2a1f26' }, // prettier-ignore
      hair: { style: 'bob', color: '#2a2028', color2: '#574450' },
      body: { skin: SKIN.light, height: 1.27, weight: 0.0, shoulders: -0.2, age: 8, limbs: { leg: 0.96, arm: 0.96, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'jersey', colors: { main: '#ffcf4a', cuff: '#3f9a6a', trim: '#3f9a6a' }, print: 'none' },
        bottom: { id: 'crop', colors: { main: '#3f6aa3', pocket: '#4d7ab5', seam: '#325687' } },
        shoes: shoe('#e8447a'),
        extra: [],
      },
    },
  },
  {
    // cold chicken on sticks in red oil. The oil is his grandmother's, how it is made he tells nobody
    id: 'leshan-2',
    name: 'Luo Bin',
    hand: 'right',
    moves: 'loose',
    spot: 'chicken',
    rival: { cord: 'zip', skill: 0.31, style: 'charger', shout: 'p05', ripper: rip('leshan-2', 'Red Oil', 'chili thorn washer cone', ['#e2432f', '#ffc53a', '#3f8a4a'], 'swirl', 'bolt'), says: { hi: ['One stick, one round?', 'Mild? We have no mild.'], won: ['Too hot for you!'], lost: ['Ha! Have a stick, on me.'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.7, chub: 0.6, jaw: 0.1, rest: 'grin', eyes: 'crescent', eyeSize: 0.98, brows: 'thick', browSize: 1.05, browY: 0.1, nose: 'broad', noseSize: 0.4, mouth: 'wide', lashes: 0.2, blush: 0.7, brow: '#2a1f22' }, // prettier-ignore
      hair: { style: 'crew', color: '#2a2024', color2: '#5a464c' },
      body: { skin: SKIN.warm, height: 1.72, weight: 1.2, shoulders: 0.6, age: 38 },
      wear: {
        hat: { id: 'kerchief', colors: { main: '#c9302a', dot: '#ffd56b' } },
        top: { id: 'checkshirt', colors: { main: '#e07a3a', pale: '#f2b27a', cream: '#fff1d6', apron: '#3a4a7a', trim: '#c0602a' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#4a4258' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  {
    // thirty years on this river. When there is mist he hears where the bank is
    id: 'leshan-3',
    name: 'Chen Hai',
    hand: 'left',
    moves: 'steady',
    spot: 'boat-work',
    rival: { cord: 'string', skill: 0.38, style: 'waiter', shout: 'p06', ripper: rip('leshan-3', 'Third Boat', 'pelican ring buoy flat', ['#3f7f9a', '#fff1d6', '#e2a04a'], 'halves', 'eye', 20), says: { hi: ['Mist is good. It is quiet.', 'Wait for the current.'], won: ['The river helped me.'], lost: ['Well rowed!'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.1, jaw: 0.1, rest: 'warm', eyes: 'gentle', eyeSize: 0.92, brows: 'thick', browSize: 0.95, browY: 0.15, nose: 'broad', noseSize: 0.5, mouth: 'plain', lashes: 0.2, blush: 0.5, creases: 0.5, brow: '#4a3f46', beard: { style: 'stubble', color: '#6a5c64', amount: 0.3 } }, // prettier-ignore
      hair: { style: 'comb', color: '#4a4048', color2: '#a39aa2' },
      body: { skin: SKIN.brown, height: 1.69, weight: 0.3, shoulders: 0.7, age: 57 },
      wear: {
        hat: null,
        top: { id: 'chore', colors: { main: '#2f5f86', trim: '#244b6c', button: '#ffe6b0' } },
        bottom: { id: 'worker', colors: { main: '#6a5648', patch: '#7d6757', seam: '#53423a', cord: '#d9d2c4' } },
        shoes: { id: 'boot', colors: { main: '#3f6a5a', sole: '#fff1d6' } },
        extra: [],
      },
    },
  },
  {
    // looks after the stone: counts cracks, measures how damp it is, and takes the same forty pictures every week
    id: 'leshan-4',
    name: 'Zhou Qing',
    hand: 'right',
    moves: 'careful',
    spot: 'stone-a',
    rival: { cord: 'crank', skill: 0.44, style: 'mirror', shout: 'p10', ripper: rip('leshan-4', 'Little Moss', 'snail lotus halo flat', ['#6a9a58', '#e8c795', '#a8584c'], 'stripes', 'heart', 30), says: { hi: ['Slowly. Stone has time.', 'Forty pictures, then a round?'], won: ['Patience, twelve hundred years of it.'], lost: ['I will note that down!'] } }, // prettier-ignore
    look: {
      face: { shape: 'oval', cheeks: 0.3, rest: 'smile', eyes: 'almond', eyeSize: 1, brows: 'soft', browSize: 0.9, nose: 'soft', noseSize: 0.3, mouth: 'full', lashes: 0.7, blush: 0.6, brow: '#30242a', glasses: { shape: 'round', color: '#a8455a' } }, // prettier-ignore
      hair: { style: 'bun', color: '#2e232a', color2: '#5f4a54', tie: '#6fb08a' },
      body: { skin: SKIN.light, height: 1.65, weight: 0.0, shoulders: 0.0, age: 29 },
      wear: {
        hat: null,
        top: { id: 'wind', colors: { main: '#3f9a86', band: '#ffd56b', rib: '#2f7a6a', zip: '#fff1d6', lapel: '#ffd56b', tee: '#fff1d6', collar: '#2f7a6a' } }, // prettier-ignore
        bottom: { id: 'taper', colors: { main: '#6a5a4a', seam: '#54463a' } },
        shoes: { id: 'runner' },
        extra: [{ id: 'backpack', colors: { main: '#d9952c', pocket: '#eab04a', strap: '#8f5a2c' } }],
      },
    },
  },
  {
    // taught sums at the village school. Has been winning the same game of xiangqi since Tuesday
    id: 'leshan-5',
    name: 'Lao Wen',
    hand: 'right',
    moves: 'careful',
    spot: 'xiangqi-1',
    rival: { cord: 'string', skill: 0.5, style: 'waiter', shout: 'p09', ripper: rip('leshan-5', 'Cannon', 'tortoise anchor cog rubber', ['#8a4a3c', '#ffd56b', '#2f6f7a'], 'rays', 'crown', 40), says: { hi: ['Think first. Then pull.', 'Your move, young friend.'], won: ['That was checkmate.'], lost: ['I did not see that. Good!'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0, jowl: 0.4, rest: 'kind', eyes: 'gentle', eyeSize: 0.94, brows: 'thick', browSize: 1.0, browY: 0.2, nose: 'straight', noseSize: 0.4, mouth: 'small', lashes: 0.2, blush: 0.5, creases: 0.55, brow: '#cfc7ca', glasses: { shape: 'square', color: '#6a4a3a' } }, // prettier-ignore
      hair: { style: 'comb', color: '#cfc7ca', color2: '#ffffff' },
      body: { skin: SKIN.sand, height: 1.68, weight: -0.4, shoulders: 0, age: 72 },
      wear: {
        hat: null,
        top: { id: 'cardigan', colors: { main: '#5f7f9a', blouse: '#fff1dc', trim: '#48657d' } },
        bottom: { id: 'slacks', colors: { main: '#5a4f4a' } },
        shoes: shoe('#4a3a44'),
        extra: [],
      },
    },
  },
];
/** carries tiles for the temple roof up the Nine Turns, forty at a time, and runs down again */
export const HERO = {
  id: 'leshan-hero',
  name: 'Yang Ke',
  hand: 'left',
  moves: 'dancer',
  spot: 'hero',
  rival: { cord: 'chain', skill: 0.57, style: 'charger', shout: 'p02', ripper: rip('leshan-hero', 'Tuanzi', 'panda lotus teacup flat', ['#fff6ea', '#2b2833', '#7fb84a'], 'halves', 'heart', 90), says: { hi: ['Two hundred steps, now you.', 'Tuanzi has had his bamboo!'], won: ['Up and down, all day long!'], lost: ['You have strong legs, too.'] } }, // prettier-ignore
  look: {
    face: { shape: 'heart', cheeks: 0.2, rest: 'grin', eyes: 'tall', eyeSize: 1, brows: 'thick', browSize: 0.9, nose: 'soft', noseSize: 0.35, mouth: 'wide', lashes: 0.6, blush: 0.6, brow: '#261c22' }, // prettier-ignore
    hair: { style: 'braid', color: '#261c24', color2: '#54404c', tie: '#e2432f' },
    body: { skin: SKIN.warm, height: 1.71, weight: 0.3, shoulders: 0.5, age: 24 },
    wear: {
      hat: null,
      top: { id: 'pushed', colors: { main: '#e2553a', trim: '#fff1d6' } },
      bottom: { id: 'track', colors: { main: '#2f3a5f', stripe: '#ffcf4a', seam: '#2f3a5f' } },
      shoes: { id: 'runner' },
      extra: [],
    },
  },
};
/** A novice Buddhist monk who practises the long pour after morning prayers. */
export const RIPLORD = {
  id: 'leshan-riplord',
  name: 'Shen Wei',
  hand: 'right',
  moves: 'flowing',
  spot: 'tea-pour',
  at: [
    ['tea-pour', 'longpour', 150],
    ['tea-pour', 'keep', 24],
  ],
  early: ['I serve tea after morning prayers. Have some.', 'There is no hurry. The water has to boil.', 'Brocade is asleep. Come when you know us all.'],
  ready: 'Tea first or battle first? Kidding. Both!',
  beaten: 'You got me! And I almost spilled a drop.',
  card: { line: 'Novice monk, steady hand' },
  rival: {
    cord: 'string',
    skill: 0.74,
    style: 'pheasant',
    shout: 'p10',
    ripper: rip('leshan-riplord', 'Brocade', 'pheasant boss_leshan halo rubber', ['#f2b32c', '#d8402e', '#2f6f8a'], 'scales', 'crest_leshan', 90), // prettier-ignore
    says: {
      hi: ['The pot is warm. Now, please, you.'],
      won: ['From the side, then straight on. He always does. Once more?'],
      lost: ['He is proud, so do not wait at the rim. You did not!'],
    },
  },
  look: {
    face: { shape: 'long', cheeks: 0.25, jaw: 0.16, rest: 'grin', eyes: 'almond', eyeSize: 1.04, brows: 'thick', browSize: 0.93, browY: 0.3, nose: 'straight', noseSize: 0.4, mouth: 'wide', blush: 0.42, brow: '#1f2234' }, // prettier-ignore
    hair: { style: 'none', color: '#142137' },
    body: { skin: SKIN.sand, height: 1.62, weight: -0.35, shoulders: 0.2, age: 16 },
    wear: {
      hat: null,
      top: { id: 'jumper', fabric: 'novice', colors: { main: '#f59a24' } },
      bottom: { id: 'longskirt', colors: { main: '#f59a24' } },
      shoes: { id: 'ankleshoe', colors: { main: '#342737', sole: '#fff1d6' } },
      extra: [{ id: 'stocking', colors: { stocking: '#fff1d6' } }],
    },
  },
  wears: ({ chest }) => {
    // Wooden prayer beads running down the front of the robe.
    for (let i = -8; i <= 8; i++) {
      const a = (i * Math.PI) / 16;
      chest.ball(i ? 0.019 : 0.024, i ? '#502521' : '#813320',
        [0.098 * Math.sin(a), 0.163 - 0.204 * Math.cos(a), 0.041 + 0.102 * Math.cos(a)], { n: 9 });
    }
    chest.cyl(0.017, 0.006, 0.055, '#9c2020', [0, -0.088, 0.142], { n: 9 });
  },
};
/** who else is about: they talk, and cheer */
export const OTHERS = [
  {
    // sweeps the court of the temple. In autumn that takes all day, and nobody minds
    id: 'leshan-fang',
    name: 'Auntie Fang',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'round', cheeks: 0.6, chub: 0.3, jowl: 0.5, rest: 'kind', eyes: 'crescent', eyeSize: 0.95, brows: 'thin', browSize: 0.85, browY: 0.2, nose: 'button', noseSize: 0.6, mouth: 'small', lashes: 0.4, blush: 0.65, creases: 0.45, brow: '#9a8f96' }, // prettier-ignore
      hair: { style: 'chop', color: '#a59aa2', color2: '#e4dcde' },
      body: { skin: SKIN.warm, height: 1.54, weight: 0.6, shoulders: 0, age: 66, head: 1.03 },
      wear: {
        hat: null,
        top: { id: 'buttoned', colors: { main: '#8a6fb0', button: '#fff1d6', trim: '#6f5694' } },
        bottom: { id: 'slacks', colors: { main: '#4a4a62' } },
        shoes: shoe('#5a3a4a'),
        extra: ['stocking'],
      },
    },
  },
  {
    // brings the thrush along every morning, so that it can talk to the others
    id: 'leshan-deng',
    name: 'Grandpa Deng',
    hand: 'left',
    moves: 'careful',
    look: {
      face: { shape: 'soft', cheeks: 0.3, chub: 0.3, jowl: 0.7, ears: 1.15, rest: 'warm', eyes: 'crescent', eyeSize: 0.92, brows: 'thick', browSize: 1.1, browY: 0.2, nose: 'broad', noseSize: 0.5, mouth: 'wide', lashes: 0.2, blush: 0.6, creases: 0.6, brow: '#ece6e2', stache: { color: '#ece6e2' } }, // prettier-ignore
      hair: { style: 'none', color: '#ece6e2', color2: '#ffffff' },
      body: { skin: SKIN.tan, height: 1.64, weight: 0.4, shoulders: 0, age: 79 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#6a7a6a', stripe: '#7d8d7c', brim: '#52604f' } },
        top: { id: 'chore', colors: { main: '#b9a27a', trim: '#9a845f', button: '#5a4236' } },
        bottom: { id: 'cords', colors: { main: '#5a4a4a' } },
        shoes: shoe('#3a3040'),
        extra: [],
      },
    },
  },
  {
    // cleans what the night has brought into the nets, faster than you can look
    id: 'leshan-mali',
    name: 'Ma Li',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'square', cheeks: 0.6, chub: 0.2, rest: 'grin', eyes: 'natural', eyeSize: 0.96, brows: 'straight', browSize: 0.95, browY: 0.1, nose: 'broad', noseSize: 0.35, mouth: 'wide', lashes: 0.4, blush: 0.65, creases: 0.25, brow: '#2f242a' }, // prettier-ignore
      hair: { style: 'braid', color: '#2f242b', color2: '#5f4a52', tie: '#ffcf4a' },
      body: { skin: SKIN.brown, height: 1.6, weight: 0.8, shoulders: 0.5, age: 45 },
      wear: {
        hat: { id: 'kerchief', colors: { main: '#e8708a', dot: '#fff1d6' } },
        top: { id: 'blouse', colors: { main: '#ffb04a', dot: '#fff1d6', apron: '#2f6f8a', pin: '#ffd56b', trim: '#ffb04a' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#3f4a6a' } },
        shoes: { id: 'boot', colors: { main: '#e8708a', sole: '#fff1d6' } },
        extra: [],
      },
    },
  },
  {
    // studies in the city, is home for a week, and draws water. Only water. It never holds still
    id: 'leshan-yue',
    name: 'Lin Yue',
    hand: 'left',
    moves: 'flowing',
    look: {
      face: { shape: 'oval', cheeks: 0.1, rest: 'easy', eyes: 'bean', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'straight', noseSize: 0.2, mouth: 'plain', lashes: 0.6, blush: 0.55, brow: '#2a2028' }, // prettier-ignore
      hair: { style: 'gust', color: '#2a2230', color2: '#5a4c64' },
      body: { skin: SKIN.light, height: 1.77, weight: -0.4, shoulders: 0, age: 20 },
      wear: {
        hat: null,
        top: { id: 'rollneck', colors: { main: '#fff1d6', trim: '#e2cfa8' } },
        bottom: { id: 'jeans', colors: { main: '#5f86b5' } },
        shoes: { id: 'runner' },
        extra: [],
      },
    },
  },
  {
    // comes up every first day of the month, lights three sticks, and says nothing about it
    id: 'leshan-xu',
    name: 'Mrs Xu',
    hand: 'right',
    moves: 'careful',
    look: {
      face: { shape: 'long', cheeks: 0.1, rest: 'smile', eyes: 'almond', eyeSize: 0.95, brows: 'thin', browSize: 0.85, nose: 'long', noseSize: 0.3, mouth: 'small', lashes: 0.6, blush: 0.5, creases: 0.25, brow: '#4a3a42' }, // prettier-ignore
      hair: { style: 'lob', color: '#3a2c34', color2: '#75606a' },
      body: { skin: SKIN.sand, height: 1.62, weight: 0.1, shoulders: -0.1, age: 51 },
      wear: {
        hat: null,
        top: { id: 'rollneck', colors: { main: '#a8455a', trim: '#8a3448' } },
        bottom: { id: 'longskirt', colors: { main: '#4f5f7f' } },
        shoes: shoe('#fff1d6'),
        extra: [],
      },
    },
  },
  {
    // came for one day, and has been looking up since nine o'clock
    id: 'leshan-hanna',
    name: 'Hanna',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'round', cheeks: 0.5, rest: 'warm', eyes: 'round', eyeSize: 0.98, brows: 'soft', browSize: 0.9, nose: 'button', noseSize: 0.5, mouth: 'wide', lashes: 0.6, blush: 0.75, freckles: 1, brow: '#a8683a' }, // prettier-ignore
      hair: { style: 'chop', color: '#d08a4a', color2: '#f2b878' },
      body: { skin: '#f8dcc4', height: 1.74, weight: 0.4, shoulders: 0.1, age: 34 },
      wear: {
        hat: null,
        top: { id: 'breton', colors: { main: '#fff1d6', stripe: '#e2553a', trim: '#fff1d6' } },
        bottom: { id: 'crop', colors: { main: '#5f7f5a', pocket: '#6f9069', seam: '#4d6a49' } },
        shoes: { id: 'runner' },
        extra: [{ id: 'backpack', colors: { main: '#3f6aa3', pocket: '#4d7ab5', strap: '#2b4a78' } }],
      },
    },
  },
];
export const FOLK = withMore({
  spot: 'main',
  bowl: true,
  cast: [],
  people: [...LOCALS, ...OTHERS],
  rounds: {
    'leshan-1': [
      ['practise-corner', 'practise', 80],
      ['stand-look', 'peer', 24, { run: 1 }],
      ['watch-4', 'cheer', 40, { run: 1 }],
    ],
    'leshan-2': [
      ['chicken', 'cook', 90],
      ['chicken', 'tidy', 40],
      ['chicken-table', 'idle', 20],
    ],
    'leshan-3': [
      ['boat-work', 'knot', 80],
      ['boat-bench', 'sit', 50],
      ['boat-look', 'idle', 30],
    ],
    'leshan-4': [
      ['stone-a', 'photo', 70],
      ['stone-a', 'book', 40],
      ['stone-b', 'photo', 50],
    ],
    'leshan-5': [
      ['xiangqi-1', 'sit', 140],
      ['head-look', 'stretch', 24],
    ],
    'leshan-fang': [
      ['sweep-1', 'sweep', 80],
      ['sweep-2', 'sweep', 70],
      ['ginkgo', 'sit', 50],
    ],
    'leshan-deng': [
      ['tea-5', 'calm', 150],
      ['tea-5', 'doze', 40],
      ['court-3', 'sit', 60],
    ],
    'leshan-mali': [
      ['fish', 'scale', 100],
      ['nets', 'tidy', 50],
      ['watch-5', 'watch', 30],
    ],
    'leshan-yue': [
      ['gallery-draw', 'draw', 100],
      ['bridge-bench', 'draw', 80],
      ['court-1', 'draw', 60],
    ],
    'leshan-xu': [
      ['incense-feet', 'incense', 60],
      ['look-2', 'calm', 70],
    ],
    'leshan-hanna': [
      ['look-up', 'photo', 60],
      ['look-1', 'calm', 90],
      ['look-up', 'idle', 30],
    ],
  },
  chats: [['leshan-mali', 'leshan-3', 'boat-look', 34]],
  duelists: ['leshan-1', 'leshan-2', 'leshan-3', 'leshan-mali'],
  every: 2, // half the time the bowl is free for you
  tight: true, // tables, baskets and nets: they go round them
  kids: ['leshan-1'],
  pace: {
    'leshan-1': [1.15, 2.5],
    'leshan-5': [0.75, 1.1],
    'leshan-fang': [0.8, 1.2],
    'leshan-deng': [0.65, 0.95],
  },
  words: {
    'leshan-1': [['That one is Old Croak.'], ['Do you hear him? Under the boat!']],
    'leshan-2': [['Chicken on sticks, red oil!'], ['Two? Better take six.']],
    'leshan-3': [['Round the rock. Then look up.'], ['When the mist lifts, we go.']],
    'leshan-4': [['Moss is damp. Damp is work.'], ['The hair has 1021 curls. I counted.']],
    'leshan-5': [['He has been thinking since Tuesday.'], ['The horse never goes straight.']],
    'leshan-fang': [['Gold on the ground every morning.'], ['Mind the pond. Wait, and look.']],
    'leshan-deng': [['She sings best before nine.'], ['Lid off: more water, please.']],
    'leshan-mali': [['Carp today. And one shoe.'], ['Green stones? Look in the shallows.']],
    'leshan-yue': [['Water. Page forty.'], ['There, now it has moved again.']],
    'leshan-xu': [['Quiet up here, is it not?']],
    'leshan-hanna': [['I have been looking up for an hour.'], ['So big, and so calm.']],
  },
  riplord: RIPLORD,
}, more(SKIN));
