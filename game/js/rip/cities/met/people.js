// Who one meets in the museum. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first, one in nearly every wing      HERO   the best of the house: comes from the knights to the bowl
//   RIPLORD  Odessa Finch, chief curator, visiting the conservation workshop
//   FOLK     how they spend the day, with everybody who is only here to look, to draw, to sweep, to sell a cake
import { BOSS_PAINT } from '../../model/boss-coats.js';
const SKIN = { light: '#f6d0b0', sand: '#efc29b', warm: '#e2b088', brown: '#cd9468', deep: '#b87c54' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
  boot = (main) => ({ id: 'boot', colors: { main, sole: '#fff1d6' } }),
  /** a Lil Ripper: id, name, 'core crown weight tip', colours, pattern, sticker */
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return { id: 'folk-' + id, name, core, crown, weight, tip, paint: { a, b, c, pattern, sticker }, bond, wins: 0, losses: 0 }; // prettier-ignore
  },
  child = { leg: 0.93, arm: 0.95, hand: 0.95 };
/** the class: everybody has a yellow neckerchief, so that nobody gets lost */
const kerchief = (b, c, d) => {
  b.rope([[0.08, 0.17, 0.05], [0.02, 0.155, 0.1], [-0.07, 0.17, 0.06], [-0.078, 0.2, -0.03], [0, 0.21, -0.07], [0.078, 0.2, -0.03]], 0.022, c, { closed: true, n: 40, m: 8 }); // prettier-ignore
  b.rope([[0.0, 0.15, 0.108], [-0.02, 0.1, 0.13], [-0.035, 0.05, 0.135]], 0.02, d, { n: 12, m: 7 });
  b.rope([[0.0, 0.15, 0.108], [0.02, 0.11, 0.13], [0.04, 0.07, 0.135]], 0.018, c, { n: 12, m: 7 });
};
/** a guard's tie, and a round brass badge */
const badge = (b, tie) => {
  b.rope([[0, 0.17, 0.1], [0.002, 0.08, 0.142], [0, -0.03, 0.146]], 0.018, tie, { n: 14, m: 7 });
  b.ball(0.022, '#ffd56b', [0.085, 0.07, 0.128], { n: 12, s: [1, 1, 0.4] });
};
const yellow = ['#ffd56b', '#f0a83a'];
export const LOCALS = [
  {
    // eight, on a school trip for the second time this week. The first time was so good
    id: 'met-1',
    name: 'Clementine',
    hand: 'right',
    moves: 'eager',
    spot: 'frieze-a',
    rival: { cord: 'string', skill: 0.37, style: 'rusher', shout: 'p07', ripper: rip('met-1', 'Mudpie', 'hippo ring washer flat', ['#2f9fd6', '#ffd56b', '#fff1d6'], 'dots', 'star'), says: { hi: ['Quick! Before we count heads!', 'I drew him. Look! Now play!'], won: ['Ha! I tell everybody!'], lost: ['Again! We have ten minutes!'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 1, chub: 0.4, rest: 'grin', eyes: 'round', eyeSize: 1.02, gap: 1.05, brows: 'soft', browSize: 0.85, nose: 'child', mouth: 'wide', lashes: 0.8, blush: 0.6, brow: '#6e4028' }, // prettier-ignore
      hair: { style: 'bun', color: '#8a5232', color2: '#c08650' },
      body: { skin: SKIN.light, height: 1.28, weight: 0.1, shoulders: -0.2, age: 8, limbs: child },
      wear: { hat: null, top: { id: 'breton', colors: { main: '#fff1d6', stripe: '#e8443f', trim: '#e8443f' } }, bottom: { id: 'dotted', colors: { main: '#2f6f88', dot: '#ffd56b' } }, shoes: boot('#e8443f'), extra: ['stocking'] }, // prettier-ignore
    },
    wears: ({ chest }) => kerchief(chest, ...yellow),
  },
  {
    // draws noses. Forty-one so far, all of marble
    id: 'met-2',
    name: 'Dov',
    hand: 'left',
    moves: 'loose',
    spot: 'court-draw',
    rival: { cord: 'string', skill: 0.43, style: 'dancer', shout: 'p11', ripper: rip('met-2', 'Smudge', 'cat petal washer needle', ['#fff1d6', '#c9563f', '#3a2f55'], 'halves', 'moon'), says: { hi: ['Hold still. Done! Now you.', 'My pencil needs a break.'], won: ['I will draw that.'], lost: ['Nice line. Really.'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0.2, rest: 'easy', eyes: 'gentle', eyeSize: 1, brows: 'thick', browSize: 0.9, nose: 'long', noseSize: 0.5, mouth: 'plain', lashes: 0.6, blush: 0.45, brow: '#3a2620' }, // prettier-ignore
      hair: { style: 'mop', color: '#4a2f28', color2: '#8a5a44' },
      body: { skin: SKIN.light, height: 1.77, weight: -0.6, shoulders: 0, age: 18 },
      wear: { hat: null, top: { id: 'chore', colors: { main: '#c9563f', pocket: '#d86a50', collar: '#a8443a', button: '#fff1d6', tee: '#fff1d6', seam: '#a8443a' } }, bottom: { id: 'barrel', colors: { main: '#3a3f6e' } }, shoes: shoe('#fff4e4'), extra: ['sling'] }, // prettier-ignore
    },
  },
  {
    // the guard of the small room. Thirty years, and he still says good morning to the hippo
    id: 'met-3',
    name: 'Winston',
    hand: 'right',
    moves: 'steady',
    spot: 'hippo-guard',
    rival: { cord: 'chain', skill: 0.5, style: 'wall', shout: 'p06', ripper: rip('met-3', 'Night Shift', 'bulldog rose brick wheel', ['#24386f', '#ffd98a', '#fff1d6'], 'halves', 'moon'), says: { hi: ['Closing time is far. Play?', 'He watches. So do I.'], won: ['Nothing gets past me.'], lost: ['Well done. He saw it too.'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.6, chub: 0.4, jowl: 0.4, rest: 'kind', eyes: 'crescent', eyeSize: 0.95, brows: 'thick', browSize: 1, nose: 'soft', noseSize: 0.6, mouth: 'full', lashes: 0.3, blush: 0.4, creases: 0.35, brow: '#8a7f88', beard: { style: 'short', color: '#9a9098', amount: 0.7 } }, // prettier-ignore
      hair: { style: 'crop', color: '#8f858e', color2: '#c9c0c8' },
      body: { skin: SKIN.deep, height: 1.84, weight: 1.0, shoulders: 0.9, age: 58 },
      wear: { hat: null, top: { id: 'buttoned', colors: { main: '#2f3f7a', button: '#ffd56b', trim: '#24305f' } }, bottom: { id: 'slacks', colors: { main: '#24284f' } }, shoes: shoe('#3a2a38'), extra: [] }, // prettier-ignore
    },
    wears: ({ chest }) => badge(chest, '#e8443f'),
  },
  {
    // puts back colours that have been gone for two thousand years. Never on the stone itself: on paper beside it
    id: 'met-4',
    name: 'Amparo',
    hand: 'right',
    moves: 'careful',
    spot: 'boards',
    rival: { cord: 'zip', skill: 0.56, style: 'circler', shout: 'p03', ripper: rip('met-4', 'Pigment', 'octopus petal gyro crayon', ['#d8563f', '#2f6f88', '#f2b84a'], 'rays', 'sun'), says: { hi: ['Mind the red. It is wet.', 'Up here? Then hold tight.'], won: ['Steady hands win.'], lost: ['Oh! That was a fresh stroke.'] } }, // prettier-ignore
    look: {
      face: { shape: 'heart', cheeks: 0.6, rest: 'smile', eyes: 'almond', eyeSize: 1, brows: 'arch', browSize: 0.9, nose: 'soft', noseSize: 0.35, mouth: 'full', lashes: 1, blush: 0.5, brow: '#2a1c22' }, // prettier-ignore
      hair: { style: 'lowbun', color: '#2f2028', color2: '#6a4450' },
      body: { skin: SKIN.warm, height: 1.65, weight: 0.1, shoulders: 0.2, age: 34 },
      wear: { hat: { id: 'kerchief', colors: { main: '#f2b84a', dot: '#d8563f' } }, top: { id: 'pushed', colors: { main: '#fff1d6', trim: '#2f6f88', rib: '#2f6f88', stripe: '#2f6f88' } }, bottom: { id: 'worker', colors: { main: '#2f6f88', pocket: '#3a7f98', seam: '#235865' } }, shoes: boot('#c98a4a'), extra: ['hipbag'] }, // prettier-ignore
    },
  },
  {
    // keeps three hundred instruments in tune, and hums while he does it
    id: 'met-5',
    name: 'Kofi',
    hand: 'right',
    moves: 'flowing',
    spot: 'music-keep',
    rival: { cord: 'crank', skill: 0.62, style: 'mirror', shout: 'p08', ripper: rip('met-5', 'Second Verse', 'cicada trio drum rubber', ['#1f6b5a', '#ffd56b', '#fff1d6'], 'swirl', 'note'), says: { hi: ['Hear that? Bowls sing too.', 'I count us in. Three, four!'], won: ['And that was the refrain.'], lost: ['You kept better time.'] } }, // prettier-ignore
    look: {
      face: { shape: 'oval', cheeks: 0.5, rest: 'warm', eyes: 'gentle', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'straight', noseSize: 0.5, mouth: 'full', lashes: 0.4, blush: 0.4, creases: 0.15, brow: '#231a20', beard: { style: 'goatee', color: '#2a2026', amount: 0.6 } }, // prettier-ignore
      hair: { style: 'fuzz', color: '#2a2026', color2: '#5a4a54' },
      body: { skin: SKIN.deep, height: 1.8, weight: 0.3, shoulders: 0.4, age: 47 },
      wear: { hat: { id: 'flatcap', colors: { main: '#1f6b5a', stripe: '#2f8a72', brim: '#174f44' } }, top: { id: 'cardigan', colors: { main: '#e0a848', blouse: '#fff1dc', trim: '#b8842f' } }, bottom: { id: 'pleated', colors: { main: '#5a3a48', pocket: '#6a4656', seam: '#48303c' } }, shoes: shoe('#7a4338'), extra: [] }, // prettier-ignore
    },
  },
];
export const HERO = {
  // polishes the armour, all of it, every week, and knows which knight was how tall
  id: 'met-hero',
  name: 'Greer',
  hand: 'right',
  moves: 'steady',
  spot: 'hero',
  rival: { cord: 'crank', skill: 0.69, style: 'charger', shout: 'p10', ripper: rip('met-hero', 'Sir Gallop', 'unicorn hammer boulder wheel', ['#a9b4cc', '#5a3f86', '#ffd98a'], 'halves', 'bolt', 90), says: { hi: ['Who beat my friends? Good.', 'Visor up, please. Play fair!'], won: ['He never even slowed down.'], lost: ['A clean hit. I salute you.'] } }, // prettier-ignore
  look: {
    face: { shape: 'square', cheeks: 0.4, rest: 'grin', eyes: 'natural', eyeSize: 1, brows: 'thick', browSize: 0.85, nose: 'soft', noseSize: 0.4, mouth: 'wide', lashes: 0.7, blush: 0.6, freckles: 1, brow: '#a5502f' }, // prettier-ignore
    hair: { style: 'braid', color: '#c4582f', color2: '#f08a4a' },
    body: { skin: SKIN.light, height: 1.79, weight: 0.4, shoulders: 0.9, age: 32 },
    wear: { hat: null, top: { id: 'short', colors: { main: '#5a3f86', trim: '#ffd98a' } }, bottom: { id: 'turnup', colors: { main: '#3a3f6e', cuff: '#8a94c8', pocket: '#4a4f80', seam: '#ffd98a' } }, shoes: boot('#7a4338'), extra: ['hipbag'] }, // prettier-ignore
  },
};
export const RIPLORD = {
  // Chief curator. She chose to exhibit Goldseam with every repair visible.
  id: 'met-riplord',
  name: 'Odessa Finch',
  hand: 'right',
  moves: 'careful',
  spot: 'mend-bench',
  at: [
    ['mend-bench', 'watch', 90],
    ['mend-bench', 'keep', 60],
    ['mend-shelf', 'peer', 30],
  ],
  early: ['I hung this show. Take your time with it.', 'We kept every repair in view.', 'The last gallery is my favorite. Go see.'],
  ready: 'You looked at everything. Now look here.',
  beaten: 'You leave a mark on this house. A gold one.',
  card: { line: 'Chief curator of the Met' },
  rival: {
    cord: 'chain',
    skill: 0.84,
    style: 'griffin',
    shout: 'p06',
    ripper: { ...rip('met-riplord', 'Goldseam', 'griffin boss_met drum rubber', [], '', '', 90), paint: { ...BOSS_PAINT.griffin, finish: 'gloss', sticker: 'crest_met' } }, // prettier-ignore
    says: { hi: ['She broke nine times. Ready?'], won: ['Do not hit the seam. Wait for her.', 'Good pieces. Put them together.'], lost: ['Twice she covers up. Then she runs.'] }, // prettier-ignore
  },
  look: {
    face: { shape: 'oval', cheeks: 0.5, chub: 0.1, jowl: 0.2, rest: 'warm', eyes: 'crescent', eyeSize: 1, brows: 'arch', browSize: 0.9, nose: 'soft', noseSize: 0.45, mouth: 'full', lashes: 0.6, blush: 0.5, creases: 0.45, brow: '#523947', glasses: { shape: 'square', color: '#391835' } }, // prettier-ignore
    hair: { style: 'bun', color: '#b0a1b0', color2: '#fff6fb' },
    body: { skin: SKIN.brown, height: 1.66, weight: 0.1, shoulders: 0.1, age: 56 },
    wear: {
      hat: null,
      top: { id: 'rollneck', fabric: 'curator', colors: { main: '#fff1d7', trim: '#261830' } },
      bottom: { id: 'longskirt', colors: { main: '#281830' } },
      shoes: { id: 'ankleshoe', colors: { main: '#261732', sole: '#ab7647' } },
      extra: [{ id: 'stocking', colors: { stocking: '#39253f' } }],
    },
  },
  wears: ({ head, chest }) => {
    for (const s of [-1, 1]) {
      head.ball(0.014, '#e5ad46', [s * 0.104, 0.046, 0.015], { n: 10 });
      head.ball(0.018, '#fff5d9', [s * 0.106, 0.024, 0.016], { n: 12 });
    }
    // Silk scarf knotted on one side with a gold slide.
    chest.rope([[-0.07, 0.139, 0.105], [0.028, 0.14, 0.104], [0.084, 0.17, 0.017],
      [0, 0.188, -0.075], [-0.086, 0.165, 0.018]], 0.033, '#008381', { closed: true, n: 28, m: 8 });
    chest.cut([[-0.04, 0], [0.016, 0], [0.078, -0.128], [0.03, -0.179]], 0.015, '#16b6a7', [-0.06, 0.132, 0.15]);
    chest.cut([[0, 0], [-0.04, 0], [-0.1, -0.113], [-0.042, -0.086]], 0.015, '#007173', [-0.055, 0.132, 0.145]);
    chest.ball(0.031, '#fbc454', [-0.076, 0.13, 0.14], { n: 12 });
    chest.ball(0.02, '#134650', [-0.076, 0.13, 0.162], { n: 12 });
    // Enamel museum pin with a columned facade.
    chest.box([0.094, 0.052, 0.013], '#aa7432', [0.101, 0.042, 0.131]);
    chest.box([0.088, 0.045, 0.014], '#f6ca72', [0.101, 0.042, 0.133]);
    chest.cut([[-0.025, 0], [0, 0.013], [0.025, 0]], 0.004, '#402538', [0.101, 0.046, 0.141]);
    for (const x of [0.086, 0.101, 0.116]) chest.box([0.008, 0.016, 0.004], '#402538', [x, 0.035, 0.141]);
  },
};
const G = (id, name, hand, moves, look, more) => ({ id: 'met-' + id, name, hand, moves, look, ...more });
export const OTHERS = [
  // the teacher counts heads. It is always one too many
  G('amara', 'Amara', 'right', 'flowing', {
    face: { shape: 'soft', cheeks: 0.6, rest: 'smile', eyes: 'natural', eyeSize: 1, brows: 'arch', nose: 'soft', noseSize: 0.4, mouth: 'wide', lashes: 0.9, blush: 0.5, brow: '#54301f' }, // prettier-ignore
    hair: { style: 'full', color: '#6a3f2e', color2: '#a06a48' },
    body: { skin: SKIN.light, height: 1.72, weight: 0.4, shoulders: 0.2, age: 36 },
    wear: { hat: null, top: { id: 'rollneck', colors: { main: '#e0a33a', trim: '#c08428' } }, bottom: { id: 'longskirt', colors: { main: '#8a3f5a' } }, shoes: { id: 'boot' }, extra: ['sling'] }, // prettier-ignore
  }, { wears: ({ chest }) => kerchief(chest, ...yellow) }), // prettier-ignore
  G('arlo', 'Arlo', 'left', 'eager', {
    face: { shape: 'round', cheeks: 0.9, chub: 0.5, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.05, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'wide', lashes: 0.5, blush: 0.6, brow: '#8a5a34', freckles: 1 }, // prettier-ignore
    hair: { style: 'chop', color: '#c98a4a', color2: '#f0c070' },
    body: { skin: SKIN.light, height: 1.26, weight: 0.5, shoulders: -0.1, age: 8, limbs: child },
    wear: { hat: null, top: { id: 'rugby', colors: { main: '#2f8f73', stripe: '#fff1d6' } }, bottom: { id: 'cargo', colors: { main: '#a8764a', pocket: '#bd8a5c', seam: '#8f623c' } }, shoes: boot('#3f6f9a'), extra: [{ id: 'backpack', colors: { main: '#d23a3f', pocket: '#e8575a', strap: '#9c2430' } }] }, // prettier-ignore
  }, { wears: ({ chest }) => kerchief(chest, ...yellow) }), // prettier-ignore
  G('zadie', 'Zadie', 'right', 'eager', {
    face: { shape: 'heart', cheeks: 0.8, chub: 0.3, rest: 'smile', eyes: 'almond', eyeSize: 1.02, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'small', lashes: 0.8, blush: 0.55, brow: '#1f1820' }, // prettier-ignore
    hair: { style: 'bob', color: '#241c26', color2: '#5a4a60' },
    body: { skin: SKIN.sand, height: 1.22, weight: -0.2, shoulders: -0.3, age: 8, limbs: child },
    wear: { hat: null, top: { id: 'sweat', colors: { main: '#b9a5e8', trim: '#fff1d6' }, print: 'none' }, bottom: { id: 'checkskirt', colors: { main: '#3f4bd1', check: '#fff1d6' } }, shoes: shoe('#ff7a59'), extra: ['stocking'] }, // prettier-ignore
  }, { wears: ({ chest }) => kerchief(chest, ...yellow) }), // prettier-ignore
  // four and a half. Lives in the children's room, as far as she is concerned
  G('sunny', 'Sunny', 'right', 'eager', {
    face: { shape: 'round', cheeks: 1, chub: 0.55, long: -0.05, rest: 'grin', eyes: 'round', eyeSize: 1.04, gap: 1.06, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'wide', lashes: 0.8, blush: 0.62, brow: '#241820' }, // prettier-ignore
    hair: { style: 'tot', color: '#2a2030', color2: '#5a4a68' },
    body: { skin: SKIN.sand, height: 1.05, weight: 0.3, shoulders: -0.3, age: 5, limbs: { leg: 0.9, arm: 0.94, hand: 0.95 } },
    wear: { hat: null, top: { id: 'jumper', colors: { main: '#ff8f3e', stripe: '#fff1d6', rib: '#ff8f3e', trim: '#ff8f3e' } }, bottom: { id: 'dotted', colors: { main: '#3f9fd6', dot: '#fff1d6' } }, shoes: boot('#ffd56b'), extra: ['stocking'] }, // prettier-ignore
  }), // prettier-ignore
  G('mae', 'Mae', 'right', 'flowing', {
    face: { shape: 'oval', cheeks: 0.5, rest: 'warm', eyes: 'bean', eyeSize: 1, brows: 'soft', nose: 'button', noseSize: 0.3, mouth: 'plain', lashes: 0.8, blush: 0.5, brow: '#2a2028' }, // prettier-ignore
    hair: { style: 'lob', color: '#2f2430', color2: '#6a5668' },
    body: { skin: SKIN.sand, height: 1.64, weight: 0.2, shoulders: 0, age: 34 },
    wear: { hat: null, top: { id: 'blouse', colors: { main: '#2f9f8a', dot: '#fff1d6', apron: '#2f9f8a', pin: '#ffd56b', trim: '#26877a' } }, bottom: { id: 'jeans', colors: { main: '#4a6aa8' } }, shoes: shoe('#fff4e4'), extra: ['sling'] }, // prettier-ignore
  }), // prettier-ignore
  // comes every Friday since 1978, and sits by the water
  G('harold', 'Harold', 'left', 'careful', {
    face: { shape: 'long', cheeks: 0.3, jowl: 0.3, rest: 'kind', eyes: 'gentle', eyeSize: 0.95, brows: 'thick', browSize: 1, nose: 'long', noseSize: 0.6, mouth: 'plain', lashes: 0.2, blush: 0.5, creases: 0.5, brow: '#d8d0d8' }, // prettier-ignore
    hair: { style: 'comb', color: '#dcd4dc', color2: '#ffffff' },
    body: { skin: SKIN.light, height: 1.75, weight: -0.1, shoulders: 0.1, age: 74 },
    wear: { hat: null, top: { id: 'cardigan', colors: { main: '#8a3f4f', blouse: '#fff1dc', trim: '#6b2f3e' } }, bottom: { id: 'cords', colors: { main: '#6a5a4a' } }, shoes: shoe('#5a3a30'), extra: [] }, // prettier-ignore
  }), // prettier-ignore
  G('minh', 'Minh', 'right', 'careful', {
    face: { shape: 'soft', cheeks: 0.4, rest: 'easy', eyes: 'almond', eyeSize: 1, brows: 'straight', browSize: 0.9, nose: 'button', noseSize: 0.35, mouth: 'plain', lashes: 0.6, blush: 0.45, brow: '#1f1a24' }, // prettier-ignore
    hair: { style: 'curtain', color: '#241e2a', color2: '#544a60' },
    body: { skin: SKIN.sand, height: 1.7, weight: -0.3, shoulders: 0, age: 27 },
    wear: { hat: null, top: { id: 'polo', colors: { main: '#e8765a', collar: '#fff1d6', placket: '#c95a44', cuff: '#c95a44', button: '#fff1d6', sheen: '#f08a70' } }, bottom: { id: 'sail', colors: { main: '#e8dcc4', pocket: '#d8c8a8', seam: '#c0ae8c' } }, shoes: shoe('#2f3f7a'), extra: ['sling'] }, // prettier-ignore
  }), // prettier-ignore
  // two who agree on every picture. Almost
  G('farah', 'Farah', 'right', 'flowing', {
    face: { shape: 'heart', cheeks: 0.5, rest: 'smile', eyes: 'almond', eyeSize: 1, brows: 'thick', browSize: 0.85, nose: 'soft', noseSize: 0.4, mouth: 'full', lashes: 1, blush: 0.5, brow: '#241a1e' }, // prettier-ignore
    hair: { style: 'flow', color: '#3a2428', color2: '#8a5048' },
    body: { skin: SKIN.warm, height: 1.68, weight: 0, shoulders: 0.1, age: 29 },
    wear: { hat: null, top: { id: 'close', colors: { main: '#e8447a', trim: '#fff1d6', sheen: '#f06a94', band: '#fff1d6' } }, bottom: { id: 'flares', colors: { main: '#3f4f8f' } }, shoes: shoe('#ffd56b'), extra: ['sling'] }, // prettier-ignore
  }), // prettier-ignore
  G('callum', 'Callum', 'left', 'loose', {
    face: { shape: 'square', cheeks: 0.4, rest: 'easy', eyes: 'natural', eyeSize: 0.98, brows: 'soft', browSize: 1, nose: 'straight', noseSize: 0.45, mouth: 'wide', lashes: 0.4, blush: 0.55, brow: '#9a6a3a', beard: { style: 'short', color: '#b5793f', amount: 0.55 } }, // prettier-ignore
    hair: { style: 'gust', color: '#b5793f', color2: '#e8b06a' },
    body: { skin: SKIN.light, height: 1.86, weight: 0.4, shoulders: 0.5, age: 31 },
    wear: { hat: null, top: { id: 'oxford', colors: { main: '#4f8fae', stripe: '#3f7a98', collar: '#fff1d6', placket: '#5f9fbe', cuff: '#3f7a98', button: '#fff1d6', tee: '#fff6ea' } }, bottom: { id: 'canvas', colors: { main: '#8a6a4a', pocket: '#7a5c40', seam: '#6a4f38' } }, shoes: shoe('#fff4e4'), extra: [] }, // prettier-ignore
  }), // prettier-ignore
  // the café. The plum cake is gone by three
  G('vera', 'Vera', 'right', 'steady', {
    face: { shape: 'soft', cheeks: 0.9, chub: 0.5, rest: 'warm', eyes: 'bean', eyeSize: 1, brows: 'soft', nose: 'button', noseSize: 0.5, mouth: 'wide', lashes: 0.7, blush: 0.65, creases: 0.25, brow: '#a07a5a' }, // prettier-ignore
    hair: { style: 'lowbun', color: '#c9a27a', color2: '#f0d8b0' },
    body: { skin: SKIN.light, height: 1.62, weight: 1.2, shoulders: 0.3, age: 55 },
    wear: { hat: { id: 'kerchief', colors: { main: '#2f6f6a', dot: '#ffd56b' } }, top: { id: 'blouse', colors: { main: '#e8443f', dot: '#ffe0b0', apron: '#fff6e6', pin: '#2f6f6a', trim: '#e8443f' } }, bottom: { id: 'apronskirt', colors: { main: '#7a3a48', apron: '#fff6e6', pin: '#2f6f6a' } }, shoes: shoe('#7a3a48'), extra: [] }, // prettier-ignore
  }), // prettier-ignore
  // knows which floor squeaks
  G('desmond', 'Desmond', 'right', 'steady', {
    face: { shape: 'long', cheeks: 0.4, rest: 'kind', eyes: 'gentle', eyeSize: 0.95, brows: 'thick', browSize: 0.9, nose: 'long', noseSize: 0.5, mouth: 'plain', lashes: 0.3, blush: 0.4, creases: 0.4, brow: '#6a6068', beard: { style: 'stubble', color: '#8a8088', amount: 0.6 } }, // prettier-ignore
    hair: { style: 'fuzz', color: '#6a6068', color2: '#a89ea6' },
    body: { skin: SKIN.light, height: 1.78, weight: 0, shoulders: 0.3, age: 61 },
    wear: { hat: { id: 'cap', colors: { main: '#e8a83a', brim: '#c98a28', logo: '#e8a83a', wave: '#e8a83a', button: '#c98a28', seam: '#a87020' } }, top: { id: 'chore', colors: { main: '#2f7f88', pocket: '#3a8f98', collar: '#246870', button: '#ffd56b', tee: '#fff1d6', seam: '#246870' } }, bottom: { id: 'worker', colors: { main: '#2f5f68', pocket: '#3a6f78', seam: '#244a52' } }, shoes: { id: 'boot' }, extra: [] }, // prettier-ignore
  }), // prettier-ignore
  G('imani', 'Imani', 'left', 'loose', {
    face: { shape: 'round', cheeks: 0.6, rest: 'grin', eyes: 'round', eyeSize: 1, brows: 'arch', browSize: 0.9, nose: 'button', noseSize: 0.4, mouth: 'full', lashes: 1, blush: 0.45, brow: '#231820' }, // prettier-ignore
    hair: { style: 'cloud', color: '#5a2f38', color2: '#c9604a' },
    body: { skin: SKIN.brown, height: 1.69, weight: 0.3, shoulders: 0.1, age: 22 },
    wear: { hat: null, top: { id: 'jersey', colors: { main: '#ffc24a', cuff: '#e8443f', trim: '#e8443f' } }, bottom: { id: 'crop', colors: { main: '#3f4bd1', pocket: '#4d5ae0', seam: '#2f3aa8' } }, shoes: shoe('#e8443f'), extra: [] }, // prettier-ignore
  }), // prettier-ignore
  G('gil', 'Gil', 'right', 'careful', {
    face: { shape: 'oval', cheeks: 0.4, rest: 'smile', eyes: 'natural', eyeSize: 1, brows: 'straight', browSize: 0.9, nose: 'hook', noseSize: 0.4, mouth: 'wide', lashes: 0.5, blush: 0.5, brow: '#3a2a2a' }, // prettier-ignore
    hair: { style: 'waiter', color: '#4a342e', color2: '#8a6450' },
    body: { skin: SKIN.sand, height: 1.76, weight: -0.2, shoulders: 0.2, age: 39 },
    wear: { hat: null, top: { id: 'buttoned', colors: { main: '#2f3f7a', button: '#ffd56b', trim: '#24305f' } }, bottom: { id: 'slacks', colors: { main: '#24284f' } }, shoes: shoe('#3a2a38'), extra: [] }, // prettier-ignore
  }, { wears: ({ chest }) => badge(chest, '#2f8f8a') }), // prettier-ignore
];
export const FOLK = {
  spot: 'main',
  bowl: true,
  cast: [],
  people: [...LOCALS, ...OTHERS],
  riplord: RIPLORD,
  rounds: {
    'met-1': [['watch-4', 'cheer', 40], ['frieze-a', 'peer', 40, { run: 1 }], ['cats-look', 'peer', 26, { run: 1 }]],
    'met-2': [['court-draw', 'draw', 150], ['court-look', 'peer', 24]],
    'met-3': [['hippo-guard', 'idle', 90], ['hippo-guard', 'lean', 40]],
    'met-4': [['boards', 'tidy', 80], ['boards', 'peer', 40]],
    'met-5': [['music-keep', 'tidy', 60], ['music-keep', 'groove', 40], ['harps-look', 'tidy', 40]],
    'met-amara': [['frieze-b', 'coach', 60], ['frieze-b', 'watch', 30]],
    'met-arlo': [['watch-3', 'cheer', 34], ['frieze-c', 'peer', 34, { run: 1 }], ['water-look', 'peer', 30, { run: 1 }]],
    'met-zadie': [['watch-1', 'cheer', 30], ['frieze-d', 'draw', 80], ['cats-look2', 'peer', 24]],
    'met-sunny': [['blocks-floor', 'play', 80], ['kids-mid', 'cheer', 20, { run: 1 }], ['splash-look', 'reach', 40, { run: 1 }]],
    'met-mae': [['kids-look', 'watch', 90], ['kids-look', 'idle', 30]],
    'met-harold': [['nile-a', 'read', 140], ['nile-a', 'calm', 60]],
    'met-minh': [['nile-c', 'draw', 170], ['nile-c', 'calm', 30]],
    'met-farah': [['temple-look', 'idle', 34], ['vases-look', 'peer', 30], ['cafe-2a', 'eatsit', 70]],
    'met-callum': [['temple-look2', 'idle', 34], ['vases-look2', 'peer', 30], ['cafe-2b', 'eatsit', 70]],
    'met-vera': [['cafe-keep', 'keep', 100], ['cafe-keep', 'tidy', 40]],
    'met-desmond': [['sweep-a', 'sweep', 60], ['sweep-b', 'sweep', 50], ['sweep-c', 'lean', 26]],
    'met-imani': [['shop-side', 'keep', 90], ['shop-side', 'groove', 30]],
    'met-gil': [['ask-desk', 'keep', 110], ['ask-desk', 'tidy', 40]],
  }, // prettier-ignore
  chats: [
    ['met-farah', 'met-callum', 'temple-look', 34],
    ['met-desmond', 'met-3', 'hippo-guard', 28],
    ['met-imani', 'met-gil', 'shop-side', 26],
  ],
  duelists: ['met-1', 'met-arlo', 'met-zadie', 'met-imani'],
  every: 2, // half the time the bowl is free for you
  tight: true, // plinths, benches and cases: they go round them
  kids: ['met-1', 'met-arlo', 'met-zadie', 'met-sunny'],
  pace: { 'met-1': [1.2, 2.5], 'met-arlo': [1.2, 2.5], 'met-zadie': [1.1, 2.3], 'met-harold': [0.8, 1.2] },
  skip: [],
  words: {
    'met-1': [['Ten fingers, one hippo!'], ['We are not lost. They are.']],
    'met-2': [['Marble holds still. I like that.'], ['Forty-one noses so far.']],
    'met-3': [['Good morning. To him, too.'], ['He is older than he looks.']],
    'met-4': [['All of this was painted once.'], ['Red first. Always red first.']],
    'met-5': [['Go on. They want to be played.'], ['Every drum says something else.']],
    'met-amara': [['Eleven, twelve... thirteen?'], ['Who has the lunch bag?']],
    'met-arlo': [['Can a lion swim?'], ['I saw a boat on strings!']],
    'met-zadie': [['His ears are the hard part.'], ['Do not look yet.']],
    'met-sunny': [['I built all of it!'], ['Splash!']],
    'met-mae': [['Two more minutes. Again.']],
    'met-harold': [['Same bench since 1978.'], ['The light is best at eleven.']],
    'met-minh': [['Water is only straight lines.']],
    'met-farah': [['That one looks like you.']],
    'met-callum': [['It does not look like me.']],
    'met-vera': [['Plum cake. Gone by three.'], ['Sit where the sun is.']],
    'met-desmond': [['Third step squeaks. Listen.'], ['Two miles of floor a day.']],
    'met-imani': [['The hippo sells out first.'], ['Pencils? Take two.']],
    'met-gil': [['Egypt is right, Greece is left.'], ['No, the knights do not move.']],
  }, // prettier-ignore
};
