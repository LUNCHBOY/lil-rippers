// More of the camp on the southern bank, and one more on the other.
// As people.js reads it (kit/soul.js). They only live here: no battles.
import { souls } from '../kit/soul.js';
export const more = (SKIN) => {
  const soul = souls('cuando', SKIN);
  return {
    people: [
      soul('naledi', 'Naledi', 'washing', { h: 1.64, age: 35, skin: 'deep', w: 0.5, hair: ['bun', '#2a1c26', '#5a4250'], hat: ['kerchief', '#ffd56b', '#e8573c'], top: ['blouse', '#3f7fc4', '#ffd56b'], bottom: ['longskirt', '#e8573c', '#ffd56b'], shoes: '#6b4a44' }), // prettier-ignore
      soul('joseph', 'Joseph', 'patrol', { h: 1.84, age: 43, skin: 'dark', w: 0.6, sh: 0.6, hair: ['crew', '#241b22', '#4a3c46'], face: { shape: 'square', rest: 'warm', brows: 'thick' }, hat: ['cap', '#5f7a3c', '#ffd56b'], top: ['chore', '#8a9a5a', '#5f7a3c'], bottom: ['cargo', '#6a6a44', '#4f5032'], shoes: '#4a3a30' }), // prettier-ignore
      soul('thandi', 'Thandi', 'mound', { h: 1.27, age: 9, skin: 'brown', w: 0.1, hair: ['cloud', '#2a1c26', '#5a4250'], moves: 'eager', face: { rest: 'grin', eyes: 'round' }, top: ['breton', '#fff1d6', '#e8447a'], bottom: ['crop', '#ffb936', '#e8883c'], shoes: '#2f9fa0' }), // prettier-ignore
      soul('zeca', 'Zeca', 'racks', { h: 1.75, age: 50, skin: 'dark', w: 0.5, sh: 0.4, hair: ['crew', '#5a4a50', '#8a7a80'], hat: ['flatcap', '#e8573c', '#b83a24'], top: ['jersey', '#2f9fa0', '#ffd56b'], bottom: ['worker', '#5a4a6a', '#443852'], shoes: '#6b4a44' }), // prettier-ignore
    ],
    rounds: {
      'cuando-naledi': [['washing', 'tidy', 80], ['washing', 'idle', 20], ['log-b', 'sit', 50]], // prettier-ignore
      'cuando-joseph': [['patrol', 'peer', 50], ['patrol-2', 'idle', 40], ['patrol-3', 'peer', 40]], // prettier-ignore
      'cuando-thandi': [['mound', 'peer', 40], ['patrol-2b', 'cheer', 24, {'run': 1}], ['log-b2', 'watch', 34, {'run': 1}]], // prettier-ignore
      'cuando-zeca': [['racks', 'tidy', 90], ['racks', 'keep', 40], ['house-side', 'idle', 30]], // prettier-ignore
    },
    pace: {'cuando-thandi': [1.15, 2.5]},
    words: {
      'cuando-naledi': [['The sun does the hard part.'], ['A monkey has my other sock.']],
      'cuando-joseph': [['Fresh tracks. She passed at dawn.'], ['Walk softly. The bush is listening.']],
      'cuando-thandi': [['A million termites live in there!'], ['I named one. I lost him.']],
      'cuando-zeca': [['Smoke first, then salt.'], ['The river gives. The goat takes.']],
    },
  };
};
