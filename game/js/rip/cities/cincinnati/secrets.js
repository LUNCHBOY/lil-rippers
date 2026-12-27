import { tulip } from './garden.js';
import { beam, flat, disc, rect } from '../kit/draw.js';
const PI = Math.PI;
export const TICKETS = [
  [-6.7, 0, 11.86, 0.85],
  [8.6, 0, -6.46, -0.72],
  // three behind the Elephant House: at the green animals, among the butterflies, where people eat
  [-14.1, 0, -31.6, 0.54],
  [3.4, 0, -65.7, -0.9],
  [19.3, 0, -69.2, -0.6],
];
export const RUN = {
  from: [-2.2, 0, 10.8, PI],
  secs: 27,
  words: 'Run the Zoo Express',
  goal: 'Race through the brass hoops',
  gates: [
    [-2.2, 0, 6.7, 1.45, PI],
    [-6.9, 0, 2.5, 1.45, -2.3],
    [-10, 0, -3.4, 1.45, PI],
    [-7, 0, -8.8, 1.45, 2.5],
    [0, 0, -11.3, 1.45, PI / 2],
    [6.9, 0, -8.9, 1.45, 1.26],
    [7.9, 0, -3, 1.45, 0],
    [7.4, 0, 3.1, 1.45, 0],
    [6.5, 0, 8.25, 1.45, -0.47],
    [1, 0, 10.8, 1.45, -PI / 2],
  ],
  tips: [
    'Straight ahead',
    'Left of the bowl',
    'Head to Hippo Cove',
    'Turn by the bench',
    'Past the dome',
    'Toward the deck',
    'Keep the stairs on your left',
    'Through the tulips',
    'Back toward the train',
    'Under the bridge',
  ],
};
function ticket(o) {
  beam(o, [-0.235, 0.06, -0.023], [0.235, 0.34, 0.023], '#d93233');
  for (const s of [-1, 1])
    o.in(0, 0, 0, s === 1 ? 0 : PI, (p) => {
      flat(p, rect(-0.206, 0.09, 0.206, 0.31), 0.028, '#ffe181');
      flat(p, disc(0.05, 0.2, 0.077, 9), 0.033, '#e64037');
      for (let j = 0; j < 3; j++) flat(p, rect(-0.146, 0.1 + j * 0.07, -0.13, 0.14 + j * 0.07), 0.032, '#692b42');
    });
}
function hoop(o) {
  const at = (i) => [1.18 * Math.cos((i * PI) / 12), 1.24 + 1.18 * Math.sin((i * PI) / 12), 0];
  for (let i = 0; i < 24; i++)
    o.rod(at(i), at(i + 1), 0.057, { m: 'wall', c: i % 4 ? '#ffbf33' : '#fff2ce', s: null, seg: 6 });
}
export function secrets(L, dive) {
  L.climb('cincinnati.deck', { at: [11.55, 2.9, -8.15], r: 1.38 });
  L.gather('cincinnati.tickets', { at: TICKETS, r: 1.35, draw: ticket, words: 'Pick up ticket' });
  L.find('cincinnati.dive', { at: [-13.21, 0.95, -3.65], r: 1.84, words: 'Watch the hippo', act: dive });
  const flower = [-5.31, 0, -12.41],
    bud = L.put((o) => tulip(o, 0, 0, 0, 0.83, '#4474ff'), flower);
  let pop = 0;
  L.find('cincinnati.flower', {
    at: [flower[0], 0.65, flower[2]],
    r: 1.5,
    words: 'Smell the tulip',
    act: () => {
      pop = 2;
      L.play('bell', flower);
    },
  });
  L.each((dt, t) => {
    pop = Math.max(0, pop - dt);
    bud.rotation.z = 0.14 * pop * Math.sin(8 * t);
  });
  const run = L.course('cincinnati.run', { ...RUN, draw: hoop });
  L.each(() =>
    run?.gates.forEach((q, i) => {
      if (q.g) q.g.visible = ['run', 'set'].includes(run.state) && i >= run.i - 1 && i < run.i + 3;
    }),
  );
}
