// Every part there is, what it costs, what it does, and how a Lil Ripper becomes numbers for the simulation. Plain data, runs in node.
//
//   PARTS.crown ..                            everything a player can have, in the order of IDS. What belongs to a Riplord is not in it
//   LOOKS.topper ..                           patterns, stickers, finishes, trails, toppers (looks.js)
//   part('crown', 'saw')  part('topper', id)  one of them, a look too, a Riplord's too (`boss: true`). Or undefined
//   ownable(slot, id)                         could it ever be yours: false for what is a Riplord's
//   strengthOf(ripper, how)                   how strong it is, one whole number
//   statsOf(ripper, how)                      the four numbers a player sees, 5 to 95. They add up to its strength
//                                             how: { fair: true } as in a cup and against friends, { strength: 230 } brought to that
//   partsOf(region)                           the parts that come from a region
//   check(ripper)                             anything from a save or the network goes through this. A clean copy or null, never throws
//   specOf(ripper, { person, cord, ..how })   what the simulation reads: numbers only, always the keys of SPEC_KEYS, in that order
//
// The stats of a part are what it is like, not how strong it is: power, stamina, speed, weight, they add up to 0, every part is a trade. How
// strong it is comes from its step, and what opens it and what it costs too: strength.js, nowhere else.
// How a part feels (teeth, recoil, stealing, how a tip moves, the timing of a cord) is physics and lives in one place, KIND in sim/rules.js,
// where it can be tuned while playing. The lines here must stay true to it.
// The rest of it: new.js (five new places), riplords.js, looks.js.
import { FINISHES, IDS, PATTERNS, RARITY, STATS, STICKERS, TOPPERS, TRAILS, blank, bondLevel } from '../words.js';
import { CAST, SIGS, personOf } from '../../cast/index.js';
import { entryOf } from '../../cast/made.js';
import { NAME_MAX, cleanName, isOffensiveName } from '../../cast/names.js';
export { NAME_MAX, cleanName, isOffensiveName };
import { KIND } from '../sim/rules.js';
import { coreTier, deed, found, met, say, st } from './kinds.js';
import { FAIR, TABLE, origin, TIERS, tierAt, reckon } from './strength.js';
import { NEW_CORES, NEW_CROWNS, NEW_TIPS, NEW_WEIGHTS } from './new.js';
import { BOSS_CORES, BOSS_CROWNS } from './riplords.js';
import { LOOKS } from './looks.js';
export { LOOKS };
export { FAIR, TABLE, among, strengthAt } from './strength.js';

const CROWNS = {
  trio: {
    name: 'Three Teeth',
    line: 'Crack your rival with three chunky teeth.',
    rarity: 'common',
    price: 100,
    lock: null,
    stats: st(4, -2, -2, 0),
  },
  petal: {
    name: 'Daisy',
    line: 'Soak up big hits with soft round petals.',
    rarity: 'common',
    price: 140,
    lock: null,
    stats: st(-6, 10, -2, -2),
  },
  ring: {
    name: 'Doughnut',
    line: 'Let rivals glance off your smooth, round rim.',
    rarity: 'common',
    price: 160,
    lock: null,
    stats: st(-10, 10, -2, 2),
  },
  saw: {
    name: 'Pizza Cutter',
    line: 'Carve into your rival with a razor-sharp rim.',
    stats: st(8, -8, 6, -6),
  },
  hook: {
    name: 'Can Opener',
    line: 'Steal health with every good hit.',
    stats: st(0, -4, 10, -6),
  },
  hammer: {
    name: 'Mallet',
    line: 'Land crushing hits, but fly far when you’re hit.',
    stats: st(22, -16, -14, 8),
  },
  wing: {
    name: 'Ceiling Fan',
    line: 'Scoop your rival into the air with a good hit.',
    stats: st(6, -2, 10, -14),
  },
  bramble: {
    name: 'Bramble',
    line: 'Make your rival pay for every hit.',
    stats: st(10, -4, 2, -8),
  },
  churro: {
    name: 'Churro',
    line: 'Scrape your rival with crunchy sugar ridges.',
    city: 'mexico',
    stats: st(6, -6, -2, 2),
  },
  fins: {
    name: 'Surf Fins',
    line: 'Slide in low and toss your rival upward.',
    city: 'malibu',
    stats: st(2, 2, 8, -12),
  },
};
const WEIGHTS = {
  washer: {
    name: 'Washer',
    line: 'Count on a steady spin and no surprises.',
    rarity: 'common',
    price: 100,
    lock: null,
    stats: st(0, 2, -2, 0),
  },
  cog: {
    name: 'Cog',
    line: 'Trade a little stamina for a lot more punch.',
    stats: st(10, -8, -4, 2),
  },
  brick: {
    name: 'Brick',
    line: 'Plant yourself like a wall and refuse to budge.',
    rarity: 'common',
    price: 180,
    lock: null,
    stats: st(2, -2, -12, 12),
  },
  feather: {
    name: 'Feather',
    line: 'Dart around the bowl before hits can land.',
    stats: st(-4, 2, 14, -12),
  },
  halo: {
    name: 'Hula Hoop',
    line: 'Keep spinning long after your rival gets tired.',
    stats: st(-8, 16, -12, 4),
  },
  gyro: {
    name: 'Gyro',
    line: 'Snap upright again after every heavy hit.',
    stats: st(-12, 8, -6, 10),
  },
  pretzel: {
    name: 'Pretzel',
    line: 'Stay steady while hits crunch against you.',
    city: 'orem',
    stats: st(4, -6, -8, 10),
  },
  buoy: {
    name: 'Life Ring',
    line: 'Bob right back up every time you get knocked.',
    city: 'malibu',
    stats: st(-6, 4, -2, 4),
  },
  balloon: {
    name: 'Balloon',
    line: 'Float around lightly and outlast your rival.',
    city: 'anatolia',
    stats: st(-10, 10, 12, -12),
  },
};
const TIPS = {
  marble: {
    name: 'Marble',
    line: 'Roll wide, lazy loops around the bowl.',
    rarity: 'common',
    price: 100,
    lock: null,
    stats: st(0, 0, 2, -2),
  },
  cone: {
    name: 'Cone',
    line: 'Claim the middle and drift back every time.',
    rarity: 'common',
    price: 150,
    lock: null,
    stats: st(-4, 10, -8, 2),
  },
  flat: {
    name: 'Flat Foot',
    line: 'Race around at top speed until you run dry.',
    rarity: 'common',
    price: 170,
    lock: null,
    stats: st(8, -16, 12, -4),
  },
  rubber: {
    name: 'Eraser',
    line: 'Grip the bowl and turn exactly where you want.',
    stats: st(2, -10, 4, 4),
  },
  needle: {
    name: 'Needle',
    line: 'Balance on a pinpoint and spin for ages.',
    stats: st(-4, 14, -6, -4),
  },
  spring: {
    name: 'Bedspring',
    line: 'Hop over trouble and land ready for more.',
    stats: st(4, -4, 10, -10),
  },
  wheel: {
    name: 'Trolley Wheel',
    line: 'Charge in a straight line at blazing speed.',
    stats: st(12, -10, 10, -12),
  },
  whisk: {
    name: 'Cocoa Whisk',
    line: 'Whirl in tight curls without losing your grip.',
    city: 'mexico',
    stats: st(-2, -6, 8, 0),
  },
  cart: {
    name: 'Cart Wheel',
    line: 'Swerve in fast from an unexpected side.',
    city: 'orem',
    stats: st(6, -4, 8, -10),
  },
  chimney: {
    name: 'Fairy Chimney',
    line: 'Stand firm in the middle like ancient stone.',
    city: 'anatolia',
    stats: st(-6, 8, -12, 10),
  },
};
// a cord has no stats: it is only the first three seconds. For the shop it shows two numbers of the simulation, never copied by hand:
// power, the spin of a perfect rip, and window, the ticks either side of the beat that are perfect
const CORDS = {
  string: { name: 'Shoelace', line: 'Rip with a relaxed, easy rhythm.', rarity: 'common', price: 100, lock: null },
  zip: { name: 'Zip', line: 'Nail the timing easily for slightly less power.', rarity: 'uncommon', price: 250, lock: null },
  chain: { name: 'Bike Chain', line: 'Rip at full power if you can hit the beat.', rarity: 'rare', price: 500, lock: 'ouch' },
  crank: { name: 'Fishing Reel', line: 'Take a long, calm pull and land gently.', rarity: 'rare', price: 500, lock: 'beat' },
}; // prettier-ignore
const CORES = {
  schnauzer: {
    name: 'Schnauzer',
    line: 'Brave. Somebody is at the door!',
    ...coreTier('common'),
    lock: null,
    creature: 'schnauzer',
    stats: st(8, -6, 0, -2),
    trait: say('square', 'Planted paws', 'Plant all four paws and recover fast from big hits.'),
    special: say('squirrel', 'Squirrel!', 'Spot a squirrel and leap straight onto your rival.'),
    signature: say('doorbell', 'Doorbell!', 'Bark three times and charge with every bark.'),
    dream: { id: 'edge', line: 'Show ten visitors out, over the edge', need: 10 },
    lines: {
      happy: ['Woof! Handled.', 'The house is safe.', 'Did you see me?'],
      lost: ['I let them in.', 'My beard got wet.', 'I was being polite.'],
      polished: ['Mind the moustache.', 'Behind the ear. Yes.', 'Now I look important.'],
      hungry: ['Who goes there?', 'I heard something.', 'Was that the door?'],
      bond: ['I guard you now.', 'Your lap? My lap.'],
    },
    names: ['Pickle', 'Biscuit', 'Schnitzel', 'Sir Whiskers', 'Pretzel', 'Professor Woof'],
    paint: { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1', pattern: 'checks', sticker: 'paw' },
  },
  cat: {
    name: 'Cat',
    line: 'Fierce. Does as it likes.',
    ...coreTier('common'),
    lock: null,
    creature: 'cat',
    starter: 'Fierce',
    stats: st(8, -6, 0, -2),
    trait: say('feet', 'On its feet', 'Land paws first and recover fast from big hits.'),
    special: say('pounce', 'Pounce', 'Pounce on your rival and leave them dazed.'),
    signature: say('claws', 'Claw Storm', 'Slash your rival in three wild charges.'),
    dream: { id: 'edge', line: 'Push ten things over the edge', need: 10 },
    lines: {
      happy: ['Obviously.', 'I meant that.', 'You may clap.'],
      lost: ['I was asleep.', 'That never happened.', 'I let them.'],
      polished: ['Lower. Left. There.', 'Purr.', 'You may continue.'],
      hungry: ['Something moved.', 'I want that one.', 'Open the bowl.'],
      bond: ['You are my human.', 'Fine. You can stay.'],
    },
    names: ['Pickle', 'Biscuit', 'Lady Trouble', 'Gremlin', 'Socks', 'Sir Knocks'],
    paint: { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1', pattern: 'halves', sticker: 'star' },
  },
  crab: {
    name: 'Crab',
    line: 'Sturdy. Never in a hurry.',
    ...deed('frog'), // once the frog's: its deed kept that id, for everybody who has done it
    creature: 'crab',
    stats: st(-6, 10, -6, 2),
    trait: say('shell', 'Hard shell', 'Soften the first solid hit of each round.'),
    special: say('pinch', 'Pinch', 'Grab your rival in one claw and fling them away.'),
    signature: say('crush', 'Shell Crush', 'Haul your rival in and crush them in giant claws.'),
    dream: { id: 'slow', line: 'Win a battle without one dash', need: 1 },
    lines: {
      happy: ['Told you. Slowly.', 'Hm. Good.', 'Still here.'],
      lost: ['Too much noise.', 'I slipped sideways.', 'Hmpf.'],
      polished: ['Mind the claws.', 'Hm. Shiny.', 'Do the back.'],
      hungry: ['Pinch time.', 'Who needs a pinch?', 'I could pinch.'],
      bond: ['I like you. Quietly.', 'Come inside my shell.'],
    },
    names: ['Señor Rebote', 'Clamps', 'Grumbles', 'Sideways Sue', 'Pinchy', 'Old Reliable'],
    paint: { a: '#3f4bd1', b: '#ffd56b', c: '#ff7a59', pattern: 'rays', sticker: 'bolt' },
  },
  // the bluebird. It was a gull once, and keeps that id: saves, the net and the shaders know it by it
  gull: {
    name: 'Bluebird',
    line: 'Quick. Up before everybody.',
    ...coreTier('common'),
    lock: null,
    creature: 'bluebird',
    starter: 'Quick',
    stats: st(-2, 2, 4, -4),
    trait: say('glide', 'Glide', 'Skim over the rim without losing speed.'),
    special: say('swoop', 'Swoop', 'Ride up the wall and swoop down on your rival.'),
    signature: say('dive', 'Out of the Blue', 'Vanish into the sky and dive-bomb your rival.'),
    dream: { id: 'chips', line: 'Win in 25 seconds, before the worm gets away', need: 1 },
    lines: {
      happy: ['Tweet! I mean: yes!', 'What a morning!', 'Again! From the top!'],
      lost: ['I had a song ready.', 'Wind. It was wind.', 'Well. New day tomorrow.'],
      polished: ['Ooh. Do wings.', 'So fluffy now!', 'Mind the tuft.'],
      hungry: ['Up! Up! Up!', 'Now? Now? Now?', 'Up since five!'],
      bond: ['I made you a song.', 'My nest is with you.'],
    },
    names: ['Contessa', 'Early Bird', 'Blueberry', 'Doodle', 'Flapjack', 'Sky High'],
    paint: { a: '#8fd0ee', b: '#fff1d6', c: '#ffd56b', pattern: 'swirl', sticker: 'heart' },
  },
  puffer: {
    name: 'Puffer',
    line: 'Small, round, sure it is huge.',
    ...coreTier('uncommon'),
    lock: null,
    creature: 'puffer fish',
    stats: st(-6, 10, -4, 0),
    trait: say('spikes', 'Spiky', 'Prick every rival who dares to hit you.'),
    special: say('puff', 'Puff', 'Puff up and shove your rival across the bowl.'),
    signature: say('bigpuff', 'Big Puff', 'Swell to giant size and fill half the bowl.'),
    dream: { id: 'giant', line: 'Beat somebody twice its weight', need: 1 },
    lines: {
      happy: ['I was ENORMOUS!', 'Did they see me?', 'Biggest one here!'],
      lost: ['I was still small.', 'I need more air.', 'Pfff.'],
      polished: ['Careful. I am round.', 'Shine my big side.', 'Hee. Tickles.'],
      hungry: ['Send a big one!', 'I feel large today.', 'Bigger! Bring bigger!'],
      bond: ['You make me big.', 'I saved you air.'],
    },
    names: ['Tiny', 'Big Deal', 'Balloon', 'Mister Huge', 'Dumpling', 'Pop'],
    paint: { a: '#ffd56b', b: '#fff1d6', c: '#e8447a', pattern: 'dots', sticker: 'none' },
  },
  bulldog: {
    name: 'Bulldog',
    line: 'Looks angry. Wants a cuddle.',
    ...coreTier('uncommon'),
    lock: null,
    creature: 'bulldog',
    stats: st(8, -8, -10, 10),
    trait: say('stubborn', 'Stubborn', 'Dig in near the rim and resist every shove.'),
    special: say('charge', 'Charge', 'Lower your head and charge like a wrecking ball.'),
    signature: say('headlong', 'Headlong', 'Ricochet off the walls, faster with every charge.'),
    dream: { id: 'cuddle', line: 'Be polished ten times', need: 10 },
    lines: {
      happy: ['Good boy? Me?', 'Again! Again!', 'Woof. Excuse me.'],
      lost: ['Still a good boy?', 'I hit the wall.', 'Cuddle, please.'],
      polished: ['Leg is kicking!', 'Do not stop.', 'Best. Day. Ever.'],
      hungry: ['Grr. Please.', 'I will run at it.', 'Ball? No? Fight?'],
      bond: ['I sleep here now.', 'My person. Mine.'],
    },
    names: ['Meatball', 'Princess', 'Tank', 'Gravy', 'Mister Hugs', 'Doorstop'],
    paint: { a: '#ff7a59', b: '#4a2747', c: '#fff1d6', pattern: 'stripes', sticker: 'paw' },
  },
  moth: {
    name: 'Moth',
    line: 'Light, polite, drawn to trouble.',
    ...coreTier('rare'),
    lock: 'buddies',
    creature: 'moth',
    stats: st(-4, 8, 6, -10),
    trait: say('light', 'Light', 'Flutter clear of the first special each round.'),
    special: say('flutter', 'Flutter', 'Float over danger, then strike back hard.'),
    signature: say('lamp', 'Lamp Dance', 'Dance around a lamp and dart at your rival.'),
    dream: { id: 'flame', line: 'Dance with a flame, on a sticker or a chili', need: 1 },
    lines: {
      happy: ['Oh! We won? Oh!', 'So bright!', 'What a lovely fight.'],
      lost: ['I saw a light.', 'Thank you for having me.', 'Oh dear. Dusty.'],
      polished: ['Gently, please.', 'Oh, I am glowing.', 'Mind the fluff.'],
      hungry: ['Is it bright there?', 'May we fight?', 'I hear sparks.'],
      bond: ['You are my lamp.', 'I would circle you.'],
    },
    names: ['Dusty', 'Madame Fluff', 'Flicker', 'Velvet', 'Excuse Me', 'Mothilda'],
    paint: { a: '#b9a5e8', b: '#fff1d6', c: '#4a2747', pattern: 'rays', sticker: 'eye' },
  },
  chili: {
    name: 'Chili',
    line: 'Hot head. Hotter when things go badly.',
    ...coreTier('epic'),
    lock: 'notover',
    creature: 'chili with legs',
    stats: st(10, -8, 6, -8),
    trait: say('hot', 'Runs hot', 'Hit harder and harder as your health runs low.'),
    special: say('heat', 'Heat', 'Race around and leave a trail of fire.'),
    signature: say('redhot', 'Red Hot', 'Go red hot and set the bowl ablaze.'),
    dream: { id: 'cool', line: 'Be cool: win painted all in blue', need: 1 },
    lines: {
      happy: ['Too hot for them!', 'WHO IS NEXT?', 'Ha! Extra spicy!'],
      lost: ['I am NOT angry.', 'WATER!', 'Rematch! Now! NOW!'],
      polished: ['Careful. Hot.', 'Tsss.', 'Okay. That is nice.'],
      hungry: ['LET ME AT THEM!', 'I am boiling!', 'Now! Before I explode!'],
      bond: ['You are not mild.', 'I like you. LOUDLY.'],
    },
    names: ['Mild', 'Hot Sauce', 'Tiny Rage', 'Salsa', 'Señor Picante', 'Calm Down'],
    paint: { a: '#f2552c', b: '#ffd56b', c: '#4a2747', pattern: 'splash', sticker: 'flame' },
  },
  octopus: {
    name: 'Octopus',
    line: 'Thinks of eight things at once.',
    ...coreTier('legendary'),
    lock: 'cup3',
    creature: 'octopus',
    stats: st(-4, 4, -4, 4),
    trait: say('grippy', 'Grippy', 'Steal a little health with every good hit.'),
    special: say('ink', 'Ink', 'Squirt ink under your rival and watch them slide.'),
    signature: say('arms', 'Eight Arms', 'Reel your rival in with eight hungry arms.'),
    dream: { id: 'hats', line: 'A hat for each arm: battle in eight crowns', need: 8 },
    lines: {
      happy: ['As planned. All eight.', 'High eight!', 'Arm six did that.'],
      lost: ['Arm three was late.', 'Interesting. Again.', 'I have notes.'],
      polished: ['Seven more to go.', 'This one next.', 'Bliss, times eight.'],
      hungry: ['I have a plan.', 'I have eight plans.', 'Arms are itching.'],
      bond: ['Hold a hand. Any.', 'You are arm nine.'],
    },
    names: ['Professor', 'Handful', 'Inkling Jones', 'Octavia', 'Eight Ball', 'Tangles'],
    paint: { a: '#e8447a', b: '#8fe3cf', c: '#1e1b45', pattern: 'dots', sticker: 'one' },
  },
  // The World Tour opens creatures in Top Shelf by discovery or a local hero win.
  axolotl: {
    name: 'Axolotl',
    line: 'Never worried. Grows back.',
    ...found('mexico', 'Smiles under water, in Mexico City'),
    creature: 'axolotl',
    stats: st(0, 6, -4, -2),
    trait: say('regrow', 'Grows back', 'Grow back some health after every heavy hit.'),
    special: say('blub', 'Bubble', 'Blow a bubble that bounces the next hit away.'),
    signature: say('secondlife', 'Second Life', 'Fall out of the bowl and pop right back in.'),
    dream: { id: 'stage', line: 'Stand on a stage: battle in a cup final', need: 1 },
    lines: {
      happy: ['You were lovely too!', 'Look, a new toe!', 'Wheee! Again!'],
      lost: ['It grows back.', 'That was fun, though!', 'What lovely people.'],
      polished: ['Mind the frills. Hihi.', 'Bubbles!', 'You are so nice.'],
      hungry: ['Why not try?', 'They look lovely!', 'What could go wrong?'],
      bond: ['You are my favourite everybody.', 'Stay. I like you.'],
    },
    names: ['Bubbles', 'Don Pozo', 'Frilly', 'Encore', 'Rosa', 'No Problem'],
    paint: { a: '#e8447a', b: '#fff1d6', c: '#ff7a59', pattern: 'dots', sticker: 'heart' },
  },
  colibri: {
    name: 'Hummingbird',
    line: 'Eleven ideas a second.',
    ...met('mexico', 'The best in Mexico City never lands'),
    creature: 'hummingbird',
    stats: st(4, 2, 4, -10),
    trait: say('hover', 'Hovers', 'Regain health while you keep your distance.'),
    special: say('dart', 'Dart', 'Strike in a flash and zip back before they blink.'),
    signature: say('wings', 'Thousand Wings', 'Rise into the air and blast your rival with a gale.'),
    dream: { id: 'peace', line: 'Win in peace: no special, no own move', need: 1 },
    lines: {
      happy: ['Yes and also yes!', 'Done! Next! Done!', 'I had a plan! Eleven!'],
      lost: ['Wait, we started?', 'I thought of something else.', 'Next! Next!'],
      polished: ['Left wing! Right wing!', 'Are you done? Now?', 'Ooh. Quiet. Weird.'],
      hungry: ['Go! Did we go?', 'You were saying: battle!', 'Idea! Another idea!'],
      bond: ['I stood still. For you.', 'You finish my sentences.'],
    },
    names: ['Zipzip', 'Chispa', 'Blink', 'Miss Hurry', 'And Also', 'Jewel'],
    paint: { a: '#1f8a5f', b: '#fff1d6', c: '#e8447a', pattern: 'swirl', sticker: 'bolt' },
  },
  bee: {
    name: 'Bee',
    line: 'Has a list. You are on it.',
    ...found('orem', 'Follow the sugar, at the mall in Orem'),
    creature: 'bee',
    stats: st(4, 2, 8, -14),
    trait: say('busy', 'Busy', 'Get faster with every hit in a row.'),
    special: say('honey', 'Honey', 'Trap your rival in a puddle of sticky honey.'),
    signature: say('swarm', 'The Swarm', 'Call the whole hive to sting your rival.'),
    dream: { id: 'list', line: 'All in one: best rip, best block, special, own move', need: 1 },
    lines: {
      happy: ['Tick! Next one.', 'All done. Before lunch!', 'Exactly as planned.'],
      lost: ['That was not listed.', 'I will reschedule.', 'New list. Same plan.'],
      polished: ['Eleven o’clock: polish. Tick.', 'What flower?', 'Left side. Then right.'],
      hungry: ['Battle. Item one.', 'We are two minutes late!', 'Who is next? Name?'],
      bond: ['You are item one.', 'I kept Sunday free. You.'],
    },
    names: ['Miss Busy', 'Queenie', 'Item One', 'Honeybun', 'Overtime', 'Zumba'],
    paint: { a: '#ffd56b', b: '#4a2747', c: '#fff1d6', pattern: 'stripes', sticker: 'none' },
  },
  raptor: {
    name: 'Raptor',
    line: 'Tiny arms, very large plans.',
    ...met('orem', 'The star of the mall in Orem. Ask it'),
    creature: 'feathered raptor',
    stats: st(12, -10, 8, -10),
    trait: say('hunter', 'Hunter', 'Chase down a wounded rival at top speed.'),
    special: say('leap', 'Leap', 'Land on your rival, peck hard and kick off.'),
    signature: say('stampede', 'Stampede', 'Shake the bowl with five thundering leaps.'),
    dream: { id: 'film', line: 'Win like a film: ring out, big hit, a break', need: 1 },
    lines: {
      happy: ['Did you film that?', 'Hold for applause!', 'Seventy million years. Worth it.'],
      lost: ['Cut! Again!', 'That was the rehearsal.', 'My arms were busy.'],
      polished: ['Do the quiff. Carefully.', 'My good side. Both.', 'I cannot reach there.'],
      hungry: ['Today is my day!', 'Watch my entrance!', 'And... action!'],
      bond: ['You are in my film.', 'I waved. You missed it.'],
    },
    names: ['Big Day', 'Madam Star', 'Encore Rex', 'Sir Quiff', 'Take Two', 'Dino Dee'],
    paint: { a: '#3f4bd1', b: '#ff7a59', c: '#fff1d6', pattern: 'stripes', sticker: 'star' },
  },
  sealion: {
    name: 'Sea Lion',
    line: 'The ball has never fallen.',
    ...found('malibu', 'Claps for itself, somewhere in Malibu'),
    creature: 'sea lion',
    stats: st(-2, 0, -8, 10),
    trait: say('balance', 'Balance', 'Keep your balance when big hits land.'),
    special: say('bark', 'Bark', 'Bark so loudly that your rival tumbles back.'),
    signature: say('balltrick', 'Ball Trick', 'Juggle your rival on your nose and bat them away.'),
    dream: { id: 'balls', line: 'Two at once: two ring outs in one battle', need: 1 },
    lines: {
      happy: ['Thank you! Thank you!', 'Ha! Wait, the joke comes.', 'And the ball stayed up!'],
      lost: ['The ball did not fall.', 'We do not discuss it.', 'Tough crowd.'],
      polished: ['Not the ball!', 'Shine me for the show.', 'Ha! That tickles!'],
      hungry: ['Show time!', 'Watch the ball. Watch.', 'I know a joke!'],
      bond: ['You may hold the ball.', 'My best audience.'],
    },
    names: ['Ringmaster', 'Captain Arf', 'Never Fell', 'Biscotti', 'Slippers', 'Big Show'],
    paint: { a: '#1e1b45', b: '#fff1d6', c: '#f2552c', pattern: 'halves', sticker: 'star' },
  },
  pelican: {
    name: 'Pelican',
    line: 'Has a snack in there for you.',
    ...met('malibu', 'Best in Malibu, with a fish for a friend'),
    creature: 'pelican',
    stats: st(-8, 6, -2, 4),
    trait: say('bill', 'Deep bill', 'Cushion the first head-on dash of each round.'),
    special: say('scoop', 'Scoop', 'Scoop up your rival and spit them out.'),
    signature: say('splashdown', 'Splashdown', 'Crash down and send a wave to every wall.'),
    dream: { id: 'soup', line: 'Win five times in the Soup Bowl', need: 5 },
    lines: {
      happy: ['That calls for a snack!', 'Like in the old days!', 'I landed on purpose.'],
      lost: ['Have a sandwich.', 'Reminds me of a story.', 'My friend was asleep.'],
      polished: ['Mind the fish. A friend.', 'There is soup in there.', 'Oh, that is nice.'],
      hungry: ['Sit. No, battle first!', 'I packed for everybody.', 'Did I ever tell you?'],
      bond: ['Hop in. You fit.', 'I kept you lunch.'],
    },
    names: ['Big Gulp', 'Uncle Bill', 'Suitcase', 'Skipper', 'Second Lunch', 'Splash'],
    paint: { a: '#8fd0ee', b: '#ff7a59', c: '#fff1d6', pattern: 'halves', sticker: 'none' },
  },
  tortoise: {
    name: 'Tortoise',
    line: 'A hundred and four. No hurry.',
    ...found('anatolia', 'Waters its hair on Sundays, in Cappadocia'),
    creature: 'tortoise',
    stats: st(-10, 18, -18, 10),
    trait: say('old', 'Old and calm', 'Take hits calmly and lose less health.'),
    special: say('tuck', 'Tuck In', 'Hide in your shell and heal, too heavy to budge.'),
    signature: say('hundred', 'Hundred Years', 'Make your rival feel a hundred years old.'),
    dream: { id: 'century', line: 'Outlast three others', need: 3 },
    lines: {
      happy: ['There. No hurry.', 'I liked that one.', 'Good. Tea.'],
      lost: ['I have lost before. Nice.', 'Next century, then.', 'It was a good nap.'],
      polished: ['Careful with the sprout.', 'Slowly. Lovely.', 'That dust was old.'],
      hungry: ['When you are ready.', 'I am... coming.', 'Is it Sunday?'],
      bond: ['Stay a hundred years.', 'I will remember you.'],
    },
    names: ['Old Timer', 'Grandpa', 'Pebble', 'Yavaş', 'Sunday', 'Methuselah'],
    paint: { a: '#8fe3cf', b: '#1f8a5f', c: '#ffd56b', pattern: 'checks', sticker: 'none' },
  },
  horse: {
    name: 'Wild Horse',
    line: 'Where it stands there is wind.',
    ...met('anatolia', 'Always windy around it, in Cappadocia'),
    creature: 'wild horse',
    stats: st(6, -6, 6, -6),
    trait: say('free', 'Runs free', 'Gallop faster along the wall.'),
    special: say('kick', 'Kick', 'Turn around and buck your rival across the bowl.'),
    signature: say('herd', 'Wild Herd', 'Send a wild herd thundering through the bowl.'),
    dream: { id: 'mirror', line: 'Beat its mirror: the same crown and tip', need: 1 },
    lines: {
      happy: ['Did my hair move?', 'Once more, in slow motion!', 'We looked wonderful.'],
      lost: ['Hair still perfect.', 'The wind was late.', 'I stumbled beautifully.'],
      polished: ['Now the mane. Slowly.', 'Is there a mirror?', 'A little to the left.'],
      hungry: ['Feel that wind?', 'Open the gate!', 'My hooves itch.'],
      bond: ['You may brush me.', 'I came back. For you.'],
    },
    names: ['Windy', 'Yıldız', 'Gallop', 'Slow Motion', 'No Fence', 'Good Hair'],
    paint: { a: '#ff7a59', b: '#ffd56b', c: '#4a2747', pattern: 'splash', sticker: 'star' },
  },
  // ---- Great deeds unlock creatures for purchase (progress/achievements.js).
  frog: {
    name: 'Frog',
    line: 'Loud, damp, very pleased.',
    ...coreTier('common'),
    lock: null,
    creature: 'frog',
    starter: 'Sturdy',
    stats: st(-4, 8, -8, 4),
    trait: say('legs', 'Good legs', 'Bound over the rim without slowing down.'),
    special: say('hop', 'Big Hop', 'Leap over your rival and strike from behind.'),
    signature: say('choir', 'Frog Choir', 'Croak so loudly that your rival leaves the ground.'),
    dream: { id: 'bounce', line: 'Win on a Bedspring', need: 1 },
    lines: {
      happy: ['RIBBIT! Sorry. Ribbit.', 'I jumped SO far!', 'Again, but higher!'],
      lost: ['Splat. Classic.', 'I like puddles anyway.', 'Quiet ribbit.'],
      polished: ['Not too dry!', 'Oh! Cold hands!', 'Do my knees.'],
      hungry: ['My legs are ready!', 'Hop hop hop!', 'Can I croak first?'],
      bond: ['My lily pad. Your seat.', 'I sing for you. LOUD.'],
    },
    names: ['Ribbert', 'Puddles', 'Big Hop', 'Loud Larry', 'Moss', 'Splat'],
    paint: { a: '#1f8a5f', b: '#ffd56b', c: '#ff7a59', pattern: 'dots', sticker: 'none' },
  },
  hedgehog: {
    name: 'Hedgehog',
    line: 'Shy. Prickly by accident.',
    ...deed('hedgehog'),
    creature: 'hedgehog',
    stats: st(-6, 8, -4, 2),
    trait: say('prickles', 'Prickles', 'Make every hit on you sting back.'),
    special: say('curl', 'Curl Up', 'Curl up tight, then roll out like a cannonball.'),
    signature: say('pincushion', 'Pincushion', 'Fire rings of prickles in every direction.'),
    dream: { id: 'flower', line: 'Be a flower: win wearing the Daisy', need: 1 },
    lines: {
      happy: ['Was that me?', 'Oh! Oh my!', 'I opened one eye!'],
      lost: ['Sorry about the prickles.', 'I am a ball now.', 'It was dark in there.'],
      polished: ['Only the front, please.', 'With gloves? Good.', 'Nobody ever dared!'],
      hungry: ['If you come too.', 'I practised being brave.', 'Are they nice?'],
      bond: ['You can hug me. Slowly.', 'I uncurl for you.'],
    },
    names: ['Pins', 'Sorry', 'Mister Soft', 'Chestnut', 'Ouchie', 'Bramblina'],
    paint: { a: '#4a2747', b: '#ffd56b', c: '#8fe3cf', pattern: 'rays', sticker: 'heart' },
  },
  raccoon: {
    name: 'Raccoon',
    line: 'Found it. It was just there.',
    ...deed('raccoon'),
    creature: 'raccoon',
    stats: st(2, -6, 6, -2),
    trait: say('sticky', 'Sticky paws', 'Pocket a little health with every good hit.'),
    special: say('borrow', 'Borrow', 'Steal your rival’s special for yourself.'),
    signature: say('loot', 'Bin Day', 'Bury your rival in slippery, sticky, bouncy trash.'),
    dream: { id: 'pockets', line: 'Try on ten different parts', need: 10 },
    lines: {
      happy: ['Look what I found!', 'That was just lying there.', 'Finders, winners!'],
      lost: ['I still got a button.', 'I was never here.', 'Worth it. Shiny.'],
      polished: ['Not the pockets.', 'Is that cloth yours?', 'I wash first. Always.'],
      hungry: ['Ooh. What have they got?', 'It is dark enough.', 'Quick, before breakfast!'],
      bond: ['I found this. For you.', 'I would never borrow you.'],
    },
    names: ['Pockets', 'Bandita', 'Mister Mine', 'Bin Day', 'Lost and Found', 'Buttons'],
    paint: { a: '#b9a5e8', b: '#1e1b45', c: '#ffd56b', pattern: 'stripes', sticker: 'eye' },
  },
  snail: {
    name: 'Snail',
    line: 'On its way. Since Tuesday.',
    ...deed('snail'),
    creature: 'snail',
    stats: st(-8, 20, -18, 6),
    trait: say('home', 'Own home', 'Hunker down at home when big hits land.'),
    special: say('trail', 'Trail', 'Speed up and leave a slick trail of slime.'),
    signature: say('express', 'Express Snail', 'Break every speed limit for a few glorious seconds.'),
    dream: { id: 'fast', line: 'Be fast once: win in 20 seconds', need: 1 },
    lines: {
      happy: ['Did you see me zoom?', 'First! Ever!', 'Nyoom.'],
      lost: ['I am nearly there.', 'I was still arriving.', 'Home is right here.'],
      polished: ['Do the windows too.', 'Shiny house!', 'Wipe your feet.'],
      hungry: ['I left early.', 'Full speed. Any minute.', 'Hold on tight!'],
      bond: ['Come in. Small, but mine.', 'I was running to you.'],
    },
    names: ['Turbo', 'Nyoom', 'Tuesday', 'Mrs Hurry', 'Spiral', 'Any Minute'],
    paint: { a: '#ff7a59', b: '#b9a5e8', c: '#fff1d6', pattern: 'swirl', sticker: 'bolt' },
  },
  bat: {
    name: 'Bat',
    line: 'Afraid of the dark. Sings.',
    ...deed('bat'),
    creature: 'bat',
    stats: st(4, -2, 12, -14),
    trait: say('night', 'Night eyes', 'Grow more dangerous as your health fades.'),
    special: say('echo', 'Echo', 'Track down your rival by sound and slam in.'),
    signature: say('lightsout', 'Lights Out', 'Black out the bowl and strike from the dark.'),
    dream: { id: 'sunny', line: 'See the sun: win in three sunny colours', need: 1 },
    lines: {
      happy: ['Eek! We won! Eek!', 'I had my eyes shut!', 'La la LAAA!'],
      lost: ['Who switched it off?', 'Everything is upside down.', 'Leave the light on.'],
      polished: ['Wings are ticklish! Eek!', 'Warm cloth. Yes.', 'Other way up, please.'],
      hungry: ['Is it dark yet? No?', 'I will sing us in!', 'Hold my foot!'],
      bond: ['You are my night light.', 'I hang next to you.'],
    },
    names: ['Night Light', 'Eek', 'Umbrella', 'Diva', 'Flapjacks', 'Upside Dan'],
    paint: { a: '#4a2747', b: '#b9a5e8', c: '#ffd56b', pattern: 'halves', sticker: 'star' },
  },
  goat: {
    name: 'Goat',
    line: 'Stands anywhere. Eats the map.',
    ...met('timp', 'The best on Timpanogos eats the map'),
    creature: 'goat',
    stats: st(10, -6, -2, -2),
    trait: say('hooves', 'Sure hooves', 'Stand your ground at the edge of the bowl.'),
    special: say('butt', 'Headbutt', 'Back up, lower your horns and send them flying.'),
    signature: say('avalanche', 'Avalanche', 'Climb to the rim and bring the mountain down.'),
    dream: { id: 'top', line: 'Win three times on the Big Bump', need: 3 },
    lines: {
      happy: ['Meeeh! From up here!', 'Tasty. I mean, great.', 'I can see everything!'],
      lost: ['I meant to fall.', 'I ate the plan.', 'Meh.'],
      polished: ['Is that cloth tasty?', 'Behind the horns. Meeeh.', 'It was tasty.'],
      hungry: ['What is up there?', 'I climb. You rip.', 'I could eat a cord.'],
      bond: ['I saved you half. Paper.', 'Best view is with you.'],
    },
    names: ['Meh', 'Top Floor', 'Receipt', 'Heidi Ho', 'Cliff', 'Old Sock'],
    paint: { a: '#fff1d6', b: '#8fd0ee', c: '#f2552c', pattern: 'checks', sticker: 'none' },
  },
  dumpling: {
    name: 'Dumpling',
    line: 'Warm, soft, full of surprise.',
    ...deed('dumpling'),
    creature: 'dumpling',
    stats: st(-4, 6, -12, 10),
    trait: say('squish', 'Squishy', 'Pop back into shape and heal after a heavy hit.'),
    special: say('steam', 'Steam', 'Heal in a hot cloud that pushes your rival away.'),
    signature: say('basket', 'Whole Basket', 'Drop a whole basket of dumplings on your rival.'),
    dream: { id: 'sauce', line: 'Battle a chili. It goes so well together', need: 1 },
    lines: {
      happy: ['I am so warm now!', 'Boing!', 'Seconds, anybody?'],
      lost: ['Only a small dent.', 'I needed more minutes.', 'Pfff. Steam.'],
      polished: ['Careful. Filling.', 'Mm. Pinch my top.', 'You have warm hands.'],
      hungry: ['I am never hungry. Funny.', 'Fresh and ready!', 'Nobody expects me!'],
      bond: ['You are my filling.', 'Stay warm. With me.'],
    },
    names: ['Seconds', 'Steamy', 'Little Basket', 'Boing', 'Wonton Wanda', 'Pinch'],
    paint: { a: '#fff1d6', b: '#ffd56b', c: '#ff7a59', pattern: 'plain', sticker: 'heart' },
  },
  dragon: {
    name: 'Dragon',
    line: 'The last one. Hiccups fire.',
    ...deed('dragon'),
    creature: 'very small dragon',
    ...coreTier('legendary'),
    stats: st(8, -6, -8, 6),
    trait: say('embers', 'Embers', 'Heat up and speed up with every hit in a row.'),
    special: say('hiccup', 'Hiccup', 'Hiccup a ball of fire in your rival’s face.'),
    signature: say('fireworks', 'Fireworks', 'Set off fireworks right under your rival.'),
    dream: { id: 'friends', line: 'Meet ten kinds of Lil Ripper', need: 10 },
    lines: {
      happy: ['Hic! Hooray! Hic!', 'Everybody saw us!', 'I only singed one thing!'],
      lost: ['Hic. Oh well.', 'I have a thousand years.', 'Can we be friends?'],
      polished: ['Every scale? Really?', 'Purr. Hic. Sorry.', 'Not the nose! Hic!'],
      hungry: ['I waited so long!', 'Stand back. Hic!', 'Will they like me?'],
      bond: ['You came all this way.', 'You are my treasure.'],
    },
    names: ['Hiccup Harry', 'Ember', 'Sir Toast', 'Marshmallow', 'Last One', 'Oolong'],
    paint: { a: '#f2552c', b: '#ffd56b', c: '#1f8a5f', pattern: 'rays', sticker: 'flame' },
  },
};
const FROM = {
    crown: { ...CROWNS, ...NEW_CROWNS, ...BOSS_CROWNS },
    core: { ...CORES, ...NEW_CORES, ...BOSS_CORES },
    weight: { ...WEIGHTS, ...NEW_WEIGHTS },
    tip: { ...TIPS, ...NEW_TIPS },
    cord: CORDS,
  },
  PLAIN = { finish: 'clay', trail: 'none', topper: 'none' },
  /** which region a part comes from, and all that follows from it */
  place = (slot, id, p) => {
    if (slot === 'core' || slot === 'cord') return null;
    // the crown of a Riplord is as far along as whatever else comes from there. Nothing but their Lil Ripper brings it
    if (p.boss) {
      const { step } = TABLE.find((q) => q.id === p.place);
      return { step, region: p.place, way: '', rarity: TIERS[tierAt(step)].rarity };
    }
    const { step, region, way } = origin(slot, id);
    const { rarity, price } = TIERS[tierAt(step)];
    return { step, region, way, rarity, price, ...(step && { lock: 'way' }) };
  },
  /** the weight and the tip a region has: the Lil Ripper of its Riplord comes with them, and with the Riplord's own crown */
  best = (id) => Object.fromEntries(Object.values(TABLE.find((q) => q.id === id).parts).flat().filter(([slot]) => slot !== 'crown')),
  made = (slot, id, index, p) => {
    const from = place(slot, id, p);
    // Regions past the last listed step use the highest rarity.
    if (from?.step) from.rarity ??= RARITY.at(-1);
    return Object.freeze({
      id,
      slot,
      index,
      ...(slot === 'cord' ? { stats: st(0, 0, 0, 0) } : null),
      ...(p.ripper ? { names: [p.ripper] } : null),
      ...p,
      ...(p.lord ? { brings: { ...best(p.place), ...p.brings } } : null),
      ...from,
      ...(p.paint ? { paint: { ...PLAIN, ...p.paint } } : null),
    });
  },
  // an id that nobody has described yet: there, but nothing one can buy
  blankPart = (slot, id) => ({ ...Object.values(FROM[slot])[0], name: id, line: 'Not here yet', lock: 'later', given: true }), // prettier-ignore
  list = (slot) => IDS[slot].map((id, i) => made(slot, id, i, FROM[slot][id] || blankPart(slot, id)));
const ofCord = (id, k) => KIND.cord[id][KIND.cord.of.indexOf(k)];
for (const id in CORDS) Object.assign(CORDS[id], { power: ofCord(id, 'top'), window: ofCord(id, 'wide') });
const EVERY = {
    crown: list('crown'),
    core: list('core'),
    weight: list('weight'),
    tip: list('tip'),
    cord: list('cord'),
  },
  keep = (f) =>
    Object.freeze(Object.fromEntries(Object.entries(EVERY).map(([s, l]) => [s, Object.freeze(l.filter(f))])));
/** what is sold, or will be */
export const PARTS = keep((p) => !p.boss);
/** all that can be worn: the crowns of the Riplords, too. They come with a Lil Ripper and are never sold alone */
export const WORN = EVERY;
/** the three to choose from at the start, red, green and blue, and the gear everybody begins with. A core from the shop brings a set of this gear along */
export const STARTERS = ['cat', 'frog', 'gull'];
export const GEAR = Object.freeze({ crown: 'trio', weight: 'washer', tip: 'marble' });
export const isId = (slot, id) =>
  typeof id === 'string' && typeof slot === 'string' && Object.hasOwn(IDS, slot) && IDS[slot].includes(id);
const BY = Object.fromEntries(Object.entries({ ...EVERY, ...LOOKS }).map(([s, l]) => [s, new Map(l.map((p) => [p.id, p]))])); // prettier-ignore
/** one part or one look, or undefined */
export const part = (slot, id) => (typeof slot === 'string' && Object.hasOwn(BY, slot) ? BY[slot].get(id) : undefined);
export const isLook = (slot) => typeof slot === 'string' && Object.hasOwn(LOOKS, slot);
/** could it ever be yours */
export const ownable = (slot, id) => {
  const p = part(slot, id);
  return !!p;
};

/** the parts of a region, those its people open first */
export const partsOf = (region) =>
  Object.values(TABLE.find((q) => q.id === region)?.parts || {}).flatMap((l) => l.map(([slot, id]) => part(slot, id)));

const ON = ['crown', 'core', 'weight', 'tip'],
  /** Unknown parts count as nothing. fair goes before everything else: whoever says so means everybody */
  sumOf = (r, { fair = false, strength = 0 } = {}) =>
    reckon({
      parts: Object.fromEntries(ON.map((s) => [s, part(s, r?.[s])])),
      steps: r?.steps,
      bond: bondLevel(r?.bond),
      strength: fair ? FAIR.strength : strength,
    });
export const strengthOf = (r, how) => sumOf(r, how).strength;
export const statsOf = (r, how) => sumOf(r, how).stats;

// ---- anything from outside
const whole = (v, max) => (typeof v === 'number' && v > 0 ? Math.min(max, Math.floor(v)) : 0),
  hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d),
  one = (all, v, d) => (typeof v === 'string' && all.includes(v) ? v : d),
  own = (o, k) => (o !== null && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
/** paint, with whatever is wrong taken from `d` */
export function checkPaint(p, d = blank().paint) {
  return {
    a: hex(own(p, 'a'), d.a),
    b: hex(own(p, 'b'), d.b),
    c: hex(own(p, 'c'), d.c),
    pattern: one(PATTERNS, own(p, 'pattern'), d.pattern),
    sticker: one(STICKERS, own(p, 'sticker'), d.sticker),
    finish: one(FINISHES, own(p, 'finish'), d.finish || 'clay'),
    trail: one(TRAILS, own(p, 'trail'), d.trail || 'none'),
    topper: one(TOPPERS, own(p, 'topper'), d.topper || 'none'),
  };
}
/** A clean copy with exactly the fields of blank(), or null when it is no Lil Ripper at all (no known core).
 *  Unknown gear becomes the ordinary one, a bad name the first of its core */
export function check(r) {
  try {
    if (r === null || typeof r !== 'object' || Array.isArray(r)) return null;
    const core = part('core', own(r, 'core'));
    if (!core) return null;
    const id = own(r, 'id'),
      gear = (s) => one(IDS[s], own(r, s), GEAR[s]);
    return {
      id: typeof id === 'string' && /^[a-z0-9_-]{1,24}$/i.test(id) ? id : 'r0',
      name: cleanName(own(r, 'name')) || core.names[0],
      core: core.id,
      crown: gear('crown'),
      weight: gear('weight'),
      tip: gear('tip'),
      steps: Object.fromEntries(['crown', 'weight', 'tip'].map((s) => [s, whole(own(own(r, 'steps'), s), 99)])),
      paint: checkPaint(own(r, 'paint'), core.paint),
      bond: whole(own(r, 'bond'), 9999),
      wins: whole(own(r, 'wins'), 999999),
      losses: whole(own(r, 'losses'), 999999),
    };
  } catch {
    return null; // a proxy or a getter that throws
  }
}
export const checkPerson = (id) => (typeof id === 'string' && CAST.some((p) => p.id === id) ? id : (entryOf(id) || CAST[0]).id);
/** a whole seat { person, ripper, cord, name } from the network, or null */
export function checkSeat(s) {
  try {
    const ripper = check(own(s, 'ripper'));
    if (!ripper) return null;
    const person = checkPerson(own(s, 'person'));
    return {
      person,
      ripper,
      cord: one(IDS.cord, own(s, 'cord'), 'string'),
      name: cleanName(own(s, 'name')) || personOf(person).name,
    };
  } catch {
    return null;
  }
}

// ---- for the simulation
/** The spec, defined here and nowhere else. The four stats 5..95 · places in IDS: crown, core, disc (the weight part: `weight` is already the
 *  stat), tip, cord · bond: level 0..4, 1 special, 2 trait, 3 signature, 4 a stronger one · shout: place in SHOUTS */
export const SPEC_KEYS = Object.freeze([
  'power',
  'stamina',
  'speed',
  'weight',
  'crown',
  'core',
  'disc',
  'tip',
  'cord',
  'bond',
  'shout',
]);
export const SHOUTS = Object.freeze(Object.keys(SIGS));
/** person: a cast id, one of the cast, or the id of a shout. fair, strength: as in statsOf. Bad input gives an ordinary cat, never a broken number */
export function specOf(ripper, { person, cord, fair = false, strength = 0 } = {}) {
  const r = check(ripper) || check(blank()),
    at = (slot, id) => Math.max(0, IDS[slot].indexOf(id)),
    sig = SHOUTS.includes(person) ? person : personOf(person?.id ?? person).sig;
  return {
    ...statsOf(r, { fair, strength }),
    crown: at('crown', r.crown),
    core: at('core', r.core),
    disc: at('weight', r.weight),
    tip: at('tip', r.tip),
    cord: at('cord', cord),
    bond: fair ? FAIR.bond : bondLevel(r.bond),
    shout: Math.max(0, SHOUTS.indexOf(sig)),
  };
}
