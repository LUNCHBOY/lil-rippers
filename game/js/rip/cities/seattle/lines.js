// Ways along the trail that never stop. How to read them: kit/line.js. tests/city-seattle.test.mjs runs every one of them with three bodies.
import { PIER, WALK, STAIRS, downtown } from './pier-plan.js';
import { CEDAR } from './plan.js';
import { STEPS } from './wood.js';
const down = [[-22.9, -8.9, null], [-30.6, -11.6, -7.2], [-30.6, -13.0, -7.2], [-22.2, -16.5, null], [-19.4, -18, -13.4]], // prettier-ignore
  shore = [[-13, -20.7, null, 'jump'], [-8.6, -22.8, null], [-6, -23.2, null, 'jump'], [-1.8, -22.1, null, 'jump'], [4.1, -22.65, null], [9.6, -19.2, -14], [15.6, -19.1, null], [18, -18.2, -13.8], [24.8, -16.6, -13.2]],
  climb = [[27.8, -13.4, -11.9], [29.4, -9, -9.9], [29.2, -4.4, null], [28.3, 0.2, null], [28.7, 5, null], [29.4, 10, null], [28.6, 15, null], [27.2, 18.2, null]]; // prettier-ignore
const cityPoint = ([x, z, y]) => [...downtown(x, z), y];
const cityLine = ({ from, go }) => ({ from: cityPoint(from), go: go.map(cityPoint) });
export const LINES = {
  'beach to Seattle ferry': {
    from: [12, -19.4, -13.95],
    go: [[PIER.x, -22.4, null], [PIER.x, -27, PIER.y], [PIER.x, -29.15, PIER.y]],
  },
  'Colman Dock to Great Wheel': cityLine({
    from: [-27, -54.2, PIER.y],
    go: [[-27, -45, PIER.y], [-18, -45, PIER.y], [-18, -48.5, PIER.y]],
  }),
  'climb the jellyfish on Pier 58': cityLine({
    from: [-12.88, -43, PIER.y],
    go: [[-12.88, -40.2, null], [-12.88, -38.6, null], [-12.88, -35.6, PIER.y + 2.57]],
  }),
  'Pier 62 to Overlook Walk and MarketFront': cityLine({
    from: [25.4, -53.3, PIER.y],
    go: [
      [WALK.x, -52, PIER.y],
      ...STAIRS.filter((_, i) => i % 4 === 0).map(([x, z]) => [x, z, null]),
      [WALK.x, -37.8, PIER.y + WALK.y],
      [WALK.scope, -38.5, PIER.y + WALK.y],
      [2, -36, PIER.y + WALK.y],
    ],
  }),
  'aquarium to fishing rail': cityLine({
    from: [-1, -47, PIER.y],
    go: [[9, -46, PIER.y], [11, -52.5, PIER.y], [25.4, -53.25, PIER.y]],
  }),
  // round the wood and out between the two dark trunks, where the city stands
  'to the first view': {
    from: [27.0, 23.3, 1.2],
    by: [],
    go: [[20.6, 22.6, null], [17.4, 21.6, null], [9.4, 20.0, null], [5.4, 20.4, null], [1.2, 18.7, null], [-3.4, 18.8, null], [-7.6, 17.2, null], [-11.4, 13.6, null], [-13.8, 9.4, null], [-13.2, 5.6, null], [-9.8, 3.0, null]],
  },
  // up on the fallen giant at its root and along it over the creek
  'along the giant': {
    from: [27.4, 18.4, 0.8],
    by: [],
    go: [[24.0, 15.9, null, 'jump'], [21.6, 14.3, 0.8], [15.6, 12.0, 0.88], [9.6, 9.78, 0.95, 'jump'], [5.6, 5.2, null]],
  },
  'from the creek back onto the giant': {
    from: [16.1, 7.6, -4],
    by: [],
    go: [[16.4, 7.9, null], [18.5, 9.25, null], [21, 11, 0.4], [21.6, 14.3, 0.8], [15.6, 12, 0.88]],
  },
  // from the red trees down the stairs to the drift wood
  'down to the water': { from: [-9.4, -5.4, -0.45], by: [], go: [[-13.6, -5.4, null], [-21.4, -7.9, null], ...down, [-13, -19.8, null]] }, // prettier-ignore
}; // prettier-ignore
/** how one gets to what is hidden: roam/secrets/check.js */
export const SECRETS = {
  'seattle.tree': {
    way: [[-13.6, 16.2, 2.25], [...STEPS.map((s) => [s.x, s.z, s.y]), [CEDAR.x + 2.6, CEDAR.z - 1.9, CEDAR.deck]]],
  },
  // a few steps from the trail and from the bowl
  'seattle.ferns': { ways: { 1: [[-7.6, 17.2, 1.8], [[-8.6, 19, 1.8]]], 3: [[3.6, 3.4, 0], [[4.4, 5.6, 0.1], [4.2, 8.6, 0.96]]] } },
  'seattle.ferry': { way: [[4.6, -0.4, 0], [[4.4, -2.9, 0]]] },
  // from the beach up the creek. Or down into it from the bridge
  'seattle.glass': { way: [[21.8, -17.6, -13.9], [[22, -14, -13.17], [21.6, -9.4, -11.6], [20.6, -4.4, -9.45], [20, -2.4, -7.6], [19.3, 0.3, -6.7], [18.2, 4.2, -5.75]]] }, // prettier-ignore
  'seattle.run': {
    line: {
      by: [],
      go: [[-5.6, -3.5, null], [-10.6, -5.5, null], [-17.6, -5.8, null], [-21.4, -7.9, null], ...down, ...shore, ...climb, ...['along the giant'].flatMap((n) => LINES[n].go)], // prettier-ignore
    },
  },
}; // prettier-ignore
