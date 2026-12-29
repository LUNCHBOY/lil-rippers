// Who works, plays and strolls on the waterfront of Seattle. Nobody takes the ferry: their whole day is on this side (folk/day.js).
import { guitar } from '../kit/soul.js';
const SKIN = { light: '#f6d0b0', sand: '#efc29b', warm: '#e2b088', brown: '#cd9468', deep: '#b87c54', dark: '#9a6446' },
  boot = (main, sole = '#fff1d6') => ({ id: 'boot', colors: { main, sole } }),
  runner = (main, side, toe, heel) => ({ id: 'runner', colors: { main, side, toe, heel } });
const soul = (id, name, spot, { h, age, skin, w = 0.3, sh = 0.1, hair, face = {}, wear, hand = 'right', moves = 'steady' }, wears) => ({
  id: 'seattle-' + id,
  name,
  hand,
  moves,
  spot,
  look: {
    face: { shape: 'round', cheeks: 0.6, chub: 0.3, rest: 'smile', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 0.95, nose: 'button', noseSize: 0.4, mouth: 'wide', lashes: 0.5, blush: 0.6, brow: hair[1], ...face }, // prettier-ignore
    hair: { style: hair[0], color: hair[1], color2: hair[2] },
    body: { skin: SKIN[skin], height: h, weight: w, shoulders: sh, age },
    wear: { hat: null, extra: [], ...wear },
  },
  ...(wears && { wears }),
});
export const CROWD_FOLK = [
  // catches what Tess throws. Has dropped two since spring
  soul('nico', 'Nico', 'fish-post', { h: 1.8, age: 36, skin: 'warm', w: 0.8, sh: 0.6, hair: ['crew', '#2b2029', '#5a4650'], face: { shape: 'square', rest: 'grin', brows: 'thick', nose: 'broad', stache: { color: '#2b2029' } }, wear: { hat: { id: 'woolly', colors: { main: '#ff8a3c', cuff: '#ffd56b' } }, top: { id: 'checkshirt', colors: { main: '#3f7fc4', pale: '#8fc0ea', cream: '#fff3e2', apron: '#ff7a3c', trim: '#2a5a94' } }, bottom: { id: 'worker', colors: { main: '#ff7a3c', seam: '#d95a24' } }, shoes: boot('#2f3f5e') } }), // prettier-ignore
  soul('tess', 'Tess', 'fish-throw', { h: 1.7, age: 28, skin: 'light', w: 0.4, sh: 0.35, hair: ['braid', '#c9562c', '#f0924a'], moves: 'eager', hand: 'left', face: { shape: 'heart', rest: 'grin', eyes: 'round', lashes: 0.8 }, wear: { top: { id: 'checkshirt', colors: { main: '#e8447a', pale: '#ff9ab4', cream: '#fff3e2', apron: '#ff7a3c', trim: '#b82f60' } }, bottom: { id: 'worker', colors: { main: '#ff7a3c', seam: '#d95a24' } }, shoes: boot('#ffd56b') } }), // prettier-ignore
  soul('may', 'May', 'flower-post', { h: 1.56, age: 58, skin: 'sand', w: 0.4, hair: ['bun', '#5a4a56', '#9a8a94'], moves: 'careful', face: { rest: 'kind', eyes: 'crescent', glasses: { shape: 'round', color: '#e8452c' } }, wear: { hat: { id: 'kerchief', colors: { main: '#ffd56b', dots: '#fff1d6', trim: '#e8a83c' } }, top: { id: 'cardigan', colors: { main: '#e8779a', blouse: '#fff1dc', trim: '#ffd56b' } }, bottom: { id: 'longskirt', colors: { main: '#2f6b5e' } }, shoes: boot('#8a5a40') } }), // prettier-ignore
  soul('omar', 'Omar', 'fruit-post', { h: 1.77, age: 47, skin: 'warm', w: 0.9, sh: 0.4, hair: ['crew', '#2a2028', '#6a5a64'], moves: 'loose', face: { shape: 'square', rest: 'warm', brows: 'thick', nose: 'broad' }, wear: { hat: { id: 'flatcap', colors: { main: '#428469', stripe: '#5a9a7e', brim: '#2f6450' } }, top: { id: 'checkshirt', colors: { main: '#e8a33c', pale: '#ffd694', cream: '#fff3e2', apron: '#428469', trim: '#b87420' } }, bottom: { id: 'slacks', colors: { main: '#5a3f4a' } }, shoes: boot('#6b4a44') } }), // prettier-ignore
  soul('walt', 'Walt', 'clams', { h: 1.83, age: 63, skin: 'light', w: 0.9, sh: 0.5, hair: ['crew', '#cfc6c8', '#ffffff'], face: { shape: 'square', jowl: 0.5, rest: 'kind', creases: 0.4, brow: '#cfc6c8' }, wear: { top: { id: 'breton', colors: { main: '#fff4e0', stripe: '#2f5f9f', trim: '#2f5f9f' } }, bottom: { id: 'slacks', colors: { main: '#33405e' } }, shoes: boot('#f0573c') } }), // prettier-ignore
  soul('lulu', 'Lulu', 'donuts', { h: 1.62, age: 23, skin: 'light', w: 0.5, hair: ['cloud', '#5a2a4a', '#b0508a'], moves: 'eager', face: { rest: 'grin', eyes: 'round', eyeSize: 1.05, lashes: 0.9, cheeks: 0.9 }, wear: { top: { id: 'jumper', colors: { main: '#ffd0dc', stripe: '#7a4f9a', rib: '#7a4f9a', trim: '#7a4f9a' } }, bottom: { id: 'crop', colors: { main: '#7a4f9a', pocket: '#8f64ae', seam: '#5e3a7a' } }, shoes: runner('#ffd56b', '#fff4e0', '#e8779a', '#7a4f9a') } }), // prettier-ignore
  soul('priya', 'Priya', 'tickets', { h: 1.64, age: 33, skin: 'brown', w: 0.3, hair: ['lob', '#2a1c26', '#5e4252'], face: { shape: 'oval', rest: 'smile', lashes: 0.8 }, wear: { hat: { id: 'capback', colors: { main: '#206886', brim: '#1a4f68', logo: '#fff1d6', button: '#ffd56b', seam: '#1a4f68' } }, top: { id: 'wind', colors: { main: '#e8452c', band: '#fff1d6', rib: '#a8301e', zip: '#ffd56b', lapel: '#fff1d6', tee: '#fff1d6', collar: '#a8301e' } }, bottom: { id: 'taper', colors: { main: '#2f3f6a', seam: '#223054' } }, shoes: boot('#ffd56b') } }), // prettier-ignore
  // three chords and one song about rain
  soul('cole', 'Cole', 'stage', { h: 1.79, age: 26, skin: 'light', w: 0.2, hair: ['flow', '#7a4a30', '#c98a52'], moves: 'loose', face: { shape: 'oval', rest: 'warm', eyes: 'gentle' }, wear: { hat: { id: 'flatcap', colors: { main: '#7a3f48', stripe: '#95545e', brim: '#5c2c34' } }, top: { id: 'chore', colors: { main: '#3f5f9f', trim: '#2f4678', button: '#ffe6b0' } }, bottom: { id: 'jeans', colors: { main: '#6a5a78' } }, shoes: boot('#a5663c') } }, ({ chest }) => guitar(chest)), // prettier-ignore
  soul('ruth', 'Ruth', 'chess-a', { h: 1.57, age: 74, skin: 'light', w: 0.4, hair: ['bun', '#e8e0e4', '#ffffff'], moves: 'careful', face: { rest: 'smile', eyes: 'bean', creases: 0.5, brow: '#cfc6c8', glasses: { shape: 'round', color: '#3f6a5a' } }, wear: { top: { id: 'cardigan', colors: { main: '#3f8f86', blouse: '#fff1dc', trim: '#ffd56b' } }, bottom: { id: 'longskirt', colors: { main: '#7a3f60' } }, shoes: boot('#5a3f4a') } }), // prettier-ignore
  soul('sol', 'Sol', 'chess-b', { h: 1.7, age: 77, skin: 'light', w: 0.6, hair: ['crew', '#e0d8dc', '#ffffff'], face: { shape: 'square', jowl: 0.6, rest: 'kind', eyes: 'crescent', creases: 0.5, brow: '#e0d8dc', stache: { color: '#f0e8e4' } }, wear: { hat: { id: 'flatcap', colors: { main: '#c9803c', stripe: '#e0a05c', brim: '#9a5c24' } }, top: { id: 'jumper', colors: { main: '#d9b46a', stripe: '#8a4f3f', rib: '#8a4f3f', trim: '#8a4f3f' } }, bottom: { id: 'cords', colors: { main: '#4a5a4f' } }, shoes: boot('#6b4a44') } }), // prettier-ignore
  soul('juno', 'Juno', 'jelly-1', { h: 1.22, age: 7, skin: 'sand', w: 0.1, sh: -0.28, hair: ['chop', '#2b2029', '#5e4a5a'], moves: 'eager', face: { rest: 'grin', eyes: 'round', nose: 'child', cheeks: 0.9, blush: 0.8 }, wear: { top: { id: 'breton', colors: { main: '#ffce46', stripe: '#e8452c', trim: '#e8452c' } }, bottom: { id: 'crop', colors: { main: '#3f8f9f', pocket: '#52a5b4', seam: '#2f7280' } }, shoes: runner('#e8452c', '#fff4e0', '#ffd56b', '#3f6a9f') } }), // prettier-ignore
  soul('ike', 'Ike', 'jelly-2', { h: 1.3, age: 9, skin: 'dark', w: 0.1, sh: -0.26, hair: ['mop', '#2a1c26', '#5a4250'], moves: 'loose', face: { rest: 'smile', nose: 'child', cheeks: 0.8 }, wear: { top: { id: 'hoodie', colors: { main: '#6fae4a', trim: '#fff1d6', cord: '#fff1d6' }, print: 'none' }, bottom: { id: 'taper', colors: { main: '#4a4a78', seam: '#36365e' } }, shoes: runner('#ff8a3c', '#fff4e0', '#ffd56b', '#6fae4a') } }), // prettier-ignore
  soul('bea', 'Bea', 'octopus', { h: 1.72, age: 38, skin: 'sand', w: 0.3, sh: 0.2, hair: ['bob', '#3a2430', '#7a5464'], face: { shape: 'heart', rest: 'warm', lashes: 0.7 }, wear: { top: { id: 'rollneck', colors: { main: '#ff9a4a', rib: '#d9742a', trim: '#d9742a' } }, bottom: { id: 'slacks', colors: { main: '#2f4a5e' } }, shoes: boot('#a5402c'), extra: ['sling'] } }), // prettier-ignore
  soul('hana', 'Hana', 'angler', { h: 1.6, age: 66, skin: 'light', w: 0.3, hair: ['bob', '#b8acb4', '#ece4e8'], face: { rest: 'kind', eyes: 'crescent', brow: '#9a8e96' }, wear: { hat: { id: 'kerchief', colors: { main: '#3f7fc4', dots: '#fff1d6', trim: '#2a5a94' } }, top: { id: 'shell', colors: { main: '#ffc83e', trim: '#2f9fa0', zip: '#fff1d6' } }, bottom: { id: 'worker', colors: { main: '#4a5a74', seam: '#364560' } }, shoes: boot('#2f8f86') } }), // prettier-ignore
];
const s = (id) => 'seattle-' + id;
export const CROWD_DAY = {
  rounds: {
    [s('nico')]: [['fish-post', 'keep', 60], ['fish-post', 'wave', 10], ['fish-post', 'tidy', 24]], // prettier-ignore
    [s('tess')]: [['fish-throw', 'keep', 60], ['fish-throw', 'cheer', 12], ['fish-throw', 'idle', 20]], // prettier-ignore
    [s('may')]: [['flower-post', 'tidy', 40], ['flower-post', 'keep', 50], ['flower-post', 'wave', 10]], // prettier-ignore
    [s('omar')]: [['fruit-post', 'keep', 80], ['fruit-post', 'tidy', 40]], // prettier-ignore
    [s('walt')]: [['clams', 'cook', 80], ['clams', 'keep', 40]],
    [s('lulu')]: [['donuts', 'cook', 60], ['donuts', 'wave', 12], ['donuts', 'keep', 50]], // prettier-ignore
    [s('priya')]: [['tickets', 'keep', 90], ['tickets', 'wave', 12]],
    [s('cole')]: [['stage', 'groove', 120], ['stage', 'idle', 14]],
    [s('ruth')]: [['chess-a', 'sit', 90], ['chess-a', 'nod', 30]],
    [s('sol')]: [['chess-b', 'sit', 70], ['chess-b', 'doze', 40]],
    [s('juno')]: [['jelly-1', 'cheer', 30], ['tanks', 'peer', 34, { run: 1 }], ['donut-line', 'idle', 16, { run: 1 }], ['deck-2b', 'eatsit', 40]], // prettier-ignore
    [s('ike')]: [['jelly-2', 'watch', 30], ['pavilion', 'peer', 36, { run: 1 }], ['octopus', 'cheer', 30, { run: 1 }]], // prettier-ignore
    [s('bea')]: [['stage-1', 'groove', 40], ['mural', 'peer', 26], ['flower-look', 'peer', 30], ['terrace', 'photo', 34], ['clam-line', 'idle', 18], ['deck-1a', 'eatsit', 50]], // prettier-ignore
    [s('hana')]: [['angler', 'peer', 100], ['log-b', 'sit', 50], ['fish-look', 'peer', 30]], // prettier-ignore
  },
  pace: { [s('ruth')]: [0.6, 0.9], [s('hana')]: [0.8, 1.3], [s('juno')]: [1.15, 2.5], [s('ike')]: [1.15, 2.6] },
  words: {
    [s('nico')]: [['Heads up! Flying fish!'], ['I have dropped two. Ever.']],
    [s('tess')]: [['One salmon, coming up!'], ['Catch, Nico!']],
    [s('may')]: [['Smell this one first.'], ['These opened this morning.']],
    [s('omar')]: [['Try a plum. Go on.'], ['My bees live on a roof downtown.']],
    [s('walt')]: [['Chips are hot, watch your fingers.'], ['Mind the gulls. They have a plan.']],
    [s('lulu')]: [['They are still warm!'], ['Pink ones taste faster.']],
    [s('priya')]: [['The wheel goes all the way round. I checked.'], ['Best view on a clear day!']],
    [s('cole')]: [['This next one is about rain.'], ['So was the last one.']],
    [s('ruth')]: [['He always opens like that.'], ['Forty years and he still blinks first.']],
    [s('sol')]: [['Shh. I am winning.'], ['She lets me think so.']],
    [s('juno')]: [['Jump! It is bouncy up there!'], ['I got to the top first!']],
    [s('ike')]: [['An octopus has three hearts!'], ['That fish looked right at me.']],
    [s('bea')]: [['I only came for flowers. Hours ago.'], ['You can see the ferry from up there.']],
    [s('hana')]: [['Wait for the float to dip.'], ['I put them all back. We are old friends.']],
  },
};
