// The vocabulary everybody shares: slots, stats, ids, the shape of a Lil Ripper, buttons, phases and events. Plain data, no imports, so the
// simulation, the tests, the server and the screens can all read it. Adding is fine. Renaming breaks somebody: ask the director.

/** the parts of a Lil Ripper, top to bottom. The core is who it is: name and bond belong to it. Everything else is gear */
export const SLOTS = [
  { id: 'crown', name: 'Crown', line: 'How it hits' },
  { id: 'core', name: 'Core', line: 'Who it is' },
  { id: 'weight', name: 'Weight', line: 'How it holds' },
  { id: 'tip', name: 'Tip', line: 'How it moves' },
];
/** belongs to the Big Ripper, not to a Lil Ripper */
export const CORD = { id: 'cord', name: 'Cord', line: 'How it launches' };
/** 0 to 100, 50 is ordinary */
export const STATS = [
  { id: 'power', name: 'Power', line: 'Hits harder' },
  { id: 'stamina', name: 'Stamina', line: 'Spins longer' },
  { id: 'speed', name: 'Speed', line: 'Turns and starts faster' },
  { id: 'weight', name: 'Weight', line: 'More health. Slower to turn' },
];
// New ids go to the END of their list: shaders, the net and the simulation count places
export const IDS = {
  core: [
    ...['cat', 'crab', 'gull', 'puffer', 'bulldog', 'moth', 'chili', 'octopus'],
    ...['axolotl', 'colibri', 'bee', 'raptor', 'sealion', 'pelican', 'tortoise', 'horse'], // the first four cities
    ...['frog', 'hedgehog', 'raccoon', 'snail', 'bat', 'goat', 'dumpling', 'dragon'], // great deeds, and the goat of Timpanogos
    ...['marmot', 'macaque', 'panda', 'hippo', 'elephant', 'cicada', 'sardine', 'otter', 'orca'], // the five new places
    ...['faience', 'unicorn'], // the museum
    ...['fox', 'xolo', 'cougar', 'garibaldi', 'kangal', 'elk', 'pheasant', 'crocodile', 'rascasse', 'heron', 'griffin'], // RIPLORDS
    'redpanda', 'giraffe', 'tiger',
    'schnauzer', // one of the first three
  ],
  crown: [
    ...['trio', 'petal', 'ring', 'saw', 'hook', 'hammer', 'wing', 'bramble'],
    ...['churro', 'fins', 'lotus', 'thorn', 'anchor', 'umbrella', 'rose'], // sold in one city each
    ...['boss_alley', 'boss_mexico', 'boss_orem', 'boss_malibu', 'boss_anatolia'], // RIPLORDS
    ...['boss_timp', 'boss_leshan', 'boss_cuando', 'boss_marseille', 'boss_seattle', 'boss_met'],
    'bloom', 'boss_cincinnati',
  ],
  weight: [
    'washer',
    'cog',
    'brick',
    'feather',
    'halo',
    'gyro',
    'pretzel',
    'buoy',
    'balloon',
    'boulder',
    'teacup',
    'mug',
    'drum',
    'rail',
  ],
  tip: ['marble', 'cone', 'flat', 'rubber', 'needle', 'spring', 'wheel', 'whisk', 'cart', 'chimney', 'tentpeg', 'paddle', 'boule', 'crayon', 'hoof'], // prettier-ignore
  cord: ['string', 'zip', 'chain', 'crank'],
};
/** The one to beat in each region: the creature and the crown nobody else can ever own, and the sticker one gets for winning. A Lil Ripper
 *  with those parts is valid in a battle and over the net, and nowhere else */
export const RIPLORDS = {
  alley: { core: 'fox', crown: 'boss_alley', crest: 'crest_alley' },
  mexico: { core: 'xolo', crown: 'boss_mexico', crest: 'crest_mexico' },
  orem: { core: 'cougar', crown: 'boss_orem', crest: 'crest_orem' },
  malibu: { core: 'garibaldi', crown: 'boss_malibu', crest: 'crest_malibu' },
  anatolia: { core: 'kangal', crown: 'boss_anatolia', crest: 'crest_anatolia' },
  timp: { core: 'elk', crown: 'boss_timp', crest: 'crest_timp' },
  leshan: { core: 'pheasant', crown: 'boss_leshan', crest: 'crest_leshan' },
  cuando: { core: 'crocodile', crown: 'boss_cuando', crest: 'crest_cuando' },
  marseille: { core: 'rascasse', crown: 'boss_marseille', crest: 'crest_marseille' },
  seattle: { core: 'heron', crown: 'boss_seattle', crest: 'crest_seattle' },
  met: { core: 'griffin', crown: 'boss_met', crest: 'crest_met' },
  cincinnati: { core: 'tiger', crown: 'boss_cincinnati', crest: 'crest_cincinnati' },
};
export const RARITY = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
// Looks: what is on `paint` besides the three colours. Only for the eye. The first of each list is what everybody has. LOOKS in
// parts/catalogue.js says what they cost and which secret opens them
export const PATTERNS = [
  ...['plain', 'halves', 'swirl', 'dots', 'stripes', 'checks', 'rays', 'splash'],
  ...['stars', 'zigzag', 'target', 'spots', 'snowflake', 'hearts', 'argyle', 'patches', 'drops'],
  ...['marble', 'waves', 'tiles', 'plaid', 'scales', 'kilim', 'meadow', 'clouds', 'zebra', 'mariner', 'fern', 'meander', 'scribble', 'rosettes'],
];
export const STICKERS = [
  ...['none', 'star', 'bolt', 'heart', 'eye', 'paw', 'flame', 'skull', 'one'],
  ...['sun', 'cherry', 'cloud', 'mushroom', 'rocket', 'smile', 'crown', 'note', 'leaf', 'umbrella', 'clover', 'comet'],
  ...['sock', 'moon', 'fish', 'bread', 'pretzel', 'mitten', 'shell', 'tulip', 'pigeon', 'tent', 'lotus', 'hippo', 'boat', 'sardine', 'ferry', 'scarab'], // prettier-ignore
  ...Object.values(RIPLORDS).map((r) => r.crest),
  'engine', 'longneck', 'ripples', 'bluebell',
  'balance', 'dumbbell',
];
export const FINISHES = ['clay', 'gloss', 'metal', 'lacquer', 'glaze', 'pearl', 'wood', 'jade', 'brass', 'glass', 'gold']; // prettier-ignore
export const TRAILS = ['none', 'sparks', 'stars', 'petals', 'paint', 'snow', 'bubbles', 'ribbon', 'leaves', 'mist', 'fireflies', 'spray', 'rain', 'notes', 'confetti', 'lightning']; // prettier-ignore
export const TOPPERS = [
  ...['none', 'party', 'acorn', 'flower', 'chefhat', 'mushroom', 'sprout', 'crown'],
  ...[
    'nightcap',
    'lantern',
    'kettle',
    'marigold',
    'icecream',
    'beanie',
    'bone',
    'sunhat',
    'snorkel',
    'balloon',
    'teaglass',
  ],
  ...['ranger', 'marshmallow', 'bamboohat', 'teapot', 'nest', 'camera', 'captain', 'sailboat', 'birdhouse', 'umbrella', 'laurel', 'knight'],
  ...['goldcup', 'stormcloud'],
];
/** the leagues of ranked play, lowest first, and the points for each. What they look like: net/leagues.js */
export const TIERS = ['Clay', 'Wood', 'Brass', 'Steel', 'Diamond', 'Riplord'],
  STEP = 100;
/** What the end of a ranked season brings, in Even and in Full Power: [which of TIERS one has to reach in it, slot, id]. Never sold.
 *  The server decides, with the same list (ladder.mjs) */
export const PRIZES = {
  even: [[5, 'topper', 'goldcup'], [3, 'trail', 'confetti'], [0, 'sticker', 'balance']],
  full: [[5, 'topper', 'stormcloud'], [3, 'trail', 'lightning'], [0, 'sticker', 'dumbbell']],
}; // prettier-ignore
/** so many battles in a season, in Even or in Full Power, or there is nothing */
export const FIGHTS = 3;
/** the slots of paint, each with its ids */
export const LOOK_IDS = { pattern: PATTERNS, sticker: STICKERS, finish: FINISHES, trail: TRAILS, topper: TOPPERS };
/** bond points needed for each level, and what it opens */
export const BOND = [
  { at: 0, name: 'Just met', opens: null },
  { at: 10, name: 'Friendly', opens: 'special' },
  { at: 30, name: 'Buddies', opens: 'trait' },
  { at: 70, name: 'Best friends', opens: 'signature' },
  { at: 140, name: 'Family', opens: 'signature+' },
];
export const bondLevel = (n) => BOND.reduce((a, l, i) => ((n || 0) >= l.at ? i : a), 0);

/** one Lil Ripper as it is saved and sent */
export const blank = () => ({
  id: 'r0',
  name: 'Pickle',
  core: 'cat',
  crown: 'trio',
  weight: 'washer',
  tip: 'marble',
  steps: { crown: 0, weight: 0, tip: 0 }, // how often the part it wears was improved
  paint: { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1', pattern: 'halves', sticker: 'star', finish: 'clay', trail: 'none', topper: 'none' }, // prettier-ignore
  bond: 0,
  wins: 0,
  losses: 0,
});
/** three to test with. They are not catalogue data */
export const SAMPLES = [
  blank(),
  { ...blank(), id: 'r1', name: 'Señor Rebote', core: 'crab', crown: 'ring', weight: 'brick', tip: 'cone', bond: 75,
    paint: { a: '#3f4bd1', b: '#ffd56b', c: '#e8447a', pattern: 'rays', sticker: 'bolt', finish: 'clay', trail: 'none', topper: 'none' } }, // prettier-ignore
  { ...blank(), id: 'r2', name: 'Contessa', core: 'gull', crown: 'wing', weight: 'feather', tip: 'rubber', bond: 145,
    paint: { a: '#8fe3cf', b: '#fff1d6', c: '#4a2747', pattern: 'swirl', sticker: 'eye', finish: 'clay', trail: 'none', topper: 'none' } }, // prettier-ignore
];

/** buttons of one tick in a battle (rip/sim). SPECIAL is the small move at half heat and the big one (event `sig`) at full heat.
 *  SHOUT is the person's own move, once a match. 16 is free */
export const BTN = { RIP: 1, DASH: 2, GUARD: 4, SPECIAL: 8, SHOUT: 32 };
export const PHASE = { READY: 0, RIP: 1, FIGHT: 2, POINT: 3, END: 4 };
/** how a round ends, and what it is worth */
export const FINISH = {
  spent: { name: 'Spun out', points: 1 },
  out: { name: 'Ring out', points: 1 },
  broke: { name: 'Knockout', points: 1 }, // no health left
};
export const TO_WIN = 3;
/** the six grounds to battle on, see docs/BATTLE.md 4c. Their shapes: rip/arena/shape.js */
export const ARENAS = ['round', 'deep', 'hill', 'gaps', 'track', 'twin', 'pins', 'moguls', 'table', 'crater', 'four', 'canoe'];
/** the bowl, in metres, its middle at 0,0,0 and y up. Lil Rippers are the size of a dinner plate: big enough to read from two metres */
export const BOWL = { r: 1.15, lip: 0.14, deep: 0.22 };
export const RIPPER = { r: 0.15, h: 0.17 };
/** where the two Big Rippers stand: seat 0 at -z, seat 1 at +z, both looking at the middle */
export const STAND = 2.0;
