import { BOSS_PAINT } from '../../model/boss-coats.js';
const skin = ['#c9885a', '#f0ba88', '#995d47', '#f6cfac', '#d99969'];
const make = (id, name, spot, height, age, hair, colour, shirt, trim, skinId, extra = []) => ({
  id: 'cincinnati-' + id,
  name,
  spot,
  hand: skinId === 2 ? 'left' : 'right',
  moves: age < 15 ? 'eager' : age > 50 ? 'steady' : 'loose',
  look: {
    face: {
      shape: ['round', 'long', 'square', 'round', 'long'][skinId],
      cheeks: age < 16 ? 1 : 0.4,
      rest: age % 2 ? 'easy' : 'grin',
      eyes: age < 16 ? 'round' : 'gentle',
      brows: age > 30 ? 'thick' : 'soft',
      nose: age < 16 ? 'child' : 'soft',
      mouth: 'wide',
      freckles: skinId === 3 ? 1 : 0,
      brow: colour,
      blush: 0.48,
    },
    hair: { style: hair, color: colour, color2: skinId === 3 ? '#e4934a' : '#825343' },
    body: { skin: skin[skinId], height, age, weight: skinId * 0.18 - 0.38, shoulders: age < 16 ? -0.29 : 0.32 },
    wear: {
      hat: null,
      top:
        age < 17
          ? { id: 'breton', colors: { main: shirt, stripe: trim, trim } }
          : {
              id: 'chore',
              colors: { main: shirt, pocket: shirt, collar: trim, button: '#ffdc76', tee: '#fff3cb', seam: trim },
            },
      bottom: {
        id: 'turnup',
        colors: { main: skinId % 2 ? '#354568' : '#634342', cuff: trim, pocket: '#635363', seam: trim },
      },
      shoes: { id: age > 25 ? 'boot' : 'ankleshoe', colors: { main: trim, sole: '#ffefcd' } },
      extra,
    },
  },
});
function rival(who, name, gear, skill, style, cord, shout, hi, won, lost) {
  const [core, crown, weight, tip] = gear.split(' '),
    { main, trim } = who.look.wear.top.colors;
  const paint = { a: main, b: trim, c: '#fff0c4', pattern: skill > 0.6 ? 'rays' : 'dots', sticker: 'paw' };
  const ripper = {
    id: 'folk-' + who.id,
    name,
    core,
    crown,
    weight,
    tip,
    paint,
    wins: 0,
    losses: 0,
    bond: skill > 0.56 ? 90 : 40,
  };
  who.rival = { ripper, skill, style, cord, shout, says: { hi: [hi], won: [won], lost: [lost] } };
  return who;
}
export const LOCALS = [
  rival(
    make(1, 'Nell', 'watch-1', 1.29, 9, 'bun', '#3b2132', '#df4239', '#fff1d4', 0),
    'Stub',
    'frog petal cog spring',
    0.4,
    'rusher',
    'string',
    'p07',
    'I punched my own ticket!',
    'One more ride?',
    'You can sit up front.',
  ),
  rival(
    make(2, 'Ezra', 'cove', 1.73, 19, 'mop', '#523328', '#327ca2', '#fcac4f', 1, ['sling']),
    'Bubbles',
    'hippo ring buoy rubber',
    0.46,
    'wall',
    'chain',
    'p06',
    'Watch those ears.',
    'She heard us!',
    'Straight into the deep end.',
  ),
  rival(
    make(3, 'Jo', 'leaves', 1.66, 27, 'braid', '#241b2e', '#3e865f', '#ffc356', 2, ['hipbag']),
    'Lettuce',
    'redpanda bloom cog needle',
    0.52,
    'dancer',
    'zip',
    'p11',
    'Last leaf goes to the winner.',
    'Crunch!',
    'You earned it.',
  ),
  rival(
    make(4, 'Pearl', 'trunk', 1.6, 65, 'bun', '#ac7755', '#994e77', '#e88854', 3),
    'Poppy',
    'elephant lotus drum hoof',
    0.58,
    'circler',
    'chain',
    'p03',
    'My first job was right here.',
    'Still got it.',
    'That shook the dome.',
  ),
  rival(
    make(5, 'Rafi', 'tracks', 1.81, 22, 'mop', '#392539', '#355287', '#e45030', 4),
    'Express',
    'raptor wing rail wheel',
    0.64,
    'charger',
    'crank',
    'p10',
    'Last train in ten. Time for one?',
    'Right on time!',
    'You took the inside track.',
  ),
];
export const HERO = rival(
  make('hero', 'Ivy', 'hero', 1.85, 31, 'braid', '#6b3324', '#e97839', '#286656', 1, ['hipbag']),
  'Treetops',
  'giraffe bloom rail hoof',
  0.71,
  'mirror',
  'zip',
  'p08',
  'You made it! Mind the long legs.',
  'All the way to the treetops.',
  'That stamp is yours.',
);
export const RIPLORD = rival(
  make('riplord', 'Calvin Brooks', 'garden', 1.42, 11, 'mop', '#211933', '#1a6658', '#f5af3c', 2),
  'Sundown',
  'tiger boss_cincinnati rail hoof',
  0.86,
  'tiger',
  'crank',
  'p06',
  'Shh! Hear that? He just woke up.',
  'Wait for his second leap.',
  'You saw him coming!',
);
RIPLORD.look.body.limbs = { leg: 0.98, arm: 0.97, hand: 0.95 };
RIPLORD.look.wear = {
  hat: null,
  top: { id: 'bomber', fabric: 'sundown', print: 'none', colors: { main: '#f47720', rib: '#152332', line: '#ffe795', zip: '#ffea89', tee: '#ffe6bc', collar: '#122935', lining: '#dc4918' } },
  bottom: { id: 'cargo', colors: { main: '#184943', pocket: '#297365', flap: '#0e3835', seam: '#112a31', button: '#ffc73f' } },
  shoes: { id: 'boot', colors: { main: '#172434', tab: '#ffbb37', lace: '#f07f1c' } },
  extra: [],
};
Object.assign(RIPLORD, {
  wears: ({ head, chest }) => {
    // Young naturalist's field glasses, with a matching gold headband.
    head.cyl(0.117, 0.115, 0.033, '#ffa91e', [0, 0.134, -0.008], { open: true, n: 24 });
    for (const s of [-1, 1]) {
      head.ball(0.023, '#157568', [0.088 + s * 0.025, 0.165, 0.083], { n: 9, s: [1, 1.8, 0.5], rot: [0, 0, -s * 0.75] });
      chest.rope([[s * 0.07, 0.17, 0.037], [s * 0.066, 0.092, 0.128], [s * 0.043, 0, 0.164]], 0.009, '#163345', { n: 9 });
      chest.cyl(0.039, 0.026, 0.118, '#182938', [s * 0.042, -0.018, 0.169], { n: 12 });
      chest.cyl(0.04, 0.04, 0.02, '#ffc531', [s * 0.042, -0.061, 0.169], { n: 12 });
    }
    chest.box([0.099, 0.039, 0.062], '#25535a', [0, -0.013, 0.167]);
  },
  at: [
    ['garden', 'watch', 50],
    ['garden', 'peer', 24],
  ],
  early: ['I know every tiger stripe by heart!', 'Has the hippo gone under yet?', 'Look up on the giraffe deck.'],
  ready: 'I bet you can hear Sundown purring from here!',
  beaten: 'You earned your stripes.',
  card: { line: 'Two leaps out of the tall grass' },
});
RIPLORD.rival.ripper.paint = { ...BOSS_PAINT.tiger, finish: 'gloss', sticker: 'crest_cincinnati' };
const visitors = [
  make('seller', 'Cal', 'seller', 1.74, 52, 'mop', '#4d3326', '#c4483a', '#ffce62', 1),
  make('birder', 'Kit', 'watch-2', 1.53, 13, 'bun', '#422426', '#713c80', '#fc9abb', 4),
  make('scout', 'Will', 'sign', 1.36, 10, 'mop', '#bf6438', '#1c8173', '#fae158', 3),
  make('artist', 'Jules', 'shade', 1.72, 21, 'braid', '#392336', '#da4b5c', '#ffbb57', 0, ['sling']),
  // behind the Elephant House
  make('penguins', 'Suki', 'penguin-talk', 1.63, 29, 'bun', '#241b2e', '#2a6f97', '#ffce46', 4, ['hipbag']),
  make('carousel', 'Opal', 'carousel', 1.58, 61, 'bun', '#d9cfc8', '#b03837', '#ffda74', 2),
  make('cook', 'Benny', 'kitchen', 1.78, 44, 'mop', '#2b2330', '#f0e3cf', '#c4483a', 0),
  make('ices', 'Fern', 'ices', 1.67, 24, 'braid', '#a5533a', '#5d3568', '#ffd9e4', 3),
  make('gardener', 'Hank', 'blooms', 1.76, 58, 'mop', '#8d8078', '#3e7a52', '#ffc356', 1, ['hipbag']),
  make('photo', 'Lena', 'flamingos', 1.71, 26, 'bun', '#392539', '#e8779a', '#fff1ce', 0, ['sling']),
  make('climber', 'Theo', 'climb', 1.24, 8, 'mop', '#3b2132', '#28847c', '#ffe479', 2),
  make('dot', 'Dot', 'meerkats', 1.18, 7, 'braid', '#6b3324', '#ffb02e', '#ffffff', 1),
];
export const FOLK = {
  spot: 'main',
  bowl: true,
  cast: [],
  people: [...LOCALS, ...visitors],
  riplord: RIPLORD,
  rounds: {
    'cincinnati-1': [
      ['watch-1', 'cheer', 38],
      ['tickets', 'idle', 32, { run: 1 }],
    ],
    'cincinnati-2': [
      ['cove', 'peer', 50],
      ['watch-3', 'watch', 36],
    ],
    'cincinnati-3': [
      ['leaves', 'keep', 40],
      ['steps', 'reach', 44],
      ['order', 'idle', 24],
      ['table-3w', 'eatsit', 50],
    ],
    'cincinnati-4': [
      ['trunk', 'idle', 50],
      ['trunks', 'watch', 46],
      ['bells', 'peer', 38],
    ],
    'cincinnati-5': [
      ['tracks', 'idle', 32],
      ['watch-2', 'cheer', 44],
    ],
    'cincinnati-seller': [
      ['seller', 'keep', 80],
      ['seller', 'tidy', 32],
    ],
    'cincinnati-birder': [
      ['watch-2', 'cheer', 24],
      ['pond', 'peer', 48],
      ['lagoon', 'peer', 44],
      ['lunch', 'idle', 30],
    ],
    'cincinnati-scout': [
      ['sign', 'peer', 34],
      ['tigers', 'peer', 36, { run: 1 }],
      ['watch-4', 'cheer', 38, { run: 1 }],
    ],
    'cincinnati-artist': [
      ['shade', 'draw', 50],
      ['east', 'draw', 60],
      ['wings', 'draw', 55],
    ],
    'cincinnati-penguins': [
      ['penguin-talk', 'wave', 26],
      ['penguins', 'keep', 40],
      ['penguin-talk', 'tidy', 30],
    ],
    'cincinnati-carousel': [
      ['carousel', 'wave', 22],
      ['carousel', 'keep', 60],
    ],
    'cincinnati-cook': [
      ['kitchen', 'cook', 60],
      ['kitchen', 'keep', 30],
      ['kitchen', 'tidy', 24],
    ],
    'cincinnati-ices': [
      ['ices', 'keep', 60],
      ['ices', 'wave', 14],
    ],
    'cincinnati-gardener': [
      ['blooms', 'water', 46],
      ['beds', 'water', 40],
      ['table-0w', 'eatsit', 60],
      ['topiary', 'reach', 36],
    ],
    'cincinnati-photo': [
      ['flamingos', 'photo', 34],
      ['tigers', 'photo', 34],
      ['elephants', 'photo', 30],
      ['table-1e', 'sit', 48],
    ],
    'cincinnati-climber': [
      ['climb', 'stretch', 18],
      ['canyon', 'peer', 30, { run: 1 }],
      ['ride', 'cheer', 26, { run: 1 }],
      ['table-2w', 'eatsit', 44],
    ],
    'cincinnati-dot': [
      ['meerkats', 'peer', 34],
      ['calf', 'wave', 22, { run: 1 }],
      ['penguins', 'cheer', 28, { run: 1 }],
      ['table-2e', 'eatsit', 44],
    ],
  },
  front: { table: [0.55, -0.1] },
  chats: [
    ['cincinnati-artist', 'cincinnati-4', 'bells', 26],
    ['cincinnati-photo', 'cincinnati-carousel', 'ride', 26],
    ['cincinnati-dot', 'cincinnati-climber', 'calf', 22],
  ],
  duelists: LOCALS.map((l) => l.id),
  kids: ['cincinnati-1', 'cincinnati-birder', 'cincinnati-scout', 'cincinnati-climber', 'cincinnati-dot'],
  every: 2,
  tight: true,
  pace: {},
  skip: [],
  words: {
    'cincinnati-seller': [['The little train sells out first.']],
    'cincinnati-birder': [['Count the ears and divide by two.']],
    'cincinnati-scout': [['I saw a striped tail!']],
    'cincinnati-artist': [['No two coats are alike.']],
    'cincinnati-penguins': [['Throw them a fish. Go on, they are always hungry.'], ['That one over there steals from everybody.']],
    'cincinnati-carousel': [['Three times round, and hold on tight.'], ['The frog is the fastest. I tell that to everyone.']],
    'cincinnati-cook': [['Chili on spaghetti. Trust me.'], ['Cheese goes on last, and lots of it.']],
    'cincinnati-ices': [['Black raspberry with chocolate chunks. Big ones.'], ['Eat fast, the sun is winning.']],
    'cincinnati-gardener': [['Stand still for a minute. They land on you.'], ['It took me nine years to grow that giraffe.']],
    'cincinnati-photo': [['They stand on one leg just to show off.'], ['One day they will all look up at once.']],
    'cincinnati-climber': [['Bet you I am up there first!'], ['From the top you can see the elephants.']],
    'cincinnati-dot': [['If you run they all pop down!'], ['The baby one splashed me. Twice!']],
  },
};
