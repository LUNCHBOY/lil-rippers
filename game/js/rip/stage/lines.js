// What the tutorial says: one thing to do, and under it why. Short enough to read with one eye on the bowl. Plain data, runs in node.
//   linesOf(lesson, battle, device, own)    { name, verb, line, tip, state } or null when it has nothing to say
//     name    what this part is called      verb   whose key stands before the line (keys.js), '' none
//     state   '' | 'now' do it this moment | 'hot' stop it | 'good' it worked       own   what your own move is called
import { PHASE } from '../words.js';
export const NAME = { rip: 'Launch', steer: 'Steer', hit: 'Hit', spin: 'Spin', sparks: 'Sparks', block: 'Block', dash: 'Dash', aim: 'Aim', lock: 'Clash', own: 'Your move', end: 'Round 1' };
const COUNT = ['', 'One round', 'Two rounds', 'Three rounds', 'Four rounds', 'Five rounds'];
const GOOD = {
  hit: [
    ['Clean hit!', 'Leaning in turns your hard edge on them.'],
    ['You’ve got it!', 'Whoever leans in comes off better.'],
  ],
  sparks: [['Steady again!', 'Lean in, let go, lean in again.']],
  block: [
    ['Blocked!', 'Their own speed hits them back.'],
    ['Blocked again!', 'The faster they come, the more it hurts them.'],
  ],
  dash: [
    ['Dash landed!', 'More speed, more damage.'],
    ['Perfect moment!', 'A missed block leaves them wide open.'],
  ],
  steer: [
    ['Nice!', 'Now the other side.'],
    ['Good steering!', 'You drift, so start turning early.'],
  ],
};
/** who tried and tried: the one thing to take along */
const off = (l) => (Math.abs(l.pressed) / 60).toFixed(2) + ' s';
const PASSED = { hit: 'Lean at them right as you meet.', sparks: 'Let go for a moment when you see sparks.', block: 'Steer at them and block just before they touch you.', dash: 'A shield sends your dash back. Wait it out.' };
export function linesOf(l, b, device, own = '') {
  const say = (verb, line, tip, state = '') => ({ name: NAME[l.step] || '', verb, line, tip, state }),
    mouse = device === 'mouse',
    touch = device === 'touch',
    pad = device === 'pad';
  // after the first round: what a battle is
  if (b.phase === PHASE.POINT && l.r === 0 && l.plan.length > 1) {
    if (b.phaseT < 30) return null; // the hit itself first
    const won = b.points[l.me] > 0;
    return { name: 'Round 1', verb: '', line: won ? 'Round 1 is yours!' : 'They got round 1', tip: (COUNT[b.toWin] || b.toWin + ' rounds') + ' win the battle.', state: won ? 'good' : '' };
  }
  if (!l.live) return null;
  if (l.launch) {
    if (b.phase < PHASE.RIP) return null;
    const r = b.rippers[l.me];
    const spin = l.start ? `You got ${Math.round(l.start * 100)}% spin.` : '';
    if (l.grade === 'early') return say('', 'A bit early', `${spin} Wait until the rings meet.`.trim());
    if (l.grade === 'late') return say('', 'A bit late', `${spin} Let go as the rings meet.`.trim());
    if (l.grade === 'perfect') return say('', 'Perfect launch!', 'You start with full spin.', 'good');
    if (l.grade) return say('', 'Good launch!', `${spin} Perfect timing fills it up.`.trim(), 'good');
    if (b.phase === PHASE.RIP && r.pull && b.beat - b.phaseT <= b.kits[l.me].cord.wide) return say('', 'Let go!', 'Now!', 'now');
    if (r.pull) return say('main', 'Keep holding', touch && l.step === 'aim' ? 'Drag to aim. Let go on gold.' : 'Let go when the ring turns gold.');
    if (l.step === 'aim')
      return touch
        ? say('main', 'Hold and drag to aim', 'The arrow shows where you’ll go.')
        : say('aim', 'Aim this one', mouse ? 'Point where you want to land, then hold.' : `Turn the arrow, then hold ${pad ? 'A' : 'Space'}.`);
    return say('main', touch ? 'Hold anywhere' : 'Hold to pull the cord', 'Take your time.');
  }
  if (l.beat === 'end') return say('', 'Now finish the round!', 'Empty their health, knock them out or outlast their spin.', 'good');
  if (l.locked && l.step === 'lock') {
    if (l.pressed !== null) return l.pressed < 0 ? say('', 'Too early', 'That was your one press.') : null;
    return l.flash ? say('dash', 'Now!', touch ? 'Tap Dash!' : 'Press Dash!', 'now') : say('', 'Wait for the flash', 'You both flash at once. You only get one press.');
  }
  if (l.beat === 'rest' || !l.step || l.locked) return null;
  if (l.beat === 'good') {
    if (l.step === 'lock') return l.won ? say('', 'You won the clash!', `Only ${off(l)} off the flash. Closer hits harder.`, 'good') : say('', 'So that’s a clash', 'Press Dash as close to the flash as you can.');
    if (l.step === 'spin') return say('', 'At zero, that’s a spin out', 'You fall over and lose the round, even with full health.');
    if (l.passed) return say('', 'Good to know', PASSED[l.step]);
    // it was no good one, but nobody has to try for ever
    if (l.step === 'hit' && !l.clean) return say('', 'That’s a hit', 'A short lean, right as you meet, hits harder.', 'good');
    const q = GOOD[l.step]?.[l.done - 1];
    return q ? say('', q[0], q[1], 'good') : null;
  }
  if (l.beat === 'look')
    return l.step === 'hit'
      ? say('', 'Hits take health', 'Empty their bar and you win the round.')
      : l.step === 'spin'
        ? say('', 'This bar is your spin', 'It runs down all round. Dashes and blocks cost extra.')
        : say('', 'Dash head on and you clash', 'Press Dash when you both flash. Closest press wins.');
  // a dash goes where you steer, here as in any battle
  const aim = mouse ? 'Point at them and click.' : touch ? 'Push the stick at them, then tap Dash.' : 'Steer at them and press Dash.',
    past = l.miss === 'wide' ? ['You missed them', 'A dash goes where you ' + (mouse ? 'point.' : 'steer.')] : l.miss === 'short' ? ['Not quite there', 'Now you’re closer. Try again.'] : null;
  const again = l.done ? 'Once more, on your own' : '',
    // the key only appears when it works
    ask = (verb, ...q) => say(l.staging ? '' : verb, ...q);
  switch (l.step) {
    case 'steer':
      return ask('lean', 'Steer to the mark', 'The bowl pulls you in. Push against it.', l.staging ? '' : 'now');
    case 'hit':
      if (l.now || l.held) return say('lean', 'Lean in now!', mouse ? 'Point at them.' : 'Steer right at them.', 'now');
      if (l.miss) return ask('lean', 'They caught your side', 'Lean at them just before you touch.');
      return ask('lean', again || 'Here they come', 'Lean at them when your arrow turns gold.');
    case 'spin':
      return l.low ? say('', 'They’re about to fall!', 'Low spin makes you wobble and hit softer.') : say('', 'Watch their spin', 'See what happens when it runs out.');
    case 'sparks':
      if (l.hot) return say('', mouse ? 'Point at yourself!' : 'Sparks! Let go!', 'Scraping burns through your spin.', 'hot');
      return ask('lean', 'Now lean too long', 'Hold one direction and watch your spin.');
    case 'block':
      if (l.now || l.held) return say('guard', 'Block!', touch ? 'Tap it.' : 'Press it now.', 'now');
      if (l.miss === 'early') return ask('guard', 'Too early', 'A missed block leaves you open. Wait for them.');
      if (l.miss === 'late') return ask('guard', 'Too late', 'Steer at them and block just before they touch you.');
      return ask('guard', again || 'They’re going to dash', 'Steer at them. Block when the shield turns gold.');
    case 'dash': {
      const o = b.rippers[1 - l.me];
      if (!l.done) return past && l.staging ? say('', ...past) : ask('dash', 'Dash into them', aim, l.now ? 'now' : '');
      if (l.now || (l.dashed < 45 && l.good && !l.miss)) return say('dash', 'Now! Dash!', 'They missed their block. Steer at them!', 'now');
      if (past && l.staging) return say('', ...past);
      if (l.miss === 'shield') return say('', 'They blocked you', 'Wait until the shield is gone.');
      if (l.miss === 'open') return say('', 'Wait for it', 'Dash right after they block.');
      return say('', o.guardT || o.open ? 'Wait...' : 'Now watch their shield', 'Dash the moment it’s gone.');
    }
    case 'lock':
      if (past && l.staging) return say('', ...past);
      if (l.miss && l.staging && !past)
        return l.miss === 'early'
          ? say('', 'Too early', `You pressed ${off(l)} before the flash.`)
          : l.miss === 'late'
            ? say('', 'They were closer', `You pressed ${off(l)} after the flash.`)
            : say('', 'You didn’t press', 'Press Dash the moment you both flash.');
      return ask('dash', 'Dash right at them', aim, l.now ? 'now' : '');
    case 'own':
      return say('shout', own ? `Try ${own}!` : 'Try your own move!', 'Your own move, once every battle.', 'now');
  }
  return null;
}
