// Hikers and a ranger along the trail, so that nobody walks it alone.
// As people.js reads it (kit/soul.js). They only live here: no battles.
import { souls } from '../kit/soul.js';
export const more = (SKIN) => {
  const soul = souls('timp', SKIN);
  return {
    people: [
      soul('marge', 'Marge', 'board-look', { h: 1.6, age: 59, skin: 'light', w: 0.6, hair: ['bob', '#cfc0c4', '#f0e6e8'], face: { rest: 'warm', glasses: { shape: 'square', color: '#2f6b5e' } }, hat: ['cap', '#e8573c', '#ffd56b'], top: ['checkshirt', '#e8a33c', '#a5562a'], bottom: ['slacks', '#4a5a6a'], shoes: '#6b4a34' }), // prettier-ignore
      soul('rex', 'Rex', 'saddle', { h: 1.82, age: 40, skin: 'light', w: 0.6, sh: 0.6, hair: ['crew', '#5a3a2a', '#8a6048'], face: { shape: 'square', rest: 'warm', stache: { color: '#5a3a2a' } }, hat: ['cap', '#3f5a3f', '#ffd56b'], top: ['chore', '#8a9a6a', '#3f5a3f'], bottom: ['cargo', '#5a5a44', '#444432'], shoes: '#4a3428' }), // prettier-ignore
      soul('callie', 'Callie', 'goats', { h: 1.69, age: 26, skin: 'light', w: 0.2, hair: ['braid', '#8a4a2a', '#c98a52'], moves: 'loose', top: ['wind', '#e8447a', '#ffd56b'], bottom: ['taper', '#3f4a6a', '#2f3852'], shoes: '#ffce46', extra: ['hipbag'] }), // prettier-ignore
      soul('emil', 'Emil', 'ledge', { h: 1.77, age: 34, skin: 'sand', w: 0.4, hair: ['full', '#c98a4a', '#e8b878'], face: { shape: 'oval', brow: '#a5703a' }, hat: ['woolly', '#2f8f86', '#ffd56b'], top: ['jumper', '#fff1d6', '#2f6b8a'], bottom: ['cords', '#7a5a3f'], shoes: '#4a3a34' }), // prettier-ignore
      soul('tilly', 'Tilly', 'bend', { h: 1.33, age: 10, skin: 'light', w: 0.1, hair: ['bob', '#c9562c', '#f0924a'], moves: 'eager', face: { rest: 'grin', eyes: 'round', cheeks: 0.9 }, top: ['shell', '#ffc83e', '#2f9fa0'], bottom: ['crop', '#6a4a8a', '#4f3568'], shoes: '#e8452c' }), // prettier-ignore
    ],
    rounds: {
      'timp-marge': [['board-look', 'peer', 50], ['tent-door', 'tidy', 50], ['board-look', 'stretch', 24]], // prettier-ignore
      'timp-rex': [['saddle', 'peer', 70], ['high', 'idle', 40]], // prettier-ignore
      'timp-callie': [['goats', 'photo', 60], ['goats', 'wave', 10], ['goats', 'stretch', 30]], // prettier-ignore
      'timp-emil': [['ledge', 'draw', 90], ['ledge', 'idle', 24]], // prettier-ignore
      'timp-tilly': [['bend', 'cheer', 24], ['bend', 'peer', 40], ['bend', 'practise', 40]], // prettier-ignore
    },
    pace: {},
    words: {
      'timp-marge': [['You are here. So am I!'], ['My knees know when it rains.']],
      'timp-rex': [['Wind turns at noon. So should you.'], ['Stay on the trail, say hi to the goats.']],
      'timp-callie': [['That one winked at me!'], ['They walk on nothing. Look!']],
      'timp-emil': [['The valley will not hold still.'], ['Purple. Everything up here is purple.']],
      'timp-tilly': [['I am waiting for my slow uncle.'], ['I saw a pika! It yelled at me.']],
    },
  };
};
