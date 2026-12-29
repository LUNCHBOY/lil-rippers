import { city } from '../kit/place.js';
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
    L.hear([
      { kind: 'water', at: [0, 0, 36], r: 15 },
      { kind: 'water', at: [-23, 0, 1], r: 11 },
      { kind: 'water', at: [23, 0, -13], r: 14 },
      { kind: 'tops', at: [0, 1, 0], r: 14 },
    ]);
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
