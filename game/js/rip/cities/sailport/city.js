import { city } from '../kit/place.js';
import { some, real } from '../kit/sound.js';
import { CITY } from './map.js';
import { championship } from '../../tour/championship.js';
import { SIGNS, seats, bays, teal, gold, prizeSpot, prizeTop } from './hall.js';
import { flight } from './flight.js';
import { ferry } from './harbour.js';
import { nightLights } from './lights.js';
import { show } from './show.js';

let hall = null;
const make = city(CITY, {
  signs: SIGNS,
  colours: [gold, teal],
  life(L) {
    const boat = L.put(ferry, [0, -0.65, 42]),
      top = L.put(prizeTop, [prizeSpot[0], 1.9, prizeSpot[2]]);
    let last = -1,
      champ = false;
    L.each((dt, t) => {
      const wins = L.app.save?.data.tour.finals || 0;
      if (last !== wins) {
        last = wins;
        champ = championship(L.app.save?.data.tour).titles > 0;
      }
      if (champ) {
        top.rotation.y = t * 4;
        top.position.y = 2.25 + 0.12 * Math.sin(t * 2);
      }
      boat.position.x = 24 * Math.sin(t * 0.11);
      boat.position.y = -0.65 + 0.08 * Math.sin(t * 1.7);
      boat.rotation.z = 0.02 * Math.sin(t);
    });
    flight(L);
    nightLights(L);
    hall = show(L, { seats: seats(), bays });
    const harbourSound = {
      gull: real('seattle/gull', -34, { wait: [5, 14], play: (k) => k.sample('gull', 0.1, some(0.92, 1.12)) }, { wait: [5, 14], wide: 0.06 }),
      wave: real('seattle/pebble-wave', -34, { wait: [3, 8], play: (k) => k.sample('water', 0.08, some(1.0, 1.3)) }, { wait: [3, 8], wide: 0.05 }),
      horn: real('seattle/ferry-horn', -32, { wait: [28, 55], play: (k) => k.sample('bell', 0.16, 0.72) }, { wait: [28, 55], wide: 0.03 }),
    };
    L.hear(
      [
        { kind: 'water', at: [0, 0, 36], r: 15 },
        { kind: 'water', at: [-23, 0, 1], r: 11 },
        { kind: 'water', at: [23, 0, -13], r: 14 },
        { kind: 'wave', at: [0, 0, 34], r: 22, vol: 0.7 },
        { kind: 'gull', at: [10, 8, 28], r: 36, vol: 0.65 },
        { kind: 'horn', at: [0, 2, 42], r: 50, vol: 0.6 },
        { kind: 'tops', at: [0, 1, 0], r: 14 },
      ],
      harbourSound,
    );
    L.sounds.place = 'seattle';
    const enter = () => L.app.go('finals', { at: CITY.id });
    L.touch('gate', 'World Championship', [0, 0.75, 16.5], 3.5, enter);
    L.touch('finals', 'World Championship', [0, 0.75, 0], 3.6, enter);
  },
});

export default async (R, app) => {
  const place = await make(R, app),
    { heard, versus } = hall;
  Object.assign(place, { heard, versus });
  const q = championship(app.save?.data.tour);
  const enter = () => app.go('finals', { at: CITY.id });
  place.riplord = { state: q.titles ? 'beaten' : 'early', page: enter, battle: enter };
  return place;
};
