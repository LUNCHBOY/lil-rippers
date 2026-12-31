// The whole truth about a moment of a battle: numbers only. If it affects what happens next it is a field here. Saving, loading, hashing and
// sending follow by themselves.
export const BAG = {
  tick: 0,
  phase: 0, // PHASE
  phaseT: 0, // ticks in it
  arena: 0, // its number in ARENAS. Never changes, but it belongs to what two computers must agree on
  round: 1,
  p0: 0, // points
  p1: 0,
  freeze: 0, // ticks left in which nothing in the bowl moves
  freezeBy: 0, // 0 hit, 1 special, 2 signature, 3 shout
  freezeOf: 0, // seat that caused it
  winner: -1,
  last: -1, // who won the last round
  how: 0, // how it ended: 1 spent, 2 out, 3 broke
  clash: 0, // ticks until the two can hit each other again
  touching: 0, // blades still together after a contact
  scrape: 0, // ticks until the next scrape is told
  late: 0, // 1: the last spin has begun
  chain: 0, // hits in quick succession so far
  chainT: 0, // ticks until the next hit starts from one again
  blow: 0, // size of the last clash: 1 a clink, 2 solid, 3 heavy
  quiet: 0, // the beat: ticks since the last clash. First they fly apart, then the bowl drags them together
  // the lock: crowns bitten into each other
  lock: 0, // ticks since they bit, from 1. 0 when there is none
  lockAt: 0, // and the one in which both flash
  lockX: 0, // where
  lockZ: 0,
  lockNX: 0, // from seat 0 to seat 1
  lockNZ: 0,
  lockK: 0, // who is winning: -1 seat 1 .. 1 seat 0
  locks: 0, // this round
  sudden: 0, // sudden death: 0, or ticks since it began, the breath before it included
  allT: 0, // ticks of this round with the freezes: what a person sits through
  fightT: 0, // ticks of fighting this round, freezes not counted
};
/**
 * Everything a move, a patch or a shout can do to a Lil Ripper is one of these. Each has a timer in ticks (`hot`) and a strength (`hotK`).
 * Moves are made of them, and so is the drawing: `effect { id, on }` is told when one begins and ends
 */
export const EFFECTS = [
  'hard', // takes this many times less, and is pushed less
  'big', // this many times its size, and heavier
  'hot', // hits this many times harder, leaves fire
  'ghost', // cannot be touched. strength: health per second it takes from whoever it passes through
  'quick', // leans and turns this many times better
  'slick', // nothing to hold on to
  'hold', // cannot move
  'float', // held up in the air at this height
  'bite', // its next hit is this many times harder
  'rush', // driven at this speed along rx rz
  'grab', // the next touch becomes a hold of this many ticks
  'stuck', // in the other one's grip
  'rope', // tied to ax az by a rope this long
  'safe', // cannot leave the bowl
  'tow', // pulled to the other one
  'push', // shoves the other one away all the time
  'feed', // gets health back, per second
  'sap', // loses health, per second
  // new ones only at the end: others keep the places
  'blub', // a bubble round it: swallows the next hit and pops
  'life', // when it would be out it is not: it comes back with this much health
  'tuck', // drawn in: nothing moves it, and whoever hits it bounces off
  'slow', // everything it does takes longer: this share of its speed
  'honey', // sticks to the floor
  'swarm', // stung again and again, this hard
  'wind', // blown away from the other one, m/s²
  'dome', // a bubble round it that takes the damage: this much is left of it, 1 = 100 points. Then it pops
];
export const RF = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  ground: 0, // 1: the tip is on the bowl
  spin: 1, // 1 full .. 0
  angle: 0,
  tiltX: 0, // the way its top leans, radians, along x and z
  tiltZ: 0,
  tilt: 0, // how far
  leanX: 0, // how far the stick has tipped it over, -1..1 each way. It builds up while the stick stays, and comes up again
  leanZ: 0,
  scrape: 0, // 0..1 the crown drags on the floor
  stickX: 0, // the stick as it is, -1..1. Everything that counts reads this
  stickZ: 0,
  whole: 1, // its health, 1 .. 0. Hits take it. At 0 it is knocked out, there and then
  size: 1,
  heat: 0, // 0..1. Half: special. Full: signature
  alive: 1,
  gone: 0, // how it went: 1 spent, 2 out, 3 broke
  // hands
  prev: 0, // buttons last tick
  dashB: 0, // pressed a little early: ticks this press still counts
  guardB: 0,
  dashW: 0, // ticks of winding up before a dash
  dashT: 0, // ticks left of a dash
  dashCd: 0,
  dx: 0, // the way it dashes
  dz: 0,
  guardT: 0, // for so many ticks the block has been up. 0: it is not
  guardCd: 0,
  gx: 0, // the way the block faces
  gz: 0,
  pushed: 0, // its one press in this lock: 0 not yet, else 1 + how many ticks it was from the flash
  open: 0, // blocked and nothing came: ticks left without hands
  stun: 0, // ticks without control
  thrown: 0, // ticks it still flies from a hit: its tip holds less
  // launch
  pull: 0, // 0..1 how far the cord is pulled
  ripped: 0, // 1 once let go
  flown: 0, // 1 once it has touched the bowl
  aimX: 0,
  aimZ: 0,
  power: 0, // how good the launch was, 0..1
  // moves. mv: 1..8 special, 11..18 signature, the next eight creatures 21..28 and 31..38, and so on (whose() in moves.js). sh: shout + 1
  mv: 0,
  mvT: 0,
  sh: 0,
  shT: 0,
  shouted: 0, // 1 once used up, for the match
  tell: 0, // ticks until the asked move begins
  tellBy: 0, // 1 special, 2 signature, 3 shout
  rx: 0, // rush
  rz: 0,
  turn: 0, // how well a rush follows the other one
  ax: 0, // rope
  az: 0,
  // little things to remember
  hopT: 0,
  edge: 0, // 1 while it hangs at the edge
  wob: 0, // 1 while it wobbles
  dodged: 0, // trait used this round
  slips: 0, // ticks until a patch can catch it again
  fireT: 0,
  held: 0, // how it is held while `stuck`: 0 in a claw, 1 in a bill, 2 tossed up on a nose
  hx: 0, // what a move wants to remember: a place, or a yes
  hz: 0,
  hits: 0, // for the result card
};
for (const e of EFFECTS) {
  RF[e] = 0;
  RF[e + 'K'] = 0;
}
/** where it was, for Rewind: one note every PAST_GAP ticks */
export const PAST = 9,
  PAST_GAP = 30;
for (let i = 0; i < PAST; i++) for (const k of ['x', 'z', 's', 'w']) RF['q' + k + i] = 0;
export const PATCH = { NONE: 0, INK: 1, FIRE: 2, LAMP: 3, BUMPER: 4, WALL: 5, HOLE: 6, HONEY: 7, HERD: 8, WATER: 9, GATE: 10 };
export const PATCHES = ['none', 'ink', 'fire', 'lamp', 'bumper', 'wall', 'hole', 'honey', 'herd', 'water', 'gate'];
/** own: 1 + the seat it belongs to. t: ticks left, of `life`. ex ez: a wall's direction to the other side, where a hole comes out, the other one of two gates, or how fast one of a herd runs, m/s */
export const HF = { kind: 0, x: 0, z: 0, r: 0, t: 0, life: 0, own: 0, ex: 0, ez: 0 };
export const MAXH = 14;
export const BK = Object.keys(BAG),
  RK = Object.keys(RF),
  HK = Object.keys(HF),
  SIZE = BK.length + 2 * RK.length + MAXH * HK.length;
