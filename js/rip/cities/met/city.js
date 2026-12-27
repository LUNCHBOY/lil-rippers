// The museum in New York. (R, app) => place, see WORLD.md and docs/notes/cities.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { zones } from './zones.js';
import { beams, ripples, colours } from './beams.js';
import { kidsLife } from './kids.js';
import { instruments } from './play.js';
import { animals } from './life.js';
import { hidden } from './secrets.js';
import { exhibit } from './samurai.js';
import { SIGNS } from './signs.js';
export default city(CITY, { signs: SIGNS, life: (L) => (zones(L), exhibit(L), beams(L), ripples(L), colours(L), animals(L), instruments(L), kidsLife(L), hidden(L)) });
