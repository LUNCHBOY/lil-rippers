// Who lives and works on the river today. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first, three in Namibia, two in Angola      HERO   counts elephants, comes when three of them are beaten
//   RIPLORD  comes when everything else here is done (docs/notes/folk.md)
//   FOLK     how they spend the afternoon, with six more who only live here (place.folk)
import { BOSS_PAINT } from '../../model/boss-coats.js';
import { withMore } from '../kit/soul.js';
import { more } from './more.js';
const SKIN = { honey: '#a06c4e', brown: '#8a5842', deep: '#744738', dark: '#623c32' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
  boot = (main) => ({ id: 'bootie', colors: { main, sole: '#4a3440', cuff: '#d9a860' } }),
  /** a Lil Ripper: id, name, 'core crown weight tip', colours, pattern, sticker */
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return { id: 'folk-' + id, name, core, crown, weight, tip, paint: { a, b, c, pattern, sticker }, bond, wins: 0, losses: 0 };
  };
/** a cloth wound round the head, its knot in front or at the side */
const wrap = (b, main, line, side = 0) => {
  b.lathe([[0.104, 0.075], [0.122, 0.1], [0.127, 0.135], [0.118, 0.175], [0.092, 0.205], [0.05, 0.222], [0.0001, 0.226]], main, [0, 0, -0.012], { smooth: true, n: 26 }); // prettier-ignore
  for (const [y, r] of [[0.105, 0.1255], [0.145, 0.1265], [0.182, 0.1125]]) b.ring(r, 0.0065, line, [0, y, -0.012], { rot: [Math.PI / 2 + 0.05, 0, 0], n: 30 }); // prettier-ignore
  const x = 0.11 * Math.sin(side),
    z = 0.11 * Math.cos(side) - 0.012;
  b.ball(0.026, main, [x, 0.17, z], { n: 12, s: [1, 0.9, 0.8] });
  for (const s of [-1, 1]) b.ball(0.024, line, [x + s * 0.034 * Math.cos(side), 0.186, z - s * 0.034 * Math.sin(side)], { n: 12, s: [1.1, 0.62, 0.5] });
};
/** a sun hat of cloth, round, its brim low all round */
const sunhat = (b, main, band) => {
  b.lathe([[0.175, 0.112], [0.15, 0.127], [0.116, 0.134], [0.113, 0.185], [0.098, 0.215], [0.05, 0.228], [0.0001, 0.229]], main, [0, 0, -0.006], { smooth: true, n: 28 }); // prettier-ignore
  b.lathe([[0.112, 0.13], [0.15, 0.121], [0.174, 0.109]], band, [0, 0, -0.006], { smooth: true, n: 28 });
  b.cyl(0.1168, 0.1155, 0.024, band, [0, 0.148, -0.006], { n: 26, open: true });
};
/** glasses for looking far, on a strap */
const binoculars = (b) => {
  b.rope([[0.075, 0.16, 0.05], [0.05, 0.05, 0.12], [0.022, -0.03, 0.138]], 0.005, '#3a2f48', { n: 14, m: 5 });
  b.rope([[-0.075, 0.16, 0.05], [-0.05, 0.05, 0.12], [-0.022, -0.03, 0.138]], 0.005, '#3a2f48', { n: 14, m: 5 });
  for (const s of [-1, 1]) b.cyl(0.02, 0.016, 0.07, '#2f3a48', [s * 0.023, -0.06, 0.146], { n: 12 }), b.cyl(0.0205, 0.0205, 0.012, '#ffc93f', [s * 0.023, -0.098, 0.146], { n: 12 }); // prettier-ignore
};
/** beads: a string of them, big ones, by turns */
const beads = (b, cols, r = 0.0105) => {
  const n = 17;
  for (let i = 0; i < n; i++) {
    const t = -1.5 + (3 * i) / (n - 1);
    b.ball(r * (i === 8 ? 1.5 : 1), cols[i % cols.length], [Math.sin(t) * 0.082, 0.135 - 0.075 * Math.cos(t), 0.035 + 0.085 * Math.cos(t)], { n: 9 });
  }
};
/** a cloth of the market over one shoulder */
const shawl = (b, main, line) => {
  for (const [off, c, r] of [[0, main, 0.03], [0.014, line, 0.016]]) // prettier-ignore
    b.rope([[0.13, 0.13, 0.03 + off], [0.07, 0.09, 0.112 + off], [0, 0.0, 0.135 + off], [-0.075, -0.1, 0.12 + off], [-0.125, -0.19, 0.05 + off]], r, c, { n: 22, m: 7 }); // prettier-ignore
};
export const LOCALS = [
  {
    // ten. Has caught one bream today and told everybody about three
    id: 'cuando-1',
    name: 'Likando',
    hand: 'left',
    moves: 'eager',
    spot: 'bait',
    rival: { cord: 'string', skill: 0.28, style: 'rusher', shout: 'p07', ripper: rip('cuando-1', 'Big Bream', 'frog petal washer flat', ['#7fd0b4', '#ffc93f', '#fff1d6'], 'scales', 'star'), says: { hi: ['Quick! The fish are resting.', 'Loser carries the bucket!'], won: ['Ha! Carry the bucket!'], lost: ['Fine. I carry it. Again.'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.9, chub: 0.2, rest: 'grin', eyes: 'round', eyeSize: 1.02, gap: 1.05, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'wide', lashes: 0.6, blush: 0.4, brow: '#1d141c' }, // prettier-ignore
      hair: { style: 'fuzz', color: '#241a22', color2: '#4a3a44' },
      body: { skin: SKIN.deep, height: 1.38, weight: -0.5, shoulders: -0.1, age: 10, limbs: { leg: 0.98, arm: 0.98, hand: 0.95 } },
      wear: { hat: null, top: { id: 'jersey', colors: { main: '#ffc93f', cuff: '#1f8a8f', trim: '#1f8a8f' }, print: 'none' }, bottom: { id: 'crop', colors: { main: '#2f62b8', pocket: '#3f74cc', seam: '#224a92' } }, shoes: shoe('#e2492f'), extra: [] }, // prettier-ignore
    },
  },
  {
    // sixty-four, from the Angolan bank. Carves boats too small to sit in, and gives the best ones away
    id: 'cuando-2',
    name: 'Kapalu',
    hand: 'right',
    moves: 'careful',
    spot: 'carver',
    rival: { cord: 'string', skill: 0.34, style: 'waiter', shout: 'p09', ripper: rip('cuando-2', 'Splinter', 'tortoise trio cog marble', ['#b97f52', '#1f8a8f', '#ffe2a0'], 'fern', 'none', 20), says: { hi: ['Senta-te. Or stand, and battle.', 'This wood is older than me.'], won: ['Devagar, devagar. That is how.'], lost: ['Good hands! Do you carve?'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', jaw: 0, jowl: 0.4, rest: 'warm', eyes: 'gentle', eyeSize: 0.95, brows: 'thick', browSize: 1, browY: 0.1, nose: 'long', noseSize: 0.6, mouth: 'full', lashes: 0.3, blush: 0.3, creases: 0.55, brow: '#b8aeb4', beard: { style: 'short', color: '#cfc6ca' } }, // prettier-ignore
      hair: { style: 'fuzz', color: '#bdb3ba', color2: '#e8e0e4' },
      body: { skin: SKIN.dark, height: 1.72, weight: -0.4, shoulders: 0.3, age: 64 },
      wear: { hat: null, top: { id: 'oxford', colors: { main: '#e2894f', stripe: '#c96f3c', collar: '#fff1d6', placket: '#e99a64', cuff: '#c96f3c', button: '#fff1d6', tee: '#fff6ea' } }, bottom: { id: 'worker', colors: { main: '#4a5a78', pocket: '#5a6b8a', seam: '#38465f' } }, shoes: shoe('#6f4a3c'), extra: [] }, // prettier-ignore
    },
    wears: ({ head }) => sunhat(head, '#e8cf9a', '#a8683f'),
  },
  {
    // thirty-eight. Cooks for whoever is hungry, whatever language they are hungry in
    id: 'cuando-3',
    name: 'Mwangala',
    hand: 'right',
    moves: 'heavy',
    spot: 'cook',
    rival: { cord: 'chain', skill: 0.41, style: 'wall', shout: 'p10', ripper: rip('cuando-3', 'Big Pot', 'dumpling ring brick cone', ['#2f62b8', '#ff8558', '#fff1d6'], 'dots', 'heart', 30), says: { hi: ['Eat first? No? Then battle.', 'The pot can wait. A minute.'], won: ['Ha! Now you eat.'], lost: ['You had two plates. I knew it.'] } }, // prettier-ignore
    look: {
      face: { shape: 'heart', cheeks: 0.8, chub: 0.5, rest: 'grin', eyes: 'bean', eyeSize: 1.02, brows: 'arch', browSize: 0.9, nose: 'soft', noseSize: 0.45, mouth: 'wide', lashes: 0.9, blush: 0.45, brow: '#1d141c' }, // prettier-ignore
      hair: { style: 'tot', color: '#241a22', color2: '#4a3a44' },
      body: { skin: SKIN.brown, height: 1.66, weight: 1.2, shoulders: 0.3, age: 38 },
      wear: { hat: null, top: { id: 'blouse', colors: { main: '#1f8a8f', dot: '#ffc93f', apron: '#fff1dc', pin: '#e2492f', trim: '#ffc93f' } }, bottom: { id: 'apronskirt', colors: { main: '#e2492f', apron: '#fff1dc', pin: '#ffc93f' } }, shoes: shoe('#22264f'), extra: [] }, // prettier-ignore
    },
    wears: ({ head }) => wrap(head, '#ffb23e', '#e2492f', 0.5),
  },
  {
    // twenty-four. Counts lechwe for a living: every spring, all of them, from a boat
    id: 'cuando-4',
    name: 'Nalishebo',
    hand: 'right',
    moves: 'steady',
    spot: 'maps',
    rival: { cord: 'zip', skill: 0.47, style: 'mirror', shout: 'p03', ripper: rip('cuando-4', 'Six Hundred', 'horse hook gyro needle', ['#cf8546', '#fbe8cc', '#22264f'], 'stripes', 'one', 45), says: { hi: ['Six hundred and three. Your turn.', 'Hush. Then hit me.'], won: ['I counted your hits. Four.'], lost: ['Write that down. No, I will.'] } }, // prettier-ignore
    look: {
      face: { shape: 'oval', cheeks: 0.4, rest: 'easy', eyes: 'almond', eyeSize: 1.04, brows: 'soft', browSize: 0.95, nose: 'soft', noseSize: 0.4, mouth: 'full', lashes: 0.9, blush: 0.4, brow: '#1d141c' }, // prettier-ignore
      hair: { style: 'braid', color: '#241a22', color2: '#4a3a44', tie: '#ff8558' },
      body: { skin: SKIN.deep, height: 1.74, weight: -0.2, shoulders: 0.4, age: 24 },
      wear: { hat: { id: 'cap', colors: { main: '#1f8a8f', brim: '#166a74', logo: '#ffc93f', button: '#ffc93f', seam: '#166a74' } }, top: { id: 'pushed', colors: { main: '#fff1d6', trim: '#ff8558', rib: '#ff8558', stripe: '#ff8558' } }, bottom: { id: 'cargo', colors: { main: '#7f8a4c', pocket: '#8f9a5a', seam: '#66703a' } }, shoes: boot('#a8683f'), extra: [] }, // prettier-ignore
    },
    wears: ({ chest }) => binoculars(chest),
  },
  {
    // forty-six. The canteen is hers, and so is every record in it
    id: 'cuando-5',
    name: 'Luzia',
    hand: 'left',
    moves: 'flowing',
    spot: 'barwoman',
    rival: { cord: 'chain', skill: 0.53, style: 'dancer', shout: 'p02', ripper: rip('cuando-5', 'Sexta-Feira', 'colibri wing halo marble', ['#e4487f', '#ffc93f', '#22264f'], 'rays', 'bolt', 60), says: { hi: ['Mais um! Another one!', 'One song long. No longer.'], won: ['Obrigada! Come back Friday.'], lost: ['Ai! On the house, then.'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.6, chub: 0.2, rest: 'grin', eyes: 'natural', eyeSize: 1, brows: 'arch', browSize: 1.05, nose: 'button', noseSize: 0.4, mouth: 'wide', lashes: 1, blush: 0.45, creases: 0.2, brow: '#1d141c' }, // prettier-ignore
      hair: { style: 'cloud', color: '#2a1c24', color2: '#5a4048' },
      body: { skin: SKIN.brown, height: 1.7, weight: 0.7, shoulders: 0.2, age: 46 },
      wear: { hat: null, top: { id: 'airy', colors: { main: '#e4487f', collar: '#ffc93f', trim: '#ffc93f', cuff: '#ffc93f', seam: '#c23468' } }, bottom: { id: 'flares', colors: { main: '#22264f', pocket: '#30366a', seam: '#181b3c' } }, shoes: shoe('#ffc93f'), extra: [] }, // prettier-ignore
    },
    wears: ({ chest }) => beads(chest, ['#ffc93f', '#fff1d6', '#1f8a8f'], 0.0125),
  },
];
/** thirty-three, a ranger. Walks behind the elephants for days, and knows them by the holes in their ears */
export const HERO = {
  id: 'cuando-hero',
  name: 'Sitali',
  hand: 'right',
  moves: 'steady',
  spot: 'hero',
  rival: { cord: 'crank', skill: 0.36, style: 'wall', shout: 'p06', ripper: rip('cuando-hero', 'Old Friend', 'elephant hammer boulder rubber', ['#94838f', '#e2492f', '#ffe2a0'], 'patches', 'paw', 90), says: { hi: ['She waited for you, I think.', 'Stand still. Now battle.'], won: ['Nobody moves her. Nobody.'], lost: ['Look, she likes you!'] } }, // prettier-ignore
  look: {
    face: { shape: 'square', jaw: 0.2, cheeks: 0.3, rest: 'warm', eyes: 'tall', eyeSize: 0.98, brows: 'thick', browSize: 1, nose: 'straight', noseSize: 0.5, mouth: 'wide', lashes: 0.5, blush: 0.3, brow: '#1d141c', beard: { style: 'short', color: '#241a22' } }, // prettier-ignore
    hair: { style: 'crew', color: '#241a22', color2: '#4a3a44' },
    body: { skin: SKIN.dark, height: 1.9, weight: 0.8, shoulders: 1.4, neck: 0.3, age: 33 },
    wear: { hat: null, top: { id: 'chore', colors: { main: '#7f8a4c', pocket: '#8f9a5a', collar: '#66703a', button: '#ffc93f', tee: '#fff1d6', seam: '#66703a' } }, bottom: { id: 'worker', colors: { main: '#5a4a48', pocket: '#6a5856', seam: '#463a3a' } }, shoes: boot('#6f4a3c'), extra: [] }, // prettier-ignore
  },
  wears: ({ head }) => sunhat(head, '#7f8a4c', '#e2492f'),
};
/** thirty-four. Builds boats, takes everybody over the river, and knows every hippo by its ears */
export const RIPLORD = {
  id: 'cuando-riplord',
  name: 'Inonge Mubita',
  hand: 'right',
  moves: 'steady',
  spot: 'lord-boat',
  at: [
    ['lord-boat', 'plane', 150, { with: { bench: 0.87 } }],
    ['lord-water', 'calm', 45],
    ['lord-boat', 'plane', 90, { with: { bench: 0.87 } }],
    ['lord-water', 'peer', 25],
  ],
  early: ['Ears like leaves: that is Grandmother.', 'Take a boat. The river talks to you.', 'This plank first. Go over, come back.'],
  ready: 'The river is quiet. So are we. Come.',
  beaten: 'You came like water. Take a boat, friend!',
  card: { line: 'Knows every hippo by its ears' },
  rival: {
    cord: 'crank',
    skill: 0.76,
    style: 'crocodile',
    shout: 'p08',
    ripper: { ...rip('cuando-riplord', 'Quiet Water', 'crocodile boss_cuando buoy paddle', [], '', '', 95), paint: { ...BOSS_PAINT.crocodile, finish: 'glaze', sticker: 'crest_cuando' } }, // prettier-ignore
    says: { hi: ['Quiet Water has all day.'], won: ['A log, you thought. Everybody does.', 'When it lies still, do not come close.'], lost: ['Ha! You looked twice. Very good!'] }, // prettier-ignore
  },
  look: {
    face: { shape: 'oval', cheeks: 0.5, jowl: 0.15, rest: 'warm', eyes: 'gentle', eyeSize: 1, brows: 'arch', browSize: 1, browY: 0.1, nose: 'broad', noseSize: 0.45, mouth: 'full', lashes: 0.8, blush: 0.4, creases: 0.1, brow: '#2a1f28' }, // prettier-ignore
    hair: { style: 'crew', color: '#2a1f28', color2: '#593338' },
    body: { skin: SKIN.dark, height: 1.78, weight: 0.5, shoulders: 1.0, neck: 0.2, age: 34 },
    wear: {
      hat: null,
      top: { id: 'blouse', fabric: 'river', colors: { main: '#00666c', trim: '#ffc249' } },
      bottom: { id: 'longskirt', colors: { main: '#00666c' } },
      shoes: shoe('#4a3440'),
      extra: [],
    },
  },
  wears: ({ head, chest }) => {
    wrap(head, '#ffc93f', '#166a74', -0.6);
    for (let i = 1; i < head.P.length; i += 3) head.P[i] += 0.04;
    beads(chest, ['#f67e28', '#ffe2a0', '#7c9849'], 0.012);
    for (const s of [-1, 1]) {
      head.rope([[s * 0.08, 0.021, 0], [s * 0.099, 0, 0.014]], 0.005, '#ffbf27', { n: 4 });
      head.ring(0.026, 0.006, '#ffbf27', [s * 0.099, -0.022, 0.014], { n: 14, rot: [0, s * 0.5, 0] });
    }
  },
};
/** who else is here: they talk, and cheer */
export const OTHERS = [
  {
    // seven. Goalkeeper, striker and referee
    id: 'cuando-nando',
    name: 'Nando',
    hand: 'right',
    moves: 'eager',
    look: {
      face: { shape: 'round', cheeks: 1, chub: 0.3, long: -0.05, rest: 'smile', eyes: 'round', eyeSize: 1.04, gap: 1.05, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'small', lashes: 0.7, blush: 0.4, brow: '#1d141c', plaster: 1 }, // prettier-ignore
      hair: { style: 'fuzz', color: '#241a22', color2: '#4a3a44' },
      body: { skin: SKIN.brown, height: 1.2, weight: 0, shoulders: -0.3, age: 7, limbs: { leg: 0.93, arm: 0.95, hand: 0.95 } },
      wear: { hat: null, top: { id: 'jersey', colors: { main: '#e2492f', cuff: '#22264f', trim: '#22264f' }, print: 'none' }, bottom: { id: 'crop', colors: { main: '#22264f', pocket: '#30366a', seam: '#181b3c' } }, shoes: { id: 'runner' }, extra: [] }, // prettier-ignore
    },
  },
  {
    // twenty-nine. A teacher on one bank, a midfielder on the other
    id: 'cuando-teresa',
    name: 'Teresa',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'oval', cheeks: 0.5, rest: 'grin', eyes: 'almond', eyeSize: 1, brows: 'soft', browSize: 0.95, nose: 'soft', noseSize: 0.4, mouth: 'wide', lashes: 0.9, blush: 0.45, brow: '#1d141c' }, // prettier-ignore
      hair: { style: 'bun', color: '#241a22', color2: '#4a3a44', tie: '#7fd0b4' },
      body: { skin: SKIN.honey, height: 1.72, weight: 0.1, shoulders: 0.3, age: 29 },
      wear: { hat: null, top: { id: 'short', colors: { main: '#7fd0b4', trim: '#22264f' }, print: 'none' }, bottom: { id: 'track', colors: { main: '#e4487f', stripe: '#fff1d6', seam: '#c23468' } }, shoes: { id: 'runner', colors: { main: '#fff4e0', side: '#ffc93f', toe: '#f2e2c4', heel: '#e4487f' } }, extra: [] }, // prettier-ignore
    },
  },
  {
    // fifty-six. Nets by day, bass by night
    id: 'cuando-domingos',
    name: 'Domingos',
    hand: 'left',
    moves: 'heavy',
    look: {
      face: { shape: 'square', cheeks: 0.4, jowl: 0.4, rest: 'kind', eyes: 'crescent', eyeSize: 0.98, brows: 'thick', browSize: 1.05, nose: 'straight', noseSize: 0.6, mouth: 'plain', lashes: 0.3, blush: 0.3, creases: 0.4, brow: '#3a2c36', stache: { color: '#3a2c36' } }, // prettier-ignore
      hair: { style: 'crew', color: '#4a3c46', color2: '#8a7c86' },
      body: { skin: SKIN.dark, height: 1.8, weight: 1.3, shoulders: 1.0, age: 56 },
      wear: { hat: { id: 'flatcap', colors: { main: '#a8683f', band: '#8a5236' } }, top: { id: 'polo', colors: { main: '#2f62b8', collar: '#fff1d6', placket: '#264f98', cuff: '#264f98', button: '#fff1d6', sheen: '#3f74cc' } }, bottom: { id: 'canvas', colors: { main: '#c9a878', pocket: '#bb9868', seam: '#a98658' } }, shoes: shoe('#3a2f48'), extra: [] }, // prettier-ignore
    },
  },
  {
    // seventy. Came for one night in 1981
    id: 'cuando-muyunda',
    name: 'Muyunda',
    hand: 'right',
    moves: 'careful',
    look: {
      face: { shape: 'long', jowl: 0.7, ears: 1.15, rest: 'kind', eyes: 'gentle', eyeSize: 0.92, brows: 'thick', browSize: 1.1, browY: 0.1, nose: 'broad', noseSize: 0.6, mouth: 'plain', lashes: 0.2, blush: 0.25, creases: 0.65, brow: '#d8ced4', glasses: { shape: 'round', color: '#22264f' } }, // prettier-ignore
      hair: { style: 'ebb', color: '#d8d0d6', color2: '#ffffff' },
      body: { skin: SKIN.deep, height: 1.74, weight: 0, shoulders: 0, age: 70 },
      wear: { hat: null, top: { id: 'cardigan', colors: { main: '#a8683f', blouse: '#fff1dc', trim: '#22264f' } }, bottom: { id: 'pleated', colors: { main: '#5a5a7a', pocket: '#66668a', seam: '#48486a' } }, shoes: shoe('#3a2f48'), extra: [] }, // prettier-ignore
    },
  },
  {
    // nineteen. Learns the engine of the truck by heart
    id: 'cuando-akende',
    name: 'Akende',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'oval', jaw: 0, rest: 'easy', eyes: 'natural', eyeSize: 1.02, brows: 'thick', browSize: 0.9, nose: 'straight', noseSize: 0.5, mouth: 'full', lashes: 0.5, blush: 0.3, brow: '#1d141c' }, // prettier-ignore
      hair: { style: 'fuzz', color: '#2f2028', color2: '#d98f55' },
      body: { skin: SKIN.brown, height: 1.83, weight: -0.6, shoulders: 0.5, age: 19 },
      wear: { hat: { id: 'capback', colors: { main: '#ffc93f', brim: '#e2a42a', logo: '#ffc93f', button: '#e2492f', seam: '#e2a42a' } }, top: { id: 'close', colors: { main: '#fff1d6', trim: '#2f62b8', sheen: '#ffffff', band: '#2f62b8' } }, bottom: { id: 'worker', colors: { main: '#c9543a', pocket: '#d96a4c', seam: '#a8432e' } }, shoes: boot('#4a3440'), extra: [] }, // prettier-ignore
    },
  },
  {
    // fifty-two, from Lusaka, on holiday. Has seen eleven elephants and one goat
    id: 'cuando-beatrice',
    name: 'Beatrice',
    hand: 'right',
    moves: 'flowing',
    look: {
      face: { shape: 'heart', cheeks: 0.7, chub: 0.4, rest: 'grin', eyes: 'bean', eyeSize: 1, brows: 'arch', browSize: 0.95, nose: 'soft', noseSize: 0.5, mouth: 'wide', lashes: 0.9, blush: 0.45, creases: 0.25, brow: '#1d141c', glasses: { shape: 'square', color: '#e2492f' } }, // prettier-ignore
      hair: { style: 'bob', color: '#2a1c24', color2: '#5a4048' },
      body: { skin: SKIN.brown, height: 1.62, weight: 0.8, shoulders: 0, age: 52 },
      wear: { hat: null, top: { id: 'wind', colors: { main: '#ff8558', band: '#fff1d6', rib: '#e2694a', zip: '#fff1d6', lapel: '#fff1d6', tee: '#1f8a8f', collar: '#e2694a' } }, bottom: { id: 'taper', colors: { main: '#e8d2a4', pocket: '#dcc490', seam: '#c4aa78' } }, shoes: { id: 'runner', colors: { main: '#e2492f', side: '#fff4e0', toe: '#c93a24', heel: '#ffc93f' } }, extra: [] }, // prettier-ignore
    },
    wears: ({ head, chest }) => (sunhat(head, '#fff1d6', '#1f8a8f'), shawl(chest, '#ffc93f', '#e2492f')),
  },
];
const who = (l) => l.map((id) => [...LOCALS, ...OTHERS].find((p) => p.id === 'cuando-' + id));
export const FOLK = withMore({
  spot: 'main',
  bowl: true,
  cast: [],
  riplord: RIPLORD,
  // the first here come first to watch a battle; whoever keeps a fire, a counter or the other bank alive is last
  people: who([1, 4, 'akende', 'beatrice', 'muyunda', 3, 'teresa', 'nando', 2, 'domingos', 5]),
  gather: ['watch'],
  rounds: {
    'cuando-1': [['bait', 'peer', 80], ['watch-4', 'cheer', 50, { run: 1 }], ['bait', 'calm', 30]],
    'cuando-2': [['carver', 'plane', 120, { with: { bench: 0.79 } }], ['carver', 'idle', 30]],
    'cuando-3': [['cook', 'cook', 120], ['cook', 'keep', 50]],
    'cuando-4': [['maps', 'draw', 110], ['landing', 'peer', 30], ['watch-1', 'watch', 50]],
    'cuando-5': [['barwoman', 'keep', 90], ['barwoman', 'groove', 60]],
    'cuando-nando': [['ball', 'practise', 60], ['beach', 'play', 40, { run: 1 }]],
    'cuando-teresa': [['ball-2', 'stretch', 50], ['beach', 'calm', 40], ['table-b', 'sit', 60]],
    'cuando-domingos': [['nets', 'knot', 120], ['table-a', 'sit', 70]],
    'cuando-muyunda': [['log-a', 'nod', 160], ['log-a', 'eatsit', 40]],
    'cuando-akende': [['truck', 'mend', 80], ['counter', 'idle', 40], ['watch-3', 'watch', 80]],
    'cuando-beatrice': [['landing-2', 'photo', 50], ['yard-look', 'peer', 30], ['watch-5', 'cheer', 70]],
  },
  chats: [['cuando-4', 'cuando-akende', 'fire', 30], ['cuando-teresa', 'cuando-domingos', 'house', 32]], // prettier-ignore
  duelists: ['cuando-3', 'cuando-4', 'cuando-1'],
  every: 2, // half the time the bowl is free for you
  tight: true,
  kids: [], // the two of them have work to do
  pace: { 'cuando-1': [1.1, 2.4], 'cuando-nando': [1.05, 2.3], 'cuando-muyunda': [0.65, 1], 'cuando-2': [0.75, 1.1] },
  front: { 'table-a': [0, 0.7], 'table-b': [0, -0.7] },
  words: {
    'cuando-1': [['It was THIS big.'], ['The worm is called Peter.']],
    'cuando-2': [['Every boat wants to float.'], ['This one is for the goat.']],
    'cuando-3': [['Bream and buhobe. Sit.'], ['Who ate from the pot?']],
    'cuando-4': [['Eleven elephants. No, twelve.'], ['The giraffe is new.']],
    'cuando-5': [['Bom dia! Or boa tarde?'], ['The radio likes you.']],
    'cuando-nando': [['Golo! That counts.'], ['The goat is my defender.']],
    'cuando-teresa': [['I teach here, I play there.'], ['Mind the hippos on your way.']],
    'cuando-domingos': [['A net has more holes than string.'], ['Friday I play bass.']],
    'cuando-muyunda': [['I came for one night. In 1981.'], ['Listen. That is Grandmother.']],
    'cuando-akende': [['She starts when she likes.'], ['Slow is her first gear. Also her last.']],
    'cuando-beatrice': [['Did you see that? Did you SEE that?'], ['I have four hundred photos of one egret.']],
  },
}, more(SKIN)); // prettier-ignore
