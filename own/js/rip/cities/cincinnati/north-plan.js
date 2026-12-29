// Where things are in the northern half of the zoo, behind the Elephant House. x to the east, z to the south, metres.
// Two walks lead there, one on each side of the house. In the middle turns the carousel.
import { spot } from '../kit/plan.js';
const { PI } = Math;
export const ROUND = { x: 0, z: -42, r: 2.9, out: 4.35, y: 0.3, n: 8 };
export const YARD = { x: 8.6, z0: -32.2, z1: -23.1 };
export const HALL = { w: 16, z0: -58, z1: -71, h: 3.7, up: 3.1 };
export const DECK = { x0: 11.7, x1: 14.9, z0: -46, z1: -38, y: 1.52 };
export const HILL = { x: -6.5, z: -54.2, r: 1.75, h: 0.62 };
export const TABLES = [
  [13.3, -54],
  [17.5, -54.6],
  [13, -62.8],
  [17.9, -65.2],
  [13.4, -68.9],
];
// Once round, with the house and the elephants cut out. The cut itself is a line and has no width
export const EDGE = [
  [-13.45, 16.95],
  [-13.45, -9.7],
  [-17.2, -9.7],
  [-17.2, -25],
  [-YARD.x, -25],
  [-YARD.x, YARD.z0],
  [YARD.x, YARD.z0],
  [YARD.x, -23.6],
  [11, -23.6],
  [11, -15.6],
  [-11, -15.6],
  [-11, -23.6],
  [-YARD.x, -23.6],
  [-YARD.x, -25],
  [-17.2, -25],
  [-21.5, -26.5],
  [-21.5, -33],
  [-15.2, -35],
  [-15.2, -47],
  [-12.6, -50],
  [-11.4, -56],
  [-11.4, -66],
  [-13, -70],
  [-13, -76],
  [13, -76],
  [22, -72],
  [22, -63.1],
  [23.5, -63.1],
  [23.5, -56.9],
  [22, -56.9],
  [22, -49.4],
  // on the boardwalk's side of its rail: at the foot of it, down with the cats, one could not move at all
  [14.6, -48.6],
  [14.6, -35],
  [21.5, -33],
  [21.5, -26.5],
  [17.2, -25],
  [17.2, -8.2],
  [13.45, -8.2],
  [13.45, 16.95],
];
export const SEATS = TABLES.slice(0, 4).flatMap(([x, z], i) => [
  spot('table-' + i + 'w', 'table', x - 0.78, z, PI / 2, { h: 0.45 }),
  spot('table-' + i + 'e', 'table', x + 0.78, z, -PI / 2, { h: 0.45 }),
]);
export const STANDS = [
  spot('penguins', 'look', -14.4, -39.2, -PI / 2),
  spot('penguin-talk', 'keeper', -14.3, -44.6, PI / 2 + 0.4),
  spot('elephants', 'look', -3.2, -33, 0.1),
  spot('calf', 'look', 3.4, -33, -0.2),
  spot('trunks', 'look', 9.4, -29.2, -PI / 2),
  spot('carousel', 'keeper', 2.5, -36.5, 0.2),
  spot('ride', 'look', -3.6, -36.4, 2.6),
  spot('tigers', 'look', 14.2, -41.4, PI / 2, { y: DECK.y }),
  spot('canyon', 'look', 14.2, -44.4, PI / 2 - 0.2, { y: DECK.y }),
  spot('flamingos', 'look', -10.7, -57.6, -PI / 2),
  spot('lagoon', 'look', -10.7, -63.4, -PI / 2 - 0.2),
  spot('meerkats', 'look', -8.9, -53, 1.9),
  spot('blooms', 'look', -3.6, -62.6, -PI / 2),
  spot('wings', 'look', 3.5, -66.4, PI / 2),
  spot('kitchen', 'keeper', 22.4, -60, -PI / 2),
  spot('order', 'look', 18.9, -59.5, PI / 2),
  spot('climb', 'look', 13.5, -30.2, 1.2),
  spot('topiary', 'look', -14, -30.4, -1.3),
  spot('beds', 'look', -4.2, -73, 2.9),
  spot('ices', 'keeper', 10.2, -71.6, 0.4),
];
/** nodes and links that go on from the 16 of the old gardens. n: how many there are already */
export const ways = (n) => {
  const P = {
    w0: [-12.7, -8.6],
    w1: [-15, -12.4],
    w2: [-15, -24.2],
    w3: [-12.6, -28.4],
    w4: [-16.6, -29.6],
    a: [-10.6, -33.6],
    b: [-6.5, -34.8],
    c: [-7.4, -42],
    d: [-6.4, -47.8],
    e: [0, -49.2],
    f: [6.4, -47.8],
    g: [7.4, -42],
    h: [6.5, -34.8],
    i: [0, -34.6],
    j: [10.6, -33.6],
    e3: [12.6, -28.4],
    e4: [13.2, -30.6],
    e2: [15, -24.2],
    e1: [15, -12.4],
    e0: [14.6, -10],
    u: [11.5, -8],
    p: [-13.6, -42.2],
    l0: [-9.8, -50.6],
    l1: [-9.9, -60],
    l2: [-9.9, -72.2],
    n0: [-5.4, -73.8],
    n1: [0, -73.8],
    n2: [8.6, -73.4],
    f0: [10.2, -66.6],
    f1: [10, -58.6],
    f2: [10, -51.4],
    f3: [15.4, -57.6],
    f4: [15.2, -66.4],
    f5: [18.6, -60.6],
    h0: [0, -56],
    h1: [0, -60.4],
    h2: [-2.75, -64.5],
    h3: [2.75, -64.5],
    h4: [0, -68.6],
    s0: [13.3, -35.1],
    s1: [13.3, -37.95, DECK.y],
    s2: [13.3, -46.05, DECK.y],
    s3: [13.3, -48.9],
  };
  const id = Object.fromEntries(Object.keys(P).map((k, i) => [k, n + i])),
    l =
      'w0 w1,w1 w2,w2 w3,w3 w4,w3 a,a b,b c,c d,d e,e f,f g,g h,h i,i b,h j,j e3,e3 e4,e3 e2,e2 e1,e1 e0,e0 u,c p,a p,d l0,l0 l1,l1 l2,l2 n0,n0 n1,n1 n2,n2 f0,f0 f1,f1 f2,f2 f,f1 f3,f0 f4,f3 f5,f5 f4,e h0,h0 h1,h1 h2,h1 h3,h2 h4,h3 h4,h4 n1,j s0,s0 s1,s1 s2,s2 s3,s3 f2';
  return {
    points: Object.values(P),
    links: [...l.split(',').map((q) => q.split(' ').map((k) => id[k])), [13, id.w0], [11, id.u]],
  };
};
