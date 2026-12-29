// Pilgrims, climbers and one more at the chessboard.
// As people.js reads it (kit/soul.js). They only live here: no battles.
import { souls } from '../kit/soul.js';
export const more = (SKIN) => {
  const soul = souls('leshan', SKIN);
  return {
    people: [
      soul('bo', 'Uncle Bo', 'xiangqi-2', { h: 1.68, age: 69, skin: 'warm', w: 0.6, hair: ['crew', '#d8d0d4', '#ffffff'], moves: 'careful', face: { rest: 'kind', eyes: 'crescent', brow: '#d8d0d4' }, hat: ['flatcap', '#5a6a7a', '#44525f'], top: ['jumper', '#8a4a3f', '#ffd56b'], bottom: ['slacks', '#3f4a5a'], shoes: '#3a3440' }), // prettier-ignore
      soul('shuang', 'Shuang', 'tea-1', { h: 1.62, age: 30, skin: 'light', w: 0.2, hair: ['lob', '#2a1c26', '#5e4252'], face: { shape: 'heart', lashes: 0.8 }, top: ['rollneck', '#e8779a', '#b84a70'], bottom: ['longskirt', '#3f5a6a', '#ffd56b'], shoes: '#a5402c' }), // prettier-ignore
      soul('ming', 'Brother Ming', 'incense', { h: 1.74, age: 55, skin: 'sand', w: 0.4, hair: ['fuzz', '#4a4048', '#6a5a62'], moves: 'careful', face: { shape: 'oval', rest: 'kind', eyes: 'crescent' }, top: ['cardigan', '#d9822c', '#a5562a'], bottom: ['longskirt', '#a5562a', '#7a3f24'], shoes: '#5a4a44' }), // prettier-ignore
      soul('jie', 'Jie', 'quay-1', { h: 1.3, age: 9, skin: 'warm', w: 0.1, hair: ['chop', '#241b22', '#4a3c46'], moves: 'eager', face: { rest: 'grin', eyes: 'round' }, top: ['breton', '#fff1d6', '#e8452c'], bottom: ['crop', '#3f6aa3', '#2b4a78'], shoes: '#ffce46' }), // prettier-ignore
      soul('lan', 'Lan', 'feet-west', { h: 1.7, age: 27, skin: 'sand', w: 0.2, hair: ['bob', '#3a2430', '#6a4a58'], moves: 'loose', top: ['wind', '#2f9fa0', '#ffd56b'], bottom: ['taper', '#4a4458', '#383244'], shoes: '#e8573c', extra: ['sling'] }), // prettier-ignore
    ],
    rounds: {
      'leshan-bo': [['xiangqi-2', 'sit', 110], ['xiangqi-2', 'nod', 40]], // prettier-ignore
      'leshan-shuang': [['tea-1', 'sit', 120], ['court-2', 'sit', 60]], // prettier-ignore
      'leshan-ming': [['incense', 'incense', 50], ['pond-look', 'peer', 60], ['incense', 'calm', 60]], // prettier-ignore
      'leshan-jie': [['quay-1', 'eatsit', 40], ['lane-look', 'watch', 30, {'run': 1}], ['yard-look', 'peer', 30, {'run': 1}]], // prettier-ignore
      'leshan-lan': [['feet-west', 'photo', 50], ['feet-west', 'stretch', 24], ['feet-look', 'peer', 40]], // prettier-ignore
    },
    pace: {'leshan-ming': [0.7, 1], 'leshan-jie': [1.15, 2.5]},
    words: {
      'leshan-bo': [['I let him win on Tuesdays.'], ['His horse is in trouble.']],
      'leshan-shuang': [['This tea has seen more than me.'], ['We climb after this cup. Or the next.']],
      'leshan-ming': [['The pond is lower today. Or I am taller.'], ['Breathe out. Good. That was it.']],
      'leshan-jie': [['His toe is bigger than our boat!'], ['I counted to 1000 on the stairs.']],
      'leshan-lan': [['I cannot fit him in one picture.'], ['Next stop, all those stairs.']],
    },
  };
};
