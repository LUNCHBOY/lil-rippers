// The cast as Big Rippers: a Lil Ripper each, a way of playing, how good they are in each cup, and what they say. Ids only: a person's
// name is in their cast file and nowhere else. Plain data, runs in node.
//
//   RIVALS                       [{ id, person, ripper, cord, skill, style, says, at: [×3] }]     as they are in the first cup: an entry can sit down
//                                at a bowl as it is. `at` has all three cups
//   casual(personId)            the same, ready for a seat, for a battle outside a cup: from very easy to hard, and with parts to match
//   forFun(seat, hand, under)   the seat for a battle for fun: { ...seat, skill, gentle, dozy }, as good as suits whoever sits opposite, and never better
//                                than they are. hand -24..100: how well that person has done lately. 0: new, meets somebody who lets them win. Below: lost
//                                on and on, and they stop to watch now and then
//   learnt(hand, won)            the hand after one more battle: a win a little up, a loss further down. Nobody is ever told
//   dressed(seat, arena)         the seat as it goes into that arena: another tip when theirs is a bad idea there. The same seat if nothing changes
//   rivalOf(personId)            their entry, or null for somebody who is not in the cast
//   rival(personId, cupId)       { person, ripper, cord, skill, style }: ready for a seat
//   says(personId, when, n)      when: 'hi' before a battle for fun (the hard ones say so), 'cup' before one in a cup, 'won' and 'lost' after. n picks one, the same on every computer
//   STYLES                       what the five ways of playing are called
import { blank } from '../words.js';
import * as parts from '../parts/catalogue.js';
import { FAR, OVER, strengthAt } from '../parts/strength.js';
export const STYLES = {
  pusher: 'Pusher', // leans in early and stays on it, until it scrapes
  rusher: 'Rusher', // straight at you, again and again
  waiter: 'Waiter', // holds the middle, lets you come, hits you when you have missed
  dancer: 'Rim dancer', // round and round the edge, in from the side
  gambler: 'Gambler', // nothing, nothing, then everything at once
  mirror: 'Mirror', // stays close, guards, hits back
};
const CUP = { alley: 0, harbour: 1, summit: 2 },
  BOND = [14, 82, 150]; // a signature from the second cup on
// in the first cup only the better ones have their special yet, as a new player has none either
const bond = (cup, skill) => (cup || skill >= 0.12 ? BOND[cup] : 0);
// how good they are when it is only for fun, easiest first. The first three teach by how they are: one leans in too long, one blocks too early, one
// dashes all the time. It is theirs alone: whoever is strong in the alley is so every day
const CASUAL = { p04: 0.1, p10: 0.12, p08: 0.15, p06: 0.17, p02: 0.2, p16: 0.22, p11: 0.24, p17: 0.29, p18: 0.35, luke: 0.27, p19: 0.21, p20: 0.31, p21: 0.19, p22: 0.25, p23: 0.33, p24: 0.23, p25: 0.345, p26: 0.28, lucien: 0.215, yiming: 0.265, alex: 0.305, shen: 0.355, jason: 0.285, p12: 0.26, p01: 0.3, p13: 0.32, p15: 0.34, p05: 0.36, p09: 0.54, p07: 0.62, p03: 0.78, p14: 0.8 }; // prettier-ignore
const R = (id, core, name, style, skill, [a, b, c, pattern, sticker], gear, cord, hi, won, lost) => {
  const at = gear.map((g, i) => {
    const [crown, weight, tip] = g.split(' ');
    return {
      person: id,
      ripper: { id: 'cup-' + id, name, core, crown, weight, tip, steps: { crown: 0, weight: 0, tip: 0 }, paint: { a, b, c, pattern, sticker, finish: 'clay', trail: 'none', topper: 'none' }, bond: bond(i, skill[i]), wins: 0, losses: 0 }, // prettier-ignore
      cord: cord.split(' ')[i],
      skill: skill[i] + (i ? 0 : 0.08), // the First Cup
      style,
    };
  });
  return { id, ...at[0], says: { hi, won, lost }, at };
};
// prettier-ignore
export const RIVALS = [
  R('p01', 'gull', 'Paper Plane', 'dancer', [0.12, 0.34, 0.67], ['#2b4fd8', '#fff1d6', '#f08a78', 'swirl', 'one'],
    ['wing washer flat', 'wing feather flat', 'wing halo wheel'], 'string zip crank',
    ['Round and round we go!', 'I come from the side.'], ['Good spin, that.'], ['You read me.', 'Well ripped.']),
  R('p02', 'cat', 'Bubblegum', 'rusher', [0.02, 0.3, 0.63], ['#e8447a', '#fff1d6', '#1f8a5f', 'stripes', 'paw'],
    ['trio washer marble', 'trio cog rubber', 'saw cog rubber'], 'string zip zip',
    ['Hi! I dash a lot.', 'Fast one, okay?'], ['Yes! Again?'], ['So good!', 'Ha! Nice.']),
  R('p03', 'moth', 'Mute', 'waiter', [0.1, 0.38, 0.73], ['#7a74b8', '#1e1b45', '#fff1d6', 'plain', 'eye'],
    ['petal washer spring', 'ring halo rubber', 'hook halo flat'], 'string string crank',
    ['Hey. I just wait.', 'Take your time. I do.'], ['Okay. Good.'], ['Huh. Nice.']),
  R('p04', 'puffer', 'Big Lunch', 'pusher', [0, 0.28, 0.57], ['#d8323c', '#fff1d6', '#28346e', 'halves', 'star'],
    ['petal brick marble', 'hammer brick marble', 'hammer brick rubber'], 'string chain chain',
    ['I lean in. And in!', 'I push all the way!'], ['Boom.'], ['Oof! Good hit.']),
  R('p05', 'bulldog', 'Boots', 'rusher', [0.01, 0.34, 0.65], ['#2a4a86', '#ff7a3c', '#fff1d6', 'checks', 'bolt'],
    ['trio washer flat', 'hammer cog marble', 'hammer cog wheel'], 'string zip chain',
    ['Straight in. Always.', 'I never brake!'], ['Phew! Close!'], ['Fair one.', 'Good stop.']),
  R('p06', 'crab', 'Flippers', 'mirror', [0.05, 0.38, 0.73], ['#2f55c8', '#e6dfdb', '#f2552c', 'dots', 'none'],
    ['petal washer needle', 'ring cog cone', 'hook gyro rubber'], 'string chain chain',
    ['After you. I block.', 'Come on in. I block.'], ['Good game, kid.'], ['Got me there.', 'Proper hit.']),
  R('p07', 'chili', 'Ketchup', 'gambler', [0.11, 0.42, 0.79], ['#e8332f', '#ffd56b', '#2b4fd8', 'splash', 'flame'],
    ['petal washer marble', 'saw cog spring', 'bramble cog spring'], 'string string zip',
    ['Hot! I go all at once!', 'Red is for dash!'], ['I won! I won!'], ['Yours is cool.', 'Again! Again!']),
  R('p08', 'bulldog', 'Gravy', 'gambler', [0.07, 0.31, 0.65], ['#fb4f14', '#1f2f55', '#fff1d6', 'rays', 'one'],
    ['petal cog marble', 'hammer cog wheel', 'bramble brick wheel'], 'string chain chain',
    ['I dash early. Let us roll!', 'Lucky me. I dash early!'], ['Smooth.'], ['Worth it.', 'Good roll.']),
  R('p09', 'crab', 'Old Rusty', 'waiter', [0.08, 0.41, 0.79], ['#e8bf3a', '#a5502c', '#fff1d6', 'halves', 'none'],
    ['ring brick cone', 'ring brick needle', 'hook gyro needle'], 'string crank crank',
    ['No hurry. I block.', 'Show me. I block it.'], ['Still got it.'], ['Well played.', 'Good hands.']),
  R('p10', 'puffer', 'Madame Puff', 'mirror', [0.06, 0.35, 0.71], ['#fff1d6', '#a3263f', '#ffd56b', 'dots', 'heart'],
    ['petal washer cone', 'ring halo cone', 'bramble halo cone'], 'string crank crank',
    ['Hello, dear. I block!', 'I block early, dear.'], ['That was fun.'], ['Beautiful!', 'Lovely, dear.']),
  R('p11', 'moth', 'Boo', 'dancer', [0.03, 0.31, 0.65], ['#f0569a', '#c6ea3a', '#2b2732', 'checks', 'eye'],
    ['wing cog marble', 'wing feather spring', 'wing feather rubber'], 'string zip zip',
    ['Boo. I run in rings.', 'Catch me. I go round!'], ['Hee hee.'], ['You caught me.', 'Okay, wow.']),
  R('p12', 'octopus', 'Lord Squid', 'mirror', [0.04, 0.35, 0.71], ['#7f48b4', '#2b2732', '#e0413a', 'stripes', 'skull'],
    ['hook washer rubber', 'hook halo rubber', 'bramble gyro rubber'], 'string chain crank',
    ['So many arms to block!', 'I block first, always.'], ['Nice and easy.'], ['Nice one.', 'Fair play.']),
  R('p13', 'gull', 'Hocus', 'gambler', [0.13, 0.37, 0.75], ['#8a4fe0', '#f2a922', '#fff1d6', 'swirl', 'star'],
    ['wing cog flat', 'saw feather flat', 'saw halo wheel'], 'string zip crank',
    ['Watch closely. Whoosh!', 'Here I am. Now I dash!'], ['Ta-da.'], ['That was great.', 'Teach me that.']),
  R('p14', 'octopus', 'Bababa', 'waiter', [0.09, 0.44, 0.81], ['#35b6e6', '#fff1d6', '#ff7a59', 'dots', 'heart'],
    ['petal washer marble', 'petal halo cone', 'petal gyro cone'], 'string string string',
    ['Ba! (Waits.)', 'Buh? (Blocks.)'], ['Hehe.'], ['Ooooh.', 'Ga!']),
  R('p15', 'chili', 'Hard Left', 'dancer', [0.07, 0.33, 0.67], ['#2e9e4f', '#2a2830', '#f4f1ea', 'halves', 'bolt'],
    ['wing cog flat', 'saw feather wheel', 'saw halo wheel'], 'string zip zip',
    ['I go round, then turn in.', 'Round, round, sharp left!'], ['Sharp. Good battle.'], ['Nice turn!', 'You cut me off.']),
  R('p16', 'cat', 'Yoo-hoo', 'mirror', [0.08, 0.36, 0.7], ['#ff8a2a', '#ffd83d', '#fff1d6', 'stripes', 'heart'],
    ['petal washer marble', 'ring cog rubber', 'hook gyro rubber'], 'string zip chain',
    ['Yoo-hoo! I block first.', 'I block. It comes back!'], ['Hear that? So good!'], ['Oh, well ripped!', 'You got me!']),
  R('p17', 'cat', 'Spiky', 'rusher', [0.09, 0.35, 0.69], ['#1f7f92', '#efe5c8', '#1b2a4a', 'zigzag', 'bolt'],
    ['trio washer flat', 'saw cog rubber', 'saw cog wheel'], 'string zip zip',
    ['I come in quick, okay?', 'Blink and I dash!'], ['Ha! Got you.'], ['Quicker than me!', 'Okay, that was good.']),
  R('p18', 'bulldog', 'Blazer', 'waiter', [0.11, 0.37, 0.72], ['#9b9d97', '#1b2438', '#fff1d6', 'argyle', 'crown'],
    ['ring brick cone', 'ring brick marble', 'hammer gyro cone'], 'string chain crank',
    ['I stay put. Your move.', 'Come to the middle.'], ['Solid battle.'], ['Good one. Shake on it?', 'You earned that.']),
  R('luke', 'octopus', 'Drop It', 'mirror', [0.06, 0.33, 0.66], ['#cc2929', '#1f4258', '#fff1d6', 'target', 'note'],
    ['petal washer rubber', 'hook cog rubber', 'hook gyro marble'], 'string chain zip',
    ['I block on the beat.', 'Wait for the drop. I block!'], ['And that is the drop!'], ['Ooh, play that again!', 'Big hit, that.']),
  R('p19', 'puffer', 'Party Tie', 'pusher', [0.05, 0.3, 0.63], ['#f6f7fa', '#e85874', '#1e1d24', 'spots', 'tulip'],
    ['petal washer cone', 'petal brick marble', 'hammer brick cone'], 'string string chain',
    ['I lean in. Sorry early!', 'Here I come, leaning!'], ['That made my day!'], ['Wow, you are good!', 'So fun. Again?']),
  R('p20', 'chili', 'Curly Fry', 'dancer', [0.08, 0.36, 0.68], ['#c4833f', '#4f6e96', '#fff1d6', 'waves', 'flame'],
    ['wing cog marble', 'wing cog wheel', 'saw feather wheel'], 'string zip zip',
    ['Lap one. Then I turn in.', 'I ride the rim. Watch!'], ['Smooth ride.'], ['Aw, nice line!', 'You cut me right off.']),
  R('p21', 'crab', 'Wheelie', 'rusher', [0.03, 0.29, 0.62], ['#a55bc0', '#1c1b22', '#a2d98a', 'rays', 'comet'],
    ['trio washer marble', 'trio cog wheel', 'saw cog rubber'], 'string string zip',
    ['Full speed. No brakes!', 'I just dash. A lot!'], ['Yesss! Rematch?'], ['No way! How?', 'Okay, teach me that.']),
  R('p22', 'moth', 'Flip-Flop', 'dancer', [0.07, 0.34, 0.67], ['#8a8c74', '#2b2028', '#f2b8a0', 'meadow', 'sun'],
    ['wing washer spring', 'wing feather flat', 'wing halo flat'], 'string string zip',
    ['I float round the edge.', 'Easy does it. Round I go.'], ['That felt nice.'], ['Oh, lovely hit!', 'Did not see that.']),
  R('p23', 'gull', 'Shades', 'waiter', [0.1, 0.38, 0.73], ['#1d66d8', '#222228', '#8ad4ff', 'halves', 'sun'],
    ['ring washer cone', 'ring halo cone', 'hook halo needle'], 'string crank crank',
    ['No rush. I let you come.', 'I wait, then I hit.'], ['Cool. Very cool.'], ['Good eye, my friend.', 'Did not see that coming.']),
  R('p24', 'octopus', 'Honey Bun', 'mirror', [0.06, 0.32, 0.65], ['#e0ae4e', '#4a382c', '#fff1d6', 'drops', 'heart'],
    ['petal washer cone', 'ring halo marble', 'bramble halo cone'], 'string string crank',
    ['You first! I block.', 'I block, then I say hi.'], ['Aw, good battle!'], ['Hey, you are great!', 'That was sweet.']),
  R('p25', 'bulldog', 'Big Splash', 'gambler', [0.12, 0.39, 0.74], ['#263868', '#f08a4a', '#8fe3cf', 'splash', 'star'],
    ['petal cog flat', 'hammer cog wheel', 'bramble cog wheel'], 'string zip chain',
    ['I save it up. Then boom!', 'One big dash. Ready?'], ['Boom! Loved it.'], ['Ha! Fair and square.', 'What a hit!']),
  R('p26', 'chili', 'Cherry Pop', 'gambler', [0.07, 0.33, 0.66], ['#b82432', '#8cc4e8', '#fff1d6', 'dots', 'cherry'],
    ['petal washer flat', 'saw cog spring', 'bramble halo spring'], 'string zip zip',
    ['Quiet, quiet, then pop!', 'I dash when you blink.'], ['Pop! That is me.'], ['Hey, that was my trick!', 'So close! Again?']),
  R('lucien', 'puffer', 'Applesauce', 'rusher', [0.05, 0.31, 0.64], ['#e23b32', '#fff1d6', '#5fae4a', 'halves', 'star'],
    ['trio washer marble', 'trio cog wheel', 'saw cog rubber'], 'string string zip',
    ['Hold my apple. I go fast!', 'Zoom zoom! Ready?'], ['I did it! Did you see?'], ['Whoa! Do that again!', 'Yours is so fast.']),
  R('shen', 'gull', 'Sunday Paper', 'waiter', [0.1, 0.39, 0.74], ['#a9c6ee', '#2b2a33', '#fff8ec', 'stripes', 'one'],
    ['ring washer cone', 'ring halo cone', 'hook halo needle'], 'string crank crank',
    ['I stay right here. You come.', 'Take your time. I can wait.'], ['Patience, you see.'], ['Very good. Very good!', 'Ha! You were quicker.']),
  R('yiming', 'octopus', 'Gummy', 'mirror', [0.07, 0.34, 0.68], ['#e58f9a', '#231f28', '#fff1d6', 'spots', 'heart'],
    ['petal washer cone', 'ring halo marble', 'bramble halo cone'], 'string string crank',
    ['I block first. Then snacks!', 'Come, come! I block.'], ['So much fun! Snack?'], ['Wow, so strong!', 'You are good at this!']),
  R('alex', 'moth', 'Feather Boa', 'dancer', [0.08, 0.35, 0.69], ['#2f2b35', '#3a9c8c', '#fff1d6', 'waves', 'eye'],
    ['wing washer spring', 'wing feather flat', 'wing halo flat'], 'string string zip',
    ['Round the edge I go. Smile!', 'Catch me on the rim!'], ['Okay, photo time!'], ['Oh my gosh, so good!', 'Wait, how did you do that?']),
  R('jason', 'crab', 'Buzzer Beater', 'pusher', [0.09, 0.35, 0.69], ['#ee6a1f', '#2350a8', '#fff1d6', 'halves', 'one'],
    ['petal washer rubber', 'ring brick rubber', 'hammer brick wheel'], 'string chain chain',
    ['I lean in and box you out.', 'My paint. I lean in!'], ['Nothing but net!'], ['Nice shot!', 'Okay, run it back?']),
];
export const rivalOf = (id) => RIVALS.find((r) => r.id === id) || null;
export function rival(id, cup = 'alley') {
  const q = (rivalOf(id) || RIVALS[0]).at[CUP[cup] ?? 0];
  return { ...q, ripper: { ...q.ripper, paint: { ...q.ripper.paint } } };
}
/** tips that do badly on a ground, and what the cast put on instead. Only commons, so that nobody has better parts than their cup allows */
export const GROUND = {
  round: { not: ['spring', 'rubber'], take: 'marble' },
  deep: { not: ['flat', 'spring', 'marble'], take: 'cone' },
  hill: { not: ['needle', 'cone', 'wheel'], take: 'flat' },
  gaps: { not: ['spring'], take: 'cone' },
  track: { not: ['needle', 'spring', 'marble'], take: 'flat' },
  twin: { not: ['wheel', 'flat', 'needle'], take: 'marble' },
  pins: { not: ['rubber', 'flat'], take: 'cone' },
  moguls: { not: ['cone', 'wheel', 'rubber'], take: 'flat' },
  table: { not: ['needle', 'cone'], take: 'flat' },
  crater: { not: ['flat', 'marble'], take: 'cone' },
  four: { not: ['rubber', 'wheel', 'flat'], take: 'cone' },
  canoe: { not: ['spring', 'cone', 'needle'], take: 'marble' },
};
/** wrong (1..8): no idea yet. They come with a tip that does badly here, not all with the same one */
export function dressed(seat, arena, wrong = 0) {
  const g = GROUND[arena];
  if (wrong && g?.not.length > 2 && !g.not.includes(seat.ripper.tip))
    return { ...seat, ripper: { ...seat.ripper, tip: g.not[wrong % 3] } };
  if (wrong) return seat;
  return g?.not.includes(seat.ripper.tip) ? { ...seat, ripper: { ...seat.ripper, tip: g.take } } : seat;
}
export function casual(id) {
  const skill = CASUAL[id] ?? CASUAL.p04;
  const q = { ...rival(id, skill < 0.28 ? 'alley' : skill < HARD ? 'harbour' : 'summit'), skill };
  // the middle of the alley has better parts, but the big moves are for the cups and for the hard ones
  if (skill < HARD) q.ripper.bond = Math.min(q.ripper.bond, 30);
  return q;
}
// How well the family plays goes by the strength on their tag. With a new Lil Ripper they are new to it too: slow, clumsy, and half the time they only
// watch. They learn as you grow stronger, up to somebody decent by the last regions
const NEW = 160,
  GROWN = 320;
export function practice(strength) {
  const k = Math.min(1, Math.max(0, (strength - NEW) / (GROWN - NEW)));
  return { strength, skill: 0.3 * k, gentle: 0.6 - 0.3 * k, dozy: 0.5 * (1 - k) };
}
/** The family practises at your current strength. Each keeps their own core and style. */
export function atHome(id, mine) {
  const q = casual(id),
    { crown, weight, tip } = blank();
  return {
    ...q,
    ripper: { ...q.ripper, crown, weight, tip, bond: 0 },
    soft: 1,
    ...practice(parts.strengthOf?.(mine) ?? strengthAt('home').at),
    region: 'home',
  };
}
/** The very first battle. Weak on purpose, whoever plays and however strong their Lil Ripper is: one that is easy to push about, in hands that mostly
 *  only watch. No region: then the battle does not bring them up to your strength either */
export const tutor = (id, mine) => ({ ...atHome(id, mine), strength: 100, skill: 0, gentle: 1, dozy: 0.85, region: undefined });
/** from here on somebody is known to be hard, and stays so for whoever wants that */
export const HARD = 0.54;
const WIN = 12, // a win makes the next one this much harder
  LOSS = 12, // and a loss this much easier. So it settles where half of them are won
  PLAY = 40, // up to here they still play about
  LOW = -24, // two losses in a row below new: then they also stop to watch,
  WATCH = 0.8; // this many of their seconds
export const learnt = (hand, won) => Math.min(100, Math.max(LOW, (hand || 0) + (won ? WIN : -LOSS)));
/** under: how much weaker the Lil Ripper opposite is. Up to OVER nothing changes, from FAR on nobody is kind any more: then it is strength that is missing */
export function forFun(seat, hand = 0, under = 0) {
  const own = seat.skill ?? 0.2,
    h = Math.min(100, Math.max(0, hand || 0)),
    kind = Math.min(1, Math.max(0, (FAR - (under || 0)) / (FAR - OVER)));
  if (own >= HARD) return { ...seat, skill: own, gentle: 0 };
  // first they play about less and less, then they get better, until they are themselves
  return { ...seat, skill: own * (1 - 0.4 * kind * Math.min(1, 1 - (h - PLAY / 2) / (100 - PLAY / 2))), gentle: 0.7 * kind * Math.max(0, 1 - h / PLAY) * (1 - 1.1 * own), dozy: WATCH * kind * Math.min(1, Math.max(0, hand / LOW || 0)) }; // prettier-ignore
}
// whoever is hard says so, with a wink, so that everybody knows whom they choose
const WINK = {
  p09: ['Years since I lost. I wait.', 'Nobody beats my block. Try!'],
  p07: ['I win a lot. I dash late!', 'Careful, I am really good!'],
  p03: ['Hey. I wait. And I win.', 'Long time since I lost.'],
  p14: ['Ba! (Wins every time.)', 'Buh? (Never lost yet.)'],
};
export function says(id, when, n = 0) {
  const own = rivalOf(id)?.says || { hi: ['Ready?'], won: ['Good one.'], lost: ['Well ripped.'] },
    l = when === 'cup' ? own.hi : (when === 'hi' && WINK[id]) || own[when] || [];
  return l.length ? l[Math.abs(n | 0) % l.length] : '';
}
