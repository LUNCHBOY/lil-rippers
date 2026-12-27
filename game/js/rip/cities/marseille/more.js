// A coffee that takes all morning, a reader on the quay, and somebody who runs the harbour round.
// As people.js reads it (kit/soul.js). They only live here: no battles.
import { souls } from '../kit/soul.js';
export const more = (SKIN) => {
  const soul = souls('marseille', SKIN);
  return {
    people: [
      soul('odile', 'Odile', 'cafe-1a', { h: 1.61, age: 63, skin: 'light', w: 0.4, hair: ['bun', '#d9c8c0', '#fff4ea'], face: { shape: 'heart', lashes: 0.8, brow: '#9a8a84', glasses: { shape: 'round', color: '#e8452c' } }, top: ['cardigan', '#3f5fa0', '#ffd56b'], bottom: ['longskirt', '#c94a4a', '#ffd56b'], shoes: '#5a3440' }), // prettier-ignore
      soul('remi', 'Rémi', 'cafe-1b', { h: 1.75, age: 66, skin: 'sand', w: 0.7, hair: ['crew', '#b8acb0', '#e8e0e4'], face: { shape: 'square', rest: 'kind', brow: '#8a7e84', stache: { color: '#b8acb0' } }, hat: ['flatcap', '#4a5a7a', '#38445e'], top: ['breton', '#fff1d6', '#2f5f9f'], bottom: ['slacks', '#5a4a44'], shoes: '#4a3a34' }), // prettier-ignore
      soul('bastien', 'Bastien', 'quay-b', { h: 1.8, age: 24, skin: 'brown', w: 0.2, hair: ['gust', '#2a2028', '#5a4250'], moves: 'loose', top: ['polo', '#ffb936', '#e8573c'], bottom: ['jeans', '#4a6aa0'], shoes: '#fff1d6' }), // prettier-ignore
      soul('nadia', 'Nadia', 'south-1', { h: 1.7, age: 32, skin: 'warm', w: 0.2, hair: ['bun', '#3a2028', '#7a4450'], moves: 'eager', top: ['short', '#e8447a', '#ffd56b'], bottom: ['track', '#33405e', '#ffd56b'], shoes: '#ff7a3c' }), // prettier-ignore
      soul('samy', 'Samy', 'fort-way', { h: 1.28, age: 8, skin: 'deep', w: 0.1, hair: ['cloud', '#2a1c26', '#5a4250'], moves: 'eager', face: { rest: 'grin', cheeks: 0.9 }, top: ['jersey', '#3fa0d8', '#fff1d6'], bottom: ['crop', '#fff1d6', '#3fa0d8'], shoes: '#e8452c' }), // prettier-ignore
    ],
    rounds: {
      'marseille-odile': [['cafe-1a', 'sit', 110], ['cafe-1a', 'nod', 40]], // prettier-ignore
      'marseille-remi': [['cafe-1b', 'sit', 120], ['cafe-1b', 'nod', 30]], // prettier-ignore
      'marseille-bastien': [['quay-b', 'sit', 90], ['arcade', 'idle', 30], ['arcade', 'groove', 30]], // prettier-ignore
      'marseille-nadia': [['south-1', 'stretch', 30], ['south-3', 'stretch', 26, {'run': 1}], ['south-4', 'idle', 24, {'run': 1}]], // prettier-ignore
      'marseille-samy': [['square-c', 'peer', 30], ['fort-way', 'practise', 50, {'run': 1}], ['fort-way', 'cheer', 20]], // prettier-ignore
    },
    pace: {'marseille-nadia': [1.35, 3], 'marseille-samy': [1.15, 2.5]},
    words: {
      'marseille-odile': [['We have been here since eight.'], ['He tells it differently every time.']],
      'marseille-remi': [['The fish was THIS long.'], ['One more coffee, then we go.']],
      'marseille-bastien': [['Shh. The detective is close.'], ['My ferry left. I was reading.']],
      'marseille-nadia': [['Twice round the harbour, then bread.'], ['The gulls always win.']],
      'marseille-samy': [['I can jump four steps. Watch!'], ['Have you seen my ball? It is blue.']],
    },
  };
};
