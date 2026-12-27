// The market behind the square, the juice stand and the book stall have somebody at last.
// As people.js reads it (kit/soul.js). They only live here: no battles.
import { souls, guitar } from '../kit/soul.js';
export const more = (SKIN) => {
  const soul = souls('mexico', SKIN);
  return {
    people: [
      soul('rosa', 'Rosa', 'market-flowers', { h: 1.55, age: 52, skin: 'warm', w: 0.6, hair: ['braid', '#2b2029', '#5e4a5a'], face: { rest: 'kind' }, top: ['blouse', '#fff1d6', '#e8447a'], bottom: ['longskirt', '#c4306a', '#ffd56b'], shoes: '#7a3f48' }), // prettier-ignore
      soul('chucho', 'Chucho', 'market-fruit', { h: 1.74, age: 45, skin: 'brown', w: 1, sh: 0.4, hair: ['crew', '#2a2028', '#5a4a50'], face: { shape: 'square', brows: 'thick', nose: 'broad', stache: { color: '#2a2028' } }, hat: ['flatcap', '#ffd56b', '#e8a33c'], top: ['checkshirt', '#2f8f86', '#e8452c'], bottom: ['slacks', '#4a3f5a'], shoes: '#6b4a44' }), // prettier-ignore
      soul('memo', 'Memo', 'market-music', { h: 1.79, age: 29, skin: 'warm', w: 0.3, hair: ['gust', '#2a2028', '#5a4250'], moves: 'loose', top: ['chore', '#3f4bd1', '#ffd56b'], bottom: ['jeans', '#33305e'], shoes: '#e8452c' }, ({ chest }) => guitar(chest)), // prettier-ignore
      soul('lupe', 'Lupe', 'juice', { h: 1.6, age: 38, skin: 'sand', w: 0.5, hair: ['bun', '#4a2f28', '#80543f'], moves: 'eager', hat: ['kerchief', '#ff7a59', '#e8452c'], top: ['blouse', '#ffd56b', '#ff7a59'], bottom: ['apronskirt', '#2f9fa0', '#fff1d6'], shoes: '#ffce46' }), // prettier-ignore
      soul('nacho', 'Nacho', 'bookseller', { h: 1.72, age: 67, skin: 'light', w: 0.3, hair: ['crew', '#cfc6c8', '#ffffff'], moves: 'careful', face: { shape: 'oval', rest: 'kind', brow: '#cfc6c8', glasses: { shape: 'round', color: '#7a3f48' } }, top: ['cardigan', '#7a5a9a', '#ffd56b'], bottom: ['cords', '#5a4a44'], shoes: '#5a3f3a' }), // prettier-ignore
      soul('cata', 'Cata', 'street-west', { h: 1.67, age: 25, skin: 'deep', w: 0.3, hair: ['cloud', '#3a2430', '#7a4a5e'], top: ['breton', '#fff1d6', '#e8447a'], bottom: ['crop', '#3f8f9f', '#2f7280'], shoes: '#ffd56b', extra: ['sling'] }), // prettier-ignore
      soul('tito', 'Tito', 'blue-door', { h: 1.25, age: 8, skin: 'brown', w: 0.1, hair: ['mop', '#2a1c26', '#5a4250'], moves: 'eager', face: { rest: 'grin', cheeks: 0.9 }, top: ['breton', '#ffce46', '#3f7fc4'], bottom: ['crop', '#e8573c', '#b83a24'], shoes: '#3f7fc4' }), // prettier-ignore
    ],
    rounds: {
      'mexico-rosa': [['market-flowers', 'keep', 60], ['market-flowers', 'water', 40], ['market-flowers', 'wave', 10]], // prettier-ignore
      'mexico-chucho': [['market-fruit', 'keep', 70], ['market-fruit', 'tidy', 40]], // prettier-ignore
      'mexico-memo': [['market-music', 'groove', 110], ['market-music', 'idle', 14]], // prettier-ignore
      'mexico-lupe': [['juice', 'keep', 70], ['juice', 'tidy', 30], ['juice', 'wave', 10]], // prettier-ignore
      'mexico-nacho': [['bookseller', 'book', 80], ['bookseller', 'keep', 40]], // prettier-ignore
      'mexico-cata': [['street-west', 'idle', 20], ['juice-queue', 'idle', 26], ['paper-window', 'peer', 30], ['park-1a', 'sit', 60]], // prettier-ignore
      'mexico-tito': [['blue-door', 'cheer', 20], ['tortillas-queue', 'idle', 24, {'run': 1}], ['sweet-potatoes-queue', 'peer', 26, {'run': 1}], ['park-3a', 'eatsit', 40]], // prettier-ignore
    },
    pace: {'mexico-tito': [1.15, 2.5]},
    words: {
      'mexico-rosa': [['Marigolds today. And tomorrow.'], ['Take one, they like company.']],
      'mexico-chucho': [['Mangoes! They picked themselves.'], ['Knock on that melon. Hear it?']],
      'mexico-memo': [['Any requests? I know four songs.'], ['That one was about a dog.']],
      'mexico-lupe': [['Orange, lime, or both!'], ['Drink it before the bees do.']],
      'mexico-nacho': [['I have read every one. Twice.'], ['That book bites. In a good way.']],
      'mexico-cata': [['I came to buy one lemon.'], ['Try the bench by the fountain.']],
      'mexico-tito': [['Race you to the kiosk!'], ['I had two. Do not tell Mama.']],
    },
  };
};
