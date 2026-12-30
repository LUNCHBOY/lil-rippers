// The three cups. Plain data, no imports. The ids are only ids: what people read is the name, and it names no place.
//   arenas: what a cup is played on, one for each round. In a cup with more than three the seed picks three (bracket.js, arenaOf)
//   coins: for going out in round one, in the semi-final, in the final, and for winning. On top of what each battle pays
export const CUPS = [
  {
    id: 'alley',
    name: 'First Cup',
    needs: null,
    arenas: ['round', 'hill', 'twin'],
    coins: [0, 25, 50, 100],
    colour: '#f2552c',
  },
  {
    id: 'harbour',
    name: 'Big Cup',
    needs: 'alley',
    arenas: ['round', 'deep', 'hill', 'gaps', 'track', 'pins', 'moguls', 'four'],
    coins: [0, 50, 100, 200],
    colour: '#3f4bd1',
  },
  {
    id: 'summit',
    name: 'Top Cup',
    needs: 'harbour',
    arenas: ['deep', 'hill', 'gaps', 'track', 'twin', 'table', 'crater', 'four', 'canoe'],
    coins: [0, 75, 150, 300],
    colour: '#8a4fe0',
  },
];
/** the two tips that do best on a ground, measured (docs/notes/cup.md). For the board: a few words before every round */
export const LIKES = {
  round: ['cone', 'marble'],
  deep: ['rubber', 'cone'],
  hill: ['rubber', 'flat'],
  gaps: ['rubber', 'cone'],
  track: ['flat', 'wheel'],
  twin: ['spring', 'marble'],
  pins: ['needle', 'cone'],
  moguls: ['flat', 'needle'],
  table: ['flat', 'wheel'],
  crater: ['cone', 'needle'],
  four: ['cone', 'marble'],
  canoe: ['marble', 'rubber'],
};
export const cupOf = (id) => CUPS.find((c) => c.id === id) || CUPS[0];
export const ROUNDS = ['Round 1', 'Semi-final', 'Final'];
